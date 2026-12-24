import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器（已给出）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c18);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 7, 9.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// TODO 1: 配置 OrbitControls（阻尼、距离限制、target，每帧 update）
const controls = new OrbitControls(camera, renderer.domElement);
// controls.enableDamping = true;
// controls.update();

scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(6, 10, 6);
keyLight.castShadow = true;
scene.add(keyLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 2. 生成 2 x 3 = 6 个积木（每个积木使用独立材质）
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
    mesh.userData = {
      label: `#${index + 1}`,
      baseY: BASE_Y,
      homeX,
      homeZ,
      colorIndex: index
    };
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

// TODO 2: 实现 updatePointer(event)：getBoundingClientRect 转 NDC（Y 取负），再 setFromCamera
function updatePointer(event) {
  // ...
}

// TODO 3: 实现 onPointerDown(event)（捕获阶段注册）：
//   - 命中物体时设置 downObject / dragging、controls.enabled = false、setPointerCapture
//   - 用 ray.intersectPlane(dragPlane, hitPoint) 计算 dragOffset = 物体位置 - hitPoint
function onPointerDown(event) {
  // ...
}

// TODO 4: 实现 onPointerMove(event)：
//   - 若正在拖拽，求交平面并更新 x / z（clamp 到 [-5, 5]）
//   - 否则 raycaster.intersectObjects(pickables, false) 设置 hovered 与 cursor
function onPointerMove(event) {
  // ...
}

// TODO 5: 实现 onPointerUp / onPointerCancel：
//   - 释放 pointerCapture，移动小于 5px 时点击换色并更新 selected
//   - 复位 dragging、downObject 与 controls.enabled = true
function onPointerUp(event) {
  // ...
}

// TODO 6: 注册事件（pointerdown 使用 { capture: true }）
renderer.domElement.addEventListener('pointerdown', onPointerDown, { capture: true });
// renderer.domElement.addEventListener('pointermove', onPointerMove);
// renderer.domElement.addEventListener('pointerup', onPointerUp, { capture: true });

// TODO 7: 按 R 键把所有积木复位到 homeX / homeZ，并清空 selected
window.addEventListener('keydown', (event) => {
  // ...
});

// 4. 动画循环：Timer 驱动待机浮动与悬停平滑插值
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
    // TODO: 按 hovered / selected / dragging 状态插值 scale.x 与 emissiveIntensity
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

// TODO 8: 监听 resize，同步 camera.aspect、updateProjectionMatrix() 与 renderer.setSize()
