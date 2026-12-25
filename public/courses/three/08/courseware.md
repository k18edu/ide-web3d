# Three.js 08：曲线路径、关键帧动画与相机跟随

## 一、学习目标

- 用 `CatmullRomCurve3` 构造平滑闭合轨道，理解 `getPoint(t)` 与 `getPointAt(u)` 的区别。
- 使用 `TubeGeometry` 沿曲线生成发光轨道网格，并用 `getTangentAt()` 计算朝向。
- 把曲线采样结果转成 `VectorKeyframeTrack` / `QuaternionKeyframeTrack`，交给 `AnimationMixer` 播放。
- 实现「自由视角 / 跟随视角」切换，掌握指数平滑 `lerp` 让相机跟随不抖动。
- 结合 `THREE.Timer` 控制动画播放与暂停，并正确处理窗口自适应和资源释放。

## 二、核心 API 讲解

### 1. CatmullRomCurve3：平滑穿过控制点的曲线

```js
const points = [
  new THREE.Vector3(6, 1.5, 0),
  new THREE.Vector3(3, 3.2, 5),
  new THREE.Vector3(-4, 2.0, 4),
  new THREE.Vector3(-6, 3.6, -2),
  new THREE.Vector3(0, 1.2, -6),
];
const curve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.5);
```

- 第二个参数 `closed = true` 表示首尾相接成闭合环；`curveType` 可选 `'centripetal'`（推荐，避免尖角自交）、`'chordal'` 或默认的 `'catmullrom'`；`tension` 仅在 `'catmullrom'` 下生效。
- `getPoint(t)` 按**控制点段索引**取点，控制点分布不均时速度忽快忽慢；`getPointAt(u)` 按**弧长**等距取点（`u ∈ [0, 1]`），适合做匀速运动。
- `getTangentAt(u)` 返回该处单位切向量，可用来决定飞船朝向；`curve.getLength()` 返回曲线总长度。

### 2. TubeGeometry：沿曲线挤出轨道

```js
const track = new THREE.Mesh(
  new THREE.TubeGeometry(curve, 240, 0.045, 8, true),
  new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  }),
);
scene.add(track);
```

参数依次为曲线、沿曲线分段数、管半径、截面分段数与是否闭合。分段数越高曲线越顺滑，但顶点数也线性增加；教学场景取 200~300 即可。

### 3. AnimationMixer 与关键帧轨道

Three.js 的动画系统与曲线采样可以自然衔接：把曲线上等距采样的位置与朝向作为关键帧，交给 `AnimationMixer` 按时间插值播放。

```js
const samples = 120;
const duration = 12; // 秒，绕轨道一圈
const times = [];
const positions = [];
const quaternions = [];
const up = new THREE.Vector3(0, 1, 0);

for (let i = 0; i <= samples; i++) {
  const u = i / samples;
  const pos = curve.getPointAt(u % 1);
  const tangent = curve.getTangentAt(u % 1).normalize();
  const matrix = new THREE.Matrix4().lookAt(pos, pos.clone().add(tangent), up);
  const quat = new THREE.Quaternion().setFromRotationMatrix(matrix);
  times.push(u * duration);
  positions.push(pos.x, pos.y, pos.z);
  quaternions.push(quat.x, quat.y, quat.z, quat.w);
}

const clip = new THREE.AnimationClip("cruise", duration, [
  new THREE.VectorKeyframeTrack(".position", times, positions),
  new THREE.QuaternionKeyframeTrack(".quaternion", times, quaternions),
]);
const mixer = new THREE.AnimationMixer(ship);
const action = mixer.clipAction(clip);
action.play();
```

- 轨道名以 `.` 开头表示绑定 `mixer` 根对象的属性：`'.position'`、`'.quaternion'`、`'.scale'`；也可以写 `'物体名.position'` 绑定子对象。
- `VectorKeyframeTrack` 的值数组是扁平的 `x,y,z` 三元组；`QuaternionKeyframeTrack` 是 `x,y,z,w` 四元组，插值时自动使用球面插值（slerp），不会出现欧拉角万向锁。
- `Matrix4.lookAt(eye, target, up)` 让局部 `-Z` 轴指向 `target`；因此飞船模型应把机头建在 `-Z` 方向，才能与切线方向一致。
- 闭合轨道务必让 `u = 0` 与 `u = 1` 的采样值一致（用 `u % 1`），否则从最后一帧跳回第一帧会出现瞬间转身。

