import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器（已给出，可按需微调）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b18);
scene.fog = new THREE.Fog(0x060b18, 16, 38);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(8, 8, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// TODO 1: 接入 OrbitControls（阻尼、距离限制，且每帧调用 update()）
const controls = new OrbitControls(camera, renderer.domElement);
// controls.enableDamping = true;
// controls.minDistance = 4;
// controls.maxDistance = 28;
// controls.update();

// 2. 光照与地面参考线
scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(6, 10, 7);
scene.add(keyLight);
const grid = new THREE.GridHelper(16, 32, 0x38bdf8, 0x1e293b);
scene.add(grid);

// 3. 实例化对象参数
const GRID = 32;
const SPACING = 0.42;
const COUNT = GRID * GRID;
const geometry = new THREE.BoxGeometry(0.26, 1, 0.26);
const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.12 });

// TODO 2: 创建 COUNT 个实例的 InstancedMesh，设置 DynamicDrawUsage 与 frustumCulled = false
const instanced = new THREE.InstancedMesh(geometry, material, COUNT);
// instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
// instanced.frustumCulled = false;
scene.add(instanced);

// 复用的临时对象，避免每帧分配内存
const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();
const statEl = document.getElementById('stat');

// TODO 3: 补全 updateWave(t)：
//   - 双重循环遍历 row / col，计算 x, z（以原点为中心）
//   - 根据 waveMode（0 环形波 / 1 斜向波）与 t 计算 height
//   - dummy.position.set(x, height / 2, z); dummy.scale.set(1, height, 1); dummy.updateMatrix();
//   - instanced.setMatrixAt(i, dummy.matrix)
//   - instanced.setColorAt(i, tempColor.setHSL(...)) 按高度着色
//   - 循环结束后设置 instanceMatrix.needsUpdate = true 与 instanceColor.needsUpdate = true
let waveMode = 0;
function updateWave(t) {
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const i = row * GRID + col;
      const x = (col - (GRID - 1) / 2) * SPACING;
      const z = (row - (GRID - 1) / 2) * SPACING;
      // TODO: 计算 height 并写入 dummy 矩阵与实例颜色
      dummy.position.set(x, 0.5, z);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
  }
  // TODO: 上传实例缓冲
  instanced.instanceMatrix.needsUpdate = true;
}

// TODO 4: 键盘交互：Space 暂停/恢复，W 切换 waveMode（0 / 1）
let paused = false;
window.addEventListener('keydown', (event) => {
  // ...
});

// TODO 5: 用 THREE.Timer 驱动动画：update() -> getDelta() 限幅 -> 累加时间 -> updateWave -> controls.update() -> render
const timer = new THREE.Timer();
let waveTime = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  // ...
  updateWave(waveTime);
  controls.update();
  renderer.render(scene, camera);
}
animate();

// TODO 6: 在 statEl 中显示实例数与 renderer.info.render.calls，并监听 resize 同步相机与渲染器
