import * as THREE from 'three';

// 1. 场景与背景
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
scene.fog = new THREE.Fog(0x0b1020, 10, 24);

// 2. 相机
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4, 3, 6);
camera.lookAt(0, 0, 0);

// 3. 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// 4. 光照
scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(5, 7, 4);
scene.add(keyLight);
const fillLight = new THREE.PointLight(0xf472b6, 12, 12);
fillLight.position.set(-4, -2, -3);
scene.add(fillLight);

// 5. 核心八面体
const core = new THREE.Mesh(
  new THREE.OctahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.2
  })
);
scene.add(core);

// 6. 线框外壳（反向自转）
const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.55, 1),
  new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x312e81,
    emissiveIntensity: 0.3,
    wireframe: true
  })
);
scene.add(shell);

// 7. 公转小球
const orbiter = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 20, 14),
  new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.7,
    roughness: 0.2
  })
);
scene.add(orbiter);

// 8. 动画循环
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  core.rotation.y += 1.1 * dt;
  core.rotation.x += 0.4 * dt;
  shell.rotation.y -= 0.65 * dt;
  shell.rotation.z += 0.25 * dt;

  orbiter.position.set(Math.cos(t * 1.8) * 2.1, Math.sin(t * 2.6) * 0.5, Math.sin(t * 1.8) * 2.1);
  fillLight.position.copy(orbiter.position);

  renderer.render(scene, camera);
}
animate();

// 9. 自适应窗口
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
