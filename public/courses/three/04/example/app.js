import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b18);
scene.fog = new THREE.Fog(0x060b18, 18, 40);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(9, 8.5, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.6, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// 2. 光照与地面参考网格
scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(6, 10, 7);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0xf472b6, 60, 28, 2);
rimLight.position.set(-7, 5, -6);
scene.add(rimLight);

const grid = new THREE.GridHelper(18, 36, 0x38bdf8, 0x1e293b);
grid.material.transparent = true;
grid.material.opacity = 0.45;
scene.add(grid);

// 3. 生成 36 x 36 = 1296 个实例的 InstancedMesh
const GRID = 36;
const SPACING = 0.42;
const COUNT = GRID * GRID;
const geometry = new THREE.BoxGeometry(0.28, 1, 0.28);
const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.15 });

const instanced = new THREE.InstancedMesh(geometry, material, COUNT);
instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
instanced.frustumCulled = false; // 波浪动态改变矩阵，禁用旧包围球剔除
scene.add(instanced);

// 4. 对比用的「逐个创建 Mesh」组（首次切换时才创建，避免启动开销）
const individualGroup = new THREE.Group();
individualGroup.visible = false;
scene.add(individualGroup);
const individualMeshes = [];
const palette = [0x38bdf8, 0x818cf8, 0x34d399, 0xfbbf24, 0xf472b6, 0x22d3ee, 0xa78bfa, 0xfb7185].map(
  (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.15 })
);

function ensureIndividualMeshes() {
  if (individualMeshes.length > 0) return;
  for (let i = 0; i < COUNT; i++) {
    const mesh = new THREE.Mesh(geometry, palette[i % palette.length]);
    individualGroup.add(mesh);
    individualMeshes.push(mesh);
  }
}

// 5. 复用的临时对象：避免每帧 new 造成 GC 抖动
const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();

function updateWave(t) {
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const i = row * GRID + col;
      const x = (col - (GRID - 1) / 2) * SPACING;
      const z = (row - (GRID - 1) / 2) * SPACING;

      // 由中心向外扩散的环形波
      const phase = Math.hypot(x, z) * 0.85 - t * 2.4;
      const height = 0.25 + (Math.sin(phase) * 0.5 + 0.5) * 2.2;

      dummy.position.set(x, height * 0.5, z);
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);

      tempColor.setHSL(0.54 + 0.2 * Math.sin(phase * 0.5), 0.76, 0.32 + 0.26 * (height / 2.45));
      instanced.setColorAt(i, tempColor);

      if (individualGroup.visible) {
        const single = individualMeshes[i];
        single.position.copy(dummy.position);
        single.scale.copy(dummy.scale);
      }
    }
  }
  // 循环外只上传一次，通知 GPU 刷新实例缓冲
  instanced.instanceMatrix.needsUpdate = true;
  instanced.instanceColor.needsUpdate = true;
}

// 6. 交互：M 切换渲染模式，Space 暂停波浪
let individualMode = false;
let paused = false;
const statEl = document.getElementById('stat');

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    individualMode = !individualMode;
    if (individualMode) ensureIndividualMeshes();
    instanced.visible = !individualMode;
    individualGroup.visible = individualMode;
  } else if (event.code === 'Space') {
    event.preventDefault();
    paused = !paused;
  }
});

// 7. 动画循环与性能读数
const timer = new THREE.Timer();
let waveTime = 0;
let fpsFrames = 0;
let fpsSeconds = 0;
let fps = 0;

function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) waveTime += dt;

  updateWave(waveTime);
  controls.update();
  renderer.render(scene, camera);

  fpsFrames++;
  fpsSeconds += dt;
  if (fpsSeconds >= 0.35) {
    fps = Math.round(fpsFrames / fpsSeconds);
    fpsFrames = 0;
    fpsSeconds = 0;
    statEl.textContent =
      `实例 ${COUNT} · 模式 ${individualMode ? '独立 Mesh' : 'InstancedMesh'} · ` +
      `draw calls ${renderer.info.render.calls} · FPS ${fps}${paused ? ' (已暂停)' : ''}`;
  }
}
animate();

// 8. 窗口自适应
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
