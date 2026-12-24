const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.125, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2, Math.PI / 3.2, 10, new BABYLON.Vector3(0, 0.7, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 18;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.75;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(6, 10, 6);
dir.intensity = 1.1;
const point = new BABYLON.PointLight('point', new BABYLON.Vector3(0, 3, -3), scene);
point.diffuse = new BABYLON.Color3(0.4, 0.75, 1);
point.intensity = 30;
point.range = 14;

// 地面与展台
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.1, 0.14, 0.24);
groundMat.emissiveColor = new BABYLON.Color3(0.01, 0.02, 0.04);
ground.material = groundMat;

// 三个可点击的彩色立方体
const cubeDefs = [
  { name: '青色方块', color: [0.22, 0.74, 0.97], x: -2.6 },
  { name: '珊瑚方块', color: [0.96, 0.45, 0.62], x: 0 },
  { name: '薄荷方块', color: [0.2, 0.83, 0.6], x: 2.6 }
];
const cubes = cubeDefs.map((def) => {
  const base = BABYLON.MeshBuilder.CreateCylinder(
    'base-' + def.name, { diameter: 1.5, height: 0.25, tessellation: 28 }, scene
  );
  base.position.set(def.x, -0.88, 0);
  const baseMat = new BABYLON.StandardMaterial('baseMat-' + def.name, scene);
  baseMat.diffuseColor = new BABYLON.Color3(0.22, 0.28, 0.42);
  base.material = baseMat;

  const cube = BABYLON.MeshBuilder.CreateBox('cube-' + def.name, { size: 1.15 }, scene);
  cube.position.set(def.x, 0, 0);
  const mat = new BABYLON.StandardMaterial('mat-' + def.name, scene);
  mat.diffuseColor = new BABYLON.Color3(...def.color);
  mat.emissiveColor = new BABYLON.Color3(def.color[0] * 0.12, def.color[1] * 0.12, def.color[2] * 0.12);
  mat.specularColor = new BABYLON.Color3(0.55, 0.55, 0.55);
  cube.material = mat;
  cube.metadata = { label: def.name, baseColor: def.color };
  return cube;
});

// 缓存材质，便于 GUI 按钮改色
const cubeSet = new Set(cubes);

// 弹性缩放动画
function playBounce(mesh) {
  const anim = new BABYLON.Animation(
    'bounce-' + performance.now(),
    'scaling',
    60,
    BABYLON.Animation.ANIMATIONTYPE_VECTOR3,
    BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT
  );
  anim.setKeys([
    { frame: 0, value: new BABYLON.Vector3(1, 1, 1) },
    { frame: 10, value: new BABYLON.Vector3(1.35, 1.35, 1.35) },
    { frame: 24, value: new BABYLON.Vector3(0.92, 0.92, 0.92) },
    { frame: 36, value: new BABYLON.Vector3(1, 1, 1) }
  ]);
  const ease = new BABYLON.CubicEase();
  ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEOUT);
  anim.setEasingFunction(ease);
  scene.stopAnimation(mesh);
  scene.beginDirectAnimation(mesh, [anim], 0, 36, false);
}

// GUI 面板
const ui = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('ui', true, scene);
const panel = new BABYLON.GUI.StackPanel();
panel.width = '230px';
panel.isVertical = true;
panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
panel.left = '18px';
panel.top = '18px';
ui.addControl(panel);

const title = new BABYLON.GUI.TextBlock();
title.text = 'Babylon.js 交互演示';
title.color = '#38bdf8';
title.fontSize = 18;
title.fontWeight = 'bold';
title.height = '34px';
panel.addControl(title);

const status = new BABYLON.GUI.TextBlock();
status.text = '点击任意立方体试试';
status.color = '#e2e8f0';
status.fontSize = 13;
status.height = '30px';
panel.addControl(status);

function makeButton(name, text, background) {
  const btn = BABYLON.GUI.Button.CreateSimpleButton(name, text);
  btn.width = '190px';
  btn.height = '38px';
  btn.color = 'white';
  btn.background = background;
  btn.cornerRadius = 8;
  btn.thickness = 0;
  btn.fontSize = 13;
  panel.addControl(btn);
  return btn;
}

let clickCount = 0;
const recolorBtn = makeButton('recolor', '随机换色', '#2563eb');
const resetBtn = makeButton('reset', '重置视角', '#0d9488');

recolorBtn.onPointerUpObservable.add(() => {
  for (const cube of cubes) {
    const mat = cube.material;
    const r = 0.2 + Math.random() * 0.75;
    const g = 0.2 + Math.random() * 0.75;
    const b = 0.2 + Math.random() * 0.75;
    mat.diffuseColor = new BABYLON.Color3(r, g, b);
    mat.emissiveColor = new BABYLON.Color3(r * 0.12, g * 0.12, b * 0.12);
  }
  status.text = '已为三个立方体随机换色';
});

resetBtn.onPointerUpObservable.add(() => {
  camera.alpha = -Math.PI / 2;
  camera.beta = Math.PI / 3.2;
  camera.radius = 10;
  status.text = '视角已重置';
});

// 3D 拾取
scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERPICK) return;
  const pick = pointerInfo.pickInfo;
  if (!pick || !pick.hit || !pick.pickedMesh || !cubeSet.has(pick.pickedMesh)) return;

  const cube = pick.pickedMesh;
  clickCount += 1;
  status.text = '已选中：' + cube.metadata.label + '（共 ' + clickCount + ' 次）';
  playBounce(cube);
});

// 缓慢自转，使画面更有生命力
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  const t = performance.now() / 1000;
  cubes.forEach((cube, i) => {
    cube.rotation.y += (0.35 + i * 0.15) * dt;
    cube.position.y = Math.sin(t * 1.6 + i) * 0.12;
  });
});

engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
