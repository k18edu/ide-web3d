# Three.js 06：Raycaster 射线拾取与 3D 交互

## 一、学习目标

- 理解屏幕坐标 → 归一化设备坐标（NDC）→ 3D 射线的转换过程。
- 使用 `THREE.Raycaster.setFromCamera()` 与 `intersectObjects()` 实现鼠标悬停高亮与点击选中。
- 借助 `THREE.Plane` 与 `ray.intersectPlane()` 把 2D 拖拽映射到水平面，实现物体拖放。
- 正确处理拖拽物体与 `OrbitControls` 的冲突（捕获阶段监听 + 临时禁用控制器）。
- 用 `THREE.Timer` 驱动待机呼吸/自转、悬停缩放平滑插值与拖拽反馈。

## 二、核心 API 讲解

### 1. 屏幕坐标转 NDC

鼠标事件的 `clientX / clientY` 是相对视口的像素坐标，Raycaster 需要 `[-1, 1]` 范围的 NDC（Y 轴向上故取负）：

```js
const pointer = new THREE.Vector2();
const rect = renderer.domElement.getBoundingClientRect();
pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
```

用 `getBoundingClientRect()` 而非 `window.innerWidth`，可保证在 IDE 预览 iframe 中坐标也准确。

### 2. Raycaster 射线检测

```js
const raycaster = new THREE.Raycaster();
raycaster.setFromCamera(pointer, camera);
const hits = raycaster.intersectObjects(pickables, false);
const first = hits[0]; // 距离相机最近的命中：first.object / first.point / first.distance
```

第二参数 `recursive` 为 `true` 时连子节点一起检测；结果按距离排序，`hits[0]` 即最近的物体。

### 3. 悬停高亮与选中态

命中后修改 `emissive` 与 `scale` 即可反馈；在动画循环里做指数插值让过渡自然：

```js
const alpha = 1 - Math.exp(-10 * dt); // 帧率无关的平滑系数
for (const item of pickables) {
  const target = item === hovered ? 1.22 : 1.0;
  item.scale.setScalar(THREE.MathUtils.lerp(item.scale.x, target, alpha));
  item.material.emissiveIntensity = THREE.MathUtils.lerp(
    item.material.emissiveIntensity,
    item === hovered ? 0.85 : 0.12,
    alpha,
  );
}
```

每个可拾取物体应拥有**独立材质实例**，否则高亮一个会连带影响所有共享该材质的物体。

### 4. 拖拽：把射线与水平面求交

```js
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // y = 0
const hitPoint = new THREE.Vector3();
raycaster.setFromCamera(pointer, camera);
if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
  object.position.x = THREE.MathUtils.clamp(hitPoint.x + dragOffset.x, -5, 5);
  object.position.z = THREE.MathUtils.clamp(hitPoint.z + dragOffset.z, -5, 5);
}
```

`dragOffset = object.position.clone().sub(hitPoint)` 在按下瞬间计算，避免物体「跳」到鼠标正下方；相机几乎与平面平行时 `intersectPlane` 返回 `null`，务必判空。

### 5. 与 OrbitControls 协同

OrbitControls 默认监听 canvas 的 `pointerdown`。命中物体后才禁用控制器可能已经晚了一步，用**捕获阶段**监听先于控制器执行：

```js
renderer.domElement.addEventListener("pointerdown", onPointerDown, { capture: true });
```

命中物体时设 `controls.enabled = false` 并 `setPointerCapture()`；未命中时保持 `controls.enabled = true` 即可旋转视角；`pointerup` 时位移小于 5 像素则判定为点击并换色或选中。

## 三、关键代码片段：完整的悬停与拖拽流程

```js
function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}
function onPointerMove(event) {
  updatePointer(event);
  if (dragging) {
    if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
      dragging.position.x = hitPoint.x + dragOffset.x;
      dragging.position.z = hitPoint.z + dragOffset.z;
    }
  } else {
    hovered = raycaster.intersectObjects(pickables, false)[0]?.object ?? null;
    renderer.domElement.style.cursor = hovered ? "pointer" : "grab";
  }
}
```

## 四、常见错误与排查

| 现象                       | 原因与修正                                                               |
| -------------------------- | ------------------------------------------------------------------------ |
| 点击位置与命中物体偏差     | 未用 `getBoundingClientRect()`，或忘记把 Y 轴取负转成 NDC。              |
| 拖动物体时相机也在转       | 未在 `pointerdown` 捕获阶段及时设 `controls.enabled = false`。           |
| 高亮一个物体时全部一起变色 | 多个 Mesh 共享了同一个材质实例；应为每个 Mesh 单独创建材质。             |
| 拖动物体瞬间跳到鼠标下     | 未记录 `dragOffset`，或求交平面高度与物体实际高度不一致。                |
| 鼠标移出 canvas 后拖拽卡住 | 未调用 `setPointerCapture` 或未在 `pointerup/pointercancel` 中复位状态。 |
| 射线检测不到子网格         | `intersectObjects` 第二参数需要 `true`，或直接把子网格放入检测数组。     |

## 五、练习提示

1. 运行 `example/app.js`：悬停方块会放大并发光，单击切换颜色，按住拖拽可沿地面移动，空白处拖拽仍可旋转相机。
2. 在 starter 中补全：NDC 转换、`setFromCamera` 悬停检测、点击换色、`Plane` 求交拖拽，以及 `Timer` 驱动的平滑缩放。
3. 进阶尝试：按 `R` 键复位，或给选中物体加高亮光环；记住交互三步骤：更新 pointer → `raycaster.setFromCamera(pointer, camera)` → 读取 `intersectObjects()` 或 `ray.intersectPlane()`。
