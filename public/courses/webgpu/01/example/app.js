// 1. 检查 WebGPU 支持并初始化设备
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
device.addEventListener('uncapturederror', (event) => console.error('WebGPU error:', event.error));

// 2. 配置画布上下文
const context = canvas.getContext('webgpu');
const format = navigator.gpu.getPreferredCanvasFormat();
context.configure({ device, format, alphaMode: 'opaque' });

// 3. WGSL：全屏三角形 + 三个片元入口
const shaderCode = `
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
fn fsA(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let sheen = 0.86 + 0.14 * sin((p.x + p.y) * 0.006);
  return vec4f(vec3f(0.10, 0.62, 0.92) * sheen, 1.0);
}
@fragment
fn fsB(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let sheen = 0.86 + 0.14 * sin((p.x + p.y) * 0.006);
  return vec4f(vec3f(0.98, 0.62, 0.22) * sheen, 1.0);
}
@fragment
fn fsC(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let sheen = 0.86 + 0.14 * sin((p.x + p.y) * 0.006);
  return vec4f(vec3f(0.62, 0.42, 0.96) * sheen, 1.0);
}
`;

// 4. 创建三条配色管线（切换时无需重建）
const shaderModule = device.createShaderModule({ code: shaderCode });
const pipelines = ['fsA', 'fsB', 'fsC'].map((entryPoint) =>
  device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: shaderModule, entryPoint: 'vs' },
    fragment: { module: shaderModule, entryPoint, targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  }),
);

// 5. 模式切换与 HUD
const modeNames = ['青蓝', '琥珀', '紫色'];
let mode = 0;
function updateStatus() {
  statusEl.textContent = `配色：${modeNames[mode]} · 格式：${format} · 顶点数：3`;
}
window.addEventListener('keydown', (event) => {
  if (event.code === 'Digit1') mode = 0;
  if (event.code === 'Digit2') mode = 1;
  if (event.code === 'Digit3') mode = 2;
  updateStatus();
});

// 6. DPR 自适应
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

// 7. 渲染循环：编码命令并提交
function frame() {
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
  pass.setPipeline(pipelines[mode]);
  pass.draw(3);
  pass.end();
  device.queue.submit([encoder.finish()]);
  requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
