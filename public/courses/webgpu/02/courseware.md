# WebGPU 02：顶点缓冲、Uniform 与时间动画

## 一、学习目标

- 创建 `GPUBuffer` 并用 `device.queue.writeBuffer()` 上传交错顶点数据。
- 在渲染管线中声明 `vertex.buffers` 的 `arrayStride` 与 `attributes`，把顶点属性映射到 WGSL 的 `@location`。
- 使用 Uniform Buffer 与 BindGroup 向 GPU 传递 `time`、速度、鼠标等逐帧变化的参数。
- 理解 WGSL 中 `struct` 的 16 字节对齐规则，学会用 `vec4f` 打包标量避免踩坑。
- 在顶点着色器中做旋转变换，实现帧率无关的动画与暂停控制。

## 二、核心 API 讲解

### 1. 创建并写入顶点缓冲

```js
// 每个顶点 5 个 float：x, y, r, g, b
const vertices = new Float32Array([
  -0.6, -0.6, 0.98, 0.42, 0.35, 0.6, -0.6, 0.98, 0.78, 0.32, 0.6, 0.6, 0.22, 0.85, 0.95, -0.6, -0.6, 0.98, 0.42, 0.35,
  0.6, 0.6, 0.22, 0.85, 0.95, -0.6, 0.6, 0.55, 0.48, 0.98,
]);
const vertexBuffer = device.createBuffer({
  size: vertices.byteLength,
  usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(vertexBuffer, 0, vertices);
```

`GPUBufferUsage.VERTEX` 允许作为顶点缓冲绑定，`COPY_DST` 允许 CPU 通过 `writeBuffer` 写入数据。大小必须是 4 的倍数（字节）。

### 2. 顶点布局与 WGSL 属性

```js
vertex: {
  module,
  entryPoint: 'vs',
  buffers: [{
    arrayStride: 5 * 4, // 每个顶点 20 字节
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x2' },
      { shaderLocation: 1, offset: 8, format: 'float32x3' },
    ],
  }],
}
```

```wgsl
struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) color: vec3f,
};
@vertex
fn vs(@location(0) position: vec2f, @location(1) color: vec3f) -> VSOut {
  var out: VSOut;
  let a = u.data.x * u.data.y;
  let c = cos(a);
  let s = sin(a);
  let rotated = vec2f(position.x * c - position.y * s, position.x * s + position.y * c);
  out.pos = vec4f(rotated, 0.0, 1.0);
  out.color = color;
  return out;
}
```

顶点着色器返回的结构体中，`@builtin(position)` 是必需的裁剪空间坐标，其余 `@location(0)` 会插值后传给片元着色器同名位置的参数。`arrayStride` 与 `offset` 必须和 WGSL 里的属性类型逐字节对应，否则会出现错位花屏。

### 3. Uniform Buffer、BindGroupLayout 与对齐

```wgsl
struct Uniforms {
  data: vec4f, // x=time(秒), y=speed, z=mouseX, w=mouseY
};
@group(0) @binding(0) var<uniform> u: Uniforms;
```

```js
const uniformData = new Float32Array([0, 1, 0.5, 0.5]); // 16 字节
const uniformBuffer = device.createBuffer({
  size: uniformData.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});
const bindGroupLayout = device.createBindGroupLayout({
  entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }],
});
const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] });
const bindGroup = device.createBindGroup({
  layout: bindGroupLayout,
  entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
});
```

**对齐要点**：WGSL 要求 uniform 结构至少 16 字节对齐，单独的 `f32` 成员会被补齐到 16 字节。最稳妥的做法是把多个标量打包进一个 `vec4f`（固定 16 字节），JS 侧用 `Float32Array(4)` 一一对应，完全避免padding计算错误。

### 4. 每帧更新与绘制

```js
uniformData[0] = paused ? frozenTime : elapsed;
uniformData[1] = speed;
uniformData[2] = mouseX;
uniformData[3] = mouseY;
device.queue.writeBuffer(uniformBuffer, 0, uniformData);

pass.setPipeline(pipeline);
pass.setBindGroup(0, bindGroup);
pass.setVertexBuffer(0, vertexBuffer);
pass.draw(6); // 6 个顶点 = 2 个三角形 = 1 个四边形
```

`setBindGroup(0, ...)` 中的 `0` 对应 WGSL 的 `@group(0)`；`setVertexBuffer(0, ...)` 对应管线 `buffers` 数组的第 0 项。暂停时冻结 `elapsed` 而不是停止渲染循环，画面仍可响应其他显示变化。

## 三、关键代码片段：暂停时保持相位连续

```js
let time = 0;
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  if (!paused) time += dt * speed;
  uniformData[0] = time;
  // ...
}
```

用累计 `time` 而不是 `performance.now() / 1000` 直接作为角度，暂停/恢复时相位才不会突然跳变；`dt` 上限 0.05 秒可避免切回标签页时产生大跳跃。

## 四、常见错误与排查

| 现象                                     | 原因与修正                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 画面颜色错位或图形破碎                   | `arrayStride` / `offset` 与 WGSL `@location` 类型不匹配；逐字节核对 `float32x2` (8B) 与 `float32x3` (12B)。 |
| 报 `Buffer size must be a multiple of 4` | 顶点或 uniform 数据字节数不是 4 的倍数；用 `Float32Array` 自动保证。                                        |
| 报 `Buffer binding size is too small`    | uniform 结构未满足 16 字节对齐；把标量打包进 `vec4f` 并传 16 字节。                                         |
| 忘记 `setBindGroup` 导致图形不动或全黑   | 绑定组必须在 `setPipeline` 之后、绘制之前设置。                                                             |
| 上传数据后画面不变                       | `usage` 缺少 `COPY_DST`，或忘记调用 `device.queue.writeBuffer()`。                                          |
| 暂停后恢复时图形突然跳转                 | 直接用 `performance.now()` 当角度；改为累加 `time`。                                                        |
| 顶点顺序错误导致四边形缺一半             | 两个三角形的 6 个顶点需共享对角线且绕向一致（顺时针/逆时针）。                                              |

## 五、练习提示

1. 运行 `example/app.js`：观察彩色四边形随时间旋转，移动鼠标改变转速，按 `Space` 暂停/继续；HUD 显示当前角度与速度。
2. 在 starter 中补全 8 处 TODO：顶点缓冲、Uniform 缓冲与绑定组、顶点/片元 WGSL、显式管线布局、鼠标/键盘交互、帧率无关时间累计与每帧写入 uniform、绘制调用。
3. 进阶尝试：把 `mouseX` / `mouseY` 用于顶点着色器中的缩放或偏移；或把旋转改成 3D 绕 Y 轴旋转（下一课会引入深度缓冲与矩阵）；也可增加第二种 `primitive.topology` 如 `'line-strip'` 画旋转边框。
4. 记住数据流：JS `Float32Array` → `queue.writeBuffer` → `setVertexBuffer` / `setBindGroup` → `draw(6)`。
