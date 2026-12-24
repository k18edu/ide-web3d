# 作业 06：可拾取的积木工坊

## 任务描述

在地面上摆放 6 个可交互的几何体积木，用 `THREE.Raycaster` 完成悬停高亮、单击换色与地面拖拽，并用 `THREE.Timer` 驱动待机动画与平滑缩放，同时保留 `OrbitControls` 的视角旋转能力。

## 具体要求

1. 创建 `Scene`、`PerspectiveCamera`、`WebGLRenderer`（抗锯齿、像素比上限 2）、`OrbitControls`（阻尼）与光照/地面；开启 `renderer.shadowMap.enabled` 并让物体投影、地面接收阴影。
2. 用 `BoxGeometry` 或 `DodecahedronGeometry` 生成 `2 × 3 = 6` 个积木，**每个积木使用独立的 `MeshStandardMaterial`**，记录 `userData.label`、`homeX`、`homeZ`、`colorIndex`。
3. 编写 `updatePointer(event)`：用 `renderer.domElement.getBoundingClientRect()` 把鼠标坐标转成 NDC，再调用 `raycaster.setFromCamera(pointer, camera)`。
4. 悬停：`pointermove` 时用 `raycaster.intersectObjects(pickables, false)` 命中最近物体，设置 `hovered` 与鼠标 `cursor`；在动画循环中通过 `1 - Math.exp(-10 * dt)` 指数插值平滑放大到 1.22 倍并提高 `emissiveIntensity`。
5. 拖拽：`pointerdown` 用**捕获阶段**监听，命中物体时设 `controls.enabled = false`、`setPointerCapture()`，并计算 `dragOffset = object.position - hitPoint`；`pointermove` 用 `raycaster.ray.intersectPlane(dragPlane, hitPoint)` 求交并限制在 `[-5, 5]` 内更新 X/Z。
6. 点击与释放：`pointerup` 若移动距离小于 5 像素则视为点击，切换 `selected` 与材质颜色；随后复位 `dragging = null`、`controls.enabled = true`；处理 `pointercancel`。
7. 动画循环每帧更新 `renderer.render()` 与 `controls.update()`；按 `R` 键把所有积木复位到初始位置；监听 `resize` 同步相机与渲染器。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                                 |
| ------------------ | ---- | -------------------------------------------------------------------- |
| 场景与独立材质     | 15   | 渲染管线、阴影、6 个积木各自拥有材质与 userData                      |
| NDC 与射线拾取     | 25   | getBoundingClientRect + Y 取负、setFromCamera、intersectObjects 正确 |
| 悬停高亮与平滑动画 | 20   | Timer 驱动指数插值，hovered 缩放与自发光自然                         |
| 拖拽与控制器协同   | 25   | Plane 求交、dragOffset 防跳变、捕获阶段禁用/恢复 OrbitControls       |
| 点击换色与健壮性   | 15   | 点击/拖拽区分、pointercancel、R 复位、resize 与无控制台报错          |

## 提示

- 若多个积木共用同一材质，高亮或换色会「串色」，务必为每个积木单独 `new THREE.MeshStandardMaterial(...)`。
- `dragPlane` 为 `new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)` 表示 `y = 0` 平面；只更新积木的 X/Z，Y 留给呼吸动画。
- 捕获阶段监听写法：`canvas.addEventListener('pointerdown', onPointerDown, { capture: true })`，否则相机可能先一步开始旋转。
- `ray.intersectPlane()` 在射线与平面平行时返回 `null`，使用前要判空。
