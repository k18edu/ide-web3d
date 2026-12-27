const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.045, 0.07, 0.125, 1);

// TODO 1: 开启 ACES 色调映射并设置 exposure
// const ip = scene.imageProcessingConfiguration;
// ...

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.6, Math.PI / 3.2, 11, new BABYLON.Vector3(0, 0.8, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 20;

// TODO 2: 添加 HemisphereLight、DirectionalLight（autoCalcShadowZBounds）与彩色 PointLight
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.6;
const sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-1, -2, -1), scene);
sun.position = new BABYLON.Vector3(8, 12, 8);
sun.intensity = 2.0;
const fill = new BABYLON.PointLight('fill', new BABYLON.Vector3(-4, 2, 3), scene);
fill.diffuse = new BABYLON.Color3(0.25, 0.78, 1);

// TODO 3: 创建 ShadowGenerator(1024, sun)，启用 useBlurExponentialShadowMap，设置 blurKernel 与 darkness
const shadow = new BABYLON.ShadowGenerator(1024, sun);
// ...

// TODO 4: 定义 PBRMaterial 工厂函数：albedoColor / metallic / roughness / emissiveColor
function makePBR(name, r, g, b, metallic, roughness, emissive = 0.02) {
  const mat = new BABYLON.PBRMaterial(name, scene);
  // ...
  return mat;
}

// 地面与底座
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 30, height: 30 }, scene);
ground.position.y = -1.1;
ground.material = makePBR('groundMat', 0.12, 0.16, 0.26, 0.05, 0.85);
// TODO 5: ground.receiveShadows = ...

const pedestal = BABYLON.MeshBuilder.CreateBox('pedestal', { width: 9, height: 0.4, depth: 3 }, scene);
pedestal.position.y = -0.9;
pedestal.material = makePBR('pedestalMat', 0.25, 0.32, 0.45, 0.3, 0.45);
// TODO 6: shadow.addShadowCaster(pedestal)

// TODO 7: 创建三件雕塑（TorusKnot / Sphere / Box），分别赋予金色金属、青色半金属、哑光珊瑚色 PBR 材质
const knot = BABYLON.MeshBuilder.CreateTorusKnot(
  'knot', { radius: 0.7, tube: 0.18, radialSegments: 16, tubularSegments: 80, p: 2, q: 3 }, scene
);
knot.position.set(-2.8, 0.45, 0);

const sphere = BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 1.3, segments: 32 }, scene);
sphere.position.set(0, 0.45, 0);

const box = BABYLON.MeshBuilder.CreateBox('box', { size: 1.25 }, scene);
box.position.set(2.8, 0.45, 0);

// TODO 8: 创建公转发光小球 + 跟随点光，并注册阴影投射体
const orb = BABYLON.MeshBuilder.CreateSphere('orb', { diameter: 0.3, segments: 20 }, scene);
orb.material = makePBR('orbMat', 1.0, 0.82, 0.35, 0.1, 0.25, 0.9);
const orbLight = new BABYLON.PointLight('orbLight', new BABYLON.Vector3(3, 2, 0), scene);
orbLight.diffuse = new BABYLON.Color3(1, 0.7, 0.35);
orbLight.intensity = 25;
orbLight.range = 10;

// TODO 9: 动画中旋转 knot 并让 orb 绕展台公转，orbLight 跟随
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;
  // knot.rotation.y += ...
  // orb.position.set(...)
  // orbLight.position.copyFrom(orb.position)
});

// TODO 10: runRenderLoop 与 resize
