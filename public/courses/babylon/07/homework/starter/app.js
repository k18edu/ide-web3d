// 作业 07 起始代码：基础场景已搭好，请补全 GlowLayer 与 DefaultRenderingPipeline 的 TODO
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

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.55;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(8, 14, 8);
dir.intensity = 1.0;

// 1. 暗色地面与远景立柱（提供景深层次，不参与辉光）
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 40, height: 40 }, scene);
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.05, 0.07, 0.13);
ground.material = groundMat;

for (let i = 0; i < 4; i++) {
  const height = 2.2 + (i % 3) * 0.9;
  const pillar = BABYLON.MeshBuilder.CreateBox(
    'pillar' + i, { width: 0.7, height, depth: 0.7 }, scene
  );
  pillar.position.set((i - 1.5) * 3.2, height / 2, -6 - (i % 2) * 3);
  const mat = new BABYLON.StandardMaterial('pillarMat' + i, scene);
  mat.diffuseColor = new BABYLON.Color3(0.12, 0.17, 0.28);
  pillar.material = mat;
}

// 2. 发光核心、光环与卫星（已给出材质工具函数）
function makeEmissiveMaterial(name, color, intensity) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color.scale(0.25);
  mat.emissiveColor = color.scale(intensity);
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
  new BABYLON.Color3(0.25, 0.95, 0.55)
];
// TODO 1: 循环创建 3 颗 CreatePolyhedron 卫星，赋予 makeEmissiveMaterial(..., 2.0) 并存入 satellites

// 3. 后期处理
// TODO 2: 创建 GlowLayer('glow', scene, { blurKernelSize: 64 })，设置 intensity = 0.85，
//         并用 addIncludedOnlyMesh 把 core / ring / satellites 全部加入辉光白名单
const glow = null;

// TODO 3: 创建 DefaultRenderingPipeline('default', true, scene, [camera])，
//         开启 fxaaEnabled、bloomEnabled（bloomThreshold / bloomWeight / bloomKernel / bloomScale）
//         与 depthOfFieldEnabled（blurLevel / focusDistance / focalLength / fStop）
const pipeline = null;

// 4. HUD 与交互
const hud = document.getElementById('hud');
const status = document.getElementById('status');
const glowBtn = document.getElementById('glowBtn');
const dofBtn = document.getElementById('dofBtn');
const focusBtn = document.getElementById('focusBtn');
const focusSteps = [9000, 15000, 24000];
let focusIndex = 1;

// TODO 4: 实现 updateHud()：按 glow.intensity 与 pipeline.depthOfFieldEnabled 更新按钮文本和 status 文本
function updateHud() {
  // ...
}

// TODO 5: 实现 toggleGlow() / toggleDof() / cycleFocus()：切换辉光强度、景深开关与对焦距离，
//         刷新 HUD，并绑定按钮 click 与 keydown（G / D / F）
function toggleGlow() {
  // ...
}
function toggleDof() {
  // ...
}
function cycleFocus() {
  // ...
}
glowBtn.addEventListener('click', toggleGlow);
// ...

// 5. 动画与性能监控
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  time += dt;

  core.rotation.y += 0.45 * dt;
  core.position.y = 1.8 + Math.sin(time * 1.4) * 0.12;
  ring.position.y = core.position.y;
  ring.rotation.y += 0.3 * dt;

  // TODO 6: 让 satellites 沿圆周公转（参考 angle = time * 0.8 + i * 2π / satellites.length）

  hudTimer += dt;
  // TODO 7: 每 0.25 秒刷新 hud.innerHTML，显示 FPS 与辉光/景深状态（scene.getEngine().getFps()）
});

// TODO 8: 启动 runRenderLoop、监听 resize，并在 beforeunload 中释放 pipeline / glow / scene / engine
engine.runRenderLoop(() => scene.render());
