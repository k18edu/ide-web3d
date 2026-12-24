# 作业 05：程序化 PBR 材质实验室

## 任务描述

用 Canvas 2D 在 `DynamicTexture` 上从零绘制棋盘格、斜条纹和文字标签三张纹理，把它们赋予 `PBRMaterial`，通过调整 `metallic` 与 `roughness` 观察金属、磨砂与陶瓷的差异，并用代码生成程序化环境立方体贴图实现 IBL 环境光照。

## 具体要求

1. 创建 `Engine`、`Scene`、`ArcRotateCamera`（`attachControl`）与至少一盏 `DirectionalLight` 和一盏 `PointLight`（PBR 点光强度建议 30~50）。
2. 编写 `createDynamicTexture(name, size, drawFn)`：创建 `DynamicTexture`、取 `getContext()`、执行绘制函数、最后必须调用 `tex.update()`。
3. 绘制三张纹理：
   - 棋盘格：8×8 交替填色 + 网格线，设置 `uScale` / `vScale` 平铺；
   - 斜条纹：用 `createLinearGradient` 绘制至少 6 条斜带；
   - 文字标签：渐变底板 + 边框 + `fillText` 写标题（如 `"PBR LAB"`）。
4. 创建至少 3 个 `PBRMaterial`：
   - 地面或球体使用棋盘纹理，`metallic = 0.1`，`roughness = 0.6`；
   - 高金属低粗糙（`metallic ≥ 0.9`，`roughness ≤ 0.2`）；
   - 非金属高粗糙（`metallic = 0`，`roughness ≥ 0.8`）。
5. 用 6 个 `Uint8Array(size * size * 4)` 构造 `BABYLON.RawCubeTexture` 并赋给 `scene.environmentTexture`，同时设置 `scene.environmentIntensity`（例如 1.0）。
6. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 让球体自转并让点光环绕。
7. 调用 `runRenderLoop`、`resize` 监听，并在 `beforeunload` 中释放 `scene` 与 `engine`。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                              |
| ------------------ | ---- | ----------------------------------------------------------------- |
| 程序化纹理绘制     | 30   | 棋盘、斜条纹、文字标签齐全，均通过 `DynamicTexture.update()` 上传 |
| PBR 参数配置       | 25   | `albedoTexture` + `metallic` / `roughness` 对比明显，至少三套材质 |
| 环境光照 IBL       | 20   | `RawCubeTexture` 六面数据合法并赋给 `scene.environmentTexture`    |
| 灯光与动画         | 15   | 光源强度适合 PBR，`getDeltaTime` 驱动球体与点光运动               |
| 循环、自适应与清理 | 10   | 渲染循环、resize、beforeunload 完整且无控制台报错                 |

## 提示

- 每次修改 `tex.getContext()` 后都要 `tex.update()`，否则画布内容不会出现在模型上。
- 金属球如果发黑，通常是缺少 `scene.environmentTexture` 或点光强度太小。
- 调整 `uScale` / `vScale` 可以改变纹理在网格表面重复的次数。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr 加载 9.40.0 引擎。
