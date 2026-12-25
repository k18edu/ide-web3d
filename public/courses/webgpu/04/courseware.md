# WebGPU 04：Compute Shader 粒子模拟

## 一、学习目标

- 理解 Compute Pipeline 与 Render Pipeline 的区别，掌握 `@compute @workgroup_size(64)` 与 `dispatchWorkgroups()`。
- 用 Storage Buffer 在 GPU 上保存 4096 个粒子，并在计算着色器中并行更新位置与速度。
- 理解 `storage`（读写）与 `read-only-storage`（只读）绑定布局的差异，为计算与渲染阶段分别创建 BindGroup。
- 在顶点着色器中用 `@builtin(instance_index)` 读取粒子数据，以实例化方式绘制粒子四边形。
- 配置加法混合（Additive Blending）实现发光叠加效果，支持涡旋 / 引力 / 斥力三种力场。

## 二、核心 API 讲解

### 1. Storage Buffer：GPU 可读写的粒子数组

```wgsl
struct Particle {
  pos: vec2f,
  vel: vec2f,
};
@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
```

```js
const particleData = new Float32Array(count * 4); // 每个粒子 4 个 float = 16 字节
// 依次写入 pos.x, pos.y, vel.x, vel.y
const particleBuffer = device.createBuffer({
  size: particleData.byteLength,
  usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(particleBuffer, 0, particleData);
```

`Particle` 包含两个 `vec2f`，按 8 字节对齐、总大小 16 字节，与 JS 中步长 4 个 float 完全对应。`var<storage, read_write>` 允许计算着色器读改写；在顶点着色器阶段 WebGPU 只允许 `read-only-storage`。

### 2. Compute Shader 与 Workgroup

```wgsl
@compute @workgroup_size(64)
fn cs(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= u32(u.extra.x)) { return; } // 防止越界
  var p = particles[i];
  p.vel = (p.vel + force * u.data.x) * 0.985;
  p.pos += p.vel * u.data.x;
  particles[i] = p;
}
```

```js
const computePass = encoder.beginComputePass();
computePass.setPipeline(computePipeline);
computePass.setBindGroup(0, computeBindGroup);
computePass.dispatchWorkgroups(Math.ceil(count / 64));
computePass.end();
```

`@workgroup_size(64)` 表示每个工作组分 64 个线程，`@builtin(global_invocation_id).x` 是该线程在整个调度中的全局编号。`4096` 个粒子需要 `4096 / 64 = 64` 个工作组。因为总数不一定是 64 的整数倍，着色器开头必须做越界检查。

### 3. 两套 BindGroupLayout

```js
const computeLayout = device.createBindGroupLayout({
  entries: [
    { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
    { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } },
  ],
});
const renderLayout = device.createBindGroupLayout({
  entries: [
    { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
    { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
  ],
});
```

两个 BindGroup 可以指向同一块 `particleBuffer` 与 `uniformBuffer`，只是绑定布局不同：计算阶段以 `storage` 读写，渲染阶段以 `read-only-storage` 只读。这样 GPU 不需要复制数据，计算完即可直接渲染。

### 4. 实例化绘制粒子四边形

```wgsl
@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VSOut {
  var quad = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let p = particles[ii]; // 每个实例读取自己的粒子
  let corner = quad[vi] * 0.012;
  // ...
}
```

```js
pass.draw(6, count); // 每个实例 6 个顶点，共 count 个实例
```

`@builtin(instance_index)` 在 `0 .. count-1` 之间变化，配合 `@builtin(vertex_index)`（0..5）即可用一次绘制调用生成 4096 个小四边形。相比逐个绘制，实例化把 4096 次 draw call 降为 1 次。

### 5. 加法混合与单帧双通道

```js
blend: {
  color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
}
```

粒子重叠时颜色相加，形成发光星云效果。在同一个 `CommandEncoder` 中先录制 `beginComputePass()` 更新粒子，再录制 `beginRenderPass()` 绘制，最后 `submit()` 一次提交，保证渲染读取的是本帧刚计算出的位置。

## 三、关键代码片段：三种力场

```wgsl
if (mode == 0) {
  force = vec2f(-toMouse.y, toMouse.x) / dist * 0.35 + toMouse / dist * 0.15;
} else if (mode == 1) {
  force = toMouse / dist * 0.45;
} else {
  force = -toMouse / dist * 0.45;
}
```

`vec2f(-dy, dx)` 是垂直于 `toMouse` 的切向量，产生绕鼠标旋转的涡旋；乘以 `0.985` 的速度阻尼避免粒子无限加速；`dist = max(length(toMouse), 0.05)` 防止除以 0。

## 四、常见错误与排查

| 现象                                            | 原因与修正                                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| 报 `storage buffer not allowed in vertex stage` | 渲染绑定布局的 binding 0 必须设为 `read-only-storage`，且 visibility 仅含 VERTEX。 |
| 报 `dispatchWorkgroups exceeds limits`          | 分组数 = `ceil(count / workgroup_size)`，不要用粒子总数直接 dispatch。             |
| 粒子全部挤在角落或飞出屏幕                      | 缺少边界反弹或阻尼过小；检查 `p.vel *= 0.985` 与边界钳制逻辑。                     |
| 只有第 0 个粒子被绘制                           | `draw(6, count)` 第二个参数漏写，导致只画 1 个实例。                               |
| 粒子是 1 像素点、几乎看不见                     | 使用了 `topology: 'point-list'`；改用实例化四边形并调大 `size`。                   |
| 越界访问导致设备丢失                            | 计算着色器缺少 `if (i >= u32(u.extra.x)) { return; }` 越界检查。                   |
| 计算完的位置下一帧才显示                        | ComputePass 与 RenderPass 提交顺序颠倒，或分成两次 `submit()`。                    |

## 五、练习提示

1. 运行 `example/app.js`：4096 个粒子在鼠标周围形成涡旋；左右移动鼠标改变中心，按 `1` / `2` / `3` 切换涡旋、引力与斥力。
2. 在 starter 中补全 8 处 TODO：初始化粒子缓冲、Uniform 与两套绑定布局、Compute WGSL、渲染 WGSL、计算与渲染管线、力场交互、单帧双通道提交。
3. 进阶尝试：给粒子增加 `life: f32` 字段实现生命周期与重生；或把 `workgroup_size` 改为 128 并对比 GPU 耗时；也可增加第二个存储缓冲在 CPU 侧定期读取粒子位置做统计。
4. 记住 WebGPU 计算管线四步：准备 Storage Buffer → 创建 ComputePipeline/Layout → `dispatchWorkgroups` → 在同一编码器中接续 RenderPass。
