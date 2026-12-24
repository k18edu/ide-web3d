# 作业 01：旋转几何陈列台

## 任务描述

用 Babylon.js 的 Engine、Scene、ArcRotateCamera 与 MeshBuilder，搭建一个可用鼠标自由观察的「旋转几何陈列台」。

## 具体要求

1. 通过 `https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js` 加载引擎，取得 `canvas#renderCanvas` 并创建 `BABYLON.Engine` 与 `BABYLON.Scene`。
2. 设置 `scene.clearColor` 为深色（使用 `BABYLON.Color4`，分量 0~1）。
3. 创建 `ArcRotateCamera`，调用 `attachControl(canvas, true)`，设置 `lowerRadiusLimit` 与 `upperRadiusLimit`。
4. 添加 `HemisphericLight` 与 `DirectionalLight`。
5. 创建地面 `CreateGround` 与圆柱底座 `CreateCylinder`。
6. 创建一个 `TransformNode` 作为旋转枢轴，将 3 个基础网格（立方体、球体、圆环）均匀摆放在枢轴周围（半径 2.2）并设为枢轴的子对象。
7. 为每个网格创建不同颜色的 `StandardMaterial`，至少设置 `diffuseColor` 与 `emissiveColor`。
8. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 驱动枢轴旋转与中心球上下浮动。
9. 使用 `engine.runRenderLoop(() => scene.render())` 与 `window.addEventListener('resize', () => engine.resize())`。

## 评分要点（共 100 分）

| 项目         | 分值 | 说明                                                   |
| ------------ | ---- | ------------------------------------------------------ |
| 引擎与相机   | 25   | Engine/Scene 正确，ArcRotateCamera 可拖拽缩放且有限制  |
| 灯光与材质   | 20   | 两盏光源配置合理，3 个网格颜色分明且有自发光           |
| 几何体与层级 | 25   | 地面、底座、3 个基础网格齐全，均挂到 TransformNode     |
| 动画与循环   | 20   | 使用 getDeltaTime 帧率无关更新，runRenderLoop 正常渲染 |
| 自适应与规范 | 10   | resize 处理正确，无控制台报错                          |

## 提示

- `Color3` / `Color4` 的取值范围是 0~1，不要写 0~255。
- `mesh.parent = pivot` 后，子网格的 `position` 就是相对枢轴的局部坐标。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr CDN 按需加载 9.40.0 引擎。
