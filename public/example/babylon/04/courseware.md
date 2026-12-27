# Babylon.js 04：ParticleSystem 粒子系统与动画

## 一、学习目标

- 掌握 `BABYLON.ParticleSystem` 的创建、参数配置与 `start()` / `stop()` / `dispose()` 生命周期。
- 用 `BABYLON.DynamicTexture` 在 canvas 上程序化绘制柔光圆点与星芒粒子贴图，不依赖任何外部图片。
- 组合火焰与星尘两套粒子系统，理解发射盒、方向、生命周期、颜色渐变与叠加混合模式。
- 在 `scene.onBeforeRenderObservable` 中按 `engine.getDeltaTime()` 动态调节发射率，并用 `BABYLON.Animation` 与缓动函数驱动光源闪烁和网格自转。

## 二、核心 API 讲解

### 1. 创建粒子系统

```js
const fire = new BABYLON.ParticleSystem("fire", 1200, scene); // 名称、最大容量、场景
fire.particleTexture = softTexture; // 贴图可为 DynamicTexture
fire.emitter = new BABYLON.Vector3(0, -0.1, 0); // 也可是 Mesh / TransformNode
fire.emitRate = 90;
fire.start(); // 每秒发射数量；启动发射
```

`capacity` 决定显存中预留的粒子上限，过大浪费显存，过小会让粒子提前消失。`emitter` 传入网格时，发射位置会跟随该网格运动，非常适合做「随物体飘散的星尘」。

### 2. 用 DynamicTexture 程序化生成粒子贴图

Babylon 的粒子着色器会把贴图的 RGBA 与 `color1` / `color2` 相乘，因此用**白色 + 透明度渐变**绘制贴图最通用：

```js
const size = 64;
const tex = new BABYLON.DynamicTexture("softTex", { width: size, height: size }, scene, false);
const ctx = tex.getContext();
const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
g.addColorStop(0, "rgba(255,255,255,1)");
g.addColorStop(0.35, "rgba(255,255,255,0.7)");
g.addColorStop(1, "rgba(255,255,255,0)");
ctx.fillStyle = g;
ctx.fillRect(0, 0, size, size);
tex.hasAlpha = true;
tex.update(); // 上传 canvas 到 GPU，修改后必须调用
```

在渐变基础上再用 `ctx.stroke()` 画十字星芒，就能得到星尘贴图。`DynamicTexture` 属于纯代码生成资源，无需加载任何外部文件。

### 3. 发射形态、速度、颜色与混合

```js
fire.minEmitBox = new BABYLON.Vector3(-0.5, 0, -0.5);
fire.maxEmitBox = new BABYLON.Vector3(0.5, 0.05, 0.5);
fire.direction1 = new BABYLON.Vector3(-0.3, 2.0, -0.3);
fire.direction2 = new BABYLON.Vector3(0.3, 3.2, 0.3);
fire.minEmitPower = 0.6;
fire.maxEmitPower = 1.3;
fire.minLifeTime = 0.5;
fire.maxLifeTime = 1.1;
fire.minSize = 0.07;
fire.maxSize = 0.18;
fire.color1 = new BABYLON.Color4(1, 0.18, 0.02, 0.28); // 出生颜色（低 alpha 防加法过曝）
fire.color2 = new BABYLON.Color4(1, 0.55, 0.08, 0.3); // 随机混合的另一极颜色
fire.colorDead = new BABYLON.Color4(0.35, 0.04, 0, 0); // 消亡颜色（alpha 归零）
fire.gravity = new BABYLON.Vector3(0, 1.2, 0); // 向上浮力
fire.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD; // 加法混合，适合火焰与光辉
fire.addSizeGradient(0, 0.35);
fire.addSizeGradient(0.4, 1.0);
fire.addSizeGradient(1, 0.15);
```

也可用 `addColorGradient(0.6, color1, color2)` 在指定生命阶段插值颜色。`BLENDMODE_ADD` 会让重叠粒子变亮，alpha 与 `emitRate` 过大会过曝成白块，需适当调低；烟雾、尘土应使用 `BLENDMODE_STANDARD`。`stop()` 只停止新粒子发射，已存在的粒子仍会走完生命周期；`dispose()` 才会彻底释放粒子缓冲与贴图引用。

