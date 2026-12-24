import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b18);
scene.fog = new THREE.Fog(0x060b18, 16, 38);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(8, 8, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// 2. OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.6, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 28;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// 3. 光照与地面参考线
scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(6, 10, 7);
scene.add(keyLight);
const grid = new THREE.GridHelper(16, 32, 0x38bdf8, 0x1e293b);
grid.material.transparent = true;
grid.material.opacity = 0.45;
scene.add(grid);

// 4. 创建 32 x 32 = 1024 个实例
const GRID = 32;
const SPACING = 0.42;
const COUNT = GRID * GRID;
const geometry = new THREE.BoxGeometry(0.26, 1, 0.26);
const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.12 });

const instanced = new THREE.InstancedMesh(geometry, material, COUNT);
instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
instanced.frustumCulled = false;
scene.add(instanced);

// 5. 复用临时对象
const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();
const statEl = document.getElementById('stat');

let waveMode = 0; // 0 环形波，1 斜向波
function updateWave(t) {
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const i = row * GRID + col;
      const x = (col - (GRID - 1) / 2) * SPACING;
      const z = (row - (GRID - 1) / 2) * SPACING;

      // 两组正弦波叠加：环形波 + 斜向波
      const ring = Math.sin(Math.hypot(x, z) * 0.95 - t * 2.6);
      const diagonal = Math.sin((x + z) * 0.8 - t * 2.0) * 0.7 + Math.sin((x - z) * 0.5 + t * 1.3) * 0.3;
      const wave = waveMode === 0 ? ring : diagonal;
      const height = 0.25 + (wave * 0.5 + 0.5) * 2.1;

      dummy.position.set(x, height * 0.5, z);
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);

      tempColor.setHSL(0.53 + 0.24 * (height / 2.35), 0.76, 0.3 + 0.28 * (height / 2.35));
      instanced.setColorAt(i, tempColor);
    }
  }
  // 循环外一次性上传缓冲
  instanced.instanceMatrix.needsUpdate = true;
  instanced.instanceColor.needsUpdate = true;
}

// 6. 键盘交互
let paused = false;
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    paused = !paused;
  } else if (event.code === 'KeyW') {
    waveMode = waveMode === 0 ? 1 : 0;
  }
});

// 7. 动画循环与性能读数
const timer = new THREE.Timer();
let waveTime = 0;
let hudTimer = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) waveTime += dt;

  updateWave(waveTime);
  controls.update();
  renderer.render(scene, camera);

  hudTimer += dt;
  if (hudTimer >= 0.25) {
    hudTimer = 0;
    statEl.textContent =
      `实例 ${COUNT} · ${waveMode === 0 ? '环形波' : '斜向波'} · ` +
      `draw calls ${renderer.info.render.calls}${paused ? ' (已暂停)' : ''}`;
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
