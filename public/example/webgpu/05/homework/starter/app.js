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

// TODO 1: 生成立方体 24 个顶点（position + normal，6 float/顶点）与 36 个 uint16 索引，
//   创建 VERTEX | COPY_DST 与 INDEX | COPY_DST 缓冲并上传
const vertexBuffer = null;
const indexBuffer = null;
const indexCount = 36;

// TODO 2: 创建 96 字节 Uniform 缓冲（viewProj + lightDir + params）与 BindGroupLayout / BindGroup
const uniformData = new Float32Array(24);
const uniformBuffer = null;
const bindGroupLayout = null;
const bindGroup = null;

// TODO 3: 编写 WGSL：struct Uniforms { viewProj: mat4x4f, lightDir: vec4f, params: vec4f }
//   与 @group(0) @binding(0) var<uniform> u
// TODO 4: 编写 vs（接收 position / normal / @builtin(instance_index) ii，按 mode 0/1/2
//   计算 64 个实例偏移并旋转）与 fs（Lambert 漫反射与高光）
const shaderCode = `
struct Uniforms { viewProj: mat4x4f, lightDir: vec4f, params: vec4f };
@group(0) @binding(0) var<uniform> u: Uniforms;
@vertex
fn vs(@location(0) position: vec3f, @location(1) normal: vec3f) -> @builtin(position) vec4f {
  return u.viewProj * vec4f(position, 1.0);
}
@fragment
fn fs() -> @location(0) vec4f {
  return vec4f(0.2, 0.6, 0.9, 1.0);
}
`;

// TODO 5: 实现列主序 perspective / lookAt / multiply
function perspective(fovY, aspect, near, far) {
  return new Float32Array(16);
}
function lookAt(eye, target, up) {
  return new Float32Array(16);
}
function multiply(a, b) {
  return new Float32Array(16);
}

// TODO 6: 创建 renderPipeline（arrayStride=24，float32x3@0 与 float32x3@12，
//   indexFormat='uint16'，cullMode='back'，depth24plus 深度测试）
const pipeline = null;

// 7. 相机拖拽与模式切换
const modeNames = ['波浪网格', '螺旋阵列', '环形轨道'];
let mode = 0;
let yaw = 0.5;
let pitch = 0.55;
let dragging = false;
canvas.addEventListener('pointerdown', () => { dragging = true; });
window.addEventListener('pointerup', () => { dragging = false; });
// TODO 7: 监听 pointermove 更新 yaw/pitch（限制 pitch 在 0.15~1.4），
//   监听 Digit1/2/3 切换 mode 并刷新 HUD
canvas.addEventListener('pointermove', (event) => {
  // ...
});
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `布局：${modeNames[mode]} · 实例：64 · 深度：depth24plus`;
}

// 8. 自适应：同步重建深度纹理
let depthTexture = null;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    // TODO 8: destroy 旧 depthTexture 并创建新的 depth24plus RENDER_ATTACHMENT 纹理
  }
}
window.addEventListener('resize', resize);
resize();

// 9. 渲染循环
const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const elapsed = (now - start) / 1000;
  // TODO 9: 用球坐标计算 eye，生成 viewProj = perspective * lookAt，写入 uniformData 前 16 个 float，
  //   并设置 uniformData[20]=elapsed、uniformData[21]=mode 后 writeBuffer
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
    // TODO 10: 添加 depthStencilAttachment（depthClearValue: 1.0, depthLoadOp: 'clear', depthStoreOp: 'store'）
  });
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.setVertexBuffer(0, vertexBuffer);
  pass.setIndexBuffer(indexBuffer, 'uint16');
  // TODO 11: pass.drawIndexed(indexCount, 64); pass.end(); device.queue.submit([encoder.finish()]);
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    updateStatus();
  }
  requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
