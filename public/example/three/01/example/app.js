import * as THREE from 'three';

// 1. 场景：背景色与雾效
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
scene.fog = new THREE.Fog(0x0b1020, 9, 26);

// 2. 透视相机：FOV、宽高比、近/远裁剪面
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(3.4, 2.6, 5.2);
camera.lookAt(0, 0, 0);

// 3. 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// 4. 灯光：MeshStandardMaterial 需要光照才可见
scene.add(new THREE.AmbientLight(0x94a3b8, 0.65));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(4, 6, 5);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0xf472b6, 18, 14);
rimLight.position.set(-3, -1, -3);
scene.add(rimLight);

// 5. 主角：六面不同颜色的立方体 + 发光描边
const palette = [0x38bdf8, 0x818cf8, 0x34d399, 0xfbbf24, 0xf472b6, 0x22d3ee];
const faceMaterials = palette.map(
  (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.15 })
);
const cube = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), faceMaterials);
scene.add(cube);

const edges = new THREE.LineSegments(
  new THREE.EdgesGeometry(cube.geometry),
  new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.8 })
);
cube.add(edges);

// 6. 环绕的小球与地面网格，增强空间纵深感
const satellite = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 24, 16),
  new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.6, roughness: 0.25 })
);
scene.add(satellite);

const grid = new THREE.GridHelper(18, 18, 0x38bdf8, 0x1e293b);
grid.position.y = -1.9;
scene.add(grid);

// 7. 动画循环：使用 getDelta() 让速度与帧率无关
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  cube.rotation.x += 0.55 * dt;
  cube.rotation.y += 0.85 * dt;
  cube.position.y = Math.sin(t * 1.4) * 0.18;

  satellite.position.set(Math.cos(t * 1.6) * 2.4, 0.35 + Math.sin(t * 2.2) * 0.45, Math.sin(t * 1.6) * 2.4);
  rimLight.position.copy(satellite.position);

  renderer.render(scene, camera);
}
animate();

// 8. 窗口自适应
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
