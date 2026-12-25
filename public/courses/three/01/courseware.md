# Three.js 01：场景、相机、渲染器与旋转立方体

## 一、学习目标

- 理解 WebGL 渲染的三要素：`Scene`（场景）、`Camera`（相机）、`WebGLRenderer`（渲染器）。
- 能在纯前端 Web IDE 中通过 CDN + `importmap` 加载 Three.js，无需本地打包。
- 创建带多面颜色的立方体，使用 `requestAnimationFrame` 驱动平滑旋转。
- 掌握窗口尺寸变化时同步更新相机宽高比与渲染器尺寸。

## 二、核心 API 讲解

### 1. importmap：让浏览器直接解析裸模块名

Three.js 0.188.0 的 ES Module 版本通过 jsDelivr 分发。页面中先声明映射，再写 `import * as THREE from 'three'`：

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/",
      "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.core.js": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.core.min.js"
    }
  }
</script>
<script type="module" src="./app.js"></script>
```

`three/addons/` 的尾部斜杠很重要，它把 `three/addons/controls/OrbitControls.js` 映射到 `examples/jsm/controls/OrbitControls.js`。

### 2. Scene：所有物体的容器

```js
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
scene.fog = new THREE.Fog(0x0b1020, 8, 28);
```

`Scene` 是有层级（树状）的对象容器，网格、灯光、辅助线都要 `scene.add(...)` 才会被绘制。背景色与雾效都可直接用十六进制数值设置。

### 3. PerspectiveCamera：透视相机

```js
const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
camera.position.set(3, 2.5, 5);
camera.lookAt(0, 0, 0);
```

四个参数依次为：垂直视场角 FOV（度）、宽高比 aspect、近裁剪面 near、远裁剪面 far。默认相机朝向 `-Z`，所以把相机放在正 Z 位置并 `lookAt(0,0,0)` 即可看到原点物体。near 不宜过小（如 0.0001），否则深度精度下降导致闪烁。

### 4. WebGLRenderer：把场景画到 canvas

```js
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
document.body.appendChild(renderer.domElement);
```

`setPixelRatio` 上限取 2 可在高分屏清晰与性能之间取得平衡。Three.js r152+ 默认启用 sRGB 输出与 ACES 无关的色彩管理，直接给颜色值即可得到预期效果。

### 5. Mesh = Geometry + Material

```js
const geometry = new THREE.BoxGeometry(1.6, 1.6, 1.6);
const material = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
const cube = new THREE.Mesh(geometry, material);
scene.add(cube);
```

`BoxGeometry` 六个面可分别传入六个材质组成数组，顺序为 `+X, -X, +Y, -Y, +Z, -Z`。`MeshStandardMaterial` 是基于物理的材质，需要光照才会显示立体感；若不加灯光会看到纯黑物体。

### 6. 渲染循环与时间增量

```js
const timer = new THREE.Timer();
function animate() {
  timer.update();
  const dt = timer.getDelta();
  cube.rotation.x += 0.6 * dt;
  cube.rotation.y += 0.9 * dt;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
```

用 `getDelta()` 乘速度，可保证 60Hz 与 144Hz 屏幕上的旋转角速度一致。每帧必须调用 `renderer.render(scene, camera)`，否则画面不会更新。

## 三、关键代码片段：自适应窗口

```js
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix(); // 修改相机参数后必须调用
  renderer.setSize(w, h);
});
```

忘记 `camera.updateProjectionMatrix()` 会导致画面被拉伸，这是最常见的相机问题。

## 四、常见错误与排查

| 现象                                                  | 原因与修正                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 控制台报 `Failed to resolve module specifier "three"` | 缺少 `importmap`，或 `importmap` 写在 `type="module"` 脚本之后；必须放在模块脚本之前。 |
| 画面全黑                                              | 未添加光源，或物体在相机视锥之外；先加 `AmbientLight` 并检查 `camera.position`。       |
| 画布出现滚动条                                        | body 默认有 8px 外边距；设置 `html, body { margin: 0; overflow: hidden; }`。           |
| 窗口缩放后图形变形                                    | 未同步 `camera.aspect` 或未调用 `updateProjectionMatrix()`。                           |
| 旋转忽快忽慢                                          | 直接按帧加固定角度；改为乘以 `timer.getDelta()`。                                      |

## 五、练习提示

1. 打开 `example/app.js`，观察六面材质数组与 `EdgesGeometry` 描边如何配合突出轮廓。
2. 在 starter 中补全：创建 `PerspectiveCamera`、添加灯光、让核心八面体自转并让卫星球绕其公转。
3. 进阶尝试：把立方体换成 `THREE.TorusKnotGeometry(0.7, 0.22, 100, 16)`，并让材质颜色随 `Math.sin(elapsed)` 渐变。
4. 记住本课的渲染三段式：准备 Scene/Camera/Renderer → 添加 Mesh/Light → 循环里更新并 render。
