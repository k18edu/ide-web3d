const canvas = document.getElementById("renderCanvas");
const engine = new BABYLON.Engine(canvas, true);

const createScene = () => {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.05, 0.08, 0.18, 1);

  const camera = new BABYLON.ArcRotateCamera("cam", Math.PI / 4, Math.PI / 3, 18, BABYLON.Vector3.Zero(), scene);
  camera.attachControl(canvas, true);

  const light = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  light.intensity = 0.9;

  const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
  const gmat = new BABYLON.StandardMaterial("gmat", scene);
  gmat.diffuseColor = new BABYLON.Color3(0.15, 0.2, 0.35);
  ground.material = gmat;

  const player = BABYLON.MeshBuilder.CreateSphere("player", { diameter: 1 }, scene);
  player.position.y = 0.5;
  const pmat = new BABYLON.StandardMaterial("pmat", scene);
  pmat.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
  player.material = pmat;

  const coins = [];
  for (let i = 0; i < 8; i++) {
    const c = BABYLON.MeshBuilder.CreateCylinder("coin" + i, { diameter: 0.6, height: 0.15 }, scene);
    c.position = new BABYLON.Vector3((Math.random() - 0.5) * 16, 0.3, (Math.random() - 0.5) * 16);
    const cmat = new BABYLON.StandardMaterial("cmat" + i, scene);
    cmat.diffuseColor = new BABYLON.Color3(1, 0.85, 0.2);
    c.material = cmat;
    coins.push(c);
  }

  const input = { x: 0, z: 0 };
  // TODO 1: 监听 keydown/keyup，设置 input.x / input.z
  // TODO 2: 在 onBeforeRender 中用 input 更新 player.position，并限制边界
  // TODO 3: 检测 player 与 coin 距离 < 0.9 时销毁 coin 并加分

  let score = 0;
  const scoreEl = document.getElementById("score");

  scene.onBeforeRenderObservable.add(() => {
    // TODO: 实现移动、边界、碰撞检测、计分
  });

  return scene;
};

const scene = createScene();
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
