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

// 2. 3D SDF 图元
float sdSphere(vec3 p, float r) {
  return length(p) - r;
}
float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// 3. 场景：返回 vec2(有向距离, 材质编号)
vec2 mapScene(vec3 p) {
  float ground = p.y + 1.2; // 地面 y = -1.2

  float sphere = sdSphere(p - vec3(0.0, 0.18 * sin(u_time * 1.4), 0.0), 0.75);

  float c = cos(u_time * 0.5), s = sin(u_time * 0.5);
  vec3 q = p - vec3(0.0, 0.35, 0.0);
  q.xz = mat2(c, -s, s, c) * q.xz;
  q.xy = mat2(0.8, 0.6, -0.6, 0.8) * q.xy;
  float torus = sdTorus(q, vec2(1.35, 0.10));

  float d = u_mode == 1 ? smin(sphere, torus, 0.25) : min(sphere, torus);
  if (u_mode == 2) {
    vec3 b = p - vec3(0.95, 0.0, 0.0);
    b.xz = mat2(cos(u_time), -sin(u_time), sin(u_time), cos(u_time)) * b.xz;
    d = min(d, sdBox(b, vec3(0.34)));
  }

  vec2 res = vec2(ground, 1.0);
  if (d < res.x) res = vec2(d, 2.0);
  return res;
}

// 4. Sphere Tracing 光线步进
vec2 raymarch(vec3 ro, vec3 rd) {
  float t = 0.0, matId = -1.0;
  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t;
    vec2 h = mapScene(p);
    if (h.x < 0.001) {
      matId = h.y;
      break;
    }
    t += h.x;
    if (t > 30.0) break;
  }
  return vec2(t, matId);
}

// 5. 中心差分法线与软阴影
vec3 calcNormal(vec3 p) {
  const float e = 0.001;
  vec2 h = vec2(e, 0.0);
  return normalize(vec3(
    mapScene(p + h.xyy).x - mapScene(p - h.xyy).x,
    mapScene(p + h.yxy).x - mapScene(p - h.yxy).x,
    mapScene(p + h.yyx).x - mapScene(p - h.yyx).x
  ));
}
float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0, t = 0.05;
  for (int i = 0; i < 32; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 8.0 * h / t);
    t += clamp(h, 0.02, 0.3);
    if (res < 0.005 || t > 12.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);

  // 6. 环绕相机：鼠标控制角度与俯仰
  float angle = 0.35 * u_time + (u_mouse.x - 0.5) * 2.4;
  float elev = 0.25 + (u_mouse.y - 0.5) * 0.7;
  vec3 ro = vec3(4.6 * cos(angle), 2.0 + elev * 2.0, 4.6 * sin(angle));
  vec3 ta = vec3(0.0, 0.1, 0.0);
  vec3 f = normalize(ta - ro);
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
  vec3 u = cross(f, r);
  vec3 rd = normalize(uv.x * r + uv.y * u + 1.6 * f);

  vec3 col = mix(vec3(0.03, 0.05, 0.11), vec3(0.09, 0.16, 0.30), smoothstep(-0.2, 0.6, rd.y));
  vec2 hit = raymarch(ro, rd);
  if (hit.y > 0.0) {
    float t = hit.x;
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    vec3 lightDir = normalize(vec3(0.7, 0.9, 0.5));
    float diff = max(dot(n, lightDir), 0.0);
    float sh = softShadow(p + n * 0.01, lightDir);
    vec3 halfDir = normalize(lightDir - rd);
    float spec = pow(max(dot(n, halfDir), 0.0), 48.0);
    float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

    vec3 baseColor = hit.y < 1.5 ? vec3(0.12, 0.16, 0.24) : vec3(0.18, 0.62, 0.92);
    col = baseColor * (0.18 + 0.82 * diff * sh);
    col += vec3(0.90, 0.96, 1.0) * spec * sh * 0.65;
    col += baseColor * fresnel * 0.45;
    if (hit.y < 1.5) {
      float checker = mod(floor(p.x) + floor(p.z), 2.0);
      col *= mix(0.72, 1.15, checker);
    }
    // 指数平方雾
    col = mix(col, vec3(0.03, 0.05, 0.11), 1.0 - exp(-0.012 * t * t));
  }
  fragColor = vec4(col, 1.0);
}
`;

// 7. 编译、链接与全屏三角形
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

// 8. 交互与 HUD
const modeNames = ['球体 + 圆环', '液态融合', '增加旋转方块'];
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
  statusEl.textContent = `场景：${modeNames[mode]} · 相机：${mouseX.toFixed(2)}, ${mouseY.toFixed(2)}`;
}

// 9. 自适应与渲染循环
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
