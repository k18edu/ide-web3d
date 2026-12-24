# Babylon.js 06：Thin Instances 高性能实例化与性能监控

## 一、学习目标

- 理解 Thin Instances 与普通 `InstancedMesh` 的区别：一次 draw call 渲染成百上千个实例，JS 侧不产生上千个对象。
- 用 `thinInstanceSetBuffer` 直接填充 16 浮点列主序矩阵缓冲与 4 浮点颜色缓冲。
- 在 `scene.onBeforeRenderObservable` 中修改矩阵缓冲驱动波浪动画，并调用 `thinInstanceBufferUpdated` 同步 GPU。
- 使用 `scene.getEngine().getFps()` 做性能监控，开启 `thinInstanceEnablePicking` 并通过 `thinInstancePickedIndex` 拾取单个实例。

## 二、核心 API 讲解

### 1. Thin Instances 的基本用法

```js
const cell = BABYLON.MeshBuilder.CreateBox("cell", { size: 0.34 }, scene);
const matrices = new Float32Array(COUNT * 16); // 每个实例 16 个浮点（4x4 矩阵）
BABYLON.Matrix.Translation(x, y, z).copyToArray(matrices, i * 16); // 写入第 i 个实例
cell.thinInstanceSetBuffer("matrix", matrices, 16, false); // false = 允许后续更新
```

源网格 `cell` 自身默认不渲染，只有实例被渲染；如需连同源网格一起显示，调用 `cell.thinInstanceAddSelf()`。与普通实例相比，Thin Instances 没有 `InstancedMesh` 对象开销，适合大量静态/规整排布（矩阵墙、座位、草地），缺点是「整体可见或整体不可见」，无法按单个实例做视锥剔除。

### 2. 矩阵布局与每实例颜色

Babylon 矩阵采用**列主序**：平移分量位于 `m[12], m[13], m[14]`，Y 轴缩放位于 `m[5]`。因此做波浪时可以直接改写数组对应下标，无需每帧构造上千个 `Matrix` 对象：

```js
matrices[i * 16 + 13] = waveY; // 平移 Y
matrices[i * 16 + 5] = scaleY; // 缩放 Y
```

同理可设置每实例颜色（RGBA，0~1），材质会把 `diffuseColor` 与该颜色相乘；第 4 个参数 `staticBuffer` 传 `false` 表示动态缓冲，修改数组后必须通知引擎：

```js
const colors = new Float32Array(COUNT * 4);
colors.set([r, g, b, 1], i * 4);
cell.thinInstanceSetBuffer("color", colors, 4, false);
cell.thinInstanceBufferUpdated("matrix");
cell.thinInstanceBufferUpdated("color");
```

若忘记传 `false`，缓冲会被当作静态数据上传，后续修改不生效（这是最常见的坑）。还可使用 `cell.thinInstanceCount` 动态调整实际绘制的实例数量，前提是先分配了足够大的缓冲。

### 3. 波浪动画与帧率无关更新

```js
let time = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  time += dt;
  for (let i = 0; i < COUNT; i++) {
    const d = Math.hypot(baseX[i], baseZ[i]);
    const wave = Math.sin(d * 0.9 - time * 2.4) * 0.55;
    matrices[i * 16 + 13] = wave;
  }
  cell.thinInstanceBufferUpdated("matrix");
});
```

广播式的径向正弦波叠加一层斜向波，就能得到富有层次的矩阵律动；所有相位都用累计的 `time` 而非固定步长增量，保证不同帧率下波形一致。

### 4. 性能监控：getFps

```js
const engine = scene.getEngine();
// 建议每 0.25~0.5 秒刷新一次 HUD，避免每帧操作 DOM 反而拖慢帧率
hud.textContent =
  "FPS: " +
  engine.getFps().toFixed(0) +
  " | 实例数: " +
  cell.thinInstanceCount +
  " | 场景网格数: " +
  scene.meshes.length +
  " | delta: " +
  engine.getDeltaTime().toFixed(1) +
  " ms";
```

