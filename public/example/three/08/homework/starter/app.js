import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器（已给出）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050914);
scene.fog = new THREE.Fog(0x050914, 18, 46);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 7.8, 13.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1.8, 0);
controls.update();

scene.add(new THREE.AmbientLight(0x64748b, 0.6));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
keyLight.position.set(6, 10, 5);
scene.add(keyLight);

// 2. 星空与闭合轨道（已给出）
const starPositions = new Float32Array(600 * 3);
for (let i = 0; i < 600; i++) {
  const r = 16 + Math.random() * 22;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.cos(phi);
  starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.09, fog: false })));

const controlPoints = [
  new THREE.Vector3(6.2, 1.6, 0.5),
  new THREE.Vector3(3.4, 3.4, 5.6),
  new THREE.Vector3(-3.8, 2.2, 5.0),
  new THREE.Vector3(-6.5, 3.8, -1.2),
  new THREE.Vector3(-2.0, 1.4, -5.8),
  new THREE.Vector3(4.2, 2.8, -5.0)
];
const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);
scene.add(
  new THREE.Mesh(
    new THREE.TubeGeometry(curve, 260, 0.055, 8, true),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.3,
      metalness: 0.2
    })
  )
);

// 3. 飞船模型（已给出，机头朝局部 -Z）
const ship = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
const accentMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0ea5e9,
  emissiveIntensity: 1.5,
  roughness: 0.2
});
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 6), bodyMat);
nose.rotation.x = -Math.PI / 2;
nose.position.z = -0.25;
ship.add(nose);
const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.9, 6), bodyMat);
hull.rotation.x = Math.PI / 2;
hull.position.z = 0.55;
ship.add(hull);
const wing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.42), accentMat);
wing.position.z = 0.45;
ship.add(wing);
const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.45), accentMat);
fin.position.set(0, 0.28, 0.6);
ship.add(fin);
const engine = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), accentMat);
engine.position.z = 1.05;
ship.add(engine);
const engineLight = new THREE.PointLight(0x38bdf8, 8, 6);
engineLight.position.z = 1.15;
ship.add(engineLight);
scene.add(ship);

// 4. 曲线采样与关键帧动画
const samples = 120;
const duration = 12;
const times = [];
const positionValues = [];
const quaternionValues = [];
const up = new THREE.Vector3(0, 1, 0);

// TODO 1: 循环 i = 0..samples，用 u = (i % samples) / samples 采样 curve.getPointAt(u) 与
//   curve.getTangentAt(u)，把时间 i / samples * duration 写入 times，把位置三元组写入 positionValues
// TODO 2: 用 THREE.Matrix4().lookAt(pos, pos.clone().add(tangent), up) 与
//   Quaternion.setFromRotationMatrix() 求朝向，把 (x, y, z, w) 写入 quaternionValues
// TODO 3: 创建 VectorKeyframeTrack('.position', ...) 与 QuaternionKeyframeTrack('.quaternion', ...)，
//   组装 AnimationClip('cruise', duration, tracks)，创建 AnimationMixer(ship) 并 clipAction(clip).play()
const mixer = new THREE.AnimationMixer(ship);
let action = null;

// TODO 4: 在 u = 0、1/3、2/3 处放置 3 颗发光信标（SphereGeometry + MeshStandardMaterial）

// 5. HUD 与交互
const statusEl = document.getElementById('status');
const cameraBtn = document.getElementById('cameraBtn');
const pauseBtn = document.getElementById('pauseBtn');
const forward = new THREE.Vector3();
const desired = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
let followMode = false;

// TODO 5: 实现 updateCamera(dt)：跟随模式下用 ship.quaternion 变换 (0,0,-1) 得前向，
//   相机放在飞船后上方，用 1 - Math.exp(-3.5 * dt) 与 1 - Math.exp(-5 * dt) 平滑 lerp 相机与 controls.target
function updateCamera(dt) {
  // ...
}

// TODO 6: 实现 updateStatus() 显示相机模式、暂停状态与飞行进度百分比；
//   实现 setFollowMode(enabled)（同步 controls.enabled 与按钮文字）与 togglePause()（切换 action.paused）
function updateStatus() {
  // ...
}
function setFollowMode(enabled) {
  // ...
}
function togglePause() {
  // ...
}

cameraBtn.addEventListener('click', () => setFollowMode(!followMode));
pauseBtn.addEventListener('click', togglePause);

// TODO 7: 监听 keydown：C 键切换跟随模式，Space 键暂停/继续飞行（阻止默认滚动）
window.addEventListener('keydown', (event) => {
  // ...
});

// 6. 动画循环
const timer = new THREE.Timer();
let hudTimer = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  // TODO 8: 调用 mixer.update(dt) 与 updateCamera(dt)（其余保持不动）
  controls.update();
  renderer.render(scene, camera);
  hudTimer += dt;
  if (hudTimer > 0.12) {
    hudTimer = 0;
    updateStatus();
  }
}
animate();

// 7. 窗口自适应与资源清理（已给出）
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

window.addEventListener('beforeunload', () => {
  mixer.stopAllAction();
  controls.dispose();
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => mat.dispose());
    }
  });
  renderer.dispose();
});
