# 作业 03：交互式轨道展示仪

## 任务描述

把前两课的建模与光照能力，结合 `OrbitControls` 交互和帧率无关动画，做成一个可自由观察的「轨道展示仪」。

## 具体要求

1. 从 `three/addons/controls/OrbitControls.js` 导入 `OrbitControls`，传入 `camera` 与 `renderer.domElement`。
2. 配置控制器：`enableDamping = true`、`dampingFactor = 0.06`、`minDistance = 3`、`maxDistance = 20`、`autoRotate = true`。
3. 场景中心放置一个 `TorusKnotGeometry` 主雕件，配合底座与 `GridHelper` 地面参考线。
4. 添加 3 颗绕中心公转的卫星球，半径、角速度与颜色各不相同，并各自绘制一条轨道圆环。
5. 用 `BufferGeometry` + `Points` 代码生成至少 200 个背景星点（不得使用图片）。
6. 动画循环中用 `Math.min(clock.getDelta(), 0.05)` 限制时间步，用 `MathUtils.lerp` 或指数插值让主雕件做呼吸缩放；每帧调用 `controls.update()`。
7. 键盘交互：`Space` 暂停/恢复物体动画，`R` 切换 `controls.autoRotate`（控制器本身在暂停时仍可拖拽）。
8. 监听 `resize`，同步相机宽高比与渲染器尺寸。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                    |
| ------------------ | ---- | ------------------------------------------------------- |
| OrbitControls 接入 | 25   | 导入路径正确，阻尼/距离/自动旋转配置齐全且每帧 update   |
| 动画循环质量       | 25   | `getDelta()` 限幅、帧率无关、呼吸插值自然、暂停逻辑正确 |
| 场景构成           | 25   | 主雕件 + 3 颗卫星 + 轨道环 + 程序化星点，视觉层次清晰   |
| 交互与自适应       | 15   | 空格与 R 键生效，拖拽缩放不受暂停影响，resize 正确      |
| 代码规范           | 10   | 命名清晰、无控制台报错、无外部资源依赖                  |

## 提示

- 暂停时仍要执行 `controls.update()` 与 `renderer.render()`，否则画面会卡死、无法继续拖拽。
- `importmap` 中 `"three/addons/"` 必须带尾部斜杠。
- 若 planet 的轨道圆环用 `TorusGeometry`，记得 `rotation.x = Math.PI / 2` 使其水平。
