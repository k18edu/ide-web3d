# 作业 03：点击调色实验室

## 任务描述

结合 3D 拾取、`BABYLON.Animation` 属性动画与 Babylon GUI，做一个可点击反馈的彩色球体实验室。

## 具体要求

1. 页面依次引入 `https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js` 与 `https://cdn.jsdelivr.net/npm/babylonjs-gui@9.40.0/babylon.gui.min.js`。
2. 创建 Engine / Scene / ArcRotateCamera / 两盏光源，以及 3 个颜色不同的球体，均匀排成一排（x = -2.6、0、2.6），每个球体在 `metadata` 中保存名称与初始颜色。
3. 创建 `BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI` 全屏 GUI：
   - `TextBlock` 标题与状态文本（显示当前选中的球体名称与点击次数）；
   - `Button.CreateSimpleButton` 按钮「重置颜色」与「自动旋转：开/关」。
4. 使用 `scene.onPointerObservable` 监听 `BABYLON.PointerEventTypes.POINTERPICK`，仅对 3 个球体响应。
5. 点击球体时：
   - 用 `BABYLON.Animation` 对 `scaling` 播放一次弹跳动画（至少 3 个关键帧，使用 `CubicEase` 缓动）；
   - 把球体颜色改为随机色，并更新 GUI 状态文本与点击计数。
6. 「重置颜色」按钮把 3 个球体恢复为 `metadata` 中的初始颜色；「自动旋转：开/关」按钮切换球体的持续自转。
7. 使用 `engine.runRenderLoop(() => scene.render())` 与 `window.addEventListener('resize', () => engine.resize())`。

## 评分要点（共 100 分）

| 项目           | 分值 | 说明                                                   |
| -------------- | ---- | ------------------------------------------------------ |
| 拾取逻辑       | 20   | 使用 POINTERPICK，避免拖拽误触，且只响应目标球体       |
| 属性动画       | 20   | 关键帧 ≥3，属性类型正确，带缓动，播放流畅              |
| GUI 构建       | 25   | 全屏 UI、TextBlock 与两个 Button 均已挂载并可点击      |
| 状态联动       | 20   | 点击计数与名称更新、随机换色、重置颜色、旋转开关均生效 |
| 基础场景与规范 | 15   | 相机/灯光/布局合理，resize 正确，无控制台报错          |

## 提示

- GUI 按钮点击也可能触发场景指针事件，通过 `cubeSet.has(pick.pickedMesh)` 过滤即可避免冲突。
- 动画属性名为 `'scaling'` 时类型应为 `BABYLON.Animation.ANIMATIONTYPE_VECTOR3`。
- 想让按钮切换文字，可直接修改 `button.textBlock.text`。
