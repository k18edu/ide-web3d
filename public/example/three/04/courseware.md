# Three.js 04：InstancedMesh 实例化渲染与性能

## 一、学习目标

- 理解「一次绘制调用（draw call）渲染成百上千个相同几何体」的实例化渲染原理。
- 掌握 `THREE.InstancedMesh` 的构造、`setMatrixAt()` 与 `instanceMatrix.needsUpdate` 的更新流程。
- 会用临时 `Object3D`（dummy）组合位置、旋转、缩放，替代手写 4×4 矩阵。
- 用 `setColorAt()` 给单个实例着色，实现按距离/高度变化的彩色波浪阵列。
- 通过 `renderer.info.render.calls` 与 FPS 读数，对比实例化与逐个创建 Mesh 的性能差距。

## 二、核心 API 讲解

### 1. 为什么需要实例化

如果创建 1600 个 `THREE.Mesh`，即使它们共享同一份 `Geometry` 和 `Material`，渲染器仍需为每一个物体提交一次 draw call，CPU 端要重复设置 1600 次 uniform 与矩阵。

`THREE.InstancedMesh` 把「共享几何体 + 每实例变换矩阵数组」打包成一次 draw call：GPU 只需一次提交，顶点着色器按 `gl_InstanceID` 读取各自的矩阵。代价是同一 `InstancedMesh` 只能使用同一种几何体与材质（可通过实例颜色区分外观）。

### 2. 创建 InstancedMesh

```js
const count = 36 * 36;
const geometry = new THREE.BoxGeometry(0.28, 1, 0.28);
const material = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 });
const mesh = new THREE.InstancedMesh(geometry, material, count);
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // 每帧更新矩阵的提示
mesh.frustumCulled = false; // 实例矩阵动态变化，避免旧包围球误剔除
scene.add(mesh);
```

第三个参数 `count` 一旦确定就不能动态增长；如需更多实例要重新创建 `InstancedMesh`。`DynamicDrawUsage` 提示 WebGL 该缓冲区会频繁更新；`frustumCulled = false` 可避免波浪起伏时被实例初始包围球错误裁剪（也可每帧调用 `mesh.computeBoundingSphere()`）。

### 3. dummy 对象 + setMatrixAt

```js
const dummy = new THREE.Object3D();
for (let i = 0; i < count; i++) {
  dummy.position.set(x, height / 2, z);
  dummy.scale.set(1, height, 1);
  dummy.updateMatrix(); // 由 position/quaternion/scale 组合出 matrix
  mesh.setMatrixAt(i, dummy.matrix);
}
mesh.instanceMatrix.needsUpdate = true; // 关键：通知 GPU 重新上传矩阵
```

`dummy` 不加入场景，只充当矩阵计算器。忘记 `dummy.updateMatrix()` 会导致所有实例停在原点；忘记 `instanceMatrix.needsUpdate = true` 则画面永远停留在初始状态。

### 4. setColorAt：给每个实例独立配色

```js
mesh.setColorAt(i, new THREE.Color().setHSL(hue, 0.75, 0.55));
mesh.instanceColor.needsUpdate = true;
```

首次调用 `setColorAt()` 时 Three.js 会自动创建 `instanceColor` 属性，材质会自动启用 `USE_INSTANCING_COLOR`。颜色同样遵循色彩管理，传入 `THREE.Color` 即可。

### 5. 性能观测与对比

```js
const drawCalls = renderer.info.render.calls; // 上一帧实际绘制调用次数
```

`renderer.info.render.calls` 在每帧 `render()` 后可读：一个 `InstancedMesh` 只贡献 1 次调用；等价的 1600 个独立 `Mesh` 会产生约 1600 次调用。示例中按 `M` 键可在两种模式间切换，直观看到帧率变化。

### 6. 用 THREE.Timer 驱动帧率无关波浪

```js
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  // 根据 t 计算每个实例高度并写回 instanceMatrix
  renderer.render(scene, camera);
}
animate();
```

`Timer` 是 Three.js 0.188.0 推荐的时间工具：`update()` 每帧调用一次，`getDelta()` 给时间增量，`getElapsed()` 给累计秒数。对 `dt` 做上限保护，可避免切回标签页时动画瞬移。

## 三、关键代码片段：程序化波浪高度

```js
const phase = Math.sqrt(x * x + z * z) * 0.65 - t * 2.4;
const height = 0.35 + (Math.sin(phase) * 0.5 + 0.5) * 1.8;
dummy.position.set(x, height * 0.5, z);
dummy.scale.set(1, height, 1);
dummy.updateMatrix();
instanced.setMatrixAt(i, dummy.matrix);
// 循环结束后只需上传一次
instanced.instanceMatrix.needsUpdate = true;
```

把「计算变换」集中在循环内、「上传缓冲」放在循环外，是实例化动画的基本优化套路：每帧只触发一次 GPU 上传。

## 四、常见错误与排查

| 现象                       | 原因与修正                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| 所有实例堆叠在原点         | 忘记 `dummy.updateMatrix()`，或 `setMatrixAt` 的索引超出 `count - 1`。                      |
| 数据更新了但画面不动       | 忘记 `instanceMatrix.needsUpdate = true`（颜色则检查 `instanceColor.needsUpdate`）。        |
| 波浪起伏到一半突然整体消失 | 实例包围球未更新导致视锥剔除；设 `frustumCulled = false` 或调用 `computeBoundingSphere()`。 |
| 实例颜色不生效             | 未在首次 `setColorAt` 后设置 `instanceColor.needsUpdate = true`，或误用了 `color` 属性。    |
| 帧率反而比少量 Mesh 更低   | 每帧多次设置 `needsUpdate`、实例数过少、或误把每个实例都放进 draw call 统计之外。           |

## 五、练习提示

1. 运行 `example/app.js`，观察左上角 HUD 中的 draw calls：实例化模式恒为个位数，按 `M` 切换为独立 Mesh 后调用数会飙升。
2. 在 starter 中补全：生成 `32 × 32` 实例阵列、用 `setMatrixAt` 写入波浪高度、用 `setColorAt` 按高度着色，并在帧循环里 `needsUpdate = true`。
3. 进阶尝试：把方柱换成 `ConeGeometry`，让每个实例额外绕 Y 轴旋转（`dummy.rotation.y = ...`），或叠加两组交叉正弦波形成「李萨如」地形。
4. 记住实例化三件套：`new InstancedMesh(geo, mat, count)` → `setMatrixAt` + `instanceMatrix.needsUpdate` → 每帧一次批量上传。
