import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);
scene.fog = new THREE.Fog(0x0f172a, 12, 32);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(5.5, 4.2, 7);
camera.lookAt(0, 1.1, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

// 光照：半球环境光 + 平行主光（投射阴影）+ 环绕点光
scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.1));

const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.position.set(5, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 30;
sun.shadow.bias = -0.0005;
scene.add(sun);

const accentLight = new THREE.PointLight(0xf472b6, 35, 14, 2);
accentLight.castShadow = true;
accentLight.shadow.mapSize.set(1024, 1024);
scene.add(accentLight);

// 地面：接收阴影
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// 材质库：不同金属度/粗糙度体现质感差异
const chrome = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
const blueMetal = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.28 });
const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.1, roughness: 0.65 });
const glow = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xf59e0b,
  emissiveIntensity: 1.2,
  roughness: 0.3
});

// 用 Group 组合一个展示机器人
const robot = new THREE.Group();

const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.3, 32), chrome);
base.position.y = 0.15;
robot.add(base);

const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 12, 48), glow);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.33;
robot.add(ring);

const body = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.78, 1.35, 24), blueMetal);
body.position.y = 1.05;
robot.add(body);

const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 16), darkPlastic);
neck.position.y = 1.85;
robot.add(neck);

const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), chrome);
head.position.y = 2.35;
robot.add(head);

const visor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.16), glow);
visor.position.set(0, 2.38, 0.48);
robot.add(visor);

const antenna = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 12), blueMetal);
antenna.position.y = 3.05;
robot.add(antenna);

const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), glow);
antennaTip.position.y = 3.35;
robot.add(antennaTip);

// 两侧机械臂
for (const side of [-1, 1]) {
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.75, 8, 16), darkPlastic);
  arm.position.set(side * 0.85, 1.25, 0);
  arm.rotation.z = side * 0.35;
  robot.add(arm);
}

robot.traverse((child) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
  }
});
scene.add(robot);

// 环绕的小球，用于展示动态点光阴影
const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), glow);
orb.castShadow = true;
scene.add(orb);

const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = timer.getDelta();
  const t = timer.getElapsed();

  robot.rotation.y += 0.35 * dt;
  antennaTip.scale.setScalar(1 + Math.sin(t * 4) * 0.18);

  orb.position.set(Math.cos(t * 1.1) * 3.2, 1.4 + Math.sin(t * 2) * 0.8, Math.sin(t * 1.1) * 3.2);
  accentLight.position.copy(orb.position);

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
