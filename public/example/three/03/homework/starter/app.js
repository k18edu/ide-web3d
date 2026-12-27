import * as THREE from 'three';
// TODO 1: 导入 OrbitControls（'three/addons/controls/OrbitControls.js'）

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// TODO 2: 创建 OrbitControls，设置 enableDamping、dampingFactor、minDistance、maxDistance、autoRotate
// const controls = new OrbitControls(camera, renderer.domElement);
// ...
// controls.update();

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

// TODO 3: 创建 TorusKnotGeometry 主雕件，材质带 emissive 自发光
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

// TODO 4: 创建 3 颗公转卫星与对应轨道圆环（半径、速度、颜色各不同）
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
    new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.35 })
  );
  scene.add(mesh);
  return { mesh, ...cfg };
});

// TODO 5: 用 BufferGeometry + Points 生成至少 200 个星点
const starCount = 300;
const starPositions = new Float32Array(starCount * 3);
// 填充 starPositions 并创建 Points 加入 scene

// TODO 6: 键盘 Space 暂停/恢复动画，R 切换 controls.autoRotate
let paused = false;

// TODO 7: 动画循环：dt 限幅 ≤0.05；主雕件呼吸缩放（指数插值）与自转；
// 卫星公转；每帧调用 controls.update() 与 renderer.render()
const timer = new THREE.Timer();
let breathScale = 1;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();

  if (!paused) {
    // centerpiece.rotation.y += ...
    // breathScale = THREE.MathUtils.lerp(...)
    // centerpiece.scale.setScalar(breathScale)
    // satellites.forEach(...)
  }

  // controls.update()
  renderer.render(scene, camera);
}
animate();

// TODO 8: resize 自适应
