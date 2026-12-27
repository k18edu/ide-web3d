// Babylon.js 04：ParticleSystem 粒子系统与动画（全部贴图由代码生成）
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
camera.wheelDeltaPercentage = 0.01;

// 光照：半球环境光 + 火焰点光（由 Animation 驱动闪烁）+ 冷色轮廓光
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.4;
hemi.diffuse = new BABYLON.Color3(0.6, 0.72, 1);
hemi.groundColor = new BABYLON.Color3(0.14, 0.08, 0.16);

const fireLight = new BABYLON.PointLight('fireLight', new BABYLON.Vector3(0, 0.8, 0), scene);
fireLight.diffuse = new BABYLON.Color3(1, 0.55, 0.22);
fireLight.intensity = 1.6;
fireLight.range = 12;

const rimLight = new BABYLON.PointLight('rimLight', new BABYLON.Vector3(-4, 3, -4), scene);
rimLight.diffuse = new BABYLON.Color3(0.35, 0.65, 1);
rimLight.intensity = 1.0;
rimLight.range = 16;

function makeMat(name, r, g, b, emissive = 0.08) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = new BABYLON.Color3(r, g, b);
  mat.emissiveColor = new BABYLON.Color3(r * emissive, g * emissive, b * emissive);
  mat.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
  return mat;
}

// 地面、底座与火盆
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
ground.position.y = -1.2;
ground.material = makeMat('groundMat', 0.07, 0.09, 0.17, 0.02);

const pedestal = BABYLON.MeshBuilder.CreateCylinder(
  'pedestal', { diameterTop: 1.6, diameterBottom: 2.0, height: 0.3, tessellation: 32 }, scene
);
pedestal.position.y = -1.05;
pedestal.material = makeMat('pedestalMat', 0.2, 0.25, 0.38);

const brazier = BABYLON.MeshBuilder.CreateCylinder(
  'brazier', { diameterTop: 1.9, diameterBottom: 1.25, height: 0.75, tessellation: 32 }, scene
);
brazier.position.y = -0.525;
brazier.material = makeMat('brazierMat', 0.26, 0.22, 0.28);

const rim = BABYLON.MeshBuilder.CreateTorus(
  'rim', { diameter: 1.9, thickness: 0.09, tessellation: 48 }, scene
);
rim.position.y = -0.15;
rim.material = makeMat('rimMat', 0.95, 0.6, 0.25, 0.12);

// 漂浮的发光晶体：星尘粒子系统的 emitter，也是 Attribute 动画目标
const core = BABYLON.MeshBuilder.CreateIcoSphere('core', { radius: 0.34, subdivisions: 2 }, scene);
core.position.y = 2.2;
core.material = makeMat('coreMat', 0.28, 0.82, 1, 0.65);

// 用 DynamicTexture + Canvas 2D 程序化绘制粒子贴图（白色 + Alpha 渐变）
function createParticleTexture(name, withSpark) {
  const size = 64;
  const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, false);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, size, size);

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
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
  tex.update(); // 上传 canvas 到 GPU
  return tex;
}

// 火焰粒子系统
const fireTex = createParticleTexture('fireTex', false);
const fire = new BABYLON.ParticleSystem('fire', 1200, scene);
fire.particleTexture = fireTex;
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

// 星尘粒子系统：emitter 绑定晶体网格，随晶体上下漂浮
const starTex = createParticleTexture('starTex', true);
const dust = new BABYLON.ParticleSystem('stardust', 900, scene);
dust.particleTexture = starTex;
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
dust.emitRate = 120;
dust.color1 = new BABYLON.Color4(0.35, 0.85, 1, 1);
dust.color2 = new BABYLON.Color4(0.75, 0.5, 1, 1);
dust.colorDead = new BABYLON.Color4(0.1, 0.2, 0.5, 0);
dust.gravity = BABYLON.Vector3.Zero();
dust.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
dust.updateSpeed = 0.01;
dust.start();

// BABYLON.Animation：火焰光强闪烁、晶体自转与呼吸缩放
const flicker = new BABYLON.Animation(
  'flicker', 'intensity', 60,
  BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE
);
flicker.setKeys([
  { frame: 0, value: 1.2 }, { frame: 30, value: 2.0 },
  { frame: 60, value: 1.5 }, { frame: 90, value: 1.2 }
]);
const sineEase = new BABYLON.SineEase();
sineEase.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);
flicker.setEasingFunction(sineEase);
scene.beginDirectAnimation(fireLight, [flicker], 0, 90, true);

const spin = new BABYLON.Animation(
  'coreSpin', 'rotation.y', 60,
  BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE
);
spin.setKeys([{ frame: 0, value: 0 }, { frame: 240, value: Math.PI * 2 }]);
scene.beginDirectAnimation(core, [spin], 0, 240, true);

const pulse = new BABYLON.Animation(
  'corePulse', 'scaling', 60,
  BABYLON.Animation.ANIMATIONTYPE_VECTOR3, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE
);
pulse.setKeys([
  { frame: 0, value: new BABYLON.Vector3(1, 1, 1) },
  { frame: 60, value: new BABYLON.Vector3(1.18, 1.18, 1.18) },
  { frame: 120, value: new BABYLON.Vector3(1, 1, 1) }
]);
scene.beginDirectAnimation(core, [pulse], 0, 120, true);

// 每帧用 getDeltaTime() 做帧率无关的参数调制
const hud = document.getElementById('hud');
let elapsed = 0;
let hudTimer = 0;
let paused = false;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt;
  core.position.y = 2.2 + Math.sin(elapsed * 1.8) * 0.22;
  fire.emitRate = 85 + Math.sin(elapsed * 5) * 25;
  fire.gravity.y = 1.5 + Math.sin(elapsed * 3.1) * 0.3;
  hudTimer += dt;
  if (hudTimer > 0.3) {
    hudTimer = 0;
    hud.innerHTML = '<b>Babylon.js 04</b> · ParticleSystem / DynamicTexture / Animation · FPS ' +
      engine.getFps().toFixed(0) + ' · ' + (paused ? '已暂停发射' : '火焰 + 星尘');
  }
});

// 控制面板交互
const toggleBtn = document.getElementById('toggleBtn');
const burstBtn = document.getElementById('burstBtn');
const onToggle = () => {
  paused = !paused;
  if (paused) {
    fire.stop();
    dust.stop();
    toggleBtn.textContent = '继续粒子';
  } else {
    fire.start();
    dust.start();
    toggleBtn.textContent = '暂停粒子';
  }
};
const onBurst = () => {
  fire.manualEmitCount = 220;
  dust.manualEmitCount = 120;
};
toggleBtn.addEventListener('click', onToggle);
burstBtn.addEventListener('click', onBurst);

const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

// 资源清理：防止 Web IDE 反复挂载预览时泄漏 GPU 资源
function disposeApp() {
  window.removeEventListener('resize', onResize);
  toggleBtn.removeEventListener('click', onToggle);
  burstBtn.removeEventListener('click', onBurst);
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
