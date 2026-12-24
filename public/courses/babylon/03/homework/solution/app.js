const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.125, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2, Math.PI / 3.2, 10, new BABYLON.Vector3(0, 0.2, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 18;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.75;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(6, 10, 6);
dir.intensity = 1.1;

const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.1, 0.14, 0.24);
ground.material = groundMat;

// 三个可点击球体
const sphereDefs = [
  { label: '一号球', color: [0.22, 0.74, 0.97], x: -2.6 },
  { label: '二号球', color: [0.96, 0.45, 0.62], x: 0 },
  { label: '三号球', color: [0.2, 0.83, 0.6], x: 2.6 }
];
const spheres = sphereDefs.map((def) => {
  const mesh = BABYLON.MeshBuilder.CreateSphere('sphere-' + def.label, { diameter: 1.3, segments: 28 }, scene);
  mesh.position.set(def.x, 0, 0);
  const mat = new BABYLON.StandardMaterial('mat-' + def.label, scene);
  mat.diffuseColor = new BABYLON.Color3(...def.color);
  mat.emissiveColor = new BABYLON.Color3(def.color[0] * 0.1, def.color[1] * 0.1, def.color[2] * 0.1);
  mesh.material = mat;
  mesh.metadata = { label: def.label, initialColor: def.color };
  return mesh;
});
const sphereSet = new Set(spheres);

// 1. GUI 面板
const ui = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('ui', true, scene);
const panel = new BABYLON.GUI.StackPanel();
panel.width = '230px';
panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
panel.left = '18px';
panel.top = '18px';
ui.addControl(panel);

const title = new BABYLON.GUI.TextBlock();
title.text = '点击调色实验室';
title.color = '#38bdf8';
title.fontSize = 18;
title.fontWeight = 'bold';
title.height = '36px';
panel.addControl(title);

const status = new BABYLON.GUI.TextBlock();
status.text = '点击任意球体开始';
status.color = '#e2e8f0';
status.fontSize = 13;
status.height = '32px';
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

const resetBtn = makeButton('reset', '重置颜色', '#2563eb');
const spinBtn = makeButton('spin', '自动旋转：开', '#0d9488');

// 2. 弹跳缩放动画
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
    { frame: 24, value: new BABYLON.Vector3(0.9, 0.9, 0.9) },
    { frame: 36, value: new BABYLON.Vector3(1, 1, 1) }
  ]);
  const ease = new BABYLON.CubicEase();
  ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEOUT);
  anim.setEasingFunction(ease);
  scene.stopAnimation(mesh);
  scene.beginDirectAnimation(mesh, [anim], 0, 36, false);
}

// 3. 拾取交互
let clickCount = 0;
scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERPICK) return;
  const pick = pointerInfo.pickInfo;
  if (!pick || !pick.hit || !pick.pickedMesh || !sphereSet.has(pick.pickedMesh)) return;

  const mesh = pick.pickedMesh;
  clickCount += 1;
  const r = 0.2 + Math.random() * 0.75;
  const g = 0.2 + Math.random() * 0.75;
  const b = 0.2 + Math.random() * 0.75;
  mesh.material.diffuseColor = new BABYLON.Color3(r, g, b);
  mesh.material.emissiveColor = new BABYLON.Color3(r * 0.1, g * 0.1, b * 0.1);
  status.text = '选中：' + mesh.metadata.label + '（第 ' + clickCount + ' 次）';
  playBounce(mesh);
});

// 4. GUI 按钮回调
resetBtn.onPointerUpObservable.add(() => {
  spheres.forEach((mesh) => {
    const [r, g, b] = mesh.metadata.initialColor;
    mesh.material.diffuseColor = new BABYLON.Color3(r, g, b);
    mesh.material.emissiveColor = new BABYLON.Color3(r * 0.1, g * 0.1, b * 0.1);
  });
  status.text = '已恢复初始颜色';
});

let autoSpin = true;
spinBtn.onPointerUpObservable.add(() => {
  autoSpin = !autoSpin;
  spinBtn.textBlock.text = autoSpin ? '自动旋转：开' : '自动旋转：关';
});

scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  if (autoSpin) {
    spheres.forEach((s, i) => { s.rotation.y += (0.4 + i * 0.15) * dt; });
  }
});

// 5. 渲染循环与自适应
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
