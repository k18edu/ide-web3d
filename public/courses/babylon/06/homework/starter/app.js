// 作业 06 起始代码：基础场景已搭好，请补全 Thin Instances TODO
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.025, 0.04, 0.085, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.6, Math.PI / 3.2, 17, new BABYLON.Vector3(0, 0, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 6;
camera.upperRadiusLimit = 36;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.65;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(8, 14, 8);
dir.intensity = 1.1;

const GRID = 32;
const COUNT = GRID * GRID; // 1024
const SPACING = 0.6;
const HALF = (GRID - 1) / 2;

const cell = BABYLON.MeshBuilder.CreateBox('cell', { size: 0.38 }, scene);
const cellMat = new BABYLON.StandardMaterial('cellMat', scene);
cellMat.diffuseColor = new BABYLON.Color3(0.95, 0.95, 0.95);
cellMat.emissiveColor = new BABYLON.Color3(0.02, 0.04, 0.07);
cell.material = cellMat;

const matrices = new Float32Array(COUNT * 16);
const colors = new Float32Array(COUNT * 4);
const baseColors = new Float32Array(COUNT * 4);
const baseX = new Float32Array(COUNT);
const baseZ = new Float32Array(COUNT);

for (let row = 0; row < GRID; row++) {
  for (let col = 0; col < GRID; col++) {
    const i = row * GRID + col;
    const x = (col - HALF) * SPACING;
    const z = (row - HALF) * SPACING;
    baseX[i] = x;
    baseZ[i] = z;

    // TODO 1: 用 BABYLON.Matrix.Translation(x, 0, z).copyToArray(matrices, i * 16) 填入矩阵
    // TODO 2: 给 colors / baseColors 的第 i*4 ~ i*4+3 填入青蓝渐变 RGBA（0~1）
  }
}

// TODO 3: 上传 matrix 与 color 缓冲（stride 分别 16、4，staticBuffer 传 false）
// cell.thinInstanceSetBuffer(...)

// TODO 4: 开启拾取并刷新总包围盒
// cell.isPickable = true; cell.thinInstanceEnablePicking = true; cell.thinInstanceRefreshBoundingInfo(true);

const status = document.getElementById('status');
// TODO 5: 监听 POINTERPICK，命中 cell 后读取 cell.thinInstancePickedIndex 并显示

const hud = document.getElementById('hud');
let time = 0;
let hudTimer = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  time += dt;

  // TODO 6: 遍历 COUNT 个实例，用正弦波修改 matrices[i * 16 + 13]（平移 Y）
  // 提示：const d = Math.hypot(baseX[i], baseZ[i]);
  //       matrices[i * 16 + 13] = Math.sin(d * 0.9 - time * 2.4) * 0.4;

  // TODO 7: 通知引擎矩阵（及颜色）缓冲已更新
  // cell.thinInstanceBufferUpdated('matrix');

  // TODO 8: 每 0.25 秒更新 HUD，显示 scene.getEngine().getFps() 与实例数
});

// TODO 9: 启动渲染循环、监听 resize，并在 beforeunload 中释放 scene / engine
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
