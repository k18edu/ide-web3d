// 1. 获取 WebGL2 上下文（已给出）
const canvas = document.getElementById('gl');
const statusEl = document.getElementById('status');
const gl = canvas.getContext('webgl2', { antialias: false });
if (!gl) {
  statusEl.textContent = '当前浏览器不支持 WebGL2';
  throw new Error('WebGL2 is required');
}

// 2. GLSL 顶点着色器（已给出）
const vertexSource = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// TODO 1: 补全 fragmentSource（GLSL ES 3.00）：
//   precision highp float; uniform vec2 u_resolution; uniform float u_time;
//   uniform vec2 u_mouse; uniform int u_mode; out vec4 fragColor;
//   用 gl_FragCoord.xy / u_resolution 做纵向渐变；
//   用 min(u_resolution.x, u_resolution.y) 归一化坐标画呼吸圆球与柔和光晕，再叠加鼠标光晕；
//   u_mode == 1 加同心波纹，u_mode == 2 改为暖色遮罩
const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform int u_mode;
out vec4 fragColor;
void main() {
  fragColor = vec4(0.03, 0.05, 0.14, 1.0);
}
`;

// 3. 编译与链接
// TODO 2: 实现 compile(type, source)：createShader / shaderSource / compileShader，
//   失败时抛出 getShaderInfoLog() 的错误信息
function compile(type, source) {
  // ...
}

// TODO 3: 实现 createProgram(vsSource, fsSource)：attachShader / linkProgram，
//   失败时抛出 getProgramInfoLog() 的错误信息，成功返回 program
function createProgram(vsSource, fsSource) {
  // ...
}

const program = createProgram(vertexSource, fragmentSource);

// 4. 全屏三角形：VAO + VBO
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
// TODO 4: 上传全屏三角形顶点 [-1,-1, 3,-1, -1,3]，绑定 a_position 并调用 vertexAttribPointer
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

// 5. 缓存 uniform 位置
// TODO 5: 查询并保存 u_resolution / u_time / u_mouse / u_mode 的 location
const uResolution = gl.getUniformLocation(program, 'u_resolution');
const uTime = gl.getUniformLocation(program, 'u_time');
const uMouse = gl.getUniformLocation(program, 'u_mouse');
const uMode = gl.getUniformLocation(program, 'u_mode');

// 6. 鼠标与模式切换
const modeNames = ['渐变光球', '能量波纹', '暖色遮罩'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;

// TODO 6: 监听 pointermove，把 clientX/clientY 换算成 [0,1] 且 Y 轴向上（1 - offsetY / height）
canvas.addEventListener('pointermove', (event) => {
  // ...
});

// TODO 7: 监听 keydown：Digit1/2/3 切换 mode 并刷新 HUD
window.addEventListener('keydown', (event) => {
  // ...
});

function updateStatus() {
  statusEl.textContent = `模式：${modeNames[mode]} · 鼠标：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
}

// 7. DPR 自适应
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  // TODO 8: 调用 gl.viewport(0, 0, canvas.width, canvas.height)
}
window.addEventListener('resize', resize);
resize();

// 8. 渲染循环（已给出）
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
