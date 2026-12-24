// 作业 04 参考答案：程序化粒子篝火 + 跟随晶体的星尘
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.03, 0.04, 0.1, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.2, Math.PI / 3.1, 10.5, new BABYLON.Vector3(0, 0.8, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4.5;
camera.upperRadiusLimit = 22;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.4;
const fireLight = new BABYLON.PointLight('fireLight', new BABYLON.Vector3(0, 0.8, 0), scene);
fireLight.diffuse = new BABYLON.Color3(1, 0.55, 0.22);
fireLight.intensity = 1.6;
fireLight.range = 12;

function makeMat(name, r, g, b, emissive = 0.08) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = new BABYLON.Color3(r, g, b);
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  return mat;
}

const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
ground.position.y = -1.2;
ground.material = makeMat('groundMat', 0.07, 0.09, 0.17, 0.02);

const brazier = BABYLON.MeshBuilder.CreateCylinder(
  'brazier', { diameterTop: 1.9, diameterBottom: 1.25, height: 0.75, tessellation: 32 }, scene
);
brazier.position.y = -0.525;
brazier.material = makeMat('brazierMat', 0.26, 0.22, 0.28);

const core = BABYLON.MeshBuilder.CreateIcoSphere('core', { radius: 0.34, subdivisions: 2 }, scene);
core.position.y = 2.2;
core.material = makeMat('coreMat', 0.28, 0.82, 1, 0.65);

// 1. DynamicTexture 程序化粒子贴图
function createSoftTexture(name, withSpark) {
  const size = 64;
  const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, false);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  if (withSpark) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.lineTo(32, 58);
    ctx.moveTo(6, 32);
    ctx.lineTo(58, 32);
    ctx.stroke();
  }
  tex.hasAlpha = true;
  tex.update();
  return tex;
}

// 2. 火焰粒子系统
const fire = new BABYLON.ParticleSystem('fire', 1000, scene);
fire.particleTexture = createSoftTexture('fireTex', false);
fire.emitter = new BABYLON.Vector3(0, -0.1, 0);
fire.minEmitBox = new BABYLON.Vector3(-0.5, 0, -0.5);
fire.maxEmitBox = new BABYLON.Vector3(0.5, 0.05, 0.5);
fire.direction1 = new BABYLON.Vector3(-0.3, 2.0, -0.3);
fire.direction2 = new BABYLON.Vector3(0.3, 3.2, 0.3);
fire.minEmitPower = 0.6;
fire.maxEmitPower = 1.3;
fire.minLifeTime = 0.5;
fire.maxLifeTime = 1.1;
fire.minSize = 0.07;
fire.maxSize = 0.18;
fire.emitRate = 90;
fire.color1 = new BABYLON.Color4(1, 0.18, 0.02, 0.28);
fire.color2 = new BABYLON.Color4(1, 0.55, 0.08, 0.3);
fire.colorDead = new BABYLON.Color4(0.2, 0.02, 0, 0);
fire.gravity = new BABYLON.Vector3(0, 1.2, 0);
fire.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
fire.updateSpeed = 0.012;
fire.addSizeGradient(0, 0.3);
fire.addSizeGradient(0.4, 1.0);
fire.addSizeGradient(1, 0.1);
fire.start();

// 3. 星尘粒子系统：发射器跟随晶体网格
const dust = new BABYLON.ParticleSystem('stardust', 700, scene);
dust.particleTexture = createSoftTexture('starTex', true);
dust.emitter = core;
dust.minEmitBox = new BABYLON.Vector3(-0.9, -0.9, -0.9);
dust.maxEmitBox = new BABYLON.Vector3(0.9, 0.9, 0.9);
dust.direction1 = new BABYLON.Vector3(-0.12, -0.04, -0.12);
dust.direction2 = new BABYLON.Vector3(0.12, 0.18, 0.12);
dust.minEmitPower = 0.05;
dust.maxEmitPower = 0.25;
dust.minLifeTime = 2.0;
dust.maxLifeTime = 4.0;
dust.minSize = 0.05;
dust.maxSize = 0.13;
dust.emitRate = 110;
dust.color1 = new BABYLON.Color4(0.35, 0.85, 1, 1);
dust.color2 = new BABYLON.Color4(0.75, 0.5, 1, 1);
dust.colorDead = new BABYLON.Color4(0.1, 0.2, 0.5, 0);
dust.gravity = BABYLON.Vector3.Zero();
dust.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
dust.updateSpeed = 0.01;
dust.start();

// 4. Animation：火光闪烁 + 晶体自转
const flicker = new BABYLON.Animation(
  'flicker', 'intensity', 60,
  BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE
);
flicker.setKeys([
  { frame: 0, value: 1.2 }, { frame: 30, value: 2.0 },
  { frame: 60, value: 1.5 }, { frame: 90, value: 1.2 }
]);
const ease = new BABYLON.SineEase();
ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);
flicker.setEasingFunction(ease);
scene.beginDirectAnimation(fireLight, [flicker], 0, 90, true);

const spin = new BABYLON.Animation(
  'coreSpin', 'rotation.y', 60,
  BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE
);
spin.setKeys([{ frame: 0, value: 0 }, { frame: 240, value: Math.PI * 2 }]);
scene.beginDirectAnimation(core, [spin], 0, 240, true);

// 5. 每帧帧率无关更新
let elapsed = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt;
  core.position.y = 2.2 + Math.sin(elapsed * 1.8) * 0.22;
  fire.emitRate = 85 + Math.sin(elapsed * 5) * 25;
});

// 6. 渲染循环、resize 与资源清理
const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

function disposeApp() {
  window.removeEventListener('resize', onResize);
  scene.stopAnimation(fireLight);
  scene.stopAnimation(core);
  fire.dispose();
  dust.dispose();
  scene.dispose();
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener('beforeunload', disposeApp);
window.disposeCourseDemo = disposeApp;
