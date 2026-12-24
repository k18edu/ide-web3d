import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. 场景、相机、渲染器（已给出）
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1c);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.2, 8.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// TODO 1: 接入 OrbitControls 并开启阻尼
const controls = new OrbitControls(camera, renderer.domElement);
// controls.enableDamping = true;
// controls.update();

scene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

// TODO 2: 实现 createCheckerTexture()：
//   - 创建 canvas（如 256x256），用 ctx.fillRect 画 10x10 棋盘格
//   - new THREE.CanvasTexture(canvas)
//   - 设置 colorSpace = THREE.SRGBColorSpace
//   - 设置 wrapS = wrapT = THREE.RepeatWrapping 与 repeat.set(2, 2)
function createCheckerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // TODO: 绘制棋盘格
  const texture = new THREE.CanvasTexture(canvas);
  // TODO: 设置纹理属性
  return texture;
}

// TODO 3: 实现 createGradientTexture()：用 ctx.createLinearGradient 画渐变并转为 CanvasTexture
function createGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // TODO: 绘制渐变
  const texture = new THREE.CanvasTexture(canvas);
  // TODO: 设置 colorSpace = THREE.SRGBColorSpace
  return texture;
}

const checkerTexture = createCheckerTexture();
const gradientTexture = createGradientTexture();

// 左侧：棋盘格环面
const torus = new THREE.Mesh(
  new THREE.TorusGeometry(1.05, 0.34, 32, 80),
  new THREE.MeshStandardMaterial({ map: checkerTexture, roughness: 0.35, metalness: 0.15 })
);
torus.position.x = -2.1;
scene.add(torus);

// TODO 4: 把下面的占位 shader 替换为「顶点波浪位移 + 片元菲涅尔与颜色波动」
//   - uniforms 增加 uTime / uColorA / uColorB / uMap / uFresnelPower
//   - vertexShader 沿 normal 做 sin 位移，传递 vNormalView / vViewDir / vUv
//   - fragmentShader 计算 fresnel、颜色波动并混合 texture2D(uMap, vUv)
//   - 末尾加上 #include <colorspace_fragment>
const shaderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uFresnelPower: { value: 1.6 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(0.25 + 0.25 * sin(uTime + vUv.y * 6.0), 0.6, 0.9, 1.0);
      #include <colorspace_fragment>
    }
  `
});

const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.25, 96, 64), shaderMaterial);
sphere.position.x = 2.1;
scene.add(sphere);

// TODO 5: 键盘 Space 在 1.6 与 4.0 之间切换 shaderMaterial.uniforms.uFresnelPower.value
window.addEventListener('keydown', (event) => {
  // ...
});

// TODO 6: 用 THREE.Timer 驱动动画：每帧更新 uTime、旋转环面与球体，并控制每帧 update()
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const dt = Math.min(timer.getDelta(), 0.05);
  shaderMaterial.uniforms.uTime.value += dt;
  // ...
  controls.update();
  renderer.render(scene, camera);
}
animate();

// TODO 7: 监听 resize，同步 camera.aspect、camera.updateProjectionMatrix() 与 renderer.setSize()
