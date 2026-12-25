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

// TODO 1: 创建交错顶点缓冲（6 个顶点 × 5 float：x, y, r, g, b），
//   usage = VERTEX | COPY_DST，用 device.queue.writeBuffer 上传
const vertexBuffer = null;

// TODO 2: 创建 16 字节 Uniform 缓冲（UNIFORM | COPY_DST）与 BindGroupLayout/BindGroup
const uniformData = new Float32Array([0, 1, 0.5, 0.5]);
const uniformBuffer = null;
const bindGroupLayout = null;
const bindGroup = null;

// TODO 3: 编写 WGSL：struct Uniforms { data: vec4f } 与 @group(0) @binding(0) var<uniform> u；
//   VSOut 传 @builtin(position) 与 @location(0) color；
//   vs 用 u.data.x * u.data.y 旋转位置，fs 用 sin(u.data.x * 3.0) 做脉冲
const shaderCode = `
struct Uniforms { data: vec4f };
@group(0) @binding(0) var<uniform> u: Uniforms;
@vertex
fn vs(@location(0) position: vec2f, @location(1) color: vec3f) -> @builtin(position) vec4f {
  return vec4f(position, 0.0, 1.0);
}
@fragment
fn fs() -> @location(0) vec4f {
  return vec4f(0.2, 0.6, 0.9, 1.0);
}
`;

// TODO 4: 创建 shaderModule、pipelineLayout 与 renderPipeline：
//   vertex.buffers[0] 的 arrayStride=20，attributes 为 float32x2@0 与 float32x3@8
const pipeline = null;

// 5. 交互状态（已给出）
let mouseX = 0.5;
let mouseY = 0.5;
let paused = false;
let time = 0;
let lastFrame = performance.now();
let speed = 1;

// TODO 5: 监听 pointermove 更新 mouseX/mouseY（Y 轴翻转），监听 Space 切换 paused
canvas.addEventListener('pointermove', (event) => {
  // ...
});
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `角度：${((time * speed) % (Math.PI * 2)).toFixed(2)} rad · 速度：${speed.toFixed(2)} · ${paused ? '已暂停' : '运行中'}`;
}

// 6. 自适应（已给出）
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

// 7. 渲染循环
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  speed = 0.4 + mouseX * 2.2;
  // TODO 6: 未暂停时累加 time += dt * speed，每帧用 uniformData 与 writeBuffer 更新 uniform
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginRenderPass({
    colorAttachments: [
      {
        view: context.getCurrentTexture().createView(),
        clearValue: { r: 0.02, g: 0.04, b: 0.09, a: 1 },
        loadOp: 'clear',
        storeOp: 'store',
      },
    ],
  });
  // TODO 7: pass.setPipeline / setBindGroup(0, bindGroup) / setVertexBuffer(0, vertexBuffer) / draw(6) / end()
  // TODO 8: device.queue.submit([encoder.finish()])，节流刷新 HUD，requestAnimationFrame(frame)
}
updateStatus();
requestAnimationFrame(frame);
