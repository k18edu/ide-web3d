// Babylon.js 07：GlowLayer / DefaultRenderingPipeline 辉光与景深
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.024, 0.04, 0.086, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.6, Math.PI / 3.1, 15, new BABYLON.Vector3(0, 1.5, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 6;
camera.upperRadiusLimit = 30;
camera.wheelDeltaPercentage = 0.01;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.55;
hemi.diffuse = new BABYLON.Color3(0.75, 0.86, 1);
hemi.groundColor = new BABYLON.Color3(0.08, 0.12, 0.22);

const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(8, 14, 8);
dir.intensity = 1.0;

// 1. 暗色场景：地面与远景立柱提供景深层次，不参与辉光
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 40, height: 40 }, scene);
ground.position.y = -0.02;
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.05, 0.07, 0.13);
groundMat.specularColor = new BABYLON.Color3(0.05, 0.08, 0.12);
ground.material = groundMat;

for (let i = 0; i < 6; i++) {
  const height = 2.2 + (i % 3) * 0.9;
  const pillar = BABYLON.MeshBuilder.CreateBox(
    'pillar' + i,
    { width: 0.7, height, depth: 0.7 },
    scene
  );
  pillar.position.set((i - 2.5) * 3.2, height / 2, -5 - (i % 2) * 3.5);
  const mat = new BABYLON.StandardMaterial('pillarMat' + i, scene);
  mat.diffuseColor = new BABYLON.Color3(0.12, 0.17, 0.28);
  pillar.material = mat;
}

// 2. 程序化自发光网格：emissiveColor 分量可大于 1，配合 HDR 管线产生辉光
function makeEmissiveMaterial(name, color, intensity) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color.scale(0.25);
  mat.emissiveColor = color.scale(intensity);
  mat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
  return mat;
}

const core = BABYLON.MeshBuilder.CreateIcoSphere('core', { radius: 1.25, subdivisions: 2 }, scene);
core.position.y = 1.8;
core.material = makeEmissiveMaterial('coreMat', new BABYLON.Color3(0.22, 0.74, 1.0), 1.8);

const ring = BABYLON.MeshBuilder.CreateTorus(
  'ring', { diameter: 4.2, thickness: 0.09, tessellation: 64 }, scene
);
ring.position.y = 1.8;
ring.material = makeEmissiveMaterial('ringMat', new BABYLON.Color3(0.2, 0.95, 0.92), 1.5);

const satellites = [];
const palette = [
  new BABYLON.Color3(1.0, 0.35, 0.55),
  new BABYLON.Color3(1.0, 0.75, 0.25),
  new BABYLON.Color3(0.25, 0.95, 0.55),
  new BABYLON.Color3(0.65, 0.45, 1.0)
];
for (let i = 0; i < palette.length; i++) {
  const sat = BABYLON.MeshBuilder.CreatePolyhedron('sat' + i, { type: 1, size: 0.3 }, scene);
  sat.material = makeEmissiveMaterial('satMat' + i, palette[i], 2.0);
  satellites.push(sat);
}

// 3. GlowLayer：按 emissiveColor 提取发光轮廓，addIncludedOnlyMesh 限定只辉光这些网格
const glow = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 64 });
glow.intensity = 0.85;
glow.addIncludedOnlyMesh(core);
glow.addIncludedOnlyMesh(ring);
for (const sat of satellites) glow.addIncludedOnlyMesh(sat);

// 4. DefaultRenderingPipeline：HDR 管线，统一提供 Bloom、景深与 FXAA
const pipeline = new BABYLON.DefaultRenderingPipeline('default', true, scene, [camera]);
pipeline.samples = 4;
pipeline.fxaaEnabled = true;
pipeline.bloomEnabled = true;
pipeline.bloomThreshold = 0.75;
pipeline.bloomWeight = 0.35;
pipeline.bloomKernel = 48;
pipeline.bloomScale = 0.5;
pipeline.depthOfFieldEnabled = true;
pipeline.depthOfFieldBlurLevel = BABYLON.DepthOfFieldEffectBlurLevel.Medium;
pipeline.depthOfField.focusDistance = 15000; // 单位毫米：15 个场景单位
pipeline.depthOfField.focalLength = 50;
pipeline.depthOfField.fStop = 1.8;

