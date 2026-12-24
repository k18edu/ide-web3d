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

// 地面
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

// TODO 1: 创建 FullscreenUI，添加标题 TextBlock、状态 TextBlock 与两个按钮
const ui = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI('ui', true, scene);
// const panel = new BABYLON.GUI.StackPanel();
// ui.addControl(panel);
// ...

// TODO 2: 编写弹跳缩放动画函数 playBounce(mesh)：
// 使用 BABYLON.Animation 对 'scaling' 设置至少 3 个关键帧，并加 CubicEase 缓动，
// 最后用 scene.beginDirectAnimation 播放
function playBounce(mesh) {
  // ...
}

// TODO 3: 在 scene.onPointerObservable 中监听 POINTERPICK，
// 仅当 pick.pickedMesh 属于 sphereSet 时：播放动画、随机换色、更新状态文本与点击计数
let clickCount = 0;

// TODO 4: 「重置颜色」按钮恢复 metadata.initialColor；「自动旋转：开/关」切换自转
let autoSpin = true;

scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  if (autoSpin) {
    spheres.forEach((s, i) => { s.rotation.y += (0.4 + i * 0.15) * dt; });
  }
});

// TODO 5: runRenderLoop 与 resize
