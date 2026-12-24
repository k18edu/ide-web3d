import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器（保持默认 NoToneMapping，方便对照着色器输出与标准材质）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1c);
scene.fog = new THREE.Fog(0x080d1c, 12, 32);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.6, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.target.set(0, 0.2, 0);
controls.update();

// 2. 光照
scene.add(new THREE.AmbientLight(0x94a3b8, 0.75));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);
const leftLight = new THREE.PointLight(0x38bdf8, 25, 12, 2);
leftLight.position.set(-3, 2, 3);
scene.add(leftLight);
const rightLight = new THREE.PointLight(0xf472b6, 25, 12, 2);
rightLight.position.set(3, 2, 3);
scene.add(rightLight);

// 3. 用 Canvas 2D 生成棋盘格纹理
function createCheckerTexture(size = 256, tiles = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cell = size / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#0f2a5e' : '#38bdf8';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

// 4. 用 Canvas 2D 生成径向 + 线性渐变纹理
function createGradientTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const linear = ctx.createLinearGradient(0, 0, size, size);
  linear.addColorStop(0, '#0f172a');
  linear.addColorStop(0.55, '#1e3a8a');
  linear.addColorStop(1, '#312e81');
  ctx.fillStyle = linear;
  ctx.fillRect(0, 0, size, size);
  const radial = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  radial.addColorStop(0, 'rgba(56,189,248,0.55)');
  radial.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

const checkerTexture = createCheckerTexture();
const gradientTexture = createGradientTexture();

// 5. 左侧：标准材质 + CanvasTexture 棋盘格
const torusKnot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(1.0, 0.32, 160, 24),
  new THREE.MeshStandardMaterial({ map: checkerTexture, roughness: 0.3, metalness: 0.22 })
);
torusKnot.position.set(-2.2, 0.2, 0);
scene.add(torusKnot);

// 6. 右侧：自定义 ShaderMaterial（顶点波浪 + 片元菲涅尔与颜色波动）
const shaderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x0ea5e9) },
    uColorB: { value: new THREE.Color(0xf472b6) },
    uMap: { value: gradientTexture },
    uFresnelPower: { value: 2.4 }
  },
  vertexShader: `
    uniform float uTime;
    varying vec3 vNormalView;
    varying vec3 vViewDir;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      float wave = sin(position.x * 3.2 + uTime * 2.0) *
                   cos(position.y * 3.2 + uTime * 1.4) * 0.09;
      vec3 displaced = position + normal * wave;
      vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
      vNormalView = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPosition.xyz);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform sampler2D uMap;
    uniform float uFresnelPower;
    varying vec3 vNormalView;
    varying vec3 vViewDir;
    varying vec2 vUv;

    void main() {
      float fresnel = pow(1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0), uFresnelPower);
      float stripe = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 2.5);
      vec3 base = mix(uColorA, uColorB, stripe);
      vec3 texColor = texture2D(uMap, vUv).rgb;
      vec3 color = mix(base, texColor, 0.28) + fresnel * vec3(0.35, 0.8, 1.0);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `
});

const energySphere = new THREE.Mesh(new THREE.SphereGeometry(1.25, 96, 64), shaderMaterial);
energySphere.position.set(2.2, 0.2, 0);
scene.add(energySphere);

// 7. 底座与渐变纹理地面
const pedestalGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.16, 48);
const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 });
for (const x of [-2.2, 2.2]) {
  const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
  pedestal.position.set(x, -1.4, 0);
  scene.add(pedestal);
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({ map: gradientTexture, roughness: 0.9, metalness: 0.05 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.5;
scene.add(ground);

// 8. 动画循环：Timer 驱动 uniform 与 UV 滚动
let paused = false;
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    paused = !paused;
  }
});

const timer = new THREE.Timer();
let animTime = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) animTime += dt;

  shaderMaterial.uniforms.uTime.value = animTime;
  checkerTexture.offset.x = animTime * 0.08;
  checkerTexture.offset.y = animTime * 0.03;

  torusKnot.rotation.y += 0.45 * dt;
  torusKnot.rotation.x += 0.22 * dt;
  energySphere.rotation.y -= 0.3 * dt;
  energySphere.position.y = 0.2 + Math.sin(animTime * 1.6) * 0.12;

  controls.update();
  renderer.render(scene, camera);
}
animate();

// 9. 窗口自适应
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
