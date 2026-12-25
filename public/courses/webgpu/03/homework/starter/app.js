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

// TODO 1: 创建 32 字节 Uniform 缓冲（Float32Array(8)）、BindGroupLayout 与 BindGroup
const uniformData = new Float32Array(8);
const uniformBuffer = null;
const bindGroupLayout = null;
const bindGroup = null;

// TODO 2: 在 WGSL 中定义 struct Uniforms { data: vec4f, extra: vec4f } 与 @group(0) @binding(0) var<uniform> u
// TODO 3: 编写顶点入口 vs 输出全屏三角形
// TODO 4: 编写辅助函数 sdCircle / sdRoundedBox / smin / aa（用 fwidth）
// TODO 5: 在 fs(@builtin(position) p) 中用 u.extra.xy 归一化坐标，绘制网格与 mode 0 融合徽章
// TODO 6: 实现 mode 1 极坐标 6 重复（atan2 + floor）与 mode 2 程序化波纹
const shaderCode = `
struct Uniforms { data: vec4f, extra: vec4f };
@group(0) @binding(0) var<uniform> u: Uniforms;
@vertex
fn vs(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(pos[idx], 0.0, 1.0);
}
@fragment
fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  return vec4f(0.03, 0.05, 0.12, 1.0);
}
`;

// TODO 7: 创建 shaderModule、pipelineLayout 与 renderPipeline（绑定 bindGroupLayout，绘制全屏三角形）
const pipeline = null;

// 2. 交互与 HUD
const modeNames = ['SDF 融合徽章', '极坐标重复', '程序化波纹'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height;
});
// TODO 8: 监听 Digit1/2/3 切换 mode 并刷新 HUD
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `效果：${modeNames[mode]} · 鼠标：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
}

// 3. 自适应与渲染循环（已给出）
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

const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  uniformData[0] = (now - start) / 1000;
  uniformData[1] = mouseX;
  uniformData[2] = mouseY;
  uniformData[3] = mode;
  uniformData[4] = canvas.width;
  uniformData[5] = canvas.height;
  device.queue.writeBuffer(uniformBuffer, 0, uniformData);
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
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.draw(3);
  pass.end();
  device.queue.submit([encoder.finish()]);
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    updateStatus();
  }
  requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
