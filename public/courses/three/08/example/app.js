import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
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

// 2. 灯光与程序化星空
scene.add(new THREE.AmbientLight(0x64748b, 0.6));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
keyLight.position.set(6, 10, 5);
scene.add(keyLight);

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
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.09, sizeAttenuation: true, fog: false })
);
scene.add(stars);

// 3. 闭合轨道：CatmullRomCurve3 + TubeGeometry
const controlPoints = [
  new THREE.Vector3(6.2, 1.6, 0.5),
  new THREE.Vector3(3.4, 3.4, 5.6),
  new THREE.Vector3(-3.8, 2.2, 5.0),
  new THREE.Vector3(-6.5, 3.8, -1.2),
  new THREE.Vector3(-2.0, 1.4, -5.8),
  new THREE.Vector3(4.2, 2.8, -5.0)
];
const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);

const track = new THREE.Mesh(
  new THREE.TubeGeometry(curve, 260, 0.055, 8, true),
  new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.2,
    roughness: 0.3,
    metalness: 0.2
  })
);
scene.add(track);

// 沿轨道放置 3 颗信标，帮助观察飞行进度
const beaconGeo = new THREE.SphereGeometry(0.17, 16, 12);
const beaconMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xf59e0b,
  emissiveIntensity: 2.0,
  roughness: 0.25
});
for (let i = 0; i < 3; i++) {
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.copy(curve.getPointAt(i / 3));
  scene.add(beacon);
}

// 4. 程序化飞船：机头朝局部 -Z，与 Matrix4.lookAt 的约定一致
const ship = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
const accentMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0ea5e9,
  emissiveIntensity: 1.5,
  roughness: 0.2
});

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 6), bodyMat);
nose.rotation.x = -Math.PI / 2; // 圆锥尖端 +Y -> -Z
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

// 5. 等距采样曲线，生成位置与四元数关键帧轨道
const samples = 120;
const duration = 12; // 绕轨道一圈所需秒数
const times = [];
const positionValues = [];
const quaternionValues = [];
const up = new THREE.Vector3(0, 1, 0);
const tmpMatrix = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();

for (let i = 0; i <= samples; i++) {
  const u = (i % samples) / samples; // 首尾采样一致，保证闭合处平滑衔接
  const pos = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u).normalize();
  tmpMatrix.lookAt(pos, pos.clone().add(tangent), up);
  tmpQuat.setFromRotationMatrix(tmpMatrix);
  times.push((i / samples) * duration);
  positionValues.push(pos.x, pos.y, pos.z);
  quaternionValues.push(tmpQuat.x, tmpQuat.y, tmpQuat.z, tmpQuat.w);
}

const clip = new THREE.AnimationClip('cruise', duration, [
  new THREE.VectorKeyframeTrack('.position', times, positionValues),
  new THREE.QuaternionKeyframeTrack('.quaternion', times, quaternionValues)
]);
const mixer = new THREE.AnimationMixer(ship);
const action = mixer.clipAction(clip);
action.play();

// 6. HUD 与相机模式 / 暂停交互
const statusEl = document.getElementById('status');
const cameraBtn = document.getElementById('cameraBtn');
const pauseBtn = document.getElementById('pauseBtn');
const forward = new THREE.Vector3();
const desired = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
let followMode = false;

function updateCamera(dt) {
  if (!followMode) return;
  forward.set(0, 0, -1).applyQuaternion(ship.quaternion);
  desired.copy(ship.position).addScaledVector(forward, -3.4);
  desired.y += 1.4;
  camera.position.lerp(desired, 1 - Math.exp(-3.5 * dt));
  lookTarget.copy(ship.position).addScaledVector(forward, 2.0);
  controls.target.lerp(lookTarget, 1 - Math.exp(-5 * dt));
}

function updateStatus() {
  const progress = (((action.time % duration) / duration) * 100).toFixed(0);
  statusEl.textContent = `相机：${followMode ? '跟随飞船' : '自由轨道'} · 飞行：${action.paused ? '已暂停' : '进行中'} · 进度 ${progress}%`;
}

function setFollowMode(enabled) {
  followMode = enabled;
  controls.enabled = !enabled;
  cameraBtn.textContent = enabled ? '切换自由视角' : '切换跟随视角';
  updateStatus();
}

function togglePause() {
  action.paused = !action.paused;
  pauseBtn.textContent = action.paused ? '继续飞行' : '暂停飞行';
  updateStatus();
}

cameraBtn.addEventListener('click', () => setFollowMode(!followMode));
pauseBtn.addEventListener('click', togglePause);
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyC') setFollowMode(!followMode);
  if (event.code === 'Space') {
    event.preventDefault();
    togglePause();
  }
});

// 7. 动画循环：mixer 与 timer 均以秒为单位
const timer = new THREE.Timer();
let hudTimer = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  mixer.update(dt);
  updateCamera(dt);
  controls.update();
  renderer.render(scene, camera);
  hudTimer += dt;
  if (hudTimer > 0.12) {
    hudTimer = 0;
    updateStatus();
  }
}
animate();

// 8. 窗口自适应与资源清理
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