`scene.getEngine().getFps()` 返回引擎滑动平均帧率；`engine.getDeltaTime()` 返回上一帧耗时（毫秒）；`scene.getActiveMeshes().length` 可观察当前通过视锥剔除的网格数量。把实例数从 1600 调到几万，对比 FPS 变化，就能体会实例化与缓冲更新的成本。

### 5. 拾取单个 Thin Instance

```js
cell.isPickable = true;
cell.thinInstanceEnablePicking = true; // 关键：默认关闭，必须显式打开
cell.thinInstanceRefreshBoundingInfo(true); // 让总包围盒覆盖全部实例

scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERPICK) return;
  const pick = pointerInfo.pickInfo;
  if (!pick || !pick.hit || pick.pickedMesh !== cell) return;
  const idx = cell.thinInstancePickedIndex; // 命中的实例下标，-1 表示无效
  if (idx < 0) return;
  console.log("点中第", idx, "个实例");
});
```

`thinInstancePickedIndex` 与 `matrices` / `colors` 中的下标 `i` 一一对应，因此可以直接用 `idx` 修改该实例的位置或颜色。若实例会大范围移动，需周期性调用 `thinInstanceRefreshBoundingInfo()` 更新包围盒，否则拾取的粗筛阶段可能漏判。

## 三、关键代码片段：整块缓冲一次上传

```js
const matrices = new Float32Array(COUNT * 16),
  colors = new Float32Array(COUNT * 4);
for (let i = 0; i < COUNT; i++) {
  BABYLON.Matrix.Translation(x, 0, z).copyToArray(matrices, i * 16);
  colors.set([r, g, b, 1], i * 4);
}
cell.thinInstanceSetBuffer("matrix", matrices, 16, false);
cell.thinInstanceSetBuffer("color", colors, 4, false);
cell.thinInstanceEnablePicking = true;
cell.thinInstanceRefreshBoundingInfo(true);
```

相比循环调用 `thinInstanceAdd()`，一次性构建 `Float32Array` 只上传一次 Vertex Buffer，创建上万个实例也能在毫秒级完成。

## 四、常见错误与排查

| 现象                              | 原因与修正                                                                             |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| 只看到一个方块或完全看不到        | 忘了 `thinInstanceSetBuffer("matrix", ...)`，或矩阵 stride 写错（必须为 16）。         |
| 每帧改数组但画面不动              | `staticBuffer` 用了默认 `true`，或改完未调用 `thinInstanceBufferUpdated("matrix")`。   |
| 点击实例没有反应                  | 未同时设置 `isPickable = true` 与 `thinInstanceEnablePicking = true`，或包围盒未刷新。 |
| `thinInstancePickedIndex` 恒为 -1 | 网格不是 `cell`，或相机拖拽触发了非 `POINTERPICK` 事件；改用 `POINTERPICK` 判断。      |
| 实例颜色不生效                    | color 缓冲 stride 应为 4 且长度 `COUNT * 4`，材质颜色会与每实例颜色相乘。              |
| 实例有正有负缩放导致部分消失      | 混合正负行列式矩阵会破坏背面剔除；拆分到两个网格并设置不同 `sideOrientation`。         |

## 五、练习提示

1. 运行 `example/app.js`：观察 1600 个方块的波浪律动与 FPS 面板，点击任意方块看 `thinInstancePickedIndex` 与高亮反馈。
2. 在 starter 中补全：矩阵/颜色缓冲构建、`thinInstanceSetBuffer`、波浪更新与 `thinInstanceBufferUpdated`、FPS 监控和 `thinInstanceEnablePicking` 拾取。
3. 进阶尝试：用按钮切换 `cell.thinInstanceCount` 在 400 / 1600 / 6400 之间变化，记录 FPS；或把 wave 改成点击处向外扩散的涟漪。
4. 注意性能：HUD 文本每 0.25 秒更新一次即可，每帧操作 DOM 会掩盖 Thin Instances 带来的性能收益。
