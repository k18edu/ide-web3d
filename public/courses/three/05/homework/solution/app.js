import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1c);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.2, 8.5);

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

scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

// 2. 10 x 10 棋盘格 CanvasTexture
function createCheckerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tiles = 10;
  const cell = canvas.width / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#1e3a8a' : '#38bdf8';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

// 3. 线性渐变 CanvasTexture
function createGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#6366f1');
  grad.addColorStop(1, '#f472b6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const checkerTexture = createCheckerTexture();
const gradientTexture = createGradientTexture();

// 4. 棋盘格环面
const torus = new THREE.Mesh(
  new THREE.TorusGeometry(1.05, 0.34, 32, 80),
  new THREE.MeshStandardMaterial({ map: checkerTexture, roughness: 0.35, metalness: 0.15 })
);
torus.position.x = -2.1;
scene.add(torus);

// 5. 自定义 ShaderMaterial：波浪位移 + 菲涅尔 + 颜色波动
const shaderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x0ea5e9) },
    uColorB: { value: new THREE.Color(0xf472b6) },
    uMap: { value: gradientTexture },
    uFresnelPower: { value: 1.6 }
  },
  vertexShader: `
    uniform float uTime;
    varying vec3 vNormalView;
    varying vec3 vViewDir;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      float wave = sin(position.x * 3.0 + uTime * 2.0) *
                   cos(position.y * 3.0 + uTime * 1.5) * 0.08;
      vec4 mvPosition = modelViewMatrix * vec4(position + normal * wave, 1.0);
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
      float stripe = 0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 2.5);
      vec3 base = mix(uColorA, uColorB, stripe);
      vec3 texColor = texture2D(uMap, vUv).rgb;
      vec3 color = mix(base, texColor, 0.25) + fresnel * vec3(0.35, 0.8, 1.0);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `
});

const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.25, 96, 64), shaderMaterial);
sphere.position.x = 2.1;
scene.add(sphere);

// 6. Space 切换菲涅尔锐度
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    shaderMaterial.uniforms.uFresnelPower.value =
      shaderMaterial.uniforms.uFresnelPower.value < 2.5 ? 4.0 : 1.6;
  }
});

// 7. 动画循环
const timer = new THREE.Timer();
let animTime = 0;
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  animTime += dt;

  shaderMaterial.uniforms.uTime.value = animTime;
  checkerTexture.offset.x = animTime * 0.06;
  torus.rotation.y += 0.5 * dt;
  torus.rotation.x += 0.25 * dt;
  sphere.rotation.y -= 0.3 * dt;
  sphere.position.y = Math.sin(animTime * 1.5) * 0.1;

  controls.update();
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
