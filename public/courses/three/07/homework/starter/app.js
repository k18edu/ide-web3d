import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// 1. 场景、相机、渲染器（已给出）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050914);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1.2, 0);
controls.update();

scene.add(new THREE.AmbientLight(0x64748b, 0.55));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
keyLight.position.set(6, 10, 6);
scene.add(keyLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(14, 48),
  new THREE.MeshStandardMaterial({ color: 0x0b1222, roughness: 0.85 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// 2. 发光核心与暗色基座（已给出，注意 emissiveIntensity > 1）
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.25, 1),
  new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.25
  })
);
core.position.y = 1.7;
scene.add(core);

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(2.4, 2.7, 0.35, 40),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 })
);
pedestal.position.y = 0.175;
scene.add(pedestal);

// TODO 1: 用 OctahedronGeometry 与 MeshStandardMaterial 生成 3 颗环绕发光小球，存入 satellites 数组
const satellites = [];

// TODO 2: 创建 EffectComposer，设置 pixelRatio 与 size，再依次 addPass：
//   RenderPass(scene, camera) -> UnrealBloomPass(new THREE.Vector2(w, h), 1.1, 0.45, 0.75) -> OutputPass()
const composer = new EffectComposer(renderer);

// 3. 交互与 HUD
const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleBtn');
const presetBtn = document.getElementById('presetBtn');
const presets = [
  { name: '柔和', strength: 0.8, radius: 0.35, threshold: 0.85 },
  { name: '标准', strength: 1.1, radius: 0.45, threshold: 0.75 },
  { name: '强烈', strength: 1.8, radius: 0.75, threshold: 0.45 }
];
let presetIndex = 1;

// TODO 3: 实现 updateStatus()：显示 bloomPass.enabled、预设名与 strength/radius/threshold
function updateStatus() {
  // ...
}

// TODO 4: 实现 toggleBloom() 与 applyPreset(index)：切换 bloomPass.enabled，写入三档参数并刷新 HUD
function toggleBloom() {
  // ...
}
function applyPreset(index) {
  // ...
}

toggleBtn.addEventListener('click', toggleBloom);
presetBtn.addEventListener('click', () => applyPreset((presetIndex + 1) % presets.length));

// TODO 5: 监听 keydown：B 键开关辉光，1/2/3 键分别应用 0/1/2 号预设
window.addEventListener('keydown', (event) => {
  // ...
});

// 4. 动画循环：Timer 驱动自转与公转
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  core.rotation.y += 0.45 * dt;
  core.position.y = 1.7 + Math.sin(t * 1.4) * 0.12;

  // TODO 6: 更新 satellites 中每颗小球的公转位置（参考圆心角 t * 0.8 + i * 2π / satellites.length）

  controls.update();
  // TODO 7: 用 composer.render() 代替 renderer.render(scene, camera)
  renderer.render(scene, camera);
}
animate();

// TODO 8: 监听 resize，同步 camera.aspect、renderer.setSize() 与 composer.setSize()
