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

// 2. 立方体几何：6 个面 × 4 顶点（position + normal），36 个 uint16 索引
const faces = [
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
];
const vertexData = [];
const indexData = [];
faces.forEach((face, i) => {
  for (const p of face.v) vertexData.push(...p, ...face.n);
  const b = i * 4;
  indexData.push(b, b + 1, b + 2, b, b + 2, b + 3);
});
const vertexArray = new Float32Array(vertexData);
const indexArray = new Uint16Array(indexData);

const vertexBuffer = device.createBuffer({
  size: vertexArray.byteLength,
  usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(vertexBuffer, 0, vertexArray);
const indexBuffer = device.createBuffer({
  size: indexArray.byteLength,
  usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
});
device.queue.writeBuffer(indexBuffer, 0, indexArray);

// 3. Uniform：viewProj(mat4x4f) + lightDir(vec4f) + params(vec4f) = 96 字节
const uniformData = new Float32Array(24);
uniformData[16] = 0.6;
uniformData[17] = 0.8;
uniformData[18] = 0.5;
uniformData[20] = 0; // time
uniformData[21] = 0; // mode
uniformData[22] = 64; // instanceCount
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

// 4. WGSL：实例化变换 + Lambert 光照
const shaderCode = `
struct Uniforms {
  viewProj: mat4x4f,
  lightDir: vec4f,
  params: vec4f, // x=time, y=mode, z=instanceCount
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) normal: vec3f,
  @location(1) color: vec3f,
};

@vertex
fn vs(@location(0) position: vec3f, @location(1) normal: vec3f,
      @builtin(instance_index) ii: u32) -> VSOut {
  let t = u.params.x;
  let mode = i32(u.params.y);
  var offset = vec3f(0.0);
  var scale = 0.55;

  if (mode == 0) {
    let col = f32(ii % 8u);
    let row = f32(ii / 8u);
    offset = vec3f((col - 3.5) * 1.5, sin(t * 1.5 + col * 0.6 + row * 0.6) * 0.35, (row - 3.5) * 1.5);
  } else if (mode == 1) {
    let a = f32(ii) * 0.35 + t * 0.6;
    offset = vec3f(cos(a) * 3.2, (f32(ii) - 31.5) * 0.12, sin(a) * 3.2);
    scale = 0.42;
  } else {
    let a = f32(ii) / 64.0 * 6.2831853 + t * 0.4;
    let r = 1.5 + f32(ii % 4u) * 0.95;
    offset = vec3f(cos(a) * r, sin(a * 2.0) * 1.2, sin(a) * r);
    scale = 0.40;
  }

  let angle = t * 0.6 + f32(ii) * 0.2;
  let c = cos(angle);
  let s = sin(angle);
  let rotated = vec3f(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  let n = vec3f(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);

  var out: VSOut;
  out.pos = u.viewProj * vec4f(rotated * scale + offset, 1.0);
  out.normal = n;
  out.color = mix(vec3f(0.18, 0.68, 0.98), vec3f(0.98, 0.45, 0.65), f32(ii) / 64.0);
  return out;
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  let n = normalize(in.normal);
  let diff = max(dot(n, normalize(u.lightDir.xyz)), 0.0);
  let col = in.color * (0.22 + 0.78 * diff) + vec3f(0.90, 0.95, 1.0) * pow(diff, 24.0) * 0.25;
  return vec4f(col, 1.0);
}
`;

// 5. 列主序矩阵工具
function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, far * nf, -1,
    0, 0, far * near * nf, 0,
  ]);
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}
function lookAt(eye, target, up) {
  const z = normalize(sub(eye, target));
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ]);
}
function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1]
                     + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

// 6. 渲染管线（启用背面剔除与深度测试）
const shaderModule = device.createShaderModule({ code: shaderCode });
const pipeline = device.createRenderPipeline({
  layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
  vertex: {
    module: shaderModule,
    entryPoint: 'vs',
    buffers: [
      {
        arrayStride: 6 * 4,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
        ],
      },
    ],
  },
  fragment: { module: shaderModule, entryPoint: 'fs', targets: [{ format }] },
  primitive: { topology: 'triangle-list', cullMode: 'back' },
  depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
});

// 7. 相机拖拽与模式切换
const modeNames = ['波浪网格', '螺旋阵列', '环形轨道'];
let mode = 0;
let yaw = 0.5;
let pitch = 0.55;
let dragging = false;
canvas.addEventListener('pointerdown', () => { dragging = true; });
window.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  yaw += (event.movementX || 0) * 0.006;
  pitch = Math.max(0.15, Math.min(1.4, pitch + (event.movementY || 0) * 0.006));
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Digit1') mode = 0;
  if (event.code === 'Digit2') mode = 1;
  if (event.code === 'Digit3') mode = 2;
  updateStatus();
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
    depthTexture?.destroy();
    depthTexture = device.createTexture({
      size: [w, h],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
  }
}
window.addEventListener('resize', resize);
resize();

// 9. 每帧更新矩阵并绘制 64 个实例
const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const elapsed = (now - start) / 1000;
  const eye = [
    12 * Math.cos(pitch) * Math.sin(yaw + elapsed * 0.12),
    12 * Math.sin(pitch),
    12 * Math.cos(pitch) * Math.cos(yaw + elapsed * 0.12),
  ];
  const viewProj = multiply(perspective(Math.PI / 3.5, canvas.width / canvas.height, 0.1, 100), lookAt(eye, [0, 0, 0], [0, 1, 0]));
  uniformData.set(viewProj, 0);
  uniformData[20] = elapsed;
  uniformData[21] = mode;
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
    depthStencilAttachment: {
      view: depthTexture.createView(),
      depthClearValue: 1.0,
      depthLoadOp: 'clear',
      depthStoreOp: 'store',
    },
  });
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.setVertexBuffer(0, vertexBuffer);
  pass.setIndexBuffer(indexBuffer, 'uint16');
  pass.drawIndexed(36, 64);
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
