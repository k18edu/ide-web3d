const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.045, 0.07, 0.125, 1);

// 1. ACES 色调映射
const ip = scene.imageProcessingConfiguration;
ip.toneMappingEnabled = true;
ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
ip.exposure = 1.2;
ip.contrast = 1.15;

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.6, Math.PI / 3.2, 11, new BABYLON.Vector3(0, 0.8, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 20;
camera.wheelDeltaPercentage = 0.01;

// 2. 三盏光源
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.6;
hemi.groundColor = new BABYLON.Color3(0.08, 0.1, 0.18);

const sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-1, -2, -1), scene);
sun.position = new BABYLON.Vector3(8, 12, 8);
sun.intensity = 2.2;
sun.autoCalcShadowZBounds = true;

const fill = new BABYLON.PointLight('fill', new BABYLON.Vector3(-4, 2, 3), scene);
fill.diffuse = new BABYLON.Color3(0.25, 0.78, 1);
fill.intensity = 40;
fill.range = 18;

// 3. 柔和阴影
const shadow = new BABYLON.ShadowGenerator(1024, sun);
shadow.useBlurExponentialShadowMap = true;
shadow.blurKernel = 24;
shadow.darkness = 0.35;

// 4. PBR 材质工厂
function makePBR(name, r, g, b, metallic, roughness, emissive = 0.02) {
  const mat = new BABYLON.PBRMaterial(name, scene);
  mat.albedoColor = new BABYLON.Color3(r, g, b);
  mat.metallic = metallic;
  mat.roughness = roughness;
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  return mat;
}

// 5. 地面与底座
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 30, height: 30 }, scene);
ground.position.y = -1.1;
ground.material = makePBR('groundMat', 0.12, 0.16, 0.26, 0.05, 0.85);
ground.receiveShadows = true;

const pedestal = BABYLON.MeshBuilder.CreateBox('pedestal', { width: 9, height: 0.4, depth: 3 }, scene);
pedestal.position.y = -0.9;
pedestal.material = makePBR('pedestalMat', 0.25, 0.32, 0.45, 0.3, 0.45);
shadow.addShadowCaster(pedestal);

// 6. 三件 PBR 雕塑
const knot = BABYLON.MeshBuilder.CreateTorusKnot(
  'knot', { radius: 0.7, tube: 0.18, radialSegments: 16, tubularSegments: 80, p: 2, q: 3 }, scene
);
knot.position.set(-2.8, 0.45, 0);
knot.material = makePBR('goldMat', 0.98, 0.72, 0.28, 0.7, 0.2, 0.04);
shadow.addShadowCaster(knot);

const sphere = BABYLON.MeshBuilder.CreateSphere('sphere', { diameter: 1.3, segments: 32 }, scene);
sphere.position.set(0, 0.45, 0);
sphere.material = makePBR('cyanMat', 0.2, 0.78, 0.95, 0.4, 0.3, 0.05);
shadow.addShadowCaster(sphere);

const box = BABYLON.MeshBuilder.CreateBox('box', { size: 1.25 }, scene);
box.position.set(2.8, 0.45, 0);
box.material = makePBR('coralMat', 0.94, 0.42, 0.55, 0.05, 0.85, 0.03);
shadow.addShadowCaster(box);

// 7. 公转发光小球与跟随点光
const orb = BABYLON.MeshBuilder.CreateSphere('orb', { diameter: 0.3, segments: 20 }, scene);
orb.material = makePBR('orbMat', 1.0, 0.82, 0.35, 0.1, 0.25, 0.9);
shadow.addShadowCaster(orb);

const orbLight = new BABYLON.PointLight('orbLight', new BABYLON.Vector3(3, 2, 0), scene);
orbLight.diffuse = new BABYLON.Color3(1, 0.7, 0.35);
orbLight.intensity = 25;
orbLight.range = 10;

// 8. 帧率无关动画
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;

  knot.rotation.y += 0.5 * dt;
  knot.rotation.x += 0.2 * dt;
  sphere.rotation.y += 0.35 * dt;

  const angle = t * 1.0;
  orb.position.set(Math.cos(angle) * 4.2, 1.5 + Math.sin(t * 2.2) * 0.4, Math.sin(angle) * 2.4);
  orbLight.position.copyFrom(orb.position);
});

// 9. 渲染循环与自适应
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
