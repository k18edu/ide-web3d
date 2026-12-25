// 1. 设备初始化与画布配置（已给出）
const canvas = document.getElementById('gl');
const statusEl = document.getElementById('status');
if (!navigator.gpu) {
  statusEl.textContent = '当前环境不支持 WebGPU（需 Chrome/Edge 113+ 与 HTTPS/localhost）';
  throw new Error('WebGPU is not available');
}
const adapter = await navigator.gpu.requestAdapter();
if (!adapter) {
  statusEl.textContent = '未找到可用的 GPU 适配器';
  throw new Error('No GPU adapter');
}
const device = await adapter.requestDevice();
device.lost.then((info) => {
  statusEl.textContent = `设备丢失：${info.message}`;
});
const context = canvas.getContext('webgpu');
const format = navigator.gpu.getPreferredCanvasFormat();
context.configure({ device, format, alphaMode: 'opaque' });

// 2. 粒子存储缓冲
const count = 4096;
const particleData = new Float32Array(count * 4);
// TODO 1: 随机初始化 count 个粒子的 pos.x, pos.y, vel.x, vel.y，
//   创建 STORAGE | COPY_DST 的 particleBuffer 并用 queue.writeBuffer 上传
const particleBuffer = null;

// 3. Uniform 与两套绑定布局
const uniformData = new Float32Array([0, 0, 0.5, 0.5, count, 1, 0, 0]);
const uniformBuffer = device.createBuffer({
  size: uniformData.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});
// TODO 2: 创建 computeBindGroupLayout（binding 0: storage / COMPUTE，binding 1: uniform / COMPUTE）
//   与 renderBindGroupLayout（binding 0: read-only-storage / VERTEX，binding 1: uniform / VERTEX|FRAGMENT），
//   再分别创建 computeBindGroup 与 renderBindGroup
const computeBindGroupLayout = null;
const renderBindGroupLayout = null;
const computeBindGroup = null;
const renderBindGroup = null;

// TODO 3: 编写 Compute WGSL：@workgroup_size(64)、越界检查、mode 0/1/2 三种力场、
//   速度阻尼 0.985、位置积分与边界反弹
const computeCode = `
struct Particle { pos: vec2f, vel: vec2f };
struct Uniforms { data: vec4f, extra: vec4f };
@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;
@compute @workgroup_size(64)
fn cs(@builtin(global_invocation_id) gid: vec3u) {
  // ...
}
`;

// TODO 4: 编写 Render WGSL：var<storage, read> particles，
//   vs(@builtin(vertex_index) vi, @builtin(instance_index) ii) 用 6 顶点四边形绘制每个粒子，
//   颜色随速度渐变；fs 输出带 alpha 的颜色
const renderCode = `
struct Particle { pos: vec2f, vel: vec2f };
@group(0) @binding(0) var<storage, read> particles: array<Particle>;
@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  return vec4f(0.0, 0.0, 0.0, 1.0);
}
@fragment
fn fs() -> @location(0) vec4f {
  return vec4f(0.0, 0.0, 0.0, 0.0);
}
`;

// TODO 5: 创建 computePipeline 与 renderPipeline（render 目标启用加法混合）
const computePipeline = null;
const renderPipeline = null;

// 4. 交互与 HUD
const modeNames = ['涡旋', '引力', '斥力'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height;
});
// TODO 6: 监听 Digit1/2/3 切换 mode 并刷新 HUD
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `粒子：${count} · 力场：${modeNames[mode]} · 工作组：${Math.ceil(count / 64)}`;
}

// 5. 自适应（已给出）
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
window.addEventListener('resize', resize);
resize();

// 6. 单帧双通道
const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  uniformData[0] = dt;
  uniformData[1] = (now - start) / 1000;
  uniformData[2] = mouseX;
  uniformData[3] = mouseY;
  uniformData[5] = canvas.width / canvas.height;
  uniformData[6] = mode;
  device.queue.writeBuffer(uniformBuffer, 0, uniformData);

  const encoder = device.createCommandEncoder();
  // TODO 7: 录制 ComputePass：setPipeline / setBindGroup / dispatchWorkgroups(Math.ceil(count / 64)) / end()
  // TODO 8: 录制 RenderPass：setPipeline / setBindGroup / draw(6, count) / end()，
  //   device.queue.submit([encoder.finish()])，节流刷新 HUD，requestAnimationFrame(frame)
}
updateStatus();
requestAnimationFrame(frame);
