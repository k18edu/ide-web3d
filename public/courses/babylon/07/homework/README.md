# 作业 07：星环舞台——GlowLayer 与景深调试

## 任务描述

用 Babylon.js 内置的 `GlowLayer` 与 `DefaultRenderingPipeline` 为纯程序化「星环舞台」添加选择性辉光、HDR Bloom 与可调景深，并通过按钮/快捷键实时对比开关效果。

## 具体要求

1. 创建 `Engine`、`Scene`、`ArcRotateCamera`（`attachControl`）以及 `HemisphericLight` 与 `DirectionalLight`，搭建暗色地面与至少 3 根远处暗色立柱作为景深参照。
2. 用 `CreateIcoSphere`、`CreateTorus`、`CreatePolyhedron` 生成核心、光环与 3 颗卫星；用 `StandardMaterial` 的 `emissiveColor`（分量大于 1）制造 HDR 自发光，暗色物体不发光。
3. 创建 `new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 64 })`，设置 `intensity`，并用 `addIncludedOnlyMesh()` 只把发光体纳入辉光。
4. 创建 `new BABYLON.DefaultRenderingPipeline('default', true, scene, [camera])`：开启 `fxaaEnabled`、`bloomEnabled`，配置 `bloomThreshold` / `bloomWeight` / `bloomKernel` / `bloomScale`，并开启 `depthOfFieldEnabled`，配置 `depthOfFieldBlurLevel`、`focusDistance`、`focalLength`、`fStop`。
5. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 累积时间，驱动核心自转/浮动与卫星公转；每约 0.25 秒刷新一次 HUD，显示 `scene.getEngine().getFps()`、辉光与景深状态。
6. 实现辉光开关（调整 `glow.intensity`）、景深开关（`pipeline.depthOfFieldEnabled`）与至少 2 档对焦距离切换（`pipeline.depthOfField.focusDistance`），同时支持按钮与 `G` / `D` / `F` 键。
7. 启动 `engine.runRenderLoop(() => scene.render())`，监听 `resize`，并在 `beforeunload` 中依次释放 `pipeline`、`glow`、`scene` 与 `engine`。

## 评分要点（共 100 分）

| 项目                     | 分值 | 说明                                                                  |
| ------------------------ | ---- | --------------------------------------------------------------------- |
| 场景与 HDR 材质          | 20   | 程序化几何体完整，发光体与暗色参照分明，`emissiveColor` 大于 1        |
| GlowLayer 选择性辉光     | 20   | `blurKernelSize`、`intensity` 与 `addIncludedOnlyMesh` 使用正确       |
| DefaultRenderingPipeline | 25   | hdr 参数、Bloom 参数与景深参数配置完整                                |
| 动画与交互               | 25   | `onBeforeRenderObservable` + `getDeltaTime` 驱动，HUD 与开关/对焦可用 |
| 自适应与资源清理         | 10   | resize、runRenderLoop、beforeunload 释放完整且无控制台报错            |

## 提示

- `depthOfField.focusDistance` 单位是毫米：15 个场景单位对应 `15000`，太近或太远会让主体整体虚化。
- GlowLayer 与管线 Bloom 会叠加，建议 `glow.intensity` 不超过 1、`bloomWeight` 约 0.3~0.5，避免过曝。
- HUD 每 0.25 秒刷新一次即可，每帧写 DOM 会掩盖后期处理的性能变化。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr 加载 9.40.0 引擎。
