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

// 2. 4096 个粒子：每个粒子 4 个 float (pos.x, pos.y, vel.x, vel.y)
const count = 4096;
const particleData = new Float32Array(count * 4);
for (let i = 0; i < count; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.05 + Math.random() * 0.9;
  particleData[i * 4] = Math.cos(angle) * radius;
  particleData[i * 4 + 1] = Math.sin(angle) * radius;
  particleData[i * 4 + 2] = -Math.sin(angle) * 0.25;
  particleData[i * 4 + 3] = Math.cos(angle) * 0.25;
}
const particleBuffer = device.createBuffer({
  size: particleData.byteLength,
  usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(particleBuffer, 0, particleData);

// 3. Uniform：data=(dt, time, mouseX, mouseY)，extra=(count, aspect, mode, 0)
const uniformData = new Float32Array([0, 0, 0.5, 0.5, count, 1, 0, 0]);
const uniformBuffer = device.createBuffer({
  size: uniformData.byteLength,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
});

// 4. 计算与渲染分别使用 storage / read-only-storage 两套绑定布局
const computeBindGroupLayout = device.createBindGroupLayout({
  entries: [
    { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
    { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
  ],
});
const renderBindGroupLayout = device.createBindGroupLayout({
  entries: [
    { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
    { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
  ],
});
const computeBindGroup = device.createBindGroup({
  layout: computeBindGroupLayout,
  entries: [
    { binding: 0, resource: { buffer: particleBuffer } },
    { binding: 1, resource: { buffer: uniformBuffer } },
  ],
});
const renderBindGroup = device.createBindGroup({
  layout: renderBindGroupLayout,
  entries: [
    { binding: 0, resource: { buffer: particleBuffer } },
    { binding: 1, resource: { buffer: uniformBuffer } },
  ],
});

// 5. Compute WGSL：并行更新每个粒子的速度与位置
const computeCode = `
struct Particle { pos: vec2f, vel: vec2f };
struct Uniforms { data: vec4f, extra: vec4f };
@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;

@compute @workgroup_size(64)
fn cs(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= u32(u.extra.x)) { return; }
  var p = particles[i];
  let target = vec2f(u.data.z * 2.0 - 1.0, u.data.w * 2.0 - 1.0);
  let toMouse = target - p.pos;
  let dist = max(length(toMouse), 0.05);
  let mode = i32(u.extra.z);
  var force = vec2f(0.0);
  if (mode == 0) {
    force = vec2f(-toMouse.y, toMouse.x) / dist * 0.35 + toMouse / dist * 0.15;
  } else if (mode == 1) {
    force = toMouse / dist * 0.45;
  } else {
    force = -toMouse / dist * 0.45;
  }
  p.vel = (p.vel + force * u.data.x) * 0.985;
  p.pos += p.vel * u.data.x;

  let ax = u.extra.y;
  if (p.pos.x < -ax) { p.pos.x = -ax; p.vel.x = abs(p.vel.x); }
  if (p.pos.x >  ax) { p.pos.x =  ax; p.vel.x = -abs(p.vel.x); }
  if (p.pos.y < -1.0) { p.pos.y = -1.0; p.vel.y = abs(p.vel.y); }
  if (p.pos.y >  1.0) { p.pos.y =  1.0; p.vel.y = -abs(p.vel.y); }
  particles[i] = p;
}
`;

// 6. Render WGSL：实例化四边形，颜色随速度变化
const renderCode = `
struct Particle { pos: vec2f, vel: vec2f };
struct Uniforms { data: vec4f, extra: vec4f };
@group(0) @binding(0) var<storage, read> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) color: vec3f,
};

@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VSOut {
  var quad = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let p = particles[ii];
  var out: VSOut;
  out.pos = vec4f(p.pos + quad[vi] * 0.010, 0.0, 1.0);
  let speed = clamp(length(p.vel) * 1.5, 0.0, 1.0);
  out.color = mix(vec3f(0.18, 0.72, 1.0), vec3f(1.0, 0.42, 0.72), speed);
  return out;
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  return vec4f(in.color, 0.65);
}
`;

const computeModule = device.createShaderModule({ code: computeCode });
const renderModule = device.createShaderModule({ code: renderCode });
const computePipeline = device.createComputePipeline({
  layout: device.createPipelineLayout({ bindGroupLayouts: [computeBindGroupLayout] }),
  compute: { module: computeModule, entryPoint: 'cs' },
});
const renderPipeline = device.createRenderPipeline({
  layout: device.createPipelineLayout({ bindGroupLayouts: [renderBindGroupLayout] }),
  vertex: { module: renderModule, entryPoint: 'vs' },
  fragment: {
    module: renderModule,
    entryPoint: 'fs',
    targets: [
      {
        format,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
        },
      },
    ],
  },
  primitive: { topology: 'triangle-list' },
});

// 7. 交互与 HUD
const modeNames = ['涡旋', '引力', '斥力'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height;
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Digit1') mode = 0;
  if (event.code === 'Digit2') mode = 1;
  if (event.code === 'Digit3') mode = 2;
  updateStatus();
});
function updateStatus() {
  statusEl.textContent = `粒子：${count} · 力场：${modeNames[mode]} · 工作组：${Math.ceil(count / 64)}`;
}

// 8. 自适应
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

// 9. 单帧双通道：先 Compute 更新，再 Render 绘制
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
  const computePass = encoder.beginComputePass();
  computePass.setPipeline(computePipeline);
  computePass.setBindGroup(0, computeBindGroup);
  computePass.dispatchWorkgroups(Math.ceil(count / 64));
  computePass.end();

  const renderPass = encoder.beginRenderPass({
    colorAttachments: [
      {
        view: context.getCurrentTexture().createView(),
        clearValue: { r: 0.02, g: 0.04, b: 0.09, a: 1 },
        loadOp: 'clear',
        storeOp: 'store',
      },
    ],
  });
  renderPass.setPipeline(renderPipeline);
  renderPass.setBindGroup(0, renderBindGroup);
  renderPass.draw(6, count);
  renderPass.end();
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
