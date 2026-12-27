# Web 3D 课程教学指南

本站是 three.js、Babylon.js、GLSL Shader 与 WebGPU 系列课程的在线教学网站，集教程、案例、课件、作业和浏览器内编程 IDE 于一体。学生无需安装本地环境，在课程面板打开课件与作业，把示例或作业起始源码载入工作区后即可直接编写代码并实时查看 3D 渲染结果。

## 课程结构

免费范例清单位于 `public/example/catalog.json`，共 25 课（Three.js 8 课 + Babylon.js 8 课 + GLSL Shader 4 课 + WebGPU 5 课），按 `入门 → 进阶` 递进：

| 编号       | 引擎       | 主题                                            | 级别 |
| ---------- | ---------- | ----------------------------------------------- | ---- |
| three-01   | Three.js   | 场景、相机、渲染器与旋转立方体                  | 入门 |
| three-02   | Three.js   | 光照、材质、阴影与几何体组合                    | 入门 |
| three-03   | Three.js   | OrbitControls 交互与动画循环                    | 入门 |
| three-04   | Three.js   | InstancedMesh 实例化渲染与性能                  | 进阶 |
| three-05   | Three.js   | CanvasTexture 程序化纹理与 ShaderMaterial 入门  | 进阶 |
| three-06   | Three.js   | Raycaster 射线拾取与 3D 交互                    | 进阶 |
| three-07   | Three.js   | EffectComposer / UnrealBloomPass 后期处理辉光   | 进阶 |
| babylon-01 | Babylon.js | Engine、Scene 与 ArcRotateCamera                | 入门 |
| babylon-02 | Babylon.js | 光照、PBR 材质与阴影                            | 入门 |
| babylon-03 | Babylon.js | 拾取交互、动画与 GUI                            | 入门 |
| babylon-04 | Babylon.js | 粒子系统：程序化粒子贴图、火焰与星尘动画        | 进阶 |
| babylon-05 | Babylon.js | PBR 进阶：DynamicTexture 程序化纹理与环境光照   | 进阶 |
| babylon-06 | Babylon.js | Thin Instances 高性能实例化与性能监控           | 进阶 |
| babylon-07 | Babylon.js | GlowLayer / DefaultRenderingPipeline 辉光与景深 | 进阶 |
| three-08   | Three.js   | 曲线路径、关键帧动画与相机跟随                  | 进阶 |
| babylon-08 | Babylon.js | 自定义 ShaderMaterial 与 GLSL：全息能量球       | 进阶 |
| shader-01  | Shader     | WebGL2 与第一个 GLSL 着色器                     | 入门 |
| shader-02  | Shader     | GLSL 距离场（SDF）与抗锯齿                      | 入门 |
| shader-03  | Shader     | 噪声、FBM 分形与域扭曲                          | 进阶 |
| shader-04  | Shader     | Raymarching 光线步进与 3D SDF                   | 进阶 |
| webgpu-01  | WebGPU     | WebGPU 初始化与第一个三角形                     | 入门 |
| webgpu-02  | WebGPU     | 顶点缓冲、Uniform 与时间动画                    | 入门 |
| webgpu-03  | WebGPU     | WGSL 片元着色器与程序化图形                     | 进阶 |
| webgpu-04  | WebGPU     | Compute Shader 粒子模拟                         | 进阶 |
| webgpu-05  | WebGPU     | 3D 渲染：深度缓冲、相机矩阵与实例化             | 进阶 |

每课包含 8 个文本文件，全部为纯文本源码，无二进制模型或贴图：

```text
public/example/<engine>/<nn>/
├── courseware.md                 # 中文课件：学习目标、核心 API、代码片段、常见错误
├── example/
│   ├── index.html                # 可运行案例页面（含 CDN importmap / script）
│   └── app.js                    # 案例完整源码
└── homework/
    ├── README.md                 # 作业要求与评分要点
    ├── starter/                  # 带 TODO 的作业起始代码
    │   ├── index.html
    │   └── app.js
    └── solution/                 # 作业参考答案
        ├── index.html
        └── app.js
```

## 教学流程

1. 打开站点左侧活动栏的「课程」按钮，进入学习路径；可按 `全部 / Three.js / Babylon.js / Shader 着色器 / WebGPU / 进阶` 筛选，或在「案例库」中直接打开任意案例。
2. 选择课程后阅读课件与作业说明，使用底部按钮加载「示例源码」「作业起始代码」或「作业参考答案」到工作区。
3. 在编辑器中修改 `app.js` / `index.html`，预览面板会自动刷新并渲染结果；控制台、问题与元素检查器可辅助排错。
4. 预览检测到工作区引用 three.js 或 Babylon.js 时会自动开启「网络资源」开关，按需从 CDN 加载引擎；也可手动切换。
5. 完成后点击「标记学完」，学习进度保存在当前浏览器的 `localStorage` 中。

## 引擎版本与按需加载

为控制 GitHub Pages 流量（100 GB/月软上限），三个大体积运行时均**不随 dist 发布**，只在需要时从版本锁定的 CDN 加载并由 Service Worker 缓存：

- three.js `0.188.0`：`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`（经 importmap 映射 `three` 与 `three/addons/`，并把 `three.core.js` 重映射到压缩版）；动画统一使用 `THREE.Timer`，避免弃用的 `THREE.Clock`。
- Babylon.js `9.40.0`：`https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js`（按需追加 `babylonjs-gui@9.40.0` / `babylonjs-loaders@9.40.0`）。
- esbuild-wasm `0.28.2`：仅在构建 TypeScript/JSX 工作区时从 jsDelivr（备用 unpkg）加载；纯 HTML + JS 课程示例跳过该编译器，直接内联到预览 iframe。
- GLSL Shader 系列：直接使用浏览器原生 WebGL2 与 `#version 300 es` 着色器，不依赖任何外部引擎或 CDN，可离线运行。
- WebGPU 系列：直接使用浏览器原生 WebGPU 与 WGSL，同样零 CDN 依赖；要求安全上下文（HTTPS 或 `localhost`）与支持 WebGPU 的浏览器（Chrome / Edge 113+），预览 iframe 已声明 `allow="webgpu *"`。

Service Worker 只预缓存应用外壳（约 1.7 MB），课程文件、语言语法包与运行时编译器均按需请求并以 `CacheFirst` 缓存，进一步降低首访 GitHub Pages 流量；`detect3dEngines` 仅分析预览入口及其引用的本地脚本，避免工作区中的无关代码片段触发 CDN 下载。

相关实现：`src/utils/workspacePreview.ts`、`src/components/ide/PreviewPanel.tsx`、`src/workers/project-runtime.worker.ts`、`vite.config.ts`。

## 新增课程

1. 在 `public/example/<engine>/<nn>/` 下按上述结构创建 8 个文本文件；`engine` 支持 `three` / `babylon` / `shader` / `webgpu`，使用当前锁定的 CDN 版本（Shader 与 WebGPU 系列无需 CDN），几何体与纹理全部程序化生成。
2. 在 `public/example/catalog.json` 追加一项，字段为 `id`、`engine`、`title`、`level`、`summary`、`courseware`、`example`、`homework`、`starter`、`solution`。
3. 运行 `npm run lint`、`npm test`、`npm run build` 验证，推送到 `main` 后由 GitHub Actions 自动部署。
