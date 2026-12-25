# 作业 01：能量核心展示台

## 任务描述

基于本课的最小渲染管线，用纯代码搭建一个「能量核心」3D 场景，不使用任何外部模型或贴图。

## 具体要求

1. 创建 `THREE.Scene`，背景设为深蓝色（如 `0x0b1020`）。
2. 创建 `THREE.PerspectiveCamera`，位置约为 `(4, 3, 6)`，并朝向原点。
3. 创建 `THREE.WebGLRenderer`，开启抗锯齿，设置像素比上限为 2 并加入页面。
4. 添加至少两盏光源：环境光 `AmbientLight` + 方向光 `DirectionalLight`。
5. 添加一个 `OctahedronGeometry(1, 0)` 核心网格，材质使用 `MeshStandardMaterial`，带自发光（`emissive`）。
6. 添加一个包裹核心的线框外壳（如 `IcosahedronGeometry(1.55, 1)`，`wireframe: true`），旋转方向与核心相反。
7. 用 `THREE.Timer` 的 `timer.update()` / `timer.getDelta()` 驱动核心自转、外壳反向自转，以及至少一颗小球绕核心公转。
8. 监听 `resize`，同步 `camera.aspect`、`camera.updateProjectionMatrix()` 与 `renderer.setSize()`。

## 评分要点（共 100 分）

| 项目             | 分值 | 说明                                                                   |
| ---------------- | ---- | ---------------------------------------------------------------------- |
| 渲染管线完整     | 20   | Scene / Camera / Renderer 配置正确，画面可见且无滚动条                 |
| 光照与材质       | 20   | 有环境光与方向光，核心材质有立体感与自发光                             |
| 几何体组合       | 20   | 核心八面体 + 线框外壳 + 公转小球均可辨识                               |
| 动画循环         | 25   | 使用 `requestAnimationFrame` 与 `timer.getDelta()`，自转/反转/公转流畅 |
| 自适应与代码规范 | 15   | resize 处理完整，变量命名清晰，无控制台报错                            |

## 提交方式

在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。预览时请在 IDE 中开启「网络资源」以允许从 jsDelivr CDN 加载 Three.js。
