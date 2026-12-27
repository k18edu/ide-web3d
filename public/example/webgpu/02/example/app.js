// 1. 初始化 WebGPU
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

// 2. 交错顶点缓冲：x, y, r, g, b（6 个顶点组成四边形）
const vertices = new Float32Array([
  -0.6, -0.6, 0.98, 0.42, 0.35,
   0.6, -0.6, 0.98, 0.78, 0.32,
   0.6,  0.6, 0.22, 0.85, 0.95,
  -0.6, -0.6, 0.98, 0.42, 0.35,
   0.6,  0.6, 0.22, 0.85, 0.95,
  -0.6,  0.6, 0.55, 0.48, 0.98,
]);
const vertexBuffer = device.createBuffer({
  size: vertices.byteLength,
  usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(vertexBuffer, 0, vertices);

// 3. Uniform：用单个 vec4f 打包 time / speed / mouseX / mouseY（16 字节对齐）
const uniformData = new Float32Array([0, 1, 0.5, 0.5]);
const uniformBuffer = device.createBuffer({
  size: uniformData.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});
const bindGroupLayout = device.createBindGroupLayout({
  entries: [
    {
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: { type: 'uniform' },
    },
  ],
});
const bindGroup = device.createBindGroup({
  layout: bindGroupLayout,
  entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
});

// 4. WGSL：顶点旋转 + 片元脉冲
const shaderCode = `
struct Uniforms {
  data: vec4f, // x=time, y=speed, z=mouseX, w=mouseY
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) color: vec3f,
};

@vertex
fn vs(@location(0) position: vec2f, @location(1) color: vec3f) -> VSOut {
  var out: VSOut;
  let angle = u.data.x * u.data.y;
  let c = cos(angle);
  let s = sin(angle);
  let scaled = position * (0.85 + 0.3 * u.data.z);
  let rotated = vec2f(scaled.x * c - scaled.y * s, scaled.x * s + scaled.y * c);
  out.pos = vec4f(rotated, 0.0, 1.0);
  out.color = color;
  return out;
}

@fragment
fn fs(@location(0) color: vec3f) -> @location(0) vec4f {
  let pulse = 0.88 + 0.12 * sin(u.data.x * 3.0);
  return vec4f(color * pulse, 1.0);
}
`;

// 5. 显式管线布局与渲染管线
const shaderModule = device.createShaderModule({ code: shaderCode });
const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] });
const pipeline = device.createRenderPipeline({
  layout: pipelineLayout,
  vertex: {
    module: shaderModule,
    entryPoint: 'vs',
    buffers: [
      {
        arrayStride: 5 * 4,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x2' },
          { shaderLocation: 1, offset: 8, format: 'float32x3' },
        ],
      },
    ],
  },
  fragment: { module: shaderModule, entryPoint: 'fs', targets: [{ format }] },
  primitive: { topology: 'triangle-list' },
});

// 6. 交互：鼠标控制速度，Space 暂停
let mouseX = 0.5;
let mouseY = 0.5;
let paused = false;
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height;
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    paused = !paused;
  }
});
function updateStatus() {
  statusEl.textContent = `角度：${((time * uniformData[1]) % (Math.PI * 2)).toFixed(2)} rad · 速度：${uniformData[1].toFixed(2)} · ${paused ? '已暂停' : '运行中'}`;
}

// 7. 自适应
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

// 8. 帧率无关时间累计与渲染循环
let time = 0;
let lastFrame = performance.now();
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const speed = 0.4 + mouseX * 2.2;
  if (!paused) time += dt * speed;

  uniformData[0] = time;
  uniformData[1] = speed;
  uniformData[2] = mouseX;
  uniformData[3] = mouseY;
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
  pass.setVertexBuffer(0, vertexBuffer);
  pass.draw(6);
  pass.end();
  device.queue.submit([encoder.finish()]);

  hudTimer += dt;
  if (hudTimer > 0.2) {
    hudTimer = 0;
    updateStatus();
  }
  requestAnimationFrame(frame);
}
updateStatus();
requestAnimationFrame(frame);
