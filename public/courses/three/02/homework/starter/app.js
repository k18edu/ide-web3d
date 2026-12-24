import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(5, 4, 6.5);
camera.lookAt(0, 1.2, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
// TODO 1: 开启阴影并启用 PCFSoftShadowMap
// renderer.shadowMap.enabled = ...
// renderer.shadowMap.type = ...
document.body.appendChild(renderer.domElement);

// TODO 2: 添加 HemisphereLight 与投射阴影的 DirectionalLight
// 扩大 sun.shadow.camera 范围至 ±8，设置 mapSize 1024 与 bias -0.0005
scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(5, 8, 5);
// sun.castShadow = ...
scene.add(sun);

// TODO 3: 创建接收阴影的地面 PlaneGeometry(30, 30)，rotation.x = -Math.PI / 2
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
);
// floor.receiveShadow = ...
scene.add(floor);

// TODO 4: 定义两种不同 metalness / roughness 的 MeshStandardMaterial，以及带 emissive 的核心材质
const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
const matteMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.1, roughness: 0.7 });
const coreMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.8,
  roughness: 0.3
});

// TODO 5: 用 Group 组合 CylinderGeometry 底座、BoxGeometry 塔身、OctahedronGeometry 核心与 TorusGeometry 光环
const tower = new THREE.Group();
const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.3, 32), metalMat);
base.position.y = 0.15;
tower.add(base);

const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), matteMat);
shaft.position.y = 1.1;
tower.add(shaft);

const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat);
core.position.y = 2.45;
tower.add(core);

const halo = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 12, 48), coreMat);
halo.rotation.x = Math.PI / 2;
halo.position.y = 2.45;
tower.add(halo);

// TODO 6: 用 traverse() 为 tower 中所有 Mesh 开启 castShadow
// tower.traverse(...)
scene.add(tower);

// TODO 7: 添加一盏绕塔公转的彩色 PointLight
const orbitLight = new THREE.PointLight(0xf472b6, 28, 12, 2);
scene.add(orbitLight);

// TODO 8: 动画中旋转光环、让核心上下浮动、让点光源绕塔公转
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  // halo.rotation.z += ...
  // core.position.y = ...
  // core.rotation.y += ...
  // orbitLight.position.set(...)

  renderer.render(scene, camera);
}
animate();

// TODO 9: resize 自适应
