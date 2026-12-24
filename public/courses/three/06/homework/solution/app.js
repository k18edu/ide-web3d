import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c18);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 7, 9.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 0.4, 0);
controls.update();

scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(6, 10, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -8;
keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -8;
scene.add(keyLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
scene.add(new THREE.GridHelper(16, 16, 0x38bdf8, 0x1e293b));

// 2. 2 x 3 = 6 个积木，每个独立材质
const palette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0x818cf8, 0x22d3ee];
const geometry = new THREE.BoxGeometry(0.9, 0.9, 0.9);
const pickables = [];
const BASE_Y = 0.55;

for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 3; col++) {
    const index = row * 3 + col;
    const color = palette[index];
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.1, roughness: 0.35 })
    );
    const homeX = (col - 1) * 2.0;
    const homeZ = (row - 0.5) * 2.0;
    mesh.position.set(homeX, BASE_Y, homeZ);
    mesh.castShadow = true;
    mesh.userData = { label: `#${index + 1}`, baseY: BASE_Y, homeX, homeZ, colorIndex: index };
    scene.add(mesh);
    pickables.push(mesh);
  }
}

// 3. Raycaster 与交互状态
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const dragOffset = new THREE.Vector3();
const statusEl = document.getElementById('status');

let hovered = null;
let selected = null;
let dragging = null;
let downObject = null;
let downX = 0;
let downY = 0;

function updateStatus() {
  statusEl.textContent =
    `悬停：${hovered ? hovered.userData.label : '无'}` +
    ` · 选中：${selected ? selected.userData.label : '无'}` +
    `${dragging ? ` · 拖拽 ${dragging.userData.label}` : ''}`;
}

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function onPointerDown(event) {
  if (event.button !== 0) return;
  updatePointer(event);
  downX = event.clientX;
  downY = event.clientY;
  const hits = raycaster.intersectObjects(pickables, false);
  if (hits.length === 0) {
    downObject = null;
    return;
  }
  downObject = hits[0].object;
  dragging = downObject;
  controls.enabled = false;
  renderer.domElement.setPointerCapture(event.pointerId);
  if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
    dragOffset.copy(downObject.position).sub(hitPoint);
  } else {
    dragOffset.set(0, 0, 0);
  }
  updateStatus();
}

function onPointerMove(event) {
  updatePointer(event);
  if (dragging) {
    if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
      dragging.position.x = THREE.MathUtils.clamp(hitPoint.x + dragOffset.x, -5, 5);
      dragging.position.z = THREE.MathUtils.clamp(hitPoint.z + dragOffset.z, -5, 5);
    }
    return;
  }
  const hits = raycaster.intersectObjects(pickables, false);
  hovered = hits.length ? hits[0].object : null;
  renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  updateStatus();
}

function onPointerUp(event) {
  if (renderer.domElement.hasPointerCapture(event.pointerId)) {
    renderer.domElement.releasePointerCapture(event.pointerId);
  }
  const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
  if (downObject && moved < 5) {
    selected = downObject;
    const data = downObject.userData;
    data.colorIndex = (data.colorIndex + 1) % palette.length;
    const nextColor = palette[data.colorIndex];
    downObject.material.color.setHex(nextColor);
    downObject.material.emissive.setHex(nextColor);
  }
  dragging = null;
  downObject = null;
  controls.enabled = true;
  updateStatus();
}

function onPointerCancel(event) {
  if (renderer.domElement.hasPointerCapture(event.pointerId)) {
    renderer.domElement.releasePointerCapture(event.pointerId);
  }
  dragging = null;
  downObject = null;
  controls.enabled = true;
  updateStatus();
}

renderer.domElement.addEventListener('pointerdown', onPointerDown, { capture: true });
renderer.domElement.addEventListener('pointermove', onPointerMove);
renderer.domElement.addEventListener('pointerup', onPointerUp, { capture: true });
renderer.domElement.addEventListener('pointercancel', onPointerCancel, { capture: true });

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR') {
    for (const obj of pickables) {
      obj.position.x = obj.userData.homeX;
      obj.position.z = obj.userData.homeZ;
    }
    selected = null;
    updateStatus();
  }
});

// 4. 动画循环：Timer 驱动待机浮动与平滑插值
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  const alpha = 1 - Math.exp(-10 * dt);

  for (let i = 0; i < pickables.length; i++) {
    const obj = pickables[i];
    obj.position.y = obj.userData.baseY + Math.sin(t * 1.6 + i * 0.7) * 0.1;
    obj.rotation.y += 0.2 * dt;

    const targetScale = obj === hovered ? 1.22 : obj === selected ? 1.08 : 1.0;
    obj.scale.setScalar(THREE.MathUtils.lerp(obj.scale.x, targetScale, alpha));

    const targetEmissive = obj === hovered ? 0.85 : obj === dragging ? 0.7 : obj === selected ? 0.45 : 0.1;
    obj.material.emissiveIntensity = THREE.MathUtils.lerp(
      obj.material.emissiveIntensity,
      targetEmissive,
      alpha
    );
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

// 5. 窗口自适应
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
