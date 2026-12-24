// TODO 1: 获取 canvas，创建 Engine 与 Scene，设置深色 clearColor
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
// scene.clearColor = ...

// TODO 2: 创建 ArcRotateCamera，调用 attachControl，设置 radius 限制
const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2, Math.PI / 3, 9, new BABYLON.Vector3(0, 0.5, 0), scene
);
// camera.attachControl(...)
// camera.lowerRadiusLimit = ...
// camera.upperRadiusLimit = ...

// TODO 3: 添加 HemisphericLight 与 DirectionalLight
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);

// TODO 4: 创建地面与圆柱底座
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 20, height: 20 }, scene);
ground.position.y = -1.2;
const pedestal = BABYLON.MeshBuilder.CreateCylinder(
  'pedestal', { diameterTop: 1.8, diameterBottom: 2.2, height: 0.3, tessellation: 32 }, scene
);
pedestal.position.y = -1.05;

// TODO 5: 创建一个 TransformNode 枢轴，并把 3 个基础网格均匀摆放在周围
const pivot = new BABYLON.TransformNode('pivot', scene);
pivot.position.y = 0.4;

const shapes = [
  BABYLON.MeshBuilder.CreateBox('box', { size: 0.7 }, scene),
  BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 0.75, segments: 24 }, scene),
  BABYLON.MeshBuilder.CreateTorus('torus', { diameter: 0.8, thickness: 0.24, tessellation: 24 }, scene)
];
shapes.forEach((mesh, index) => {
  const angle = (index / shapes.length) * Math.PI * 2;
  mesh.parent = pivot;
  mesh.position.set(Math.cos(angle) * 2.2, 0, Math.sin(angle) * 2.2);
  // TODO 6: 为每个 mesh 创建不同颜色的 StandardMaterial（diffuseColor + emissiveColor）
});

// 中心浮动球
const centerOrb = BABYLON.MeshBuilder.CreateSphere('centerOrb', { diameter: 0.9, segments: 24 }, scene);
centerOrb.position.y = 0.4;
const orbMat = new BABYLON.StandardMaterial('orbMat', scene);
orbMat.diffuseColor = new BABYLON.Color3(0.22, 0.74, 0.97);
orbMat.emissiveColor = new BABYLON.Color3(0.03, 0.11, 0.16);
centerOrb.material = orbMat;

// TODO 7: 在 onBeforeRenderObservable 中用 engine.getDeltaTime()/1000 旋转 pivot 并让 centerOrb 上下浮动
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  // pivot.rotation.y += ...
  // centerOrb.position.y = ...
});

// TODO 8: 启动渲染循环并监听 resize
