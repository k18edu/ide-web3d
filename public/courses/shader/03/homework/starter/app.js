// 1. WebGL2 管线（已给出）
const canvas = document.getElementById('gl');
const statusEl = document.getElementById('status');
const gl = canvas.getContext('webgl2', { antialias: false });
if (!gl) {
  statusEl.textContent = '当前浏览器不支持 WebGL2';
  throw new Error('WebGL2 is required');
}

const vertexSource = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform int u_mode;
out vec4 fragColor;

// TODO 1: 实现 hash21(vec2 p)，返回确定性的 [0, 1) 伪随机数
// TODO 2: 实现 noise(vec2 p)：四格点哈希 + Hermite 平滑插值 f*f*(3.0-2.0*f)
// TODO 3: 实现 fbm(vec2 p)：至少 4 个倍频，每层旋转并倍增频率、振幅减半
// TODO 4: 实现 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) 余弦调色板
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  vec2 m = (u_mouse * u_resolution - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  float t = u_time * 0.25;

  // TODO 5: 构建两级域扭曲 q、r，得到最终噪声 f；k 由 m.x 控制，并混入 u_time
  float k = 1.2 + 1.6 * m.x;
  float f = 0.0;
  vec2 q = vec2(0.0);
  vec2 r = vec2(0.0);

  vec3 col = vec3(0.0);
  // TODO 6: u_mode == 0 云海（蓝紫调色板 + 高光云顶），
  //   u_mode == 1 大理石条纹，u_mode == 2 能量火焰（暖色调色板）
  if (u_mode == 1) {
    // ...
  } else if (u_mode == 2) {
    // ...
  } else {
    // ...
  }

  // TODO 7: 叠加中心暗角 col *= 1.0 - 0.35 * dot(uv - 0.5, uv - 0.5) * 2.0
  fragColor = vec4(col * (f + 0.01), 1.0);
}
`;

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || 'Shader compile failed');
  }
  return shader;
}
function createProgram(vsSource, fsSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'Program link failed');
  }
  return program;
}
const program = createProgram(vertexSource, fragmentSource);
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const positionLoc = gl.getAttribLocation(program, 'a_position');
gl.enableVertexAttribArray(positionLoc);
gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

const uResolution = gl.getUniformLocation(program, 'u_resolution');
const uTime = gl.getUniformLocation(program, 'u_time');
const uMouse = gl.getUniformLocation(program, 'u_mouse');
const uMode = gl.getUniformLocation(program, 'u_mode');

// 2. 交互与 HUD
const modeNames = ['流动云海', '大理石纹', '能量火焰'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height;
});
// TODO 8: 监听 keydown Digit1/2/3 切换 mode 并刷新 HUD
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `纹理：${modeNames[mode]} · 扭曲强度 k：${(1.2 + 1.6 * mouseX).toFixed(2)}`;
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
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

const start = performance.now();
let lastFrame = start;
let hudTimer = 0;
function render(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const elapsed = (now - start) / 1000;
  gl.useProgram(program);
  gl.bindVertexArray(vao);
  gl.uniform2f(uResolution, canvas.width, canvas.height);
  gl.uniform1f(uTime, elapsed);
  gl.uniform2f(uMouse, mouseX, mouseY);
  gl.uniform1i(uMode, mode);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    updateStatus();
  }
  requestAnimationFrame(render);
}
updateStatus();
requestAnimationFrame(render);
