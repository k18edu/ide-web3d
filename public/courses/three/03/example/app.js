import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 6, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// OrbitControls：阻尼 + 距离/俯仰限制 + 自动旋转
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 26;
controls.maxPolarAngle = Math.PI * 0.85;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.7;
controls.update();

// 光照：中心恒星光 + 柔和环境光
scene.add(new THREE.AmbientLight(0x64748b, 0.6));
const sunLight = new THREE.PointLight(0xffd27d, 90, 40, 2);
scene.add(sunLight);

// 中心恒星
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(0.9, 36, 24),
  new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff7b00,
    emissiveIntensity: 1.8,
    roughness: 0.4
  })
);
scene.add(sun);

const corona = new THREE.Mesh(
  new THREE.SphereGeometry(1.12, 28, 20),
  new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.16, wireframe: true })
);
scene.add(corona);

// 三颗行星与轨道环
const planetConfigs = [
  { radius: 2.6, size: 0.28, speed: 1.25, color: 0x38bdf8, tilt: 0.0 },
  { radius: 4.3, size: 0.42, speed: 0.75, color: 0x34d399, tilt: 0.15 },
  { radius: 6.2, size: 0.34, speed: 0.48, color: 0xf472b6, tilt: -0.12 }
];
const planets = planetConfigs.map((cfg) => {
  const orbitLine = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.radius, 0.015, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.7 })
  );
  orbitLine.rotation.x = Math.PI / 2;
  orbitLine.rotation.y = cfg.tilt;
  scene.add(orbitLine);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.size, 28, 20),
    new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.45, metalness: 0.15 })
  );
  scene.add(mesh);
  return { mesh, ...cfg };
});

// 代码生成星空点云（无外部贴图）
const starCount = 700;
const positions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 25 + Math.random() * 45;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = r * Math.cos(phi);
  positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.16, sizeAttenuation: true })
);
scene.add(stars);

// 空格键切换自动旋转
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    controls.autoRotate = !controls.autoRotate;
  }
});

// 动画循环：dt 限幅，帧率无关
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  sun.rotation.y += 0.2 * dt;
  corona.rotation.y -= 0.15 * dt;
  corona.scale.setScalar(1 + Math.sin(t * 2.2) * 0.05);
  sunLight.intensity = 90 + Math.sin(t * 2.2) * 12;

  for (const p of planets) {
    const angle = t * p.speed;
    p.mesh.position.set(
      Math.cos(angle) * p.radius,
      Math.sin(angle * 1.3) * 0.25 + p.tilt * 2,
      Math.sin(angle) * p.radius
    );
    p.mesh.rotation.y += 1.5 * dt;
  }

  stars.rotation.y += 0.008 * dt;
  controls.update(); // 阻尼与自动旋转必需
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
