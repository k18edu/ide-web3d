import * as THREE from 'three';

// TODO 1: 创建 Scene，并设置深蓝色背景
const scene = new THREE.Scene();
// scene.background = ...

// TODO 2: 创建 PerspectiveCamera(55, 宽高比, 0.1, 100)，位置 (4, 3, 6)，朝向原点
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
// camera.position.set(...)
// camera.lookAt(0, 0, 0)

// TODO 3: 创建 WebGLRenderer({ antialias: true })，设置像素比与尺寸，并加入 body
const renderer = new THREE.WebGLRenderer({ antialias: true });
// renderer.setPixelRatio(...)
// renderer.setSize(...)
// document.body.appendChild(...)

// TODO 4: 添加 AmbientLight 与 DirectionalLight
// scene.add(new THREE.AmbientLight(...))
// const dirLight = new THREE.DirectionalLight(...)
// scene.add(dirLight)

// TODO 5: 创建 OctahedronGeometry(1, 0) 的核心 Mesh，材质带 emissive 自发光
const core = new THREE.Mesh(
  new THREE.OctahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.5 })
);
scene.add(core);

// TODO 6: 创建包裹核心的线框外壳 IcosahedronGeometry(1.55, 1)，wireframe: true
const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.55, 1),
  new THREE.MeshStandardMaterial({ color: 0x818cf8, wireframe: true })
);
scene.add(shell);

// TODO 7: 添加一颗绕核心公转的小球
const orbiter = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 20, 14),
  new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
);
scene.add(orbiter);

// TODO 8: 在 animate() 中用 timer.getDelta() 更新核心自转、外壳反向自转与小球公转，并渲染
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  // core.rotation.y += ...
  // shell.rotation.y -= ...
  // orbiter.position.set(...)

  renderer.render(scene, camera);
}
animate();

// TODO 9: 监听 resize，更新 camera.aspect、updateProjectionMatrix() 与 renderer.setSize()