// 5. HUD 与交互：G / D 键切换辉光与景深，按钮切换对焦距离
const hud = document.getElementById('hud');
const status = document.getElementById('status');
const glowBtn = document.getElementById('glowBtn');
const dofBtn = document.getElementById('dofBtn');
const focusBtn = document.getElementById('focusBtn');
const focusSteps = [8000, 15000, 24000]; // 近 / 中 / 远
let focusIndex = 1;

function updateHud() {
  glowBtn.textContent = glow.intensity > 0 ? '关闭辉光' : '开启辉光';
  dofBtn.textContent = pipeline.depthOfFieldEnabled ? '关闭景深' : '开启景深';
  status.textContent =
    'GlowLayer：' + (glow.intensity > 0 ? '开' : '关') +
    ' · 管线 Bloom：' + (pipeline.bloomEnabled ? '开' : '关') +
    ' · 景深：' + (pipeline.depthOfFieldEnabled ? '开' : '关') +
    ' · 对焦 ' + (pipeline.depthOfField.focusDistance / 1000).toFixed(0) + ' m';
}

function toggleGlow() {
  glow.intensity = glow.intensity > 0 ? 0 : 0.85;
  updateHud();
}
function toggleDof() {
  pipeline.depthOfFieldEnabled = !pipeline.depthOfFieldEnabled;
  updateHud();
}
function cycleFocus() {
  focusIndex = (focusIndex + 1) % focusSteps.length;
  pipeline.depthOfField.focusDistance = focusSteps[focusIndex];
  updateHud();
}
function onKeyDown(event) {
  if (event.code === 'KeyG') toggleGlow();
  if (event.code === 'KeyD') toggleDof();
  if (event.code === 'KeyF') cycleFocus();
}
glowBtn.addEventListener('click', toggleGlow);
dofBtn.addEventListener('click', toggleDof);
focusBtn.addEventListener('click', cycleFocus);
window.addEventListener('keydown', onKeyDown);
updateHud();

// 6. 动画：onBeforeRenderObservable 中用累计时间驱动自转与公转
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  time += dt;

  core.rotation.y += 0.45 * dt;
  core.rotation.x += 0.18 * dt;
  core.position.y = 1.8 + Math.sin(time * 1.4) * 0.12;
  ring.position.y = core.position.y;
  ring.rotation.x = Math.PI * 0.35 + Math.sin(time * 0.6) * 0.18;
  ring.rotation.y += 0.3 * dt;

  satellites.forEach((sat, i) => {
    const angle = time * 0.8 + (i * Math.PI * 2) / satellites.length;
    const radius = 2.7 + Math.sin(time * 1.1 + i) * 0.25;
    sat.position.set(
      Math.cos(angle) * radius,
      core.position.y + Math.sin(time * 1.6 + i * 1.3) * 0.55,
      Math.sin(angle) * radius
    );
    sat.rotation.y += 1.2 * dt;
  });

  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    hud.innerHTML = '<b>Babylon.js 07</b> · GlowLayer + DefaultRenderingPipeline · FPS ' +
      scene.getEngine().getFps().toFixed(0) +
      ' · Bloom ' + (pipeline.bloomEnabled ? '开' : '关') +
      ' · 景深 ' + (pipeline.depthOfFieldEnabled ? '开' : '关');
  }
});

const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

function disposeApp() {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKeyDown);
  glowBtn.removeEventListener('click', toggleGlow);
  dofBtn.removeEventListener('click', toggleDof);
  focusBtn.removeEventListener('click', cycleFocus);
  pipeline.dispose();
  glow.dispose();
  scene.dispose();
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener('beforeunload', disposeApp);
window.disposeCourseDemo = disposeApp;
