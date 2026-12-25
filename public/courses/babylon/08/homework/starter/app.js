// 1. 引擎、场景、相机与基础光照（已给出）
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

// 2. 地面与网格线（已给出）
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

// 3. 配色预设与交互状态（已给出）
const presets = [
  { name: '青蓝', color: new BABYLON.Color3(0.22, 0.74, 1.0) },
  { name: '霓虹粉', color: new BABYLON.Color3(1.0, 0.36, 0.62) },
  { name: '极光绿', color: new BABYLON.Color3(0.32, 0.95, 0.62) }
];
let presetIndex = 0;
let scanEnabled = true;

// TODO 1: 向 BABYLON.Effect.ShadersStore 注册 'energyVertexShader'：
//   attribute position / normal，uniform world / worldViewProjection，
//   输出 varying vPositionW 与 vNormalW（法线用 (world * vec4(normal, 0.0)).xyz）
// TODO 2: 注册 'energyFragmentShader'：声明 cameraPosition / glowColor / time / scanSpeed / scanEnabled，
//   计算菲涅尔 + 纵向波纹 + smoothstep 扫描线，输出带 alpha 的 gl_FragColor
const energyMat = new BABYLON.StandardMaterial('placeholder', scene);

// TODO 3: 把 energyMat 换成 BABYLON.ShaderMaterial('energy', scene, { vertex: 'energy', fragment: 'energy' }, options)，
//   attributes 包含 position / normal，uniforms 列出全部 uniform，needAlphaBlending: true；
//   设置 backFaceCulling = false、alphaMode = BABYLON.Engine.ALPHA_ADD、onError 回调
// TODO 4: 用 setColor3('glowColor', ...)、setFloat('scanSpeed', 0.9)、setFloat('scanEnabled', 1) 初始化 uniform
const core = BABYLON.MeshBuilder.CreateSphere('core', { diameter: 2.6, segments: 48 }, scene);
core.position.y = 1.8;
core.material = energyMat;

// 4. 外层线框与能量环（已给出）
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

// 5. HUD 与交互
const statusEl = document.getElementById('status');
const scanBtn = document.getElementById('scanBtn');
const colorBtn = document.getElementById('colorBtn');

function updateStatus() {
  statusEl.textContent = `配色：${presets[presetIndex].name} · 扫描线：${scanEnabled ? '开' : '关'} · FPS ${engine.getFps().toFixed(0)}`;
}

// TODO 5: 实现 toggleScan()：反转 scanEnabled、energyMat.setFloat('scanEnabled', ...)、更新按钮文字与 HUD
function toggleScan() {
  // ...
}

// TODO 6: 实现 cycleColor(index)：切换 presetIndex、energyMat.setColor3('glowColor', ...)，
//   同步 ringMat / shellMat 的 emissiveColor 并刷新 HUD
function cycleColor(index) {
  // ...
}

scanBtn.addEventListener('click', toggleScan);
colorBtn.addEventListener('click', () => cycleColor((presetIndex + 1) % presets.length));

// TODO 7: 监听 keydown：S 键切换扫描线，1/2/3 键分别应用 0/1/2 号配色
window.addEventListener('keydown', (event) => {
  // ...
});

// 6. 帧率无关动画：每帧更新 uniform 与网格旋转
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  time += dt;
  // TODO 8: 每帧调用 energyMat.setFloat('time', time) 与 energyMat.setVector3('cameraPosition', camera.position)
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

// 7. 渲染循环、自适应与资源清理（已给出）
updateStatus();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
window.addEventListener('beforeunload', () => {
  scene.dispose();
  engine.dispose();
});
