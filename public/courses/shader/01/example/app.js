// 1. 获取 WebGL2 上下文
const canvas = document.getElementById('gl');
const statusEl = document.getElementById('status');
const gl = canvas.getContext('webgl2', { antialias: false });
if (!gl) {
  statusEl.textContent = '当前浏览器不支持 WebGL2';
  throw new Error('WebGL2 is required');
}

// 2. GLSL ES 3.00 源码：#version 必须是第一行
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

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float minSide = min(u_resolution.x, u_resolution.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / minSide;
  vec2 m = (u_mouse * u_resolution - 0.5 * u_resolution) / minSide;

  // 背景渐变
  vec3 col = mix(vec3(0.03, 0.05, 0.14), vec3(0.10, 0.52, 0.82), smoothstep(0.0, 1.0, uv.y));

  // 呼吸光球与柔和光晕
  float pulse = 0.20 + 0.025 * sin(u_time * 1.8);
  float orb = 1.0 - smoothstep(pulse - 0.008, pulse + 0.008, length(p));
  float halo = exp(-length(p) * 5.5) * 0.55;
  col += vec3(0.12, 0.72, 1.0) * (orb * 0.75 + halo);

  // 鼠标跟随光晕
  col += vec3(1.0, 0.45, 0.75) * exp(-length(p - m) * 7.0) * 0.6;

  if (u_mode == 1) {
    float r = length(p);
    float rings = 0.5 + 0.5 * sin(r * 42.0 - u_time * 3.0);
    col += vec3(0.15, 0.45, 0.8) * rings * (1.0 - smoothstep(0.0, 0.6, r)) * 0.65;
  } else if (u_mode == 2) {
    vec3 warm = mix(vec3(0.98, 0.42, 0.35), vec3(0.99, 0.78, 0.32), uv.x);
    col = mix(vec3(0.02, 0.03, 0.08), warm, 1.0 - smoothstep(pulse - 0.005, pulse + 0.005, length(p)));
  }

  fragColor = vec4(col, 1.0);
}
`;

// 3. 编译与链接着色器程序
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

// 4. 全屏三角形：VAO + VBO
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const positionLoc = gl.getAttribLocation(program, 'a_position');
gl.enableVertexAttribArray(positionLoc);
gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

// 5. 缓存 uniform 位置
const uResolution = gl.getUniformLocation(program, 'u_resolution');
const uTime = gl.getUniformLocation(program, 'u_time');
const uMouse = gl.getUniformLocation(program, 'u_mouse');
const uMode = gl.getUniformLocation(program, 'u_mode');

// 6. 鼠标与模式切换
const modeNames = ['渐变光球', '能量波纹', '暖色遮罩'];
let mode = 0;
let mouseX = 0.5;
let mouseY = 0.5;

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = 1 - (event.clientY - rect.top) / rect.height; // WebGL 原点在左下角
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Digit1') mode = 0;
  if (event.code === 'Digit2') mode = 1;
  if (event.code === 'Digit3') mode = 2;
  updateStatus();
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
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

// 8. 渲染循环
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
