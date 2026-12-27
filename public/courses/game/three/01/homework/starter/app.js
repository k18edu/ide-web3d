const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 12, 12);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const light = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
scene.add(light);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x1e293b }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const player = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0x3b82f6 }),
);
player.position.y = 0.5;
scene.add(player);

const coins = [];
for (let i = 0; i < 8; i++) {
  const c = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.15, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x443300 }),
  );
  c.position.set((Math.random() - 0.5) * 16, 0.3, (Math.random() - 0.5) * 16);
  c.rotation.x = Math.PI / 2;
  scene.add(c);
  coins.push(c);
}

const input = { x: 0, z: 0 };
// TODO 1: 监听 keydown/keyup 更新 input
// TODO 2: 在 animate 中用 input 更新 player.position 并限制边界
// TODO 3: 检测距离 < 0.9 时移除金币并加分

let score = 0;
const scoreEl = document.getElementById("score");
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  // TODO: 实现移动、边界、碰撞、计分、相机跟随
  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
