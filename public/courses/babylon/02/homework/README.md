# 作业 02：PBR 材质对比展台

## 任务描述

搭建一个三件雕塑并排陈列的展台，用 `PBRMaterial` 直观对比「金属 / 半金属 / 哑光」三种质感，并配置柔和的实时投影。

## 具体要求

1. 开启 `scene.imageProcessingConfiguration` 的 ACES 色调映射，`exposure` 设为 1.1~1.3。
2. 灯光：
   - `HemisphericLight` 补光；
   - `DirectionalLight` 主光，设置 `position` 与 `autoCalcShadowZBounds = true`；
   - 一盏彩色 `PointLight` 作为侧补光（强度需达到 20~50）。
3. 创建 `ShadowGenerator(1024, sun)`，启用 `useBlurExponentialShadowMap`，`blurKernel = 24`，`darkness = 0.35`。
4. 地面与展台底座接收阴影（`receiveShadows = true`），三件雕塑通过 `addShadowCaster` 注册投影。
5. 用 `PBRMaterial` 创建三种材质：
   - 金色金属：`metallic ≈ 0.7`、`roughness ≈ 0.2`；
   - 青色半金属：`metallic ≈ 0.4`、`roughness ≈ 0.3`；
   - 哑光珊瑚色：`metallic ≈ 0.05`、`roughness ≈ 0.85`。
6. 三件雕塑分别使用 `CreateTorusKnot`、`CreateSphere`、`CreateBox`，一字排开在底座上方。
7. 添加一颗绕展台公转的自发光小球，同时挂一盏跟随它的 `PointLight`，并注册为阴影投射体。
8. 动画中让环面纽结缓慢自转，小球沿圆形轨迹飞行；处理 `resize`。

## 评分要点（共 100 分）

| 项目           | 分值 | 说明                                                  |
| -------------- | ---- | ----------------------------------------------------- |
| 阴影系统       | 25   | ShadowGenerator、投射体、接收面齐全，阴影柔和且不漏光 |
| PBR 参数       | 25   | 三种材质的 metallic/roughness 差异明显，颜色正确      |
| 灯光与色调映射 | 20   | 三盏光源分工清晰，ACES 已启用，无死白或发黑           |
| 场景与动画     | 20   | 几何体与公转小球布局合理，动画帧率无关                |
| 代码规范       | 10   | resize 正确，无控制台报错，无外部资源                 |

## 提示

- 本课不加载 `.env` 环境贴图，因此 `metallic` 不建议设为 1，否则金属会因缺少环境反射而偏暗。
- `PointLight` 使用物理单位，强度 1 几乎看不见，试试 25~45。
- `addShadowCaster` 对地面以外的实体网格调用即可，地面只需 `receiveShadows = true`。
