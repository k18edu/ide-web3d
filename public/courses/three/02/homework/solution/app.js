import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.Fog(0x0f172a, 12, 28);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(5, 4, 6.5);
camera.lookAt(0, 1.2, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

// 1. 半球光 + 平行主光（阴影）
scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(5, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 30;
sun.shadow.bias = -0.0005;
scene.add(sun);

// 2. 接收阴影的地面
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// 3. 材质：金属 / 哑光 / 自发光核心
const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.22 });
const matteMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.1, roughness: 0.7 });
const coreMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.9,
  metalness: 0.3,
  roughness: 0.25
});

// 4. 用 Group 组合雕塑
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

// 周围三根小立柱，丰富阴影层次
for (let i = 0; i < 3; i++) {
  const angle = (i / 3) * Math.PI * 2;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7 + i * 0.2, 12), metalMat);
  pillar.position.set(Math.cos(angle) * 2.1, (0.7 + i * 0.2) / 2, Math.sin(angle) * 2.1);
  tower.add(pillar);
}

// 5. 批量开启投射阴影
tower.traverse((child) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
  }
});
scene.add(tower);

// 6. 绕塔公转的彩色点光
const orbitLight = new THREE.PointLight(0xf472b6, 30, 12, 2);
scene.add(orbitLight);

// 7. 动画
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  halo.rotation.z += 1.2 * dt;
  core.rotation.y += 0.9 * dt;
  core.position.y = 2.45 + Math.sin(t * 2) * 0.2;
  orbitLight.position.set(Math.cos(t * 1.2) * 3.2, 1.8 + Math.sin(t * 2.4) * 0.6, Math.sin(t * 1.2) * 3.2);

  renderer.render(scene, camera);
}
animate();

// 8. resize
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
