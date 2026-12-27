import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// 1. OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3;
controls.maxDistance = 20;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;
controls.update();

// 光照
scene.add(new THREE.AmbientLight(0x94a3b8, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x38bdf8, 30, 20, 2);
rimLight.position.set(-4, 2, -4);
scene.add(rimLight);

// 底座与网格
const grid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x1e293b);
grid.position.y = -1.6;
scene.add(grid);

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(1.1, 1.35, 0.3, 32),
  new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
);
pedestal.position.y = -1.45;
scene.add(pedestal);

// 2. 主雕件
const centerpiece = new THREE.Mesh(
  new THREE.TorusKnotGeometry(0.85, 0.24, 128, 20),
  new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.6,
    metalness: 0.5,
    roughness: 0.25
  })
);
scene.add(centerpiece);

// 3. 卫星与轨道环
const satelliteConfigs = [
  { radius: 2.6, size: 0.2, speed: 1.1, color: 0x34d399 },
  { radius: 3.8, size: 0.26, speed: 0.7, color: 0xfbbf24 },
  { radius: 5.0, size: 0.18, speed: 0.45, color: 0xf472b6 }
];
const satellites = satelliteConfigs.map((cfg) => {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.radius, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.size, 20, 14),
    new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.35, emissive: cfg.color, emissiveIntensity: 0.15 })
  );
  scene.add(mesh);
  return { mesh, ...cfg };
});

// 4. 程序化星空
const starCount = 300;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 25 + Math.random() * 45;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.cos(phi);
  starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.16 })));

// 5. 键盘控制
let paused = false;
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    paused = !paused;
  } else if (event.code === 'KeyR') {
    controls.autoRotate = !controls.autoRotate;
  }
});

// 6. 动画循环
const timer = new THREE.Timer();
let breathScale = 1;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  if (!paused) {
    centerpiece.rotation.y += 0.6 * dt;
    centerpiece.rotation.x += 0.25 * dt;
    const targetScale = 1 + Math.sin(t * 2.2) * 0.14;
    breathScale = THREE.MathUtils.lerp(breathScale, targetScale, 1 - Math.exp(-6 * dt));
    centerpiece.scale.setScalar(breathScale);

    for (const s of satellites) {
      const angle = t * s.speed;
      s.mesh.position.set(Math.cos(angle) * s.radius, Math.sin(angle * 1.5) * 0.35, Math.sin(angle) * s.radius);
      s.mesh.rotation.y += 1.2 * dt;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

// 7. resize
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
