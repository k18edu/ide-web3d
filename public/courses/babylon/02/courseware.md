# Babylon.js 02：光照、PBR 材质与阴影

## 一、学习目标

- 使用 `PBRMaterial` 的 `metallic` 与 `roughness` 表现金属、陶瓷与哑光塑料。
- 配置 `DirectionalLight`、`HemisphericLight` 与 `PointLight` 形成有层次的照明。
- 通过 `ShadowGenerator` 与 `receiveShadows` 实现柔和的实时投影。
- 使用 `scene.imageProcessingConfiguration` 开启 ACES 色调映射，改善 PBR 高光表现。

## 二、核心 API 讲解

### 1. PBRMaterial：基于物理的材质

```js
const gold = new BABYLON.PBRMaterial("gold", scene);
gold.albedoColor = new BABYLON.Color3(0.98, 0.72, 0.28); // 基础色（反照率）
gold.metallic = 0.75; // 金属度 0~1
gold.roughness = 0.22; // 粗糙度 0~1，越小高光越锐
gold.emissiveColor = new BABYLON.Color3(0.05, 0.03, 0);
sculpture.material = gold;
```

`PBRMaterial` 用 `albedoColor` 代替 `StandardMaterial` 的 `diffuseColor`，并引入 `metallic` / `roughness` 两个核心参数。`PBRMetallicRoughnessMaterial` 用法类似，兼容 glTF 语义。

**重要提示**：完整金属反射通常依赖环境贴图（IBL / `.env` 文件）。本课要求零外部资源，因此把 `metallic` 控制在 0.2~0.75，并用多盏直接光与半球光补足反射层次；若把 `metallic` 设为 1 且没有环境贴图，金属面会显得很暗。

### 2. 光照组合

```js
const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.6;
hemi.groundColor = new BABYLON.Color3(0.08, 0.1, 0.18);

const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-1, -2, -1), scene);
sun.position = new BABYLON.Vector3(8, 12, 8);
sun.intensity = 2.0;

const fill = new BABYLON.PointLight("fill", new BABYLON.Vector3(-4, 2, 3), scene);
fill.diffuse = new BABYLON.Color3(0.2, 0.75, 1);
fill.intensity = 40; // 点光遵循平方反比衰减，强度需明显大于方向光
```

Babylon.js 默认使用物理光照单位，点光源强度常需在 10~60 量级才明显；方向光与半球光一般 0.5~2.5。

### 3. ShadowGenerator：实时阴影

```js
const shadow = new BABYLON.ShadowGenerator(1024, sun);
shadow.useBlurExponentialShadowMap = true;
shadow.blurKernel = 24;
shadow.darkness = 0.35; // 0 = 全黑阴影，1 = 无阴影

shadow.addShadowCaster(sculpture);
shadow.addShadowCaster(orb);
ground.receiveShadows = true;
```

阴影必须同时满足三件事：渲染器/阴影生成器已创建、光源与投射物体注册到 `ShadowGenerator`、地面 `receiveShadows = true`。`sun.autoCalcShadowZBounds = true` 可自动计算阴影深度范围，避免手动调 `shadowMinZ` / `shadowMaxZ`。

可选更锐利的过滤方式：

```js
shadow.usePercentageCloserFiltering = true;
shadow.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
```

### 4. 色调映射与曝光

```js
const ip = scene.imageProcessingConfiguration;
ip.toneMappingEnabled = true;
ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
ip.exposure = 1.15;
ip.contrast = 1.15;
```

ACES 色调映射能把高亮压缩到自然范围，避免强光下颜色「死白」，与 PBR 材质搭配效果尤其明显。

## 三、关键代码片段：批量注册阴影投射体

```js
scene.meshes.forEach((mesh) => {
  if (mesh !== ground && mesh.getTotalVertices() > 0) {
    shadow.addShadowCaster(mesh);
  }
});
```

`addShadowCaster(mesh)` 可重复调用，把多个网格加入同一张阴影贴图；`MeshBuilder.CreateLineSystem` 等线条网格没有三角形，不必注册。

## 四、常见错误与排查

| 现象               | 原因与修正                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| 地面没有阴影       | 检查 `ground.receiveShadows = true`、`shadow.addShadowCaster(...)` 与 `sun.position` 是否合理。                |
| 阴影边缘锯齿或漏光 | 启用 `useBlurExponentialShadowMap` 或 PCF 过滤，调大 `blurKernel`，并设置 `sun.autoCalcShadowZBounds = true`。 |
| 金属材质发黑       | 未使用环境贴图却把 `metallic` 设为 1；降低 metallic 或增加直接光/半球光。                                      |
| 点光源几乎看不见   | 强度单位偏小；把 `intensity` 提升到 20~60 并确认 `range` 覆盖目标。                                            |
| 高光区域过曝       | 开启 ACES 色调映射并调低 `exposure`。                                                                          |

## 五、练习提示

1. 在 `example/app.js` 中对比金色圆环、青色球体与哑光底座的高光差异，并观察环绕点光源造成的双色补光。
2. 在 starter 中完成：ACES 色调映射、三盏光源、阴影生成器、三种 PBR 材质与阴影投射注册。
3. 进阶尝试：把 `shadow.useBlurExponentialShadowMap` 改为 `usePercentageCloserFiltering`，对比阴影边缘锐度与性能。
4. 注意 `ShadowGenerator` 的贴图尺寸：1024 适合实时预览，2048 更细腻但开销更大。
