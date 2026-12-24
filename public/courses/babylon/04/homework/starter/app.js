// 作业 04 起始代码：基础场景已搭好，请补全粒子与动画 TODO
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

// 漂浮晶体：将作为星尘粒子系统的 emitter
const core = BABYLON.MeshBuilder.CreateIcoSphere('core', { radius: 0.34, subdivisions: 2 }, scene);
core.position.y = 2.2;
core.material = makeMat('coreMat', 0.28, 0.82, 1, 0.65);

// TODO 1: 用 DynamicTexture 在 64x64 canvas 上画「白色径向渐变 + 透明边缘」
// withSpark 为 true 时再画十字星芒；记得 tex.hasAlpha = true 与 tex.update()
function createSoftTexture(name, withSpark) {
  const size = 64;
  const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, false);
  const ctx = tex.getContext();
  // TODO: ctx.createRadialGradient / fillStyle / fillRect / (可选) 十字星芒
  // TODO: tex.hasAlpha = ...; tex.update();
  return tex;
}

// TODO 2: 创建火焰 ParticleSystem（容量 >= 800）
const fire = new BABYLON.ParticleSystem('fire', 1000, scene);
// fire.particleTexture = createSoftTexture('fireTex', false);
// TODO: emitter = new BABYLON.Vector3(0, -0.1, 0); minEmitBox / maxEmitBox
// TODO: direction1 / direction2（向上），minEmitPower / maxEmitPower
// TODO: minLifeTime / maxLifeTime，minSize / maxSize，emitRate
// TODO: color1 / color2 / colorDead（Color4），gravity 向上，blendMode = BLENDMODE_ADD
// fire.start();

// TODO 3: 创建星尘 ParticleSystem（容量 >= 500），emitter 设为 core 网格
const dust = new BABYLON.ParticleSystem('stardust', 700, scene);
// dust.particleTexture = createSoftTexture('starTex', true);
// dust.emitter = core;
// TODO: minEmitBox / maxEmitBox，青紫色 color1 / color2 / colorDead
// TODO: 较长生命周期(2~4秒)、较小尺寸、BLENDMODE_ADD，然后 dust.start();

// TODO 4: 用 BABYLON.Animation 让 fireLight.intensity 闪烁（ANIMATIONTYPE_FLOAT + 缓动）
// 提示：new BABYLON.Animation('flicker', 'intensity', 60, ...)
//       anim.setKeys([...]); scene.beginDirectAnimation(fireLight, [anim], 0, 90, true);

// TODO 5: 在 onBeforeRenderObservable 中用 engine.getDeltaTime()/1000
// 让 core.position.y 上下浮动，并用正弦动态修改 fire.emitRate
let elapsed = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt;
  // core.position.y = ...
  // fire.emitRate = ...
});

// TODO 6: 启动渲染循环、监听 resize，并在 beforeunload 中释放资源
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
