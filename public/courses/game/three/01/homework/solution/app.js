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
const dir = new THREE.DirectionalLight(0xffffff, 0.8);
dir.position.set(5, 10, 5);
scene.add(dir);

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
window.addEventListener("keydown", (e) => {
  if (e.key === "w" || e.key === "W") input.z = 1;
  if (e.key === "s" || e.key === "S") input.z = -1;
  if (e.key === "a" || e.key === "A") input.x = -1;
  if (e.key === "d" || e.key === "D") input.x = 1;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "w" || e.key === "W" || e.key === "s" || e.key === "S") input.z = 0;
  if (e.key === "a" || e.key === "A" || e.key === "d" || e.key === "D") input.x = 0;
});

let score = 0;
const scoreEl = document.getElementById("score");
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const speed = 6;
  player.position.x += input.x * speed * dt;
  player.position.z += input.z * speed * dt;
  player.position.x = Math.max(-9.5, Math.min(9.5, player.position.x));
  player.position.z = Math.max(-9.5, Math.min(9.5, player.position.z));

  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.rotation.z += 2 * dt;
    if (player.position.distanceTo(c.position) < 0.9) {
      scene.remove(c);
      coins.splice(i, 1);
      score += 10;
      scoreEl.textContent = score;
      if (coins.length === 0) setTimeout(() => alert("全部收集完毕！分数：" + score), 50);
    }
  }

  camera.position.x = player.position.x;
  camera.position.z = player.position.z + 12;
  camera.lookAt(player.position);
  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