### 4. AnimationMixer 的播放控制

```js
mixer.update(dt); // dt 为秒，推进所有播放中的 action
action.paused = true; // 暂停（也可直接不调用 mixer.update）
action.timeScale = 0.5; // 0.5 倍速；负值可倒放
action.reset().play(); // 从头播放
```

`mixer.time` 与 `action.time` 都是累计秒数，用 `action.time / clip.duration` 可得到绕轨进度百分比，适合显示在 HUD 上。

### 5. 指数平滑相机跟随

```js
const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(ship.quaternion);
const desired = ship.position
  .clone()
  .addScaledVector(forward, -3.2)
  .add(new THREE.Vector3(0, 1.5, 0));
const alpha = 1 - Math.exp(-3.5 * dt); // 与帧率无关的平滑系数
camera.position.lerp(desired, alpha);
controls.target.lerp(ship.position.clone().addScaledVector(forward, 1.5), 1 - Math.exp(-5 * dt));
```

直接写 `camera.position.lerp(desired, 0.1)` 在 144 Hz 屏幕上跟随速度会明显快于 60 Hz；用 `1 - exp(-k * dt)` 可保证不同刷新率下手感一致。相机在飞船后方沿 `-forward` 偏移，同时略微抬高，避免被轨道遮挡。

## 三、关键代码片段：轨道采样与跟随模式切换

```js
let followMode = false;
function setFollowMode(enabled) {
  followMode = enabled;
  controls.enabled = !enabled; // 跟随模式下暂停手动拖拽，避免与相机插值冲突
  statusEl.textContent = enabled ? "相机模式：跟随飞船" : "相机模式：自由轨道";
}
window.addEventListener("keydown", (event) => {
  if (event.code === "KeyC") setFollowMode(!followMode);
  if (event.code === "Space") action.paused = !action.paused;
});
```

用 `controls.enabled` 在两种模式之间互斥切换，可避免用户的拖拽与程序化 `camera.position.lerp()` 相互拉扯；切回自由模式时记得同步 `controls.target`，视角才不会突然跳变。

## 四、常见错误与排查

| 现象                                | 原因与修正                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| 飞船沿轨道移动却没有转向            | 只做了 `VectorKeyframeTrack('.position')`；需补充 `QuaternionKeyframeTrack('.quaternion')`。    |
| 飞船朝向始终与飞行方向相反          | 模型机头朝 `+Z` 而 `Matrix4.lookAt` 让局部 `-Z` 朝向切线；旋转模型 180° 或把机头建在 `-Z`。     |
| 闭合处突然闪现或瞬间掉头            | 最后一个采样点用 `u = 1` 与 `u = 0` 计算方式不一致，或四元数未归一化；统一用 `u % 1` 并归一化。 |
| 飞船速度忽快忽慢                    | 使用了 `getPoint(t)` 而非按弧长等距的 `getPointAt(u)`。                                         |
| 动画在高刷屏上变快                  | 用固定帧数推进动画；改为 `mixer.update(dt)`，其中 `dt` 来自 `timer.getDelta()`。                |
| 相机跟随时画面抖动或拉扯            | 同时启用了 `OrbitControls` 拖拽与程序化位移；跟随模式设置 `controls.enabled = false`。          |
| 控制台报 `Cannot bind property ...` | 轨道名写错（如漏掉开头的 `.` 或属性名拼写错误）；根对象属性应写 `'.position'`。                 |

## 五、练习提示

1. 运行 `example/app.js`：观察飞船沿发光闭合轨道匀速飞行、机头始终顺着切线方向；按 `C` 切换跟随视角，按 `Space` 暂停/继续。
2. 在 starter 中补全 8 处 TODO：等距采样位置与四元数、创建两条关键帧轨道与 `AnimationClip`、添加信标、实现跟随相机与交互、完成循环与资源释放。
3. 进阶尝试：把 `VectorKeyframeTrack` 换成 `NumberKeyframeTrack('.scale[x]', ...)` 让飞船在转弯处缩放；或增加第二条交叉轨道与第二个 `AnimationMixer`，实现双机编队；也可在跟随模式中用 `camera.up` 轻微倾斜模拟飞行侧倾（banking）。
4. 记住顺序：曲线采样 → 关键帧轨道 → `AnimationClip` → `AnimationMixer.update(dt)` → `renderer.render()`。
