# Babylon.js 05：DynamicTexture 程序化纹理与 PBRMaterial 进阶

## 一、学习目标

- 使用 `BABYLON.DynamicTexture` 的 Canvas 2D 上下文绘制棋盘格、斜条纹与文字标签纹理。
- 理解 `albedoTexture`、`albedoColor`、`metallic`、`roughness`、`environmentIntensity` 在 PBR 中的作用。
- 用纯代码生成 6 面立方体数据构造程序化环境贴图 `RawCubeTexture`，配合 `scene.environmentTexture` 提供 IBL 环境光照。
- 对比不同金属度/粗糙度下的同一张纹理表现，并掌握纹理与材质的清理方式。

## 二、核心 API 讲解

### 1. DynamicTexture：把 canvas 变成 GPU 纹理

```js
const size = 512;
const tex = new BABYLON.DynamicTexture("checker", { width: size, height: size }, scene, true);
const ctx = tex.getContext(); // CanvasRenderingContext2D
// ... 用 fillRect / createLinearGradient / fillText 等标准 2D API 绘制 ...
tex.update(); // 将 canvas 像素同步到 GPU，每次改动画布后都要调用
tex.uScale = 2; // UV 重复次数，让棋盘格平铺
tex.vScale = 2;
```

`DynamicTexture` 本质是挂在 `BABYLON` 里的 `<canvas>`，支持任意 2D 绘制命令；也可以调用便捷方法 `tex.drawText("PBR", 100, 100, "bold 60px sans-serif", "#fff", "#123")` 快速写标签。用于 alpha 透明贴图时设置 `tex.hasAlpha = true`；需要平铺时设置 `wrapU`/`wrapV` 为 `Texture.WRAP_ADDRESSMODE`（默认即循环）并调节 `uScale`/`vScale`。

### 2. 三种程序化纹理的绘制思路

- **棋盘格**：双重循环按 `(row + col) % 2` 交替填色，再叠一层半透明网格线。
- **斜条纹**：循环绘制平行四边形并配 `createLinearGradient`，形成有光泽过渡的条纹。
- **文字标签**：先画渐变底与边框，再用 `ctx.font` / `fillText` 写标题和副标题，最后 `tex.update()`。

全部在内存中完成，无需 `.png` / `.jpg` 文件，因此离线与 sandbox iframe 都能直接运行。

### 3. PBRMaterial 关键参数

```js
const mat = new BABYLON.PBRMaterial("metal", scene);
mat.albedoTexture = checkerTex; // 基础色贴图（漫反射/金属 F0 颜色来源）
mat.albedoColor = new BABYLON.Color3(1, 1, 1); // 与贴图相乘的色调，默认白色
mat.metallic = 0.95; // 0 = 非金属（塑料/陶瓷），1 = 金属
mat.roughness = 0.12; // 0 = 镜面锐利反射，1 = 完全粗糙漫反射
mat.environmentIntensity = 1.1; // 环境 IBL 强度倍率
mat.emissiveColor = new BABYLON.Color3(0, 0, 0);
```

金属度越高，漫反射越弱、环境镜面反射越强；粗糙度越高，反射越模糊。真实项目常用 `metallicTexture` 的 B 通道存金属度、G 通道存粗糙度，本课先用标量参数建立直觉。与 `StandardMaterial` 不同，PBR 的 `PointLight.intensity` 通常需要更大数值（如 30~50）才能获得明亮高光。

### 4. 程序化环境光照（IBL）

PBR 的镜面反射需要「周围环境」可供反射。实际项目一般加载预过滤的 `.env` 文件：

```js
scene.environmentTexture = BABYLON.CubeTexture.CreateFromPrefilteredData("env.env", scene);
```

但课程不允许外部资源，所以用 `RawCubeTexture` 直接提供 6 个面的 RGBA 像素数组（代码生成天空渐变与柔光箱亮斑）：

```js
const faces = []; // 6 个 Uint8Array(size * size * 4)，顺序对应立方体 6 个面
const env = new BABYLON.RawCubeTexture(
  scene,
  faces,
  size,
  BABYLON.Engine.TEXTUREFORMAT_RGBA,
  BABYLON.Engine.TEXTURETYPE_UNSIGNED_BYTE,
  true,
  false,
  BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
); // mipmaps / invertY / 采样
scene.environmentTexture = env;
scene.environmentIntensity = 1.0; // 全局环境光强度，也可逐材质覆盖
```

切换 `scene.environmentIntensity` 在 0 与 1.2 之间，就能直观看到金属球从「发黑」变为「映出柔光箱」。

### 5. 灯光与渲染循环

```js
const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(6, 10, 6);
dir.intensity = 2.2;
const key = new BABYLON.PointLight("key", new BABYLON.Vector3(3, 4, -3), scene);
key.intensity = 40;
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
```

环境贴图提供整体反射与漫反射 irradiance，方向光/点光提供清晰高光与方向性阴影感，两者配合才有完整的 PBR 观感。

## 三、关键代码片段：同一纹理，三种材质

```js
const specs = [
  { metallic: 0.95, roughness: 0.12, x: -2.7 }, // 镜面金属
  { metallic: 0.75, roughness: 0.42, x: 0 }, // 拉丝金属
  { metallic: 0.0, roughness: 0.85, x: 2.7 }, // 哑光陶瓷
];
specs.forEach((s) => {
  const sphere = BABYLON.MeshBuilder.CreateSphere("s", { diameter: 1.65, segments: 48 }, scene);
  sphere.position.set(s.x, 0.1, 0);
  const mat = new BABYLON.PBRMaterial("m", scene);
  mat.albedoTexture = checkerTex; // 三球共享同一张程序化纹理
  mat.metallic = s.metallic;
  mat.roughness = s.roughness;
  sphere.material = mat;
});
```

## 四、常见错误与排查

| 现象                     | 原因与修正                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------- |
| 画完 canvas 但材质是纯色 | 忘记 `tex.update()`；每次修改 `getContext()` 后都必须同步到 GPU。                                     |
| 金属材质发黑没有反射     | 未设置 `scene.environmentTexture`，且缺少足够强度的点光/方向光。                                      |
| 纹理过于密集或拉伸       | 调整 `uScale` / `vScale` 与绘制网格尺寸，使 UV 比例协调。                                             |
| 文字上下颠倒             | canvas 的 Y 轴方向与 UV 相反，可尝试 `tex.update(false)` 或翻转绘制坐标。                             |
| PBR 高光几乎看不见       | `PointLight.intensity` 沿用了 StandardMaterial 的小数值；提高到 20~60 试一试。                        |
| 环境贴图没有生效         | `RawCubeTexture` 需 6 个面且有正确字节长度 `size * size * 4`；确认已赋给 `scene.environmentTexture`。 |

## 五、练习提示

1. 运行 `example/app.js`，对比三个共享棋盘纹理的球体，并点击「切换环境光」观察 IBL 对金属的影响。
2. 在 starter 中补全：棋盘绘制、条纹绘制、标签文字、PBR 材质的 `albedoTexture` / `metallic` / `roughness`，以及环境贴图与动画。
3. 进阶尝试：给 `labelTex` 加 `hasAlpha = true` 做透明圆角标识；或用 `metallicTexture` / `bumpTexture` 也用 DynamicTexture 生成，实现更丰富的表面细节。
4. 完成清理：在 `beforeunload` 中调用 `scene.dispose()` 与 `engine.dispose()`，`DynamicTexture` 会随场景一并释放。
