# Babylon.js 03：拾取交互、动画与 GUI

## 一、学习目标

- 使用 `scene.onPointerObservable` 拾取鼠标/触摸点击到的 3D 网格。
- 用 `BABYLON.Animation` 与缓动函数制作弹性缩放、旋转等属性动画。
- 加载 `babylon.gui.min.js`，用 `AdvancedDynamicTexture` 在画布上叠加 2D 文本与按钮。
- 将 3D 拾取、属性动画和 GUI 状态联动，完成一个完整可交互的小应用。

## 二、核心 API 讲解

### 1. 加载 GUI 模块

除核心引擎外，按需引入 GUI 脚本（同样来自 CDN，无需打包）：

```html
<script src="https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js"></script>
<script src="https://cdn.jsdelivr.net/npm/babylonjs-gui@9.40.0/babylon.gui.min.js"></script>
<script src="./app.js"></script>
```

GUI 类位于 `BABYLON.GUI` 命名空间下，如 `BABYLON.GUI.AdvancedDynamicTexture`。

### 2. 3D 拾取：onPointerObservable

```js
scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERPICK) return;
  const pick = pointerInfo.pickInfo;
  if (!pick || !pick.hit || !pick.pickedMesh) return;
  const mesh = pick.pickedMesh;
  console.log("点中", mesh.name, "世界坐标", pick.pickedPoint);
});
```

`POINTERPICK` 在按下并抬起且未拖拽时触发，可避免旋转相机时误触发点击。若希望在按下瞬间响应，可用 `POINTERDOWN`。`pickInfo` 还包含 `pickedPoint`（世界坐标）、`getNormal(true)`（法线）等信息。

也可给单个网格绑定 `ActionManager` 并注册 `OnPickTrigger` 动作。

### 3. 属性动画：Animation + 缓动

```js
const anim = new BABYLON.Animation(
  "bounce", // 名称
  "scaling", // 目标属性名，也支持 'position.y'、'rotation.y'
  60, // 帧率
  BABYLON.Animation.ANIMATIONTYPE_VECTOR3,
  BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT,
);
anim.setKeys([
  { frame: 0, value: new BABYLON.Vector3(1, 1, 1) },
  { frame: 12, value: new BABYLON.Vector3(1.35, 1.35, 1.35) },
  { frame: 30, value: new BABYLON.Vector3(1, 1, 1) },
]);
const ease = new BABYLON.CubicEase();
ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEOUT);
anim.setEasingFunction(ease);

scene.beginDirectAnimation(mesh, [anim], 0, 30, false, 1.2);
```

`beginDirectAnimation(target, animations, from, to, loop, speedRatio, onAnimationEnd)` 直接驱动任意属性；若目标属性是数字（如 `rotation.y`），动画类型要用 `ANIMATIONTYPE_FLOAT`。想快速做单次过渡，也可用 `BABYLON.Animation.CreateAndStartAnimation(...)`。

### 4. GUI：全屏 UI 与控件

```js
const ui = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("ui", true, scene);

const panel = new BABYLON.GUI.StackPanel();
panel.width = "220px";
panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
panel.left = "16px";
panel.top = "16px";
ui.addControl(panel);

const title = new BABYLON.GUI.TextBlock();
title.text = "点击任意立方体";
title.color = "#e2e8f0";
title.fontSize = 16;
title.height = "36px";
panel.addControl(title);

const btn = BABYLON.GUI.Button.CreateSimpleButton("reset", "重置视角");
btn.width = "180px";
btn.height = "38px";
btn.color = "white";
btn.background = "#2563eb";
btn.cornerRadius = 8;
btn.onPointerUpObservable.add(() => {
  camera.alpha = -Math.PI / 2;
  camera.beta = Math.PI / 3;
  camera.radius = 10;
});
panel.addControl(btn);
```

GUI 控件默认可能拦截指针事件；若希望鼠标穿透，可设置 `control.isPointerBlocker = false`。`AdvancedDynamicTexture` 会随画布自动缩放，控件尺寸可用像素或百分比字符串。用 `label.linkWithMesh(mesh)` 还能把 2D 控件锚定到 3D 网格上，常用于名称牌。

## 三、常见错误与排查

| 现象                       | 原因与修正                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `BABYLON.GUI is undefined` | 未引入 `babylon.gui.min.js`，或脚本顺序在 `app.js` 之后。                                         |
| 点击网格没有反应           | 未调用 `camera.attachControl` 之外的拾取监听；或面板覆盖且 `isPointerBlocker = true` 挡住了画布。 |
| 旋转相机时误触点击         | 使用了 `POINTERDOWN`；改用 `POINTERPICK`。                                                        |
| 动画不生效                 | 属性名拼写错误，或 `ANIMATIONTYPE_VECTOR3` 与 `ANIMATIONTYPE_FLOAT` 不匹配。                      |
| GUI 按钮无响应             | 未把控件 `addControl` 到 `AdvancedDynamicTexture` 或其子容器。                                    |

## 四、练习提示

1. 运行 `example/app.js`，依次点击三个彩色立方体，观察弹跳动画、标题更新与点击计数。
2. 在 starter 中完成：拾取监听、缩放动画、`AdvancedDynamicTexture` 面板与两个按钮回调。
3. 进阶尝试：用 `linkWithMesh` 给每个立方体加一个跟随标签；或增加「转动」按钮，用 `ANIMATIONTYPE_FLOAT` 对 `rotation.y` 播放 360° 旋转动画。
4. 记得动画与 GUI 都依赖 `engine.runRenderLoop(() => scene.render())` 持续刷新画面。
