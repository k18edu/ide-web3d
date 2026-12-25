# Three.js 07：后期处理——EffectComposer / RenderPass / UnrealBloomPass 辉光

## 一、学习目标

- 理解后期处理（Post-processing）管线：先把 3D 场景渲染到离屏纹理，再逐通道（Pass）做屏幕空间加工。
- 从 `three/addons/postprocessing/` 正确导入 `EffectComposer`、`RenderPass`、`UnrealBloomPass` 与 `OutputPass`。
- 掌握 `UnrealBloomPass` 的三个核心参数 `strength`、`radius`、`threshold`，以及为什么需要 HDR 自发光材质。
- 用 `THREE.Timer` 驱动动画，每帧以 `composer.render()` 替代 `renderer.render()`。
- 正确处理窗口自适应、色调映射与后期处理链的资源释放。

## 二、核心 API 讲解

### 1. ES Module 导入路径（three@0.188.0）

```js
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
```

这些模块随 three 包一起通过 jsDelivr 分发，无需额外 CDN。页面 importmap 只需保留 `"three"`、`"three/addons/"` 与 `three.core.js` 重映射三项；addons 内部的 `import ... from 'three'` 会解析到同一份引擎实例，避免重复下载。

### 2. 典型后期处理链

```js
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);

composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.1, // strength 辉光强度
  0.45, // radius 模糊扩散半径 [0, 1]
  0.75, // threshold 亮度阈值
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
```

- `EffectComposer` 内部维护读写两张 `WebGLRenderTarget`，按 `addPass()` 顺序依次执行，最后一个 Pass 输出到屏幕。
- `RenderPass(scene, camera)` 负责把 3D 场景画进离屏缓冲，通常必须是第一个 Pass。
- `UnrealBloomPass` 先按 `threshold` 提取高亮像素，再构建多级 mipmap 模糊链并叠加回原画面。
- `OutputPass` 在链路末端统一执行色调映射与 sRGB 色彩空间转换；从 r152 起这是推荐做法，缺失时画面会明显偏暗或色偏。

### 3. 为什么需要 HDR 自发光材质

普通 `MeshStandardMaterial` 的 `emissiveIntensity = 1` 时，亮度经过色调映射后往往不会超过 0.75 的阈值。把 `emissiveIntensity` 设为 `2 ~ 3`（HDR 亮度 > 1），就能只让核心、灯带等指定物体发光，而暗色地面与基座保持清晰：

```js
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.25, 1),
  new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2, // 超过 threshold 才会产生辉光
    roughness: 0.25,
  }),
);
```

调参经验：先固定 `threshold = 0.75`，用 `strength` 控制光晕强弱，用 `radius` 控制扩散范围；若整屏泛白，提高 `threshold` 或降低 `emissiveIntensity`。

### 4. Renderer 与 OutputPass 的配合

```js
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
```

`OutputPass` 会从 renderer 读取 `toneMapping` 与 `toneMappingExposure` 设置；因此色调映射只需在 renderer 上配置一次，不必在 Pass 中重复设置。

### 5. 动画循环与窗口自适应

```js
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  core.rotation.y += 0.45 * dt;
  controls.update();
  composer.render(); // 注意：不是 renderer.render()
}
animate();

window.addEventListener("resize", () => {
  const w = window.innerWidth,
    h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h); // 同步内部 render target 与每个 Pass 的分辨率
});
```

`THREE.Timer` 在 r188 中取代了已弃用的旧版时钟类；`timer.update()` 必须在每帧开头调用一次，随后 `getDelta()` / `getElapsed()` 才能返回正确的时间增量与累计时间。

## 三、关键代码片段：动态开关与参数预设

```js
const presets = [
  { name: "柔和", strength: 0.8, radius: 0.35, threshold: 0.85 },
  { name: "标准", strength: 1.1, radius: 0.45, threshold: 0.75 },
  { name: "强烈", strength: 1.8, radius: 0.75, threshold: 0.45 },
];
function applyPreset(index) {
  const p = presets[index];
  bloomPass.strength = p.strength;
  bloomPass.radius = p.radius;
  bloomPass.threshold = p.threshold;
}
function toggleBloom() {
  bloomPass.enabled = !bloomPass.enabled; // 关闭后 composer 直接跳过该 Pass
}
window.addEventListener("keydown", (event) => {
  if (event.code === "KeyB") toggleBloom();
  if (event.code === "Digit1") applyPreset(0);
  if (event.code === "Digit2") applyPreset(1);
  if (event.code === "Digit3") applyPreset(2);
});
```

`bloomPass.enabled` 可以直接在运行时切换，适合做「前后对比」演示；所有 Pass 都支持该属性。

## 四、常见错误与排查

| 现象                                                  | 原因与修正                                                                                   |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 浏览器报 `Failed to resolve module specifier 'three'` | importmap 缺少 `"three"` 或 `"three/addons/"` 映射，或映射指向了未压缩 core 以外的错误文件。 |
| 加了 bloomPass 却完全不发光                           | `threshold` 过高或材质 `emissiveIntensity <= 1`；把自发光提到 2 以上再试。                   |
| 整个画面糊成一片白光                                  | `strength` 过大或 `threshold` 过低；先降到 `strength = 0.8, threshold = 0.85`。              |
| 画面颜色变暗、对比度异常                              | 链路末尾忘记 `OutputPass()`，或同时在 renderer 与自定义 Pass 里重复做色调映射。              |
| 缩放窗口后辉光边缘错位                                | resize 时只调用了 `renderer.setSize()`，漏掉 `composer.setSize()`。                          |
| 仍用 `renderer.render()`                              | 动画循环必须用 `composer.render()` 才会执行后期处理链。                                      |
| 高 DPI 屏上辉光过于锐利/模糊                          | 未同步 `composer.setPixelRatio(Math.min(devicePixelRatio, 2))`。                             |
| 反复切换预览后显存增长                                | 卸载时调用 `composer.dispose()`、`controls.dispose()` 与 `renderer.dispose()`。              |

## 五、练习提示

1. 运行 `example/app.js`：观察核心与卫星的辉光、暗色基座的无光对比；按 `B` 开关辉光，按 `1/2/3` 切换预设。
2. 在 starter 中补全 8 处 TODO：生成 3 颗发光小球、搭建后期处理链、实现 HUD 与键盘交互、用 `Timer` 驱动动画并调用 `composer.render()`、同步 resize。
3. 进阶尝试：给 `UnrealBloomPass` 之后再追加一个 `ShaderPass` 做暗角或色差，或把 `bloomPass.threshold` 绑定到滑块做实时调参；记住链路顺序是「场景渲染 → 效果 Pass → OutputPass」。
