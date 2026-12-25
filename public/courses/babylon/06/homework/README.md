# 作业 06：Thin Instances 波浪矩阵墙与 FPS 监控

## 任务描述

用 `BABYLON.MeshBuilder.CreateBox` 创建一个源网格，通过 `thinInstanceSetBuffer` 一次性生成 32×32 = 1024 个实例，用矩阵缓冲驱动径向波浪动画，并实时显示 `scene.getEngine().getFps()`；开启拾取后点击任意方块显示它的 `pick.thinInstanceIndex`。

## 具体要求

1. 创建 `Engine`、`Scene`、`ArcRotateCamera`（`attachControl`）以及 `HemisphericLight` 和 `DirectionalLight`。
2. 创建源网格 `cell`（立方体）并赋予 `StandardMaterial`；创建 `GRID = 32` 的矩阵数组 `Float32Array(COUNT * 16)` 与颜色数组 `Float32Array(COUNT * 4)`，按网格行列用 `BABYLON.Matrix.Translation(x, 0, z).copyToArray(matrices, i * 16)` 填入初始矩阵，并给每个实例填 RGBA 颜色。
3. 调用 `cell.thinInstanceSetBuffer('matrix', matrices, 16, false)` 与 `cell.thinInstanceSetBuffer('color', colors, 4, false)`（注意第 4 个参数为 `false`，允许动态更新）。
4. 开启拾取：`cell.isPickable = true`、`cell.thinInstanceEnablePicking = true`、`cell.thinInstanceRefreshBoundingInfo(true)`。
5. 在 `scene.onPointerObservable` 中监听 `POINTERPICK`，命中 `cell` 后从 `pointerInfo.pickInfo`（即 `pick`）读取 `pick.thinInstanceIndex`（校验 `>= 0`）并显示在页面 HUD 上，同时高亮该实例约 1 秒。
6. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 累积时间，按 `Math.sin(Math.hypot(x, z) * 0.9 - time * 2.4)` 修改每个实例矩阵的第 13 项（平移 Y），随后调用 `cell.thinInstanceBufferUpdated('matrix')`（若改颜色还需 `thinInstanceBufferUpdated('color')`）。
7. 每约 0.25 秒刷新一次 HUD，显示 `scene.getEngine().getFps()`、实例数、帧耗时；调用 `runRenderLoop`、`resize` 监听并在 `beforeunload` 中释放资源。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                                            |
| ------------------ | ---- | ------------------------------------------------------------------------------- |
| 缓冲构建与上传     | 25   | `Float32Array` 长度正确，`thinInstanceSetBuffer` 的 matrix/color 与 stride 正确 |
| 波浪动画与同步     | 25   | 用 `getDeltaTime` 累积时间改写矩阵平移 Y，并调用 `thinInstanceBufferUpdated`    |
| Thin Instance 拾取 | 20   | `thinInstanceEnablePicking` 打开，正确读取 `pick.thinInstanceIndex` 并反馈      |
| 性能监控 HUD       | 15   | 使用 `scene.getEngine().getFps()`，节流刷新，显示实例数与帧耗时                 |
| 循环、自适应与清理 | 15   | 渲染循环、resize、beforeunload 完整且无控制台报错                               |

## 提示

- Babylon 矩阵为列主序：平移 Y 在 `i * 16 + 13`，Y 轴缩放在 `i * 16 + 5`。
- 若实例在动画中位移较大，记得周期性调用 `thinInstanceRefreshBoundingInfo()` 以更新拾取包围盒。
- `pick.thinInstanceIndex` 与缓冲下标一致，可直接用来索引 `colors[i * 4]` 做高亮。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr 加载 9.40.0 引擎。
