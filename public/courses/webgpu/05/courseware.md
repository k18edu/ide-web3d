# WebGPU 05：3D 渲染——深度缓冲、相机矩阵与实例化

## 一、学习目标

- 建立索引顶点缓冲（`INDEX` usage + `uint16` 索引）与法线属性，绘制带真实立体感的立方体。
- 在 JS 中手写透视矩阵与 `lookAt` 视图矩阵，按列主序上传给 WGSL 的 `mat4x4f`。
- 创建 `depth24plus` 深度纹理并在渲染通道中启用深度测试，解决 3D 遮挡问题。
- 用 `@builtin(instance_index)` 一次 `drawIndexed(36, 64)` 绘制 64 个立方体，实现三种阵列布局。
- 在片元着色器中用法线做 Lambert 漫反射与高光，支持拖拽环绕相机。

## 二、核心 API 讲解

### 1. 顶点缓冲 + 索引缓冲

```js
// 每个顶点 6 个 float：position(x,y,z) + normal(x,y,z)
const vertexBuffer = device.createBuffer({
  size: vertexData.byteLength,
  usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
});
const indexBuffer = device.createBuffer({
  size: indexData.byteLength,
  usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(indexBuffer, 0, indexData);
```

立方体 6 个面各需 4 个独立顶点（法线不同），共 24 个顶点与 36 个索引。管线声明 `primitive: { topology: 'triangle-list', cullMode: 'back' }` 与 `vertex.buffer` 的 `indexFormat: 'uint16'`，绘制时调用 `pass.drawIndexed(36, instanceCount)`。顶点绕向需为从外侧看的逆时针（CCW），否则会被背面剔除。

### 2. 列主序矩阵与 Uniform 布局

```wgsl
struct Uniforms {
  viewProj: mat4x4f, // 64 字节
  lightDir: vec4f,   // 16 字节
  params: vec4f,     // x=time, y=mode, z=instanceCount
};
@group(0) @binding(0) var<uniform> u: Uniforms;
```

WGSL 矩阵是**列主序**，`Float32Array(24)` 的前 16 个数依次是第 0~3 列。透视矩阵（WebGPU 深度范围 `[0, 1]`）与视图矩阵：

```js
const nf = 1 / (near - far);
const proj = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, far * nf, -1, 0, 0, far * near * nf, 0]);
```

`viewProj = proj * view`，矩阵乘法按列主序实现：`out[c * 4 + r] = Σ a[k * 4 + r] * b[c * 4 + k]`。每帧用 `device.queue.writeBuffer()` 上传 96 字节即可。

### 3. 深度纹理与深度测试

```js
depthTexture?.destroy();
depthTexture = device.createTexture({
  size: [canvas.width, canvas.height],
  format: "depth24plus",
  usage: GPUTextureUsage.RENDER_ATTACHMENT,
});
```

```js
depthStencilAttachment: {
  view: depthTexture.createView(),
  depthClearValue: 1.0,
  depthLoadOp: 'clear',
  depthStoreOp: 'store',
}
```

管线中声明 `depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }`。每个片元会比较自身深度与深度缓冲中的值，更近的像素才会写入，从而正确显示前后遮挡。窗口尺寸变化时深度纹理必须重建，旧纹理调用 `destroy()` 释放显存。

### 4. 实例化与程序化布局

```wgsl
@vertex
fn vs(@location(0) position: vec3f, @location(1) normal: vec3f,
      @builtin(instance_index) ii: u32) -> VSOut {
  let t = u.params.x;
  let mode = i32(u.params.y);
  var offset = vec3f(0.0);
  if (mode == 0) {
    let col = f32(ii % 8u);
    let row = f32(ii / 8u);
    offset = vec3f((col - 3.5) * 1.5, sin(t * 1.5 + col * 0.6 + row * 0.6) * 0.35, (row - 3.5) * 1.5);
  }
  // ... 模式 1 螺旋 / 模式 2 环形
  var out: VSOut;
  out.pos = u.viewProj * vec4f(position * 0.55 + offset, 1.0);
  out.normal = normal;
  return out;
}
```

