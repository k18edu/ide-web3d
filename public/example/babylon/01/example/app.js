// Babylon.js 通过 CDN 暴露全局 BABYLON，无需 import
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.12, 1);

// 弧旋转相机：alpha 水平角、beta 俯仰角、radius 距离
const camera = new BABYLON.ArcRotateCamera(
  'camera',
  -Math.PI / 3,
  Math.PI / 3.2,
  10,
  new BABYLON.Vector3(0, 1, 0),
  scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 22;
camera.wheelDeltaPercentage = 0.01;
camera.lowerBetaLimit = 0.2;
camera.upperBetaLimit = Math.PI / 2.05;

// 光照：半球环境光 + 方向光 + 点光
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.75;
hemi.diffuse = new BABYLON.Color3(0.75, 0.88, 1);
hemi.groundColor = new BABYLON.Color3(0.12, 0.14, 0.25);

const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dirLight.position = new BABYLON.Vector3(8, 12, 8);
dirLight.intensity = 1.1;

const accent = new BABYLON.PointLight('accent', new BABYLON.Vector3(-3, 2, -3), scene);
accent.diffuse = new BABYLON.Color3(0.96, 0.45, 0.72);
accent.intensity = 0.8;

// 材质工厂：全部用代码生成颜色，无外部贴图
function makeMat(name, r, g, b, emissive = 0.08) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = new BABYLON.Color3(r, g, b);
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  mat.specularColor = new BABYLON.Color3(0.55, 0.55, 0.55);
  mat.specularPower = 48;
  return mat;
}

const groundMat = makeMat('groundMat', 0.09, 0.12, 0.22, 0.02);
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
ground.material = groundMat;
ground.position.y = -1.2;

// 代码绘制网格辅助线
const gridLines = [];
for (let i = -10; i <= 10; i += 2) {
  gridLines.push([
    new BABYLON.Vector3(i, -1.18, -10),
    new BABYLON.Vector3(i, -1.18, 10)
  ]);
  gridLines.push([
    new BABYLON.Vector3(-10, -1.18, i),
    new BABYLON.Vector3(10, -1.18, i)
  ]);
}
const grid = BABYLON.MeshBuilder.CreateLineSystem('grid', { lines: gridLines }, scene);
grid.color = new BABYLON.Color3(0.16, 0.42, 0.62);
grid.alpha = 0.55;

// 底座与中心发光核心
const pedestal = BABYLON.MeshBuilder.CreateCylinder(
  'pedestal', { diameterTop: 2.0, diameterBottom: 2.4, height: 0.35, tessellation: 32 }, scene
);
pedestal.position.y = -1.0;
pedestal.material = makeMat('pedestalMat', 0.22, 0.28, 0.42);

const core = BABYLON.MeshBuilder.CreateIcoSphere('core', { radius: 0.7, subdivisions: 2 }, scene);
core.position.y = 0.7;
core.material = makeMat('coreMat', 0.22, 0.74, 0.97, 0.45);

const halo = BABYLON.MeshBuilder.CreateTorus('halo', { diameter: 2.6, thickness: 0.08, tessellation: 48 }, scene);
halo.position.y = 0.7;
halo.rotation.x = Math.PI / 2.6;
halo.material = makeMat('haloMat', 0.98, 0.75, 0.25, 0.35);

// 用 TransformNode 组织 4 个基础几何体，整体绕中心旋转
const pivot = new BABYLON.TransformNode('pivot', scene);
pivot.position.y = 0.7;

const shapeDefs = [
  { name: 'box', create: () => BABYLON.MeshBuilder.CreateBox('box', { size: 0.65 }, scene), color: [0.96, 0.45, 0.72] },
  { name: 'sphere', create: () => BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 0.68, segments: 24 }, scene), color: [0.2, 0.83, 0.6] },
  { name: 'cylinder', create: () => BABYLON.MeshBuilder.CreateCylinder('cylinder', { diameter: 0.6, height: 0.8, tessellation: 20 }, scene), color: [0.51, 0.55, 0.98] },
  { name: 'torus', create: () => BABYLON.MeshBuilder.CreateTorus('smallTorus', { diameter: 0.72, thickness: 0.2, tessellation: 24 }, scene), color: [0.98, 0.75, 0.25] }
];

shapeDefs.forEach((def, index) => {
  const mesh = def.create();
  mesh.parent = pivot;
  mesh.material = makeMat(def.name + 'Mat', ...def.color, 0.12);
  const angle = (index / shapeDefs.length) * Math.PI * 2;
  mesh.position.set(Math.cos(angle) * 2.3, 0, Math.sin(angle) * 2.3);
});

// 每帧更新：使用 engine.getDeltaTime() 保持帧率无关
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;
  pivot.rotation.y += 0.55 * dt;
  core.rotation.y += 0.8 * dt;
  core.rotation.x += 0.35 * dt;
  halo.rotation.z += 0.4 * dt;
  core.position.y = 0.7 + Math.sin(t * 1.6) * 0.16;
  accent.position.x = Math.cos(t * 1.2) * 3.5;
  accent.position.z = Math.sin(t * 1.2) * 3.5;
});

engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
