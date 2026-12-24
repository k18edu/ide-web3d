// 作业 06 参考答案：Thin Instances 波浪矩阵墙 + FPS 监控 + 拾取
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

    BABYLON.Matrix.Translation(x, 0, z).copyToArray(matrices, i * 16);
    const t = Math.min(1, Math.hypot(x, z) / 13);
    const r = 0.12 + 0.7 * t;
    const g = 0.45 + 0.35 * (1 - t);
    const b = 0.92 - 0.3 * t;
    baseColors.set([r, g, b, 1], i * 4);
    colors.set([r, g, b, 1], i * 4);
  }
}

// 上传可更新缓冲
cell.thinInstanceSetBuffer('matrix', matrices, 16, false);
cell.thinInstanceSetBuffer('color', colors, 4, false);
cell.isPickable = true;
cell.thinInstanceEnablePicking = true;
cell.thinInstanceRefreshBoundingInfo(true);

// 拾取指定 Thin Instance
const status = document.getElementById('status');
let highlightIndex = -1;
let highlightTimer = 0;
scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERPICK) return;
  const pick = pointerInfo.pickInfo;
  if (!pick || !pick.hit || pick.pickedMesh !== cell) return;
  const idx = cell.thinInstancePickedIndex;
  if (idx == null || idx < 0) return;
  highlightIndex = idx;
  highlightTimer = 1.0;
  status.textContent = '已拾取 thinInstancePickedIndex = ' + idx +
    ' · 网格坐标 (' + (idx % GRID) + ', ' + Math.floor(idx / GRID) + ')';
});

// 波浪动画 + 性能监控
const hud = document.getElementById('hud');
let time = 0;
let hudTimer = 0;
let frameCount = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  time += dt;

  for (let i = 0; i < COUNT; i++) {
    const d = Math.hypot(baseX[i], baseZ[i]);
    const wave = Math.sin(d * 0.9 - time * 2.4) * 0.4;
    matrices[i * 16 + 13] = wave;
    const glow = Math.max(0, wave) * 0.35;
    const c = i * 4;
    colors[c] = Math.min(1, baseColors[c] + glow);
    colors[c + 1] = Math.min(1, baseColors[c + 1] + glow * 0.7);
    colors[c + 2] = Math.min(1, baseColors[c + 2] + glow * 0.3);
  }

  if (highlightIndex >= 0) {
    highlightTimer -= dt;
    if (highlightTimer <= 0) {
      highlightIndex = -1;
    } else {
      const h = highlightIndex * 4;
      colors[h] = 1;
      colors[h + 1] = 0.95;
      colors[h + 2] = 0.35;
    }
  }

  cell.thinInstanceBufferUpdated('matrix');
  cell.thinInstanceBufferUpdated('color');

  frameCount++;
  if (frameCount % 60 === 0) cell.thinInstanceRefreshBoundingInfo(false);
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    hud.textContent = '作业 06 · FPS ' + scene.getEngine().getFps().toFixed(0) +
      ' · 实例 ' + cell.thinInstanceCount + ' · 帧耗时 ' + engine.getDeltaTime().toFixed(1) + ' ms';
  }
});

const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

function disposeApp() {
  window.removeEventListener('resize', onResize);
  scene.dispose();
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener('beforeunload', disposeApp);
window.disposeCourseDemo = disposeApp;
