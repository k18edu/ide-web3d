# Babylon.js 07：后期处理——GlowLayer / DefaultRenderingPipeline 辉光与景深

## 一、学习目标

- 理解 Babylon.js 中两种后期处理方式：`GlowLayer` 针对自发光网格做选择性辉光，`DefaultRenderingPipeline` 提供一揽子相机级后期处理。
- 用 `StandardMaterial.emissiveColor`（分量 > 1）与 HDR 管线制造柔和辉光，且不让暗色场景一起泛白。
- 掌握 `GlowLayer` 的 `blurKernelSize`、`intensity` 与 `addIncludedOnlyMesh()`。
- 掌握 `DefaultRenderingPipeline` 的 Bloom、景深（Depth of Field）与 FXAA 参数配置。
- 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime()` 驱动帧率无关动画，并节流刷新 HUD。

## 二、核心 API 讲解

### 1. 无需额外 CDN

`GlowLayer`、`DefaultRenderingPipeline` 与 `DepthOfFieldEffectBlurLevel` 都包含在 `babylonjs@9.40.0/babylon.js` 核心包中，页面只需引入该脚本（与第 01~06 课一致），不必加载 `babylonjs-postprocess` 或 GUI 附加包。

### 2. GlowLayer：选择性发光轮廓

```js
const glow = new BABYLON.GlowLayer("glow", scene, { blurKernelSize: 64 });
glow.intensity = 0.85;
glow.addIncludedOnlyMesh(core);
glow.addIncludedOnlyMesh(ring);
for (const sat of satellites) glow.addIncludedOnlyMesh(sat);
```

- `GlowLayer` 会把网格的 `emissiveColor` / `emissiveTexture` 渲染到独立纹理，模糊后再叠加到主画面。
- 默认它会扫描场景中所有带自发光材质的网格；调用 `addIncludedOnlyMesh()` 后进入「白名单模式」，仅列出的网格参与辉光，地面与远景立柱就不会被误照。
- `blurKernelSize` 控制模糊核尺寸（常用 32~128），越大光晕越柔；`intensity` 控制叠加强度，设为 `0` 可在运行时关闭辉光，无需销毁图层。
- 也可用 `glow.addExcludedMesh(mesh)` 反向排除单个网格，或用 `glow.customEmissiveColorSelector` 自定义发光色提取逻辑。

### 3. 程序化 HDR 自发光材质

```js
function makeEmissiveMaterial(name, color, intensity) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color.scale(0.25);
  mat.emissiveColor = color.scale(intensity); // 分量可大于 1，配合 hdr 管线
  return mat;
}
const coreMat = makeEmissiveMaterial("coreMat", new BABYLON.Color3(0.22, 0.74, 1.0), 1.8);
```

`Color3` 分量允许超过 1；在 `hdr = true` 的渲染管线中，这些超亮像素会先保留在线性 HDR 缓冲中，再交由 Bloom 提取，最后统一色调映射输出，因此光晕边缘更平滑、不会生硬截断。

### 4. DefaultRenderingPipeline：Bloom、景深与 FXAA

```js
const pipeline = new BABYLON.DefaultRenderingPipeline("default", true, scene, [camera]);
pipeline.samples = 4; // MSAA 采样数
pipeline.fxaaEnabled = true; // 边缘抗锯齿
pipeline.bloomEnabled = true;
pipeline.bloomThreshold = 0.75; // 亮度阈值
pipeline.bloomWeight = 0.35; // 叠加权重
pipeline.bloomKernel = 48; // 模糊核
pipeline.bloomScale = 0.5; // 降采样比例（越小越省性能）
```

构造函数第二个参数 `hdr = true` 启用 HDR 渲染目标；第三个参数为 scene，第四个参数是需要挂接后期处理的相机数组（若有多台相机需全部传入）。`bloomEnabled` 与 `GlowLayer` 都会产生泛光：前者基于全屏亮度阈值，后者基于网格自发光白名单，二者叠加时注意把 `glow.intensity` 控制在 1 以内、`bloomWeight` 控制在 0.3~0.5，避免过曝。

### 5. 景深（Depth of Field）关键参数

```js
pipeline.depthOfFieldEnabled = true;
pipeline.depthOfFieldBlurLevel = BABYLON.DepthOfFieldEffectBlurLevel.Medium;
pipeline.depthOfField.focusDistance = 15000; // 毫米；15 个场景单位
pipeline.depthOfField.focalLength = 50; // 焦距（mm）
pipeline.depthOfField.fStop = 1.8; // 光圈值，越小虚化越强
```

- `focusDistance` 的单位是**毫米**，Babylon 默认 1 场景单位 ≈ 1 米，因此相机距离 15 单位时应对焦在 `15000` 左右。对焦距离过近或过远，主体都会虚化。
- `DepthOfFieldEffectBlurLevel` 可选 `Low` / `Medium` / `High`，级别越高越柔和但越耗 GPU；性能吃紧时选 `Low`。
- `fStop` 类似真实相机光圈：数值越小景深越浅、背景虚化越明显。

### 6. 帧率无关动画与 HUD 节流

```js
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000; // 秒
  time += dt;
  core.rotation.y += 0.45 * dt;
  core.position.y = 1.8 + Math.sin(time * 1.4) * 0.12;

  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    hud.innerHTML = "FPS " + scene.getEngine().getFps().toFixed(0);
  }
});
```

所有相位用累计 `time`、位移用 `dt` 计算，可在 60 Hz / 120 Hz 屏幕上保持一致速度。`scene.getEngine().getFps()` 是滑动平均帧率，HUD 每 0.25 秒刷新一次即可，避免 DOM 操作自身成为性能瓶颈。

## 三、关键代码片段：运行时开关与对焦切换

```js
function toggleGlow() {
  glow.intensity = glow.intensity > 0 ? 0 : 0.85;
}
function toggleDof() {
  pipeline.depthOfFieldEnabled = !pipeline.depthOfFieldEnabled;
}
function cycleFocus() {
  const steps = [9000, 15000, 24000];
  focusIndex = (focusIndex + 1) % steps.length;
  pipeline.depthOfField.focusDistance = steps[focusIndex];
}
```

`glow.intensity = 0` 与 `pipeline.depthOfFieldEnabled = false` 都能在不重建管线的前提下即时切换，适合做「效果对比」教学演示。退出页面时调用 `pipeline.dispose()` 与 `glow.dispose()`，再释放 `scene` 与 `engine`。

## 四、常见错误与排查

| 现象                                     | 原因与修正                                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `BABYLON.GlowLayer is not a constructor` | 引入的不是 babylonjs@9.40.0/babylon.js，或 CDN 被拦截；检查网络资源开关。                             |
| 辉光覆盖了地面和立柱                     | 未调用 `addIncludedOnlyMesh()`，GlowLayer 默认扫描所有自发光网格。                                    |
| 完全看不到辉光                           | `emissiveColor` 过暗或 `intensity` 为 0；把自发光分量提到 1.5 以上。                                  |
| 主体被虚化、远近反而清晰                 | `focusDistance` 单位填错（应填毫米，如 15000 而非 15）。                                              |
| 画面过曝、边缘发白                       | `glow.intensity` 与 `pipeline.bloomWeight` 叠加过大；降低其中之一。                                   |
| 开启景深后帧率骤降                       | 把 `depthOfFieldBlurLevel` 降为 `Low`，或减小 `pipeline.samples`。                                    |
| 多相机时只有一台有后期效果               | `DefaultRenderingPipeline` 第四个参数需传入所有相机数组。                                             |
| 预览反复刷新后资源泄漏                   | `beforeunload` 中依次 `pipeline.dispose()`、`glow.dispose()`、`scene.dispose()`、`engine.dispose()`。 |

## 五、练习提示

1. 运行 `example/app.js`：观察发光核心、光环与卫星的辉光，以及远处立柱的景深虚化；按 `G` 开关 GlowLayer、按 `D` 开关景深、按 `F` 切换三档对焦距离。
2. 在 starter 中补全 8 处 TODO：生成卫星、创建 GlowLayer 白名单、配置 DefaultRenderingPipeline、实现 HUD/交互与 `onBeforeRenderObservable` 动画、完成 resize 与资源释放。
3. 进阶尝试：把 `pipeline.bloomThreshold` 与 `glow.intensity` 暴露成滑块实时调参，或对比 `DepthOfFieldEffectBlurLevel.Low / Medium / High` 的画质与 FPS；记住景深调参的三要素是 `focusDistance`、`focalLength` 与 `fStop`。
