# 作业 04：实例化波浪花园

## 任务描述

用 `THREE.InstancedMesh` 一次绘制调用渲染 `32 × 32 = 1024` 根程序化方柱，让它们随 `THREE.Timer` 起伏成动态波浪，并按高度赋予渐变颜色。全程不得创建 1024 个独立 `Mesh`。

## 具体要求

1. 创建 `Scene`、`PerspectiveCamera`、`WebGLRenderer`（抗锯齿、像素比上限 2、ACES 色调映射），并接入 `OrbitControls`（开启阻尼）。
2. 添加 `AmbientLight` 与 `DirectionalLight`，用 `GridHelper` 作为地面参考。
3. 使用 `new THREE.InstancedMesh(geometry, material, 32 * 32)`，设置 `instanceMatrix.setUsage(THREE.DynamicDrawUsage)` 与 `frustumCulled = false`，加入场景。
4. 用复用的 `THREE.Object3D` 作为 dummy：按行列计算 `x, z`，用两组正弦波叠加算出高度 `height`，通过 `dummy.position.set(x, height / 2, z)`、`dummy.scale.set(1, height, 1)`、`dummy.updateMatrix()`、`instanced.setMatrixAt(i, dummy.matrix)` 写入变换；循环结束后设置 `instanced.instanceMatrix.needsUpdate = true`。
5. 用 `instanced.setColorAt(i, tempColor)` 按高度设置 HSL 颜色，循环后设置 `instanced.instanceColor.needsUpdate = true`。
6. 动画循环使用 `new THREE.Timer()` + `timer.update()` + `Math.min(timer.getDelta(), 0.05)` 累加时间；按 `Space` 暂停/恢复波浪，`W` 在「环形波」与「斜向波」之间切换。
7. 在左上角 HUD 中显示实例数量与 `renderer.info.render.calls`（应约为个位数，而非 1024），并监听 `resize` 同步相机与渲染器。

## 评分要点（共 100 分）

| 项目                   | 分值 | 说明                                                                 |
| ---------------------- | ---- | -------------------------------------------------------------------- |
| 渲染管线与相机控制     | 20   | Scene / Camera / Renderer / OrbitControls 配置完整，每帧 update      |
| InstancedMesh 正确创建 | 20   | 实例数为 1024，设置 DynamicDrawUsage 与 frustumCulled = false        |
| 矩阵更新流程           | 25   | dummy.updateMatrix()、setMatrixAt、循环外 instanceMatrix.needsUpdate |
| 实例配色与动画         | 20   | setColorAt + instanceColor.needsUpdate，Timer 驱动双波动画且帧率无关 |
| 交互、性能展示与规范   | 15   | Space / W 按键生效，HUD 显示 draw calls，resize 完整且无控制台报错   |

## 提示

- 每帧只调用一次 `instanceMatrix.needsUpdate = true`，不要写在 1024 次循环内部。
- `setColorAt` 首次调用后会自动创建 `instanceColor` 属性，之后即可设置 `needsUpdate`。
- 若矩阵更新后画面不动，先检查 `dummy.updateMatrix()` 与 `needsUpdate` 是否遗漏。
- 完成后可在 `solution/` 对照参考答案，并尝试按 `M` 思路扩展第三种波形。
