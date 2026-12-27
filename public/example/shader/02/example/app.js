// 1. WebGL2 上下文与 HUD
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

// 2. 基础 2D SDF
float sdCircle(vec2 p, float r) {
  return length(p) - r;
}
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundedBox(vec2 p, vec2 b, float r) {
  return sdBox(p, b - vec2(r)) - r;
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

// 3. 平滑并集与解析抗锯齿
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float aa(float d) {
  float w = max(fwidth(d), 0.0015);
  return 1.0 - smoothstep(-w, w, d);
}

void main() {
  float minSide = min(u_resolution.x, u_resolution.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / minSide;
  vec2 m = (u_mouse * u_resolution - 0.5 * u_resolution) / minSide;
  float t = u_time;

  // 背景网格
  vec2 g = abs(fract(p * 8.0) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
  vec3 col = mix(vec3(0.03, 0.05, 0.12), vec3(0.07, 0.12, 0.22), grid * 0.5);

  // 主体 SDF：圆角方框 + 鼠标控制的圆，平滑融合
  float box = sdRoundedBox(p - vec2(-0.10, 0.0), vec2(0.24), 0.06);
  float circle = sdCircle(p - vec2(0.14 + 0.08 * m.x, 0.08 * m.y), 0.18);
  float k = 0.06 + 0.08 * (0.5 + 0.5 * sin(t * 1.2));
  float d = smin(box, circle, k);

  if (u_mode == 1) {
    // 极坐标六等分重复
    float sector = 6.2831853 / 6.0;
    float a = atan(p.y, p.x);
    float folded = mod(a + sector * 0.5, sector) - sector * 0.5;
    vec2 q = vec2(cos(folded), sin(folded)) * length(p);
    d = sdCircle(q - vec2(0.30, 0.0), 0.075);
  } else if (u_mode == 2) {
    // 布尔差集：从圆角方框中挖去圆孔
    d = max(box, -circle);
  }

  // 装饰线段与外环
  float seg = sdSegment(p, vec2(-0.36, -0.34), vec2(0.36, -0.34)) - 0.012;
  float ring = abs(sdCircle(p, 0.44)) - 0.006;

  vec3 fillColor = u_mode == 2 ? vec3(0.98, 0.55, 0.28) : vec3(0.18, 0.72, 0.98);
  col = mix(col, fillColor, aa(d) * 0.82);
  col += vec3(0.95, 0.98, 1.0) * (1.0 - smoothstep(0.006, 0.014, abs(d))) * 0.9;
  col += vec3(0.35, 0.85, 0.75) * aa(seg) * 0.75;
  col += vec3(0.55, 0.45, 0.95) * aa(ring) * (0.45 + 0.25 * sin(t * 2.0));

  fragColor = vec4(col, 1.0);
}
`;

// 4. 编译、链接与全屏三角形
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

// 5. 交互与 HUD
const modeNames = ['平滑融合', '极坐标重复', '布尔挖孔'];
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
  statusEl.textContent = `造型：${modeNames[mode]} · 融合圆：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
}

// 6. 自适应与渲染循环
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
