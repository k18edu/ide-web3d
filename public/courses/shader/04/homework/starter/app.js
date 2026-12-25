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

// TODO 1: 实现 3D SDF：sdSphere(p, r)、sdBox(p, b)、sdTorus(p, t) 与 smin(a, b, k)
// TODO 2: 实现 mapScene(p) 返回 vec2(距离, 材质编号)：地面材质 1.0，主体材质 2.0；
//   悬浮球 + 旋转圆环，u_mode==1 用 smin 融合，u_mode==2 增加自转方块
// TODO 3: 实现 raymarch(ro, rd)：最多 80 步，命中阈值 0.001，最大距离 30，返回 vec2(t, matId)
// TODO 4: 实现 calcNormal(p)：e = 0.001 的中心差分并归一化
// TODO 5: 实现 softShadow(ro, rd)：32 步，res = min(res, 8.0 * h / t)，t += clamp(h, 0.02, 0.3)
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  vec3 col = mix(vec3(0.03, 0.05, 0.11), vec3(0.09, 0.16, 0.30), smoothstep(-0.2, 0.6, uv.y));

  // TODO 6: 构建环绕相机 ro / ta / f / r / u / rd（鼠标控制角度与俯仰，焦距系数 1.6）
  // TODO 7: 调用 raymarch，命中后计算法线、漫反射、高光、菲涅尔、软阴影、地面棋盘格与指数平方雾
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
const modeNames = ['球体 + 圆环', '液态融合', '增加旋转方块'];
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
  statusEl.textContent = `场景：${modeNames[mode]} · 相机：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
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
