// Babylon.js 06：Thin Instances 高性能实例化与性能监控
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.025, 0.04, 0.085, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.6, Math.PI / 3.2, 19, new BABYLON.Vector3(0, 0, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 6;
camera.upperRadiusLimit = 36;
camera.wheelDeltaPercentage = 0.01;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.65;
hemi.diffuse = new BABYLON.Color3(0.75, 0.86, 1);
hemi.groundColor = new BABYLON.Color3(0.1, 0.14, 0.24);

const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(8, 14, 8);
dir.intensity = 1.1;

// 地面只是视觉背景，不参与拾取
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 30, height: 30 }, scene);
ground.position.y = -1.3;
ground.isPickable = false;
const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
groundMat.diffuseColor = new BABYLON.Color3(0.05, 0.07, 0.13);
groundMat.emissiveColor = new BABYLON.Color3(0.01, 0.015, 0.03);
ground.material = groundMat;

// 源网格：自身不单独渲染，全部由 Thin Instances 绘制
const GRID = 40;
const COUNT = GRID * GRID; // 1600 个实例
const SPACING = 0.52;
const HALF = (GRID - 1) / 2;

const cell = BABYLON.MeshBuilder.CreateBox('cell', { size: 0.34 }, scene);
const cellMat = new BABYLON.StandardMaterial('cellMat', scene);
cellMat.diffuseColor = new BABYLON.Color3(0.95, 0.95, 0.95); // 与每实例颜色相乘
cellMat.specularColor = new BABYLON.Color3(0.45, 0.55, 0.7);
cellMat.emissiveColor = new BABYLON.Color3(0.02, 0.04, 0.07);
cell.material = cellMat;

// 一次性构建矩阵（列主序 16 浮点）与颜色（RGBA 4 浮点）缓冲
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
    const t = Math.min(1, Math.hypot(x, z) / 14);
    const r = 0.15 + 0.7 * t;
    const g = 0.35 + 0.45 * (1 - t);
    const b = 0.95 - 0.35 * t;
    baseColors.set([r, g, b, 1], i * 4);
    colors.set([r, g, b, 1], i * 4);
  }
}

// staticBuffer = false -> 缓冲可更新，配合 thinInstanceBufferUpdated 使用
cell.thinInstanceSetBuffer('matrix', matrices, 16, false);
cell.thinInstanceSetBuffer('color', colors, 4, false);
cell.isPickable = true;
cell.thinInstanceEnablePicking = true;
cell.thinInstanceRefreshBoundingInfo(true);

// 拾取单个 Thin Instance：read thinInstancePickedIndex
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
  highlightTimer = 1.2;
  status.textContent = '已拾取 thinInstancePickedIndex = ' + idx +
    ' · 网格坐标 (' + (idx % GRID) + ', ' + Math.floor(idx / GRID) + ')';
});

// 波浪动画 + FPS 监控
const hud = document.getElementById('hud');
let time = 0;
let hudTimer = 0;
let frameCount = 0;
let waveOn = true;
let dense = true;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  if (waveOn) time += dt;

  for (let i = 0; i < COUNT; i++) {
    const x = baseX[i];
    const z = baseZ[i];
    const d = Math.hypot(x, z);
    const wave = Math.sin(d * 0.9 - time * 2.4) * 0.55 + Math.sin((x + z) * 0.35 + time * 1.1) * 0.2;
    matrices[i * 16 + 13] = wave * 0.45;                          // 列主序：平移 Y
    matrices[i * 16 + 5] = 0.75 + Math.max(0, wave) * 1.35;       // 列主序：Y 轴缩放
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
  if (frameCount % 60 === 0) cell.thinInstanceRefreshBoundingInfo(false); // 跟随波浪更新拾取包围盒
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    hud.innerHTML = '<b>Babylon.js 06</b> · Thin Instances · FPS ' +
      scene.getEngine().getFps().toFixed(0) +
      ' · 绘制实例 ' + cell.thinInstanceCount + ' / ' + COUNT +
      ' · 场景网格 ' + scene.meshes.length +
      ' · 帧耗时 ' + engine.getDeltaTime().toFixed(1) + ' ms';
  }
});

// 控制按钮：暂停波浪 / 切换实际绘制的实例数量
const waveBtn = document.getElementById('waveBtn');
const densityBtn = document.getElementById('densityBtn');
const onToggleWave = () => {
  waveOn = !waveOn;
  waveBtn.textContent = waveOn ? '暂停波浪' : '继续波浪';
};
const onToggleDensity = () => {
  dense = !dense;
  cell.thinInstanceCount = dense ? COUNT : 400;
  cell.thinInstanceRefreshBoundingInfo(true);
  densityBtn.textContent = dense ? '切换实例数量' : '恢复 1600 实例';
};
waveBtn.addEventListener('click', onToggleWave);
densityBtn.addEventListener('click', onToggleDensity);

const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

function disposeApp() {
  window.removeEventListener('resize', onResize);
  waveBtn.removeEventListener('click', onToggleWave);
  densityBtn.removeEventListener('click', onToggleDensity);
  scene.dispose();
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener('beforeunload', disposeApp);
window.disposeCourseDemo = disposeApp;