### 4. onBeforeRenderObservable：帧率无关的动态参数

```js
let elapsed = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  elapsed += dt; // 毫秒 -> 秒
  fire.emitRate = 85 + Math.sin(elapsed * 5) * 25; // 火焰呼吸感
  core.position.y = 2.2 + Math.sin(elapsed * 1.8) * 0.22;
});
```

凡是随时间连续变化的效果，都应乘以 `engine.getDeltaTime() / 1000`，避免高刷屏与低帧率设备速度不一致。

### 5. Animation：关键帧属性动画

```js
const flicker = new BABYLON.Animation(
  "flicker",
  "intensity",
  60,
  BABYLON.Animation.ANIMATIONTYPE_FLOAT,
  BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE,
);
flicker.setKeys([
  { frame: 0, value: 1.2 },
  { frame: 30, value: 2.0 },
  { frame: 90, value: 1.2 },
]);
const ease = new BABYLON.SineEase();
ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);
flicker.setEasingFunction(ease);
scene.beginDirectAnimation(fireLight, [flicker], 0, 90, true);
```

属性名支持 `"intensity"`、`"rotation.y"`、`"scaling"` 等；数值属性用 `ANIMATIONTYPE_FLOAT`，向量用 `ANIMATIONTYPE_VECTOR3`。`beginDirectAnimation` 的最后两个参数分别是起止帧与是否循环；使用 `scaling` 动画时记得设置 `ANIMATIONTYPE_VECTOR3` 并提供 `Vector3` 关键帧。注意 `StandardMaterial` 下点光强度取 1~2 即可（过大地面会过曝成白斑），与下一课 PBR 的 30~50 不同。

## 三、关键代码片段：一键爆发与资源清理

```js
// 下一次更新额外发射指定数量的粒子，随后恢复 emitRate 机制
burstBtn.addEventListener("click", () => {
  fire.manualEmitCount = 220;
  dust.manualEmitCount = 120;
});

// 预览卸载时释放 GPU 资源，避免 Web IDE 多次打开后泄漏上下文
function disposeApp() {
  window.removeEventListener("resize", onResize);
  scene.stopAnimation(core);
  scene.stopAnimation(fireLight);
  fire.dispose();
  dust.dispose();
  scene.dispose();
  engine.stopRenderLoop();
  engine.dispose();
}
window.addEventListener("beforeunload", disposeApp);
```

## 四、常见错误与排查

| 现象                 | 原因与修正                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------- |
| 看不到粒子，只有黑屏 | 忘记 `fire.start()`，或 `particleTexture` 未赋值；确认 `emitRate > 0` 且 `capacity > 0`。 |
| 粒子是黑色实心方块   | 贴图没有 alpha 渐变，或忘记 `tex.update()`；用白色 RGB + 透明渐变绘制并设 `hasAlpha`。    |
| 火焰向下掉           | `gravity` 设为负值；火焰浮力应为 `+Y`，或把 `direction1/2` 的 y 分量改成正数。            |
| 粒子太小/一闪即逝    | `minLifeTime` 过短或 `minSize` 过小；调大生命周期与尺寸，并检查 `updateSpeed`。           |
| 动画报错或属性无变化 | 动画类型与关键帧值不匹配（float 配了 `Vector3`），或属性名写错。                          |
| 多次切换预览越来越卡 | 未调用 `dispose()`；在 `beforeunload` 中释放粒子系统、scene 与 engine。                   |

## 五、练习提示

1. 运行 `example/app.js`，观察火焰的加法混合与星尘跟随晶体漂浮的效果；点击「爆发火花」体验 `manualEmitCount`。
2. 在 starter 中依次补全：柔光贴图绘制、火焰参数、星尘发射器、`onBeforeRenderObservable` 参数调节、`Animation` 动画与启动/清理代码。
3. 进阶尝试：给星尘加 `addColorGradient`，或把火焰 `blendMode` 改成 `BLENDMODE_STANDARD` 对比烟尘质感。
4. 想让点击位置喷出粒子，可把 `fire.emitter` 临时设为 `pick.pickedPoint`，再用 `manualEmitCount` 触发一次爆发。
