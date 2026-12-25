// 1. 引擎、场景、相机与基础光照
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.02, 0.04, 0.09, 1);

const camera = new BABYLON.ArcRotateCamera('camera', -Math.PI / 2, Math.PI / 2.7, 9, new BABYLON.Vector3(0, 1.8, 0), scene);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4.5;
camera.upperRadiusLimit = 18;
camera.wheelDeltaPercentage = 0.01;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0.2, 1, 0.1), scene);
hemi.intensity = 0.55;
hemi.diffuse = new BABYLON.Color3(0.68, 0.8, 1);

// 2. 地面与网格线，衬托全息主体
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 26, height: 26 }, scene);
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.03, 0.05, 0.1);
groundMat.specularColor = new BABYLON.Color3(0.04, 0.08, 0.14);
ground.material = groundMat;

const gridLines = [];
for (let i = -12; i <= 12; i += 2) {
  gridLines.push([new BABYLON.Vector3(i, 0.01, -12), new BABYLON.Vector3(i, 0.01, 12)]);
  gridLines.push([new BABYLON.Vector3(-12, 0.01, i), new BABYLON.Vector3(12, 0.01, i)]);
}
const grid = BABYLON.MeshBuilder.CreateLineSystem('grid', { lines: gridLines }, scene);
grid.color = new BABYLON.Color3(0.12, 0.32, 0.5);
grid.alpha = 0.45;

// 3. 注册 GLSL 顶点/片元着色器到 ShadersStore
BABYLON.Effect.ShadersStore['energyVertexShader'] = `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 world;
  uniform mat4 worldViewProjection;
  varying vec3 vPositionW;
  varying vec3 vNormalW;
  void main(void) {
    vec4 worldPos = world * vec4(position, 1.0);
    vPositionW = worldPos.xyz;
    vNormalW = normalize((world * vec4(normal, 0.0)).xyz);
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;

BABYLON.Effect.ShadersStore['energyFragmentShader'] = `
  precision highp float;
  varying vec3 vPositionW;
  varying vec3 vNormalW;
  uniform vec3 cameraPosition;
  uniform vec3 glowColor;
  uniform float time;
  uniform float scanSpeed;
  uniform float scanEnabled;
  void main(void) {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPositionW);
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.5);
    float wave = 0.5 + 0.5 * sin(vPositionW.y * 6.0 - time * 2.2);
    float scan = 0.0;
    if (scanEnabled > 0.5) {
      scan = smoothstep(0.86, 1.0, 0.5 + 0.5 * sin((vPositionW.y - time * scanSpeed) * 14.0));
    }
    vec3 color = glowColor * (0.25 + 0.35 * wave)
               + glowColor * fresnel * 1.6
               + vec3(0.85, 0.95, 1.0) * scan * 0.65;
    float alpha = clamp(0.42 + fresnel * 0.55 + scan * 0.25, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

// 4. 创建 ShaderMaterial 并应用全息能量球
const presets = [
  { name: '青蓝', color: new BABYLON.Color3(0.22, 0.74, 1.0) },
  { name: '霓虹粉', color: new BABYLON.Color3(1.0, 0.36, 0.62) },
  { name: '极光绿', color: new BABYLON.Color3(0.32, 0.95, 0.62) }
];
let presetIndex = 0;
let scanEnabled = true;

const energyMat = new BABYLON.ShaderMaterial(
  'energy',
  scene,
  { vertex: 'energy', fragment: 'energy' },
  {
    attributes: ['position', 'normal', 'uv'],
    uniforms: ['world', 'worldViewProjection', 'cameraPosition', 'time', 'glowColor', 'scanSpeed', 'scanEnabled'],
    needAlphaBlending: true
  }
);
energyMat.backFaceCulling = false;
energyMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
energyMat.onError = (effect, errors) => console.error('Shader compile failed:', errors);
energyMat.setColor3('glowColor', presets[presetIndex].color);
energyMat.setFloat('scanSpeed', 0.9);
energyMat.setFloat('scanEnabled', scanEnabled ? 1 : 0);
energyMat.setFloat('time', 0);

const core = BABYLON.MeshBuilder.CreateSphere('core', { diameter: 2.6, segments: 48 }, scene);
core.position.y = 1.8;
core.material = energyMat;

// 5. 外层线框与能量环（标准材质，与自定义着色器形成对比）
const shell = BABYLON.MeshBuilder.CreateIcoSphere('shell', { radius: 1.85, subdivisions: 2 }, scene);
shell.position.y = 1.8;
const shellMat = new BABYLON.StandardMaterial('shellMat', scene);
shellMat.wireframe = true;
shellMat.disableLighting = true;
shellMat.emissiveColor = new BABYLON.Color3(0.16, 0.42, 0.65);
shell.material = shellMat;

const ringMat = new BABYLON.StandardMaterial('ringMat', scene);
ringMat.disableLighting = true;
ringMat.emissiveColor = new BABYLON.Color3(0.22, 0.72, 1.0);

const ringA = BABYLON.MeshBuilder.CreateTorus('ringA', { diameter: 4.6, thickness: 0.035, tessellation: 64 }, scene);
ringA.position.y = 1.8;
ringA.rotation.x = Math.PI / 2;
ringA.material = ringMat;

const ringB = BABYLON.MeshBuilder.CreateTorus('ringB', { diameter: 5.4, thickness: 0.025, tessellation: 64 }, scene);
ringB.position.y = 1.8;
ringB.rotation.z = Math.PI / 3;
ringB.material = ringMat;

// 6. HUD 与交互
const statusEl = document.getElementById('status');
const scanBtn = document.getElementById('scanBtn');
const colorBtn = document.getElementById('colorBtn');

function updateStatus() {
  statusEl.textContent = `配色：${presets[presetIndex].name} · 扫描线：${scanEnabled ? '开' : '关'} · FPS ${engine.getFps().toFixed(0)}`;
}

function toggleScan() {
  scanEnabled = !scanEnabled;
  energyMat.setFloat('scanEnabled', scanEnabled ? 1 : 0);
  scanBtn.textContent = scanEnabled ? '关闭扫描线' : '开启扫描线';
  updateStatus();
}

function cycleColor(index = (presetIndex + 1) % presets.length) {
  presetIndex = index;
  energyMat.setColor3('glowColor', presets[presetIndex].color);
  ringMat.emissiveColor = presets[presetIndex].color.scale(0.9);
  shellMat.emissiveColor = presets[presetIndex].color.scale(0.4);
  updateStatus();
}

scanBtn.addEventListener('click', toggleScan);
colorBtn.addEventListener('click', () => cycleColor());
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyS') toggleScan();
  if (event.code === 'Digit1') cycleColor(0);
  if (event.code === 'Digit2') cycleColor(1);
  if (event.code === 'Digit3') cycleColor(2);
});

// 7. 帧率无关动画：每帧更新 time 与 cameraPosition uniform
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  time += dt;
  energyMat.setFloat('time', time);
  energyMat.setVector3('cameraPosition', camera.position);

  core.rotation.y += 0.25 * dt;
  shell.rotation.y -= 0.18 * dt;
  shell.rotation.x += 0.08 * dt;
  ringA.rotation.y += 0.35 * dt;
  ringB.rotation.x -= 0.28 * dt;

  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    updateStatus();
  }
});

updateStatus();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
window.addEventListener('beforeunload', () => {
  scene.dispose();
  engine.dispose();
});
