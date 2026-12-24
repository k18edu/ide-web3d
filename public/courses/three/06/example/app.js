import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c18);
scene.fog = new THREE.Fog(0x070c18, 16, 36);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 7.5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// 2. 轨道相机控制器（空白处拖拽旋转视角）
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 0.5, 0);
controls.update();

// 3. 光照与地面
scene.add(new THREE.AmbientLight(0x94a3b8, 0.75));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(6, 10, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -8;
keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -8;
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x38bdf8, 30, 18, 2);
rimLight.position.set(-5, 4, -5);
scene.add(rimLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(18, 18, 0x38bdf8, 0x1e293b);
grid.material.transparent = true;
grid.material.opacity = 0.4;
scene.add(grid);

// 4. 3 x 3 可拾取物体（每个物体拥有独立材质，避免高亮串色）
const palette = [0x38bdf8, 0x34d399, 0xfbbf24, 0xf472b6, 0x818cf8, 0x22d3ee, 0xfb7185, 0xa78bfa, 0x4ade80];
const geometry = new THREE.DodecahedronGeometry(0.58, 0);
const pickables = [];
const BASE_Y = 0.75;

for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 3; col++) {
    const index = row * 3 + col;
    const color = palette[index];
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.12,
        roughness: 0.3,
        metalness: 0.2
      })
    );
    const startX = (col - 1) * 2.0;
    const startZ = (row - 1) * 2.0;
    mesh.position.set(startX, BASE_Y, startZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      label: `#${index + 1}`,
      baseY: BASE_Y,
      homeX: startX,
      homeZ: startZ,
      colorIndex: index
    };
    scene.add(mesh);
    pickables.push(mesh);
  }
}

// 5. Raycaster 与交互状态
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // y = 0 水平面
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

// 捕获阶段监听，确保先于 OrbitControls 处理，及时禁用相机旋转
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
      dragging.position.x = THREE.MathUtils.clamp(hitPoint.x + dragOffset.x, -6, 6);
      dragging.position.z = THREE.MathUtils.clamp(hitPoint.z + dragOffset.z, -6, 6);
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
    // 短距离按下抬起视为点击：选中并切换颜色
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

// R 键重置所有物体位置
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

// 6. 动画循环：Timer 驱动呼吸、自转与悬停平滑插值
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  const alpha = 1 - Math.exp(-10 * dt);

  for (let i = 0; i < pickables.length; i++) {
    const obj = pickables[i];
    obj.rotation.y += 0.5 * dt;
    obj.rotation.x += 0.18 * dt;
    obj.position.y = obj.userData.baseY + Math.sin(t * 1.6 + i * 0.7) * 0.12;

    const targetScale = obj === hovered ? 1.22 : obj === selected ? 1.08 : 1.0;
    obj.scale.setScalar(THREE.MathUtils.lerp(obj.scale.x, targetScale, alpha));

    const targetEmissive = obj === hovered ? 0.85 : obj === dragging ? 0.7 : obj === selected ? 0.45 : 0.12;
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

// 7. 窗口自适应
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
