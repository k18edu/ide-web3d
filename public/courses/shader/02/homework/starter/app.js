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

// TODO 1: 实现 sdCircle(p, r) 与 sdBox(p, b)（b 为半宽/半高）
// TODO 2: 实现 sdRoundedBox(p, b, r) 与 sdSegment(p, a, b)
// TODO 3: 实现 smin(a, b, k) 多项式平滑最小值
// TODO 4: 实现 aa(d)：用 max(fwidth(d), 0.0015) 与 smoothstep(-w, w, d)
void main() {
  float minSide = min(u_resolution.x, u_resolution.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / minSide;
  vec2 m = (u_mouse * u_resolution - 0.5 * u_resolution) / minSide;
  float t = u_time;

  // 背景网格
  vec2 g = abs(fract(p * 8.0) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));
  vec3 col = mix(vec3(0.03, 0.05, 0.12), vec3(0.07, 0.12, 0.22), grid * 0.5);

  // TODO 5: 构建圆角方框 box、鼠标控制的圆 circle，并用 smin(box, circle, k) 融合得到 d
  float box = 0.0;
  float circle = 0.0;
  float d = 0.0;

  // TODO 6: u_mode == 1 极坐标 6 等分重复圆点；u_mode == 2 用 max(box, -circle) 挖孔
  if (u_mode == 1) {
    // ...
  } else if (u_mode == 2) {
    // ...
  }

  // TODO 7: 用 sdSegment 画底部装饰线，用 abs(sdCircle(p, 0.44)) 画呼吸外环，
  //   以 aa(d) 填充、1.0 - smoothstep(0.006, 0.014, abs(d)) 描边
  col += vec3(0.0) * (m.x + t);
  fragColor = vec4(col, 1.0);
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
const modeNames = ['平滑融合', '极坐标重复', '布尔挖孔'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;
// TODO 8: 监听 pointermove 更新 mouseX/mouseY（Y 轴翻转），监听 Digit1/2/3 切换 mode 并刷新 HUD
canvas.addEventListener('pointermove', (event) => {
  // ...
});
window.addEventListener('keydown', (event) => {
  // ...
});
function updateStatus() {
  statusEl.textContent = `造型：${modeNames[mode]} · 融合圆：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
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
