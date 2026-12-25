# WebGPU 01：初始化与第一个三角形

## 一、学习目标

- 理解 WebGPU 的核心对象层级：`Adapter → Device → CanvasContext → Pipeline → CommandEncoder`。
- 完成 `navigator.gpu.requestAdapter()` 与 `adapter.requestDevice()`，并正确配置 canvas 上下文。
- 编写第一段 WGSL：用 `@vertex` 生成覆盖全屏的三角形，用 `@fragment` 输出颜色。
- 掌握 `createRenderPipeline`、`beginRenderPass`、`draw(3)` 与 `device.queue.submit()` 的调用顺序。
- 处理设备丢失、未捕获错误与窗口 DPR 自适应。

## 二、核心 API 讲解

### 1. 获取适配器与设备

```js
if (!navigator.gpu) throw new Error("当前浏览器不支持 WebGPU");
const adapter = await navigator.gpu.requestAdapter();
if (!adapter) throw new Error("未找到可用的 GPU 适配器");
const device = await adapter.requestDevice();
device.lost.then((info) => console.error("设备丢失：", info.message));
device.addEventListener("uncapturederror", (event) => console.error(event.error));
```

- `requestAdapter()` 由浏览器挑选物理 GPU（独立显卡 / 集成显卡），返回 `null` 表示没有可用适配器或被策略禁用。
- `requestDevice()` 是异步操作，拿到 `GPUDevice` 后才能创建缓冲、纹理与管线。
- WebGPU 要求**安全上下文**（HTTPS 或 `localhost`），且需 Chrome / Edge 113+ 等支持 WebGPU 的浏览器；在 IDE 中预览本课无需开启「网络资源」。

### 2. 配置 Canvas 上下文

```js
const context = canvas.getContext("webgpu");
const format = navigator.gpu.getPreferredCanvasFormat();
context.configure({ device, format, alphaMode: "opaque" });
```

`getPreferredCanvasFormat()` 通常返回 `bgra8unorm` 或 `rgba8unorm`，使用系统偏好格式可避免额外色彩转换。`configure()` 把设备与画布绑定；每帧通过 `context.getCurrentTexture()` 获取可绘制的当前帧纹理。

### 3. WGSL：全屏三角形与片元输出

```wgsl
@vertex
fn vs(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f( 3.0, -1.0),
    vec2f(-1.0,  3.0)
  );
  return vec4f(pos[idx], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  return vec4f(0.10, 0.62, 0.92, 1.0);
}
```

`@builtin(vertex_index)` 是 WebGPU 自动提供的顶点序号（0、1、2），无需顶点缓冲即可生成一个覆盖裁剪空间 `[-1, 1]` 的大三角形；`@builtin(position)` 在片元阶段表示像素坐标（单位为物理像素）；`@location(0)` 对应渲染管线第 0 个颜色附件。WGSL 的类型写法为 `vec2f`、`vec3f`、`vec4f`、`f32`、`u32`。

### 4. 创建渲染管线

```js
const module = device.createShaderModule({ code: shaderCode });
const pipeline = device.createRenderPipeline({
  layout: "auto",
  vertex: { module, entryPoint: "vs" },
  fragment: { module, entryPoint: "fs", targets: [{ format }] },
  primitive: { topology: "triangle-list" },
});
```

渲染管线把着色器、顶点格式、混合、深度模板与图元拓扑等状态一次性编译为 GPU 可执行的固定对象。`layout: 'auto'` 让 WebGPU 根据着色器中的 `@group/@binding` 自动推导绑定组布局，适合入门；后续课程需要显式布局时会改用 `createPipelineLayout`。

### 5. 录制并提交渲染命令

```js
const encoder = device.createCommandEncoder();
const pass = encoder.beginRenderPass({
  colorAttachments: [
    {
      view: context.getCurrentTexture().createView(),
      clearValue: { r: 0.02, g: 0.04, b: 0.09, a: 1 },
      loadOp: "clear",
      storeOp: "store",
    },
  ],
});
pass.setPipeline(pipeline);
pass.draw(3);
pass.end();
device.queue.submit([encoder.finish()]);
```

WebGPU 不直接「立即绘制」，而是先录制命令缓冲再提交到队列：`loadOp: 'clear'` 表示先用 `clearValue` 清空，`storeOp: 'store'` 表示把结果写回纹理。`draw(3)` 绘制 3 个顶点，正好是一个三角形。

## 三、关键代码片段：DPR 自适应与多配色管线

```js
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
```

管线是不可变对象，切换配色时无需重建管线：可以在同一份 WGSL 中定义多个 `@fragment` 入口（如 `fsA` / `fsB` / `fsC`），分别创建三个管线，按键切换 `pass.setPipeline(pipelines[mode])` 即可，切换开销极低。

## 四、常见错误与排查

| 现象                                        | 原因与修正                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `navigator.gpu` 为 `undefined`              | 非 HTTPS/localhost、浏览器版本过低或未启用 WebGPU；换 Chrome/Edge 113+ 打开。             |
| `requestAdapter()` 返回 `null`              | 无可用 GPU、驱动被禁用或系统省电策略限制；检查 `chrome://gpu` 状态。                      |
| 画布全黑、控制台报 `getCurrentTexture` 错误 | 忘记调用 `context.configure()`，或 `device` 与 context 不匹配。                           |
| WGSL 编译报错 `unknown type vec4`           | WebGPU 使用 `vec4f`/`vec3f` 等简写，或完整写法 `vec4<f32>`；不支持 WebGL 的 `vec4` 简写。 |
| 管线创建报颜色格式不匹配                    | `targets[0].format` 必须等于 `navigator.gpu.getPreferredCanvasFormat()`。                 |
| 画面只显示清屏色                            | 未调用 `pass.setPipeline()` 或 `pass.draw(3)`，或忘记 `device.queue.submit()`。           |
| 高 DPI 屏模糊、拉伸                         | 未按 `devicePixelRatio` 更新 `canvas.width/height` 与 viewport。                          |
| 长时间运行后报 `Device lost`                | 监听 `device.lost` 并在回调中重建设备与资源，避免静默黑屏。                               |

## 五、练习提示

1. 运行 `example/app.js`：观察 WebGPU 绘制的全屏渐变色，按 `1` / `2` / `3` 切换青蓝 / 琥珀 / 紫色三套配色管线。
2. 在 starter 中补全 8 处 TODO：获取适配器与设备、配置 canvas、编写 WGSL 顶点与片元着色器、创建三条管线、按键切换、resize 与渲染循环。
3. 进阶尝试：把 `clearValue` 改成随 `performance.now()` 变化的颜色；或在 `@fragment` 中用 `p.x / canvasWidth` 归一化坐标画渐变（下一课将用 Uniform 把分辨率传入 GPU）。
4. 记住 WebGPU 的绘制顺序：适配器/设备 → 配置画布 → WGSL 模块 → 渲染管线 → 编码通道 → `draw()` → `submit()`。
