# Three.js 03：OrbitControls 交互与动画循环

## 一、学习目标

- 从 `three/addons/controls/OrbitControls.js` 正确导入并使用轨道相机控制器。
- 配置阻尼、缩放范围、俯仰角限制与自动旋转，提供舒适的鼠标/触摸交互。
- 用 `THREE.Timer`（`timer.update()` / `timer.getDelta()`）、`MathUtils.lerp` 与缓动函数编写帧率无关、可暂停的动画循环。
- 了解 `renderer.setAnimationLoop` 与 `requestAnimationFrame` 的区别与适用场景。

## 二、核心 API 讲解

### 1. 导入 OrbitControls

Three.js 0.188.0 中插件统一放在 `three/addons/` 下（对应 CDN 的 `examples/jsm/`）：

```js
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
```

`importmap` 必须同时映射 `"three"` 与 `"three/addons/"`，否则控制器内部 `import ... from 'three'` 会解析失败。

### 2. 创建与配置控制器

```js
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0); // 围绕哪个点旋转
controls.enableDamping = true; // 惯性阻尼
controls.dampingFactor = 0.06;
controls.enablePan = true; // 右键/双指平移
controls.minDistance = 2.5; // 最近缩放距离
controls.maxDistance = 18; // 最远缩放距离
controls.maxPolarAngle = Math.PI * 0.49; // 禁止钻到地面以下
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;
controls.update(); // 初始化目标方向
```

默认操作：左键拖拽旋转、滚轮缩放、右键拖拽平移；触屏为单指旋转、双指缩放与平移。

**关键点**：启用 `enableDamping` 或 `autoRotate` 后，必须在每一帧调用 `controls.update()`，否则阻尼不会衰减、自动旋转不会生效。

### 3. 动画循环设计

```js
const timer = new THREE.Timer();
let paused = false;

function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05); // 限制切回标签页时的超大时间步
  const t = timer.getElapsed();

  if (!paused) {
    planet.rotation.y += speed * dt;
    planet.position.x = Math.cos(t * 0.8) * radius;
    planet.position.z = Math.sin(t * 0.8) * radius;
  }
  // 平滑逼近目标值：帧率无关的指数插值
  core.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 1 - Math.exp(-6 * dt));

  controls.update();
  renderer.render(scene, camera);
}
animate();
```

`Math.exp(-k * dt)` 形式的插值系数在不同帧率下收敛速度一致；切回标签页时 `getDelta()` 可能很大，用 `Math.min(dt, 0.05)` 可避免「瞬移」。

### 4. 用代码生成星空（BufferGeometry + Points）

```js
const count = 500;
const positions = new Float32Array(count * 3);
for (let i = 0; i < count; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 60;
  positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
}
const geo = new THREE.BufferGeometry();
geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08 })));
```

`BufferAttribute` 的第二个参数 `3` 表示每个顶点占 3 个浮点数（x, y, z）。这样无需任何贴图文件即可生成星点。

### 5. requestAnimationFrame 与 setAnimationLoop

- `requestAnimationFrame(animate)`：最通用，适合 WebGL 与框架的自定义循环。
- `renderer.setAnimationLoop(animate)`：Three.js 封装的循环，在 WebXR 模式下是必需的；调用 `renderer.setAnimationLoop(null)` 可停止。

## 三、关键代码片段：相机平滑切换到目标点

```js
let focusTarget = new THREE.Vector3(0, 0, 0);
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  controls.target.lerp(focusTarget, 1 - Math.exp(-4 * dt));
  controls.update();
  renderer.render(scene, camera);
}
```

## 四、常见错误与排查

| 现象                                                       | 原因与修正                                                       |
| ---------------------------------------------------------- | ---------------------------------------------------------------- |
| 报 `Failed to resolve module specifier 'three/addons/...'` | 缺少 importmap 中带尾斜杠的 `"three/addons/"` 映射。             |
| 拖拽有惯性但停不下来 / 自动旋转无效                        | 未在每帧调用 `controls.update()`。                               |
| 相机无法靠近或穿过地面                                     | `minDistance` 过大或 `maxPolarAngle` 限制；按需求调整。          |
| 切回标签页后物体跳动                                       | 单帧 delta 过大；使用 `Math.min(timer.getDelta(), 0.05)`。       |
| 控制器不响应鼠标                                           | 第二个参数应传入 `renderer.domElement`，而不是 `document.body`。 |

## 五、练习提示

1. 打开 `example/app.js`，尝试拖动、滚轮缩放与右键平移，按空格键切换 `autoRotate`。
2. 在 starter 中完成：接入 OrbitControls、生成星空点云、驱动 3 颗行星公转与自转，并用按键切换暂停。
3. 进阶尝试：给每颗行星添加 `THREE.Sprite` 标签（可用 `canvas` 动态生成文字纹理），或点击行星时把 `controls.target` 平滑移向该行星。
4. 注意：`controls.target` 改变后需要 `controls.update()` 才会重新计算相机朝向。
