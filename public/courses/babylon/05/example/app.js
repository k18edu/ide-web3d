// Babylon.js 05：DynamicTexture 程序化纹理与 PBRMaterial 进阶（零外部资源）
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
camera.wheelDeltaPercentage = 0.01;

// 灯光：PBR 需要更强的直接光来产生清晰高光
const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.35;
const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(6, 10, 6);
dir.intensity = 2.2;
const key = new BABYLON.PointLight('key', new BABYLON.Vector3(3, 4, -3), scene);
key.diffuse = new BABYLON.Color3(0.45, 0.8, 1);
key.intensity = 40;
key.range = 18;

// 程序化环境立方体贴图：6 面 RGBA 数据，模拟天空渐变 + 柔光箱
function createProceduralEnv() {
  const size = 64;
  const faces = [];
  for (let f = 0; f < 6; f++) {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const u = x / (size - 1);
        const v = y / (size - 1);
        const sky = f === 2 ? 1 : f === 3 ? 0 : 0.5; // 第 2 面朝上（天空）、第 3 面朝下（地面）
        const softbox = (f === 0 || f === 4) && u > 0.28 && u < 0.72 && v > 0.18 && v < 0.55 ? 1 : 0;
        const base = 0.1 + sky * 0.42;
        data[i] = Math.min(255, Math.round((base + softbox * 0.95) * 255));
        data[i + 1] = Math.min(255, Math.round((base * 0.95 + softbox * 0.97) * 255));
        data[i + 2] = Math.min(255, Math.round((base * 1.3 + softbox) * 255));
        data[i + 3] = 255;
      }
    }
    faces.push(data);
  }
  return new BABYLON.RawCubeTexture(
    scene, faces, size,
    BABYLON.Engine.TEXTUREFORMAT_RGBA,
    BABYLON.Engine.TEXTURETYPE_UNSIGNED_BYTE,
    true, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE
  );
}
scene.environmentTexture = createProceduralEnv();
scene.environmentIntensity = 1.0;

function createDynamicTexture(name, size, drawFn) {
  const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, true);
  drawFn(tex.getContext(), size);
  tex.update(); // 把 Canvas 2D 内容同步到 GPU
  return tex;
}

// 纹理 1：棋盘格 + 青色网格线
const checkerTex = createDynamicTexture('checkerTex', 512, (ctx, s) => {
  const cells = 8;
  const step = s / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#172136' : '#dbe7f5';
      ctx.fillRect(c * step, r * step, step, step);
    }
  }
  ctx.strokeStyle = 'rgba(56,189,248,0.32)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(s, i * step);
    ctx.stroke();
  }
});
checkerTex.uScale = 2;
checkerTex.vScale = 2;

// 纹理 2：斜条纹 + 线性渐变
const stripeTex = createDynamicTexture('stripeTex', 512, (ctx, s) => {
  ctx.fillStyle = '#0e172a';
  ctx.fillRect(0, 0, s, s);
  for (let i = -s; i < s * 2; i += 64) {
    const grad = ctx.createLinearGradient(i, 0, i + 32, 0);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 30, 0);
    ctx.lineTo(i + 30 - s, s);
    ctx.lineTo(i - s, s);
    ctx.closePath();
    ctx.fill();
  }
});
stripeTex.uScale = 2;

// 纹理 3：渐变底板 + 文字标签
const labelTex = createDynamicTexture('labelTex', 512, (ctx, s) => {
  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#0f172a');
  g.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 12;
  ctx.strokeRect(24, 24, s - 48, s - 48);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('PBR LAB', s / 2, s / 2 - 45);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('Babylon 9.40', s / 2, s / 2 + 55);
});

// 地面：棋盘格 + 较低金属度
const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 24, height: 24 }, scene);
ground.position.y = -1.2;
const groundMat = new BABYLON.PBRMaterial('groundMat', scene);
groundMat.albedoTexture = checkerTex;
groundMat.metallic = 0.12;
groundMat.roughness = 0.62;
groundMat.environmentIntensity = 0.55;
ground.material = groundMat;

// 同一张棋盘纹理，通过 metallic / roughness 展示三种材质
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
  mat.albedoTexture = checkerTex;
  mat.metallic = spec.metallic;
  mat.roughness = spec.roughness;
  mat.environmentIntensity = 1.2;
  sphere.material = mat;
  return sphere;
});

// 斜条纹圆柱
const pillar = BABYLON.MeshBuilder.CreateCylinder(
  'pillar', { diameter: 1.0, height: 2.3, tessellation: 48 }, scene
);
pillar.position.set(-4.3, -0.05, -2.2);
const pillarMat = new BABYLON.PBRMaterial('pillarMat', scene);
pillarMat.albedoTexture = stripeTex;
pillarMat.metallic = 0.65;
pillarMat.roughness = 0.25;
pillar.material = pillarMat;

// 文字标签面板（用 Plane 面朝相机）
const plaque = BABYLON.MeshBuilder.CreatePlane(
  'plaque', { width: 2.8, height: 1.6, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene
);
plaque.position.set(0, 2.05, 1.6); // 放在球体后方并抬高，避免遮挡三个球体
const plaqueMat = new BABYLON.PBRMaterial('plaqueMat', scene);
plaqueMat.albedoTexture = labelTex;
plaqueMat.metallic = 0.2;
plaqueMat.roughness = 0.38;
plaqueMat.backFaceCulling = false;
plaque.material = plaqueMat;

// 每帧更新：缓慢自转与点光环绕
const hud = document.getElementById('hud');
let elapsed = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt;
  spheres.forEach((s, i) => {
    s.rotation.y += (0.45 + i * 0.18) * dt;
    s.position.y = 0.05 + Math.sin(elapsed * 1.6 + i) * 0.08;
  });
  pillar.rotation.y += 0.35 * dt;
  key.position.x = Math.cos(elapsed * 0.8) * 4;
  key.position.z = -2 + Math.sin(elapsed * 0.8) * 4;
});

// 切换全局环境光强度，直观对比 IBL
const envBtn = document.getElementById('envBtn');
let envOn = true;
const onToggleEnv = () => {
  envOn = !envOn;
  scene.environmentIntensity = envOn ? 1.0 : 0.0;
  hud.innerHTML = '<b>Babylon.js 05</b> · DynamicTexture / PBRMaterial / IBL · 环境光 ' +
    (envOn ? '开启' : '关闭');
};
envBtn.addEventListener('click', onToggleEnv);

const onResize = () => engine.resize();
window.addEventListener('resize', onResize);
engine.runRenderLoop(() => scene.render());

function disposeApp() {
  window.removeEventListener('resize', onResize);
  envBtn.removeEventListener('click', onToggleEnv);
  scene.dispose(); // 会一并释放所有 DynamicTexture / RawCubeTexture 与材质
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener('beforeunload', disposeApp);
window.disposeCourseDemo = disposeApp;
