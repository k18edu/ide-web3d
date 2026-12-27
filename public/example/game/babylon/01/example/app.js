const canvas = document.getElementById("renderCanvas");
const engine = new BABYLON.Engine(canvas, true);

const createScene = () => {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.05, 0.08, 0.18, 1);

  const camera = new BABYLON.ArcRotateCamera("cam", Math.PI / 4, Math.PI / 3, 18, BABYLON.Vector3.Zero(), scene);
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 8;
  camera.upperRadiusLimit = 30;

  const light = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  light.intensity = 0.9;
  const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-1, -2, -1), scene);
  dir.position = new BABYLON.Vector3(10, 20, 10);

  // 地面
  const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
  const gmat = new BABYLON.StandardMaterial("gmat", scene);
  gmat.diffuseColor = new BABYLON.Color3(0.15, 0.2, 0.35);
  ground.material = gmat;

  // 玩家
  const player = BABYLON.MeshBuilder.CreateSphere("player", { diameter: 1 }, scene);
  player.position.y = 0.5;
  const pmat = new BABYLON.StandardMaterial("pmat", scene);
  pmat.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
  player.material = pmat;

  // 金币
  const coins = [];
  for (let i = 0; i < 8; i++) {
    const c = BABYLON.MeshBuilder.CreateCylinder("coin" + i, { diameter: 0.6, height: 0.15 }, scene);
    c.position = new BABYLON.Vector3(
      (Math.random() - 0.5) * 16,
      0.3,
      (Math.random() - 0.5) * 16,
    );
    const cmat = new BABYLON.StandardMaterial("cmat" + i, scene);
    cmat.diffuseColor = new BABYLON.Color3(1, 0.85, 0.2);
    cmat.emissiveColor = new BABYLON.Color3(0.4, 0.3, 0);
    c.material = cmat;
    coins.push(c);
  }

  // 输入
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

  scene.onBeforeRenderObservable.add(() => {
    const speed = 0.12;
    player.position.x += input.x * speed;
    player.position.z += input.z * speed;
    // 边界
    player.position.x = Math.max(-9.5, Math.min(9.5, player.position.x));
    player.position.z = Math.max(-9.5, Math.min(9.5, player.position.z));

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.rotation.y += 0.05;
      if (BABYLON.Vector3.Distance(player.position, c.position) < 0.9) {
        c.dispose();
        coins.splice(i, 1);
        score += 10;
        scoreEl.textContent = score;
        if (coins.length === 0) {
          setTimeout(() => alert("全部收集完毕！分数：" + score), 50);
        }
      }
    }
  });

  return scene;
};

const scene = createScene();
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
