# 作业 02：光影雕塑展台

## 任务描述

用 `Group` 组合多种基础几何体，搭建一座「光之塔」雕塑，并配置真实感光照与实时阴影。

## 具体要求

1. 开启 `renderer.shadowMap.enabled` 并使用 `THREE.PCFSoftShadowMap`。
2. 添加 `HemisphereLight` 作为环境补光，再添加一盏 `DirectionalLight` 作为主光：
   - `castShadow = true`；
   - 调大 `shadow.camera` 的上下左右范围至 ±8；
   - 设置 `shadow.mapSize.set(1024, 1024)` 与 `shadow.bias = -0.0005`。
3. 创建接收阴影的地面 `PlaneGeometry`，旋转 `-Math.PI / 2` 并设 `receiveShadow = true`。
4. 用 `THREE.Group` 组合雕塑：底座 `CylinderGeometry`、塔身 `BoxGeometry`、顶部 `OctahedronGeometry`、环绕的 `TorusGeometry` 光环。
5. 至少使用两种不同 `metalness` / `roughness` 的 `MeshStandardMaterial`，并让顶部核心带 `emissive` 自发光。
6. 用 `traverse()` 为 Group 内所有 Mesh 开启 `castShadow`。
7. 动画：光环绕自身轴旋转，顶部核心上下浮动，另加一盏绕塔公转的彩色 `PointLight`。
8. 处理 `resize` 事件。

## 评分要点（共 100 分）

| 项目         | 分值 | 说明                                                   |
| ------------ | ---- | ------------------------------------------------------ |
| 阴影配置     | 25   | 渲染器、主光、投射物体、接收地面四处设置齐全且阴影可见 |
| 光照层次     | 20   | 半球光 + 平行光 + 公转点光，亮度不过曝也不发黑         |
| 材质表现     | 20   | 合理区分金属/哑光材质，自发光核心有辨识度              |
| 几何体组合   | 20   | 使用 Group 与至少 4 种几何体，层级组织清晰             |
| 动画与自适应 | 15   | 动画流畅，resize 正确，无控制台报错                    |

## 提示

- `DirectionalLight` 的阴影相机默认是 ±5，不扩大会被截断。
- 金属度高的材质缺少环境反射时容易发暗，可把 `metalness` 控制在 0.4~0.7 并提高半球光强度。
- 预览前请在 IDE 打开「网络资源」开关，允许加载 jsDelivr CDN。
