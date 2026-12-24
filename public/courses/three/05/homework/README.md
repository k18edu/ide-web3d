# 作业 05：程序化纹理与菲涅尔能量球

## 任务描述

不使用任何外部图片，用 Canvas 2D 绘制棋盘格与渐变两张纹理，再编写一对自定义 vertex / fragment shader，做出带波浪位移与菲涅尔边缘辉光的能量球。

## 具体要求

1. 创建 `Scene`、`PerspectiveCamera`、`WebGLRenderer`、`OrbitControls`（阻尼），添加环境光与方向光。
2. 编写 `createCheckerTexture()`：用 `document.createElement('canvas')` 绘制 `10 × 10` 棋盘格，转为 `THREE.CanvasTexture`，设置 `colorSpace = THREE.SRGBColorSpace`、`wrapS = wrapT = THREE.RepeatWrapping`、`repeat.set(2, 2)`，贴到旋转的 `TorusGeometry(1.05, 0.34, 32, 80)` 上。
3. 编写 `createGradientTexture()`：用 `createLinearGradient` 绘制渐变，转为 `CanvasTexture` 并设 `SRGBColorSpace`，作为 shader 的 `uMap` uniform。
4. 创建 `ShaderMaterial`，`uniforms` 至少包含 `uTime`、`uColorA`、`uColorB`、`uMap`、`uFresnelPower`；顶点着色器沿法线做正弦波位移，并把 `vNormalView`、`vViewDir`、`vUv` 通过 `varying` 传给片元着色器。
5. 片元着色器实现：菲涅尔项 `pow(1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0), uFresnelPower)`，叠加 `sin(vUv.y * 16.0 - uTime * 2.5)` 颜色波动与 `texture2D(uMap, vUv)` 纹理混合，结尾加入 `#include <colorspace_fragment>`。
6. 动画循环使用 `new THREE.Timer()` + `timer.update()` + `Math.min(timer.getDelta(), 0.05)`，每帧更新 `shaderMaterial.uniforms.uTime.value`；按 `Space` 在 `uFresnelPower = 1.6` 与 `4.0` 间切换（锐利/柔和边缘）。
7. 监听 `resize`，同步相机宽高比与渲染器尺寸，控制台无 GLSL 编译错误。

## 评分要点（共 100 分）

| 项目                 | 分值 | 说明                                                                   |
| -------------------- | ---- | ---------------------------------------------------------------------- |
| 基础渲染与交互       | 15   | Scene/Camera/Renderer/OrbitControls 完整，resize 正确                  |
| CanvasTexture 棋盘格 | 25   | 2D 绘制 10×10 格子，sRGB、RepeatWrapping、repeat 设置正确并贴到环面    |
| 渐变纹理与 uniforms  | 15   | 渐变 CanvasTexture 作为 uMap，uTime/uColorA/uColorB/uFresnelPower 齐全 |
| 顶点与片元着色器     | 30   | 法线波浪位移、varying 传递、菲涅尔 + 颜色波动 + 纹理混合，编译无报错   |
| 动画与色彩管理       | 15   | Timer 更新 uTime，Space 切换菲涅尔强度，包含 colorspace_fragment       |

## 提示

- 不要重复声明 `position`、`normal`、`uv`、`modelViewMatrix` 等 Three.js 内置变量。
- `varying` 在顶点与片元着色器中的名称、类型必须完全一致。
- 球体的分段数越高（如 `SphereGeometry(1.25, 96, 64)`），顶点波浪越平滑。
- 若颜色偏暗，检查贴图是否设置 `SRGBColorSpace`，以及片元着色器末尾是否包含 `<colorspace_fragment>`。