`@builtin(instance_index)` 为 0~63，WGSL 中整数取模与整除用 `%` 与 `/`（针对 `u32`）。实例化让 64 个立方体只用一次 `drawIndexed(36, 64)` 调用，即使布局在着色器里实时变化也无需更新顶点缓冲。

### 5. 法线光照

```wgsl
@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let n = normalize(in.normal);
  let diff = max(dot(n, normalize(u.lightDir.xyz)), 0.0);
  let col = in.color * (0.22 + 0.78 * diff) + vec3f(0.9, 0.95, 1.0) * pow(diff, 24.0) * 0.25;
  return vec4f(col, 1.0);
}
```

顶点着色器对法线做与顶点相同的旋转，片元阶段归一化后与光线方向点乘得到 Lambert 漫反射；`pow(diff, 24.0)` 近似高光项。环境光系数 `0.22` 保证背光面不会完全漆黑。

## 三、关键代码片段：拖拽环绕相机

```js
let yaw = 0.5,
  pitch = 0.55,
  radius = 12;
canvas.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  yaw += (event.movementX || 0) * 0.006;
  pitch = Math.max(0.15, Math.min(1.4, pitch + (event.movementY || 0) * 0.006));
});
const eye = [
  radius * Math.cos(pitch) * Math.sin(yaw),
  radius * Math.sin(pitch),
  radius * Math.cos(pitch) * Math.cos(yaw),
];
```

用球坐标 `(yaw, pitch, radius)` 描述相机位置，`lookAt(eye, [0, 0, 0], [0, 1, 0])` 生成视图矩阵；限制 `pitch` 范围可避免相机翻过头顶导致画面翻转。

## 四、常见错误与排查

| 现象                              | 原因与修正                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| 立方体内部可见、外表面消失        | 顶点绕向与 `cullMode: 'back'` 不匹配；改为 `cullMode: 'none'` 验证，再修正三角形索引顺序。 |
| 前后物体遮挡错乱                  | 未创建深度纹理或渲染通道漏掉 `depthStencilAttachment`；检查 `depthCompare: 'less'`。       |
| 缩放窗口后报错或黑屏              | 深度纹理尺寸未随 canvas 同步；resize 时 `destroy()` 旧纹理并按新尺寸重建。                 |
| 画面整体偏移或透视错误            | 矩阵写成行主序或矩阵乘法顺序颠倒；确认 `viewProj = proj * view` 且按列主序填充。           |
| 物体全黑                          | 法线未随顶点旋转、或 `lightDir` 未写入 uniform；检查 `u.lightDir.xyz` 与法线归一化。       |
| 只画出一个立方体                  | `drawIndexed(36, 64)` 第二个参数漏写，或 WGSL 未使用 `@builtin(instance_index)`。          |
| 报 `index buffer format mismatch` | 索引数据用 `Uint16Array` 且管线声明 `indexFormat: 'uint16'`，两者必须一致。                |

## 五、练习提示

1. 运行 `example/app.js`：拖拽旋转相机观察 64 个立方体的深度遮挡与法线光照；按 `1` / `2` / `3` 切换波浪网格、螺旋与环形阵列。
2. 在 starter 中补全 8 处 TODO：立方体顶点/索引缓冲与深度纹理、96 字节 Uniform、矩阵工具、WGSL 实例化变换与光照、渲染管线、相机拖拽、每帧矩阵上传与 `drawIndexed(36, 64)`。
3. 进阶尝试：把 `viewProj` 拆成独立的 `view` 与 `proj` 绑定以支持多相机；或增加第二个 render pass 做阴影贴图；也可把 64 个实例改为 1000 个并观察帧率变化。
4. 记住 3D 渲染四要素：索引几何 + 列主序矩阵 + 深度缓冲 + 实例化绘制。
