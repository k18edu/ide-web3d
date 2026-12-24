# Babylon.js 01：Engine、Scene、ArcRotateCamera 与基础网格

## 一、学习目标

- 通过 CDN 脚本加载 Babylon.js 全局对象 `BABYLON`，在无打包器的纯 HTML 中运行 3D 场景。
- 掌握 `Engine`、`Scene`、`ArcRotateCamera`、`HemisphericLight` 的创建顺序与职责。
- 使用 `MeshBuilder` 以纯代码创建立方体、球体、圆柱、圆环与地面。
- 使用 `StandardMaterial` 设置颜色、自发光与线框，并通过 `onBeforeRenderObservable` 编写动画。

## 二、核心 API 讲解

### 1. CDN 加载与全局命名空间

```html
<canvas id="renderCanvas" style="width:100%;height:100%;display:block;touch-action:none"></canvas>
<script src="https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js"></script>
<script src="./app.js"></script>
```

Babylon.js 的 CDN 版本是 UMD 脚本，加载后所有 API 都挂在全局 `BABYLON` 上，不需要 `import`。`touch-action: none` 可避免移动端手势与相机控制冲突。按需添加 GUI 时再引入 `https://cdn.jsdelivr.net/npm/babylonjs-gui@9.40.0/babylon.gui.min.js`。

### 2. Engine 与 Scene

```js
const canvas = document.getElementById("renderCanvas");
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.13, 1);
```

`Engine` 负责 WebGL 上下文、渲染循环与画布尺寸；`Scene` 是相机、灯光、网格的容器。`clearColor` 使用 `Color4(r, g, b, a)`，分量范围 0~1（不是 0~255）。

### 3. ArcRotateCamera：球坐标轨道相机

```js
const camera = new BABYLON.ArcRotateCamera(
  "camera",
  -Math.PI / 2, // alpha：水平角（弧度）
  Math.PI / 3, // beta：与 +Y 轴的夹角
  9, // radius：到 target 的距离
  BABYLON.Vector3.Zero(),
  scene,
);
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 4;
camera.upperRadiusLimit = 20;
camera.wheelDeltaPercentage = 0.01;
```

与 Three.js 的 OrbitControls 不同，Babylon 的 `ArcRotateCamera` 本身就是相机类型，使用 alpha/beta/radius 三个球坐标参数定位。左键拖拽改变 alpha/beta，滚轮改变 radius。`attachControl(canvas, true)` 的第二个参数允许防止默认手势。

### 4. 光源：HemisphericLight 与 DirectionalLight

```js
const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.75;
hemi.groundColor = new BABYLON.Color3(0.1, 0.12, 0.2);

const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-1, -2, -1), scene);
dir.position = new BABYLON.Vector3(8, 12, 8);
dir.intensity = 1.2;
```

`HemisphericLight` 的方向向量表示「天空方向」，通常设为 `(0, 1, 0)`；`DirectionalLight` 的方向向量表示光线照射方向，指向场景。

### 5. MeshBuilder：程序化几何体

```js
const box = BABYLON.MeshBuilder.CreateBox("box", { size: 1.4 }, scene);
const sphere = BABYLON.MeshBuilder.CreateSphere("sphere", { diameter: 1.2, segments: 24 }, scene);
const torus = BABYLON.MeshBuilder.CreateTorus("torus", { diameter: 3, thickness: 0.12 }, scene);
const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
```

`MeshBuilder` 的第三个参数始终是所属 `scene`。每个网格都有 `position`、`rotation`、`scaling`（均为 `Vector3`），且 `rotation` 使用**弧度**。

### 6. StandardMaterial 与渲染循环

```js
const mat = new BABYLON.StandardMaterial("mat", scene);
mat.diffuseColor = new BABYLON.Color3(0.22, 0.74, 0.97);
mat.emissiveColor = new BABYLON.Color3(0.02, 0.08, 0.14);
mat.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
box.material = mat;

scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000; // 毫秒转秒
  box.rotation.y += 0.9 * dt;
});
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
```

`engine.getDeltaTime()` 返回上一帧耗时（毫秒），除以 1000 转为秒后可保证不同刷新率下速度一致。`runRenderLoop` 是 Babylon 的主动渲染循环；窗口变化时调用 `engine.resize()` 同步画布分辨率。

## 三、关键代码片段：让一组网格整体绕 Y 轴旋转

```js
const pivot = new BABYLON.TransformNode("pivot", scene);
items.forEach((mesh) => {
  mesh.parent = pivot;
});
scene.onBeforeRenderObservable.add(() => {
  pivot.rotation.y += 0.4 * (engine.getDeltaTime() / 1000);
});
```

`TransformNode` 类似 Three.js 的 `Group`：把网格的 `parent` 设为它，即可整体旋转而不必逐个计算坐标。

## 四、常见错误与排查

| 现象                     | 原因与修正                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------ |
| `BABYLON is not defined` | CDN 脚本未加载成功，或 `app.js` 写在 `babylon.js` 之前；确认网络可用并调整脚本顺序。 |
| 画面空白但有 canvas      | 未调用 `engine.runRenderLoop(() => scene.render())`，或 `canvas` 没有实际宽高。      |
| 相机拖拽无效             | 忘记 `camera.attachControl(canvas, true)`，或 canvas 被其他透明元素遮挡。            |
| 颜色偏暗                 | `Color3` 分量写成 0~255；应使用 0~1 的浮点数。                                       |
| 旋转速度随帧率变化       | 直接 `rotation.y += 0.02`；改为乘以 `engine.getDeltaTime() / 1000`。                 |

## 五、练习提示

1. 打开 `example/app.js`，观察 `TransformNode` 如何带动 4 个基础网格围绕中心旋转。
2. 在 starter 中补全：引擎与场景、ArcRotateCamera、灯光、地面与材质，并让中心圆环与卫星网格动起来。
3. 进阶尝试：将 `camera.alpha` 在每帧缓慢增加，实现自动环绕；或给 `hemi.diffuse` 设置不同颜色观察整体色调变化。
4. 记住 Babylon 的启动顺序：canvas → Engine → Scene → Camera → Light → Meshes → renderLoop。
