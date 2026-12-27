// 1. 检查 WebGPU 支持（已给出）
const canvas = document.getElementById('gl');
const statusEl = document.getElementById('status');
if (!navigator.gpu) {
  statusEl.textContent = '当前环境不支持 WebGPU（需 Chrome/Edge 113+ 与 HTTPS/localhost）';
  throw new Error('WebGPU is not available');
}

// TODO 1: 获取 adapter 与 device；adapter 为 null 时提示并终止；
//   监听 device.lost 与 device.addEventListener('uncapturederror', ...)
const adapter = null;
const device = null;

// TODO 2: 配置 canvas 上下文：getContext('webgpu')、
//   format = navigator.gpu.getPreferredCanvasFormat()、context.configure({ device, format, alphaMode: 'opaque' })
const context = null;
const format = '';

// TODO 3: 编写 WGSL：顶点入口 vs 用 @builtin(vertex_index) 输出全屏三角形；
//   fsA / fsB / fsC 三个片元入口使用 @builtin(position) 与 @location(0) 输出青蓝/琥珀/紫色彩色
const shaderCode = `
@vertex
fn vs(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4f {
  return vec4f(0.0, 0.0, 0.0, 1.0);
}
@fragment
fn fsA(@builtin(position) p: vec4f) -> @location(0) vec4f {
  return vec4f(0.0, 0.0, 0.0, 1.0);
}
`;

// TODO 4: 创建 shaderModule，并为 fsA / fsB / fsC 分别创建 createRenderPipeline（layout: 'auto'，targets 用 format）
const pipelines = [];

// 5. 模式切换与 HUD（已给出）
const modeNames = ['青蓝', '琥珀', '紫色'];
let mode = 0;
function updateStatus() {
  statusEl.textContent = `配色：${modeNames[mode]} · 格式：${format} · 顶点数：3`;
}
// TODO 5: 监听 Digit1/2/3 切换 mode 并刷新 HUD
window.addEventListener('keydown', (event) => {
  // ...
});

// 6. DPR 自适应（已给出）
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
function frame() {
  // TODO 6: 创建 CommandEncoder 与 beginRenderPass：
  //   colorAttachments[0] = { view: context.getCurrentTexture().createView(),
  //     clearValue: { r: 0.02, g: 0.04, b: 0.09, a: 1 }, loadOp: 'clear', storeOp: 'store' }
  // TODO 7: pass.setPipeline(pipelines[mode]); pass.draw(3); pass.end();
  // TODO 8: device.queue.submit([encoder.finish()]); requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
