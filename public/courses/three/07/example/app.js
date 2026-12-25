import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050914);
scene.fog = new THREE.Fog(0x050914, 18, 40);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
// 后期处理链路中由 OutputPass 完成色调映射与 sRGB 输出
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 1.2, 0);
controls.update();

// 2. 光照、地面与参考网格（故意压暗，不参与辉光）
scene.add(new THREE.AmbientLight(0x64748b, 0.55));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
keyLight.position.set(6, 10, 6);
scene.add(keyLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(14, 64),
  new THREE.MeshStandardMaterial({ color: 0x0b1222, roughness: 0.85, metalness: 0.15 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
scene.add(ground);

const grid = new THREE.GridHelper(20, 20, 0x1e3a5f, 0x111d33);
grid.material.transparent = true;
grid.material.opacity = 0.55;
scene.add(grid);

// 3. 程序化发光体：emissiveIntensity > 1 产生 HDR 亮度，超过阈值才会被 Bloom 提取
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.35, 1),
  new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.3
  })
);
core.position.y = 1.8;
scene.add(core);

const cage = new THREE.Mesh(
  new THREE.TorusGeometry(2.15, 0.045, 12, 96),
  new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.9,
    roughness: 0.3
  })
);
cage.position.y = 1.8;
scene.add(cage);

// 环绕的发光卫星
const satellites = [];
const satelliteColors = [0xfb7185, 0xfbbf24, 0x34d399, 0xa78bfa];
for (let i = 0; i < satelliteColors.length; i++) {
  const color = satelliteColors[i];
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 2.6,
      roughness: 0.2
    })
  );
  scene.add(mesh);
  satellites.push(mesh);
}

// 暗色基座：亮度低于阈值，不会泛光，用于对比
const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(2.6, 2.9, 0.35, 48),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 })
);
pedestal.position.y = 0.175;
scene.add(pedestal);

// 4. 后期处理链：RenderPass -> UnrealBloomPass -> OutputPass
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.1,  // strength：辉光强度
  0.45, // radius：模糊扩散半径
  0.75  // threshold：亮度阈值，只有高于它的像素发光
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// 5. HUD 与交互：B 开关辉光，1/2/3 切换预设
const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleBtn');
const presetBtn = document.getElementById('presetBtn');
const presets = [
  { name: '柔和', strength: 0.8, radius: 0.35, threshold: 0.85 },
  { name: '标准', strength: 1.1, radius: 0.45, threshold: 0.75 },
  { name: '强烈', strength: 1.8, radius: 0.75, threshold: 0.45 }
];
let presetIndex = 1;

function updateStatus() {
  statusEl.textContent =
    `辉光：${bloomPass.enabled ? '开' : '关'} · 预设：${presets[presetIndex].name}` +
    ` · 强度 ${bloomPass.strength.toFixed(2)} · 半径 ${bloomPass.radius.toFixed(2)}` +
    ` · 阈值 ${bloomPass.threshold.toFixed(2)}`;
  toggleBtn.textContent = bloomPass.enabled ? '关闭辉光' : '开启辉光';
}

function applyPreset(index) {
  presetIndex = index;
  const p = presets[index];
  bloomPass.strength = p.strength;
  bloomPass.radius = p.radius;
  bloomPass.threshold = p.threshold;
  updateStatus();
}

function toggleBloom() {
  bloomPass.enabled = !bloomPass.enabled;
  updateStatus();
}

toggleBtn.addEventListener('click', toggleBloom);
presetBtn.addEventListener('click', () => applyPreset((presetIndex + 1) % presets.length));
function onKeyDown(event) {
  if (event.code === 'KeyB') toggleBloom();
  if (event.code === 'Digit1') applyPreset(0);
  if (event.code === 'Digit2') applyPreset(1);
  if (event.code === 'Digit3') applyPreset(2);
}
window.addEventListener('keydown', onKeyDown);
updateStatus();

// 6. 动画循环：THREE.Timer 驱动自转与轨道运动，使用 composer.render()
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  core.rotation.y += 0.45 * dt;
  core.rotation.x += 0.2 * dt;
  core.position.y = 1.8 + Math.sin(t * 1.4) * 0.12;
  cage.position.y = core.position.y;
  cage.rotation.x = Math.PI * 0.35 + Math.sin(t * 0.6) * 0.18;
  cage.rotation.z += 0.35 * dt;

  satellites.forEach((mesh, i) => {
    const angle = t * 0.8 + (i * Math.PI * 2) / satellites.length;
    const radius = 2.7 + Math.sin(t * 1.1 + i) * 0.25;
    mesh.position.set(
      Math.cos(angle) * radius,
      core.position.y + Math.sin(t * 1.6 + i * 1.3) * 0.55,
      Math.sin(angle) * radius
    );
    mesh.rotation.y += 1.2 * dt;
  });

  controls.update();
  composer.render();
}
animate();

// 7. 窗口自适应：同步相机、渲染器与 composer 内部缓冲
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
}
window.addEventListener('resize', onResize);

function disposeApp() {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKeyDown);
  toggleBtn.removeEventListener('click', toggleBloom);
  presetBtn.removeEventListener('click', () => applyPreset((presetIndex + 1) % presets.length));
  composer.dispose();
  controls.dispose();
  renderer.dispose();
}
window.addEventListener('beforeunload', disposeApp);
