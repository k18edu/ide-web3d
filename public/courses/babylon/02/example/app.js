const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.045, 0.07, 0.125, 1);

// ACES 色调映射：压缩 PBR 高光，避免过曝
const ip = scene.imageProcessingConfiguration;
ip.toneMappingEnabled = true;
ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
ip.exposure = 1.2;
ip.contrast = 1.15;

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.8, Math.PI / 3.1, 10, new BABYLON.Vector3(0, 1.2, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 20;
camera.wheelDeltaPercentage = 0.01;

// 三盏光源：半球补光 + 投影主光 + 青色点光
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.55;
hemi.diffuse = new BABYLON.Color3(0.72, 0.84, 1);
hemi.groundColor = new BABYLON.Color3(0.08, 0.1, 0.18);

const sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-1, -2, -1), scene);
sun.position = new BABYLON.Vector3(8, 13, 8);
sun.intensity = 2.2;
sun.autoCalcShadowZBounds = true;

const fill = new BABYLON.PointLight('fill', new BABYLON.Vector3(-4, 2, 3), scene);
fill.diffuse = new BABYLON.Color3(0.25, 0.78, 1);
fill.intensity = 45;
fill.range = 18;

// 柔和阴影生成器
const shadow = new BABYLON.ShadowGenerator(1024, sun);
shadow.useBlurExponentialShadowMap = true;
shadow.blurKernel = 24;
shadow.darkness = 0.35;

// PBR 材质工厂
function makePBR(name, r, g, b, metallic, roughness, emissive = 0.02) {
  const mat = new BABYLON.PBRMaterial(name, scene);
  mat.albedoColor = new BABYLON.Color3(r, g, b);
  mat.metallic = metallic;
  mat.roughness = roughness;
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  return mat;
}

// 接收阴影的地面
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 28, height: 28 }, scene);
ground.position.y = -1.1;
ground.material = makePBR('groundMat', 0.12, 0.16, 0.26, 0.05, 0.85);
ground.receiveShadows = true;

// 展台底座
const pedestal = BABYLON.MeshBuilder.CreateCylinder(
  'pedestal', { diameterTop: 2.2, diameterBottom: 2.6, height: 0.4, tessellation: 48 }, scene
);
pedestal.position.y = -0.9;
pedestal.material = makePBR('pedestalMat', 0.25, 0.32, 0.45, 0.35, 0.4);
shadow.addShadowCaster(pedestal);

// 主角：金色环面纽结（高金属度、低粗糙度）
const knot = BABYLON.MeshBuilder.CreateTorusKnot(
  'knot', { radius: 0.9, tube: 0.24, radialSegments: 16, tubularSegments: 96, p: 2, q: 3 }, scene
);
knot.position.y = 0.9;
knot.material = makePBR('goldMat', 0.98, 0.72, 0.28, 0.72, 0.2, 0.04);
shadow.addShadowCaster(knot);

// 青色半金属球（中等粗糙度）
const sphere = BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 1.0, segments: 32 }, scene);
sphere.position.set(-2.8, -0.5, 0.6);
sphere.material = makePBR('cyanMat', 0.2, 0.78, 0.95, 0.45, 0.28, 0.05);
shadow.addShadowCaster(sphere);

// 哑光陶土圆柱（低金属度、高粗糙度）
const matte = BABYLON.MeshBuilder.CreateCylinder(
  'matte', { diameter: 0.9, height: 1.4, tessellation: 32 }, scene
);
matte.position.set(2.8, -0.4, -0.4);
matte.material = makePBR('matteMat', 0.94, 0.42, 0.55, 0.05, 0.82, 0.03);
shadow.addShadowCaster(matte);

// 绕行发光球：同时提供动态补光与移动阴影
const orb = BABYLON.MeshBuilder.CreateSphere('orb', { diameter: 0.36, segments: 20 }, scene);
orb.material = makePBR('orbMat', 1.0, 0.8, 0.35, 0.1, 0.25, 0.9);
shadow.addShadowCaster(orb);

const orbLight = new BABYLON.PointLight('orbLight', new BABYLON.Vector3(3, 2, 0), scene);
orbLight.diffuse = new BABYLON.Color3(1, 0.65, 0.3);
orbLight.intensity = 25;
orbLight.range = 10;

scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;
  knot.rotation.y += 0.45 * dt;
  knot.rotation.x += 0.18 * dt;
  sphere.rotation.y -= 0.4 * dt;

  const angle = t * 1.1;
  orb.position.set(Math.cos(angle) * 3.4, 1.5 + Math.sin(t * 2) * 0.5, Math.sin(angle) * 3.4);
  orbLight.position.copyFrom(orb.position);
});

engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
