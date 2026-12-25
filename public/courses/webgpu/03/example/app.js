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

// 2. 32 字节 Uniform：data = (time, mouseX, mouseY, mode)，extra = (width, height, 0, 0)
const uniformData = new Float32Array(8);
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

// 3. WGSL：SDF 融合徽章 / 极坐标重复 / 程序化波纹
const shaderCode = `
struct Uniforms {
  data: vec4f,  // x=time, y=mouseX, z=mouseY, w=mode
  extra: vec4f, // xy=画布宽高
};
@group(0) @binding(0) var<uniform> u: Uniforms;

@vertex
fn vs(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f( 3.0, -1.0),
    vec2f(-1.0,  3.0)
  );
  return vec4f(pos[idx], 0.0, 1.0);
}

fn sdCircle(p: vec2f, r: f32) -> f32 {
  return length(p) - r;
}
fn sdRoundedBox(p: vec2f, b: vec2f, r: f32) -> f32 {
  let d = abs(p) - b + vec2f(r);
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
fn aa(d: f32) -> f32 {
  let w = max(fwidth(d), 0.0015);
  return 1.0 - smoothstep(-w, w, d);
}

@fragment
fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let res = u.extra.xy;
  let minSide = min(res.x, res.y);
  let uv = (p.xy - 0.5 * res) / minSide;
  let m = (vec2f(u.data.y, u.data.z) * res - 0.5 * res) / minSide;
  let t = u.data.x;
  let mode = i32(u.data.w);

  let grid = 1.0 - smoothstep(0.0, 0.035, min(abs(fract(uv.x * 8.0) - 0.5), abs(fract(uv.y * 8.0) - 0.5)));
  var col = mix(vec3f(0.03, 0.05, 0.12), vec3f(0.07, 0.12, 0.22), grid * 0.5);

  let box = sdRoundedBox(uv - vec2f(-0.10, 0.0), vec2f(0.24), 0.06);
  let circle = sdCircle(uv - vec2f(0.14 + 0.08 * m.x, 0.08 * m.y), 0.18);
  let k = 0.06 + 0.08 * (0.5 + 0.5 * sin(t * 1.2));
  var d = smin(box, circle, k);
  var fillColor = vec3f(0.18, 0.72, 0.98);

  if (mode == 1) {
    let sector = 6.2831853 / 6.0;
    let a = atan2(uv.y, uv.x);
    let wrapped = a - floor((a + sector * 0.5) / sector) * sector;
    let q = vec2f(cos(wrapped), sin(wrapped)) * length(uv);
    d = sdCircle(q - vec2f(0.30, 0.0), 0.075);
    fillColor = vec3f(0.35, 0.90, 0.70);
  } else if (mode == 2) {
    let wave = 0.5 + 0.5 * sin(uv.x * 14.0 + t) * cos(uv.y * 14.0 - t * 0.8);
    col = mix(vec3f(0.04, 0.06, 0.16), vec3f(0.25, 0.85, 0.75), wave);
    col += vec3f(0.95, 0.45, 0.80) * exp(-length(uv - m) * 6.0) * 0.5;
    return vec4f(col, 1.0);
  }

  col = mix(col, fillColor, aa(d) * 0.82);
  col += vec3f(0.95, 0.98, 1.0) * (1.0 - smoothstep(0.006, 0.014, abs(d))) * 0.9;
  col += vec3f(0.55, 0.45, 0.95) * aa(abs(sdCircle(uv, 0.44)) - 0.006) * (0.45 + 0.25 * sin(t * 2.0));
  return vec4f(col, 1.0);
}
`;

// 4. 渲染管线
const shaderModule = device.createShaderModule({ code: shaderCode });
const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] });
const pipeline = device.createRenderPipeline({
  layout: pipelineLayout,
  vertex: { module: shaderModule, entryPoint: 'vs' },
  fragment: { module: shaderModule, entryPoint: 'fs', targets: [{ format }] },
  primitive: { topology: 'triangle-list' },
});

// 5. 交互与 HUD
const modeNames = ['SDF 融合徽章', '极坐标重复', '程序化波纹'];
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
  statusEl.textContent = `效果：${modeNames[mode]} · 鼠标：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
}

// 6. 自适应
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
const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const elapsed = (now - start) / 1000;

  uniformData[0] = elapsed;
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
