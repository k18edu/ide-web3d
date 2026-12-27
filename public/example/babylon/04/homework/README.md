# 作业 04：程序化粒子篝火与漂浮星尘

## 任务描述

不使用任何外部图片，仅用 `DynamicTexture` 与 `ParticleSystem` 在 Babylon.js 中制作一团会呼吸的篝火，以及环绕发光晶体漂浮的星尘；再用 `onBeforeRenderObservable` 与 `BABYLON.Animation` 让火焰光强、发射率和晶体本身动起来。

## 具体要求

1. 引入 `https://cdn.jsdelivr.net/npm/babylonjs@9.40.0/babylon.js`，使用全局 `BABYLON` 创建 `Engine`、`Scene`、`ArcRotateCamera` 并 `attachControl`。
2. 编写 `createSoftTexture(name, withSpark)`：创建 64×64 的 `DynamicTexture`，用 `getContext()` 画「白色径向渐变 + 透明边缘」（星尘贴图可加十字星芒），设置 `hasAlpha = true` 并调用 `update()`。
3. 创建火焰 `ParticleSystem`（容量 ≥ 800）：设置 `particleTexture`、发射点 `Vector3`、发射盒、`direction1/2`、`minEmitPower/maxEmitPower`、`minLifeTime/maxLifeTime`、`minSize/maxSize`、`color1/color2/colorDead`、`gravity`（向上浮力）、`blendMode = BLENDMODE_ADD`，并调用 `start()`。
4. 创建星尘 `ParticleSystem`（容量 ≥ 500）：把 `emitter` 设为漂浮晶体网格，发射范围围绕晶体，颜色偏青紫，生命周期 2 秒以上，调用 `start()`。
5. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 让晶体上下浮动，并用正弦函数动态改变火焰的 `emitRate`。
6. 创建至少 1 个 `BABYLON.Animation`（建议 `ANIMATIONTYPE_FLOAT` 驱动火光 `intensity`，或 `ANIMATIONTYPE_VECTOR3` 驱动晶体 `scaling`），设置关键帧与缓动函数后调用 `scene.beginDirectAnimation(...)`。
7. 调用 `engine.runRenderLoop(() => scene.render())`，监听 `resize` 调用 `engine.resize()`，并在 `beforeunload` 中 `stopAnimation`、`dispose()` 粒子系统、场景与引擎。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                                  |
| ------------------ | ---- | --------------------------------------------------------------------- |
| 程序化粒子贴图     | 20   | DynamicTexture 白色径向渐变 + 透明边缘，`hasAlpha` 与 `update()` 正确 |
| 火焰粒子配置       | 25   | 发射盒、方向、生命周期、颜色、向上浮力、加法混合与 `start()` 齐全     |
| 星尘与跟随发射     | 15   | 第二套粒子系统存在，`emitter` 绑定晶体网格，参数与火焰有区分          |
| 每帧更新与动画     | 25   | `getDeltaTime` 帧率无关调制 `emitRate`/位置；`Animation` 关键帧生效   |
| 循环、自适应与清理 | 15   | 渲染循环、resize、beforeunload 资源释放完整且无控制台报错             |

## 提示

- `stop()` 只是停止发射新粒子，已有粒子会继续存活直到生命结束；`dispose()` 才真正释放。
- `Color4` 的第 4 个分量是 alpha；`colorDead` 的 alpha 设为 0 才能让粒子自然淡出。
- 粒子贴图画成白色，颜色由 `color1` / `color2` 控制，这样同一张贴图可以复用在火焰与星尘上。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr 加载 9.40.0 引擎。
