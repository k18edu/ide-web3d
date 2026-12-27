// 1. Engine 与 Scene
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.12, 1);

// 2. ArcRotateCamera
const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2, Math.PI / 3, 9, new BABYLON.Vector3(0, 0.5, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 20;
camera.wheelDeltaPercentage = 0.01;

// 3. 光照
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.85;
hemi.groundColor = new BABYLON.Color3(0.12, 0.14, 0.24);

const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dirLight.position = new BABYLON.Vector3(6, 10, 6);
dirLight.intensity = 1.15;

// 材质工厂
function makeMat(name, r, g, b, emissive = 0.1) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = new BABYLON.Color3(r, g, b);
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  mat.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
  return mat;
}

// 4. 地面与底座
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 20, height: 20 }, scene);
ground.position.y = -1.2;
ground.material = makeMat('groundMat', 0.09, 0.12, 0.22, 0.02);

const pedestal = BABYLON.MeshBuilder.CreateCylinder(
  'pedestal', { diameterTop: 1.8, diameterBottom: 2.2, height: 0.3, tessellation: 32 }, scene
);
pedestal.position.y = -1.05;
pedestal.material = makeMat('pedestalMat', 0.25, 0.31, 0.45);

// 5 & 6. 枢轴 + 3 个彩色基础网格
const pivot = new BABYLON.TransformNode('pivot', scene);
pivot.position.y = 0.4;

const shapeDefs = [
  { mesh: BABYLON.MeshBuilder.CreateBox('box', { size: 0.7 }, scene), color: [0.96, 0.45, 0.72] },
  { mesh: BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 0.75, segments: 24 }, scene), color: [0.2, 0.83, 0.6] },
  { mesh: BABYLON.MeshBuilder.CreateTorus('torus', { diameter: 0.8, thickness: 0.24, tessellation: 24 }, scene), color: [0.98, 0.75, 0.25] }
];
shapeDefs.forEach((def, index) => {
  const angle = (index / shapeDefs.length) * Math.PI * 2;
  def.mesh.parent = pivot;
  def.mesh.position.set(Math.cos(angle) * 2.2, 0, Math.sin(angle) * 2.2);
  def.mesh.material = makeMat('shapeMat' + index, ...def.color, 0.15);
});

const centerOrb = BABYLON.MeshBuilder.CreateSphere('centerOrb', { diameter: 0.9, segments: 24 }, scene);
centerOrb.position.y = 0.4;
centerOrb.material = makeMat('orbMat', 0.22, 0.74, 0.97, 0.4);

// 7. 帧率无关动画
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;
  pivot.rotation.y += 0.7 * dt;
  centerOrb.rotation.y += 0.5 * dt;
  centerOrb.position.y = 0.4 + Math.sin(t * 2) * 0.22;
});

// 8. 渲染循环与自适应
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
