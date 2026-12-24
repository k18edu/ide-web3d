// 作业 05 起始代码：基础场景已搭好，请补全纹理与 PBR 材质 TODO
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.12, 1);

const camera = new BABYLON.ArcRotateCamera(
  'camera', -Math.PI / 2.1, Math.PI / 3.1, 10.5, new BABYLON.Vector3(0, 0.6, 0), scene
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 22;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.35;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(6, 10, 6);
dir.intensity = 2.2;
const key = new BABYLON.PointLight('key', new BABYLON.Vector3(3, 4, -3), scene);
key.diffuse = new BABYLON.Color3(0.45, 0.8, 1);
// TODO 1: PBR 点光需要更大强度，试试把 key.intensity 设为 30~50

// TODO 2: 用 6 个 Uint8Array 构造程序化环境立方体贴图，赋给 scene.environmentTexture
// 提示：new BABYLON.RawCubeTexture(scene, faces, size,
//   BABYLON.Engine.TEXTUREFORMAT_RGBA, BABYLON.Engine.TEXTURETYPE_UNSIGNED_BYTE,
//   true, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE)
// scene.environmentIntensity = 1.0;

function createDynamicTexture(name, size, drawFn) {
  const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, true);
  drawFn(tex.getContext(), size);
  // TODO 3: 同步 canvas 到 GPU
  return tex;
}

// TODO 4: 棋盘格纹理（8x8 交替填色 + 网格线），设置 uScale / vScale
const checkerTex = createDynamicTexture('checkerTex', 512, (ctx, s) => {
  // TODO: for 循环绘制棋盘
});

// TODO 5: 斜条纹纹理（createLinearGradient + 平行四边形）
const stripeTex = createDynamicTexture('stripeTex', 512, (ctx, s) => {
  // TODO: 循环绘制斜条纹
});

// TODO 6: 文字标签纹理（渐变底 + 边框 + fillText）
const labelTex = createDynamicTexture('labelTex', 512, (ctx, s) => {
  // TODO: 绘制标题文字
});

const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
ground.position.y = -1.2;
const groundMat = new BABYLON.PBRMaterial('groundMat', scene);
// TODO 7: groundMat.albedoTexture = checkerTex; metallic / roughness 取值

// 三个用于对比 metallic / roughness 的球体
const specs = [
  { name: 'mirror', metallic: 0.95, roughness: 0.12, x: -2.7 },
  { name: 'brushed', metallic: 0.72, roughness: 0.42, x: 0 },
  { name: 'matte', metallic: 0.0, roughness: 0.85, x: 2.7 }
];
const spheres = specs.map((spec) => {
  const sphere = BABYLON.MeshBuilder.CreateSphere(
    'sphere-' + spec.name, { diameter: 1.65, segments: 48 }, scene
  );
  sphere.position.set(spec.x, 0.05, 0);
  const mat = new BABYLON.PBRMaterial('mat-' + spec.name, scene);
  // TODO 8: mat.albedoTexture = checkerTex; mat.metallic = ...; mat.roughness = ...; mat.environmentIntensity = ...
  sphere.material = mat;
  return sphere;
});

const pillar = BABYLON.MeshBuilder.CreateCylinder(
  'pillar', { diameter: 1.0, height: 2.3, tessellation: 48 }, scene
);
pillar.position.set(-4.3, -0.05, -2.2);
const pillarMat = new BABYLON.PBRMaterial('pillarMat', scene);
// TODO 9: pillarMat.albedoTexture = stripeTex; 设置 metallic / roughness
pillar.material = pillarMat;

const plaque = BABYLON.MeshBuilder.CreatePlane(
  'plaque', { width: 2.8, height: 1.6, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene
);
plaque.position.set(0, 2.05, 1.6);
const plaqueMat = new BABYLON.PBRMaterial('plaqueMat', scene);
plaqueMat.backFaceCulling = false;
// TODO 10: plaqueMat.albedoTexture = labelTex; 设置 metallic / roughness
plaque.material = plaqueMat;

let elapsed = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt;
  // TODO 11: 让三个球体缓慢自转并轻微上下浮动，让点光 key 绕场景旋转
});

// TODO 12: 启动渲染循环、监听 resize，并在 beforeunload 中释放 scene / engine
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
