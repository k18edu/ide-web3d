# 作业 07：可调辉光能量展示台

## 任务描述

在纯代码搭建的「能量展示台」中接入 Three.js 后期处理链 `EffectComposer → RenderPass → UnrealBloomPass → OutputPass`，用 `emissiveIntensity > 1` 的 HDR 自发光材质制造辉光，支持开关辉光与三档参数预设，并用 `THREE.Timer` 驱动动画。

## 具体要求

1. 创建 `Scene`、`PerspectiveCamera`、`WebGLRenderer`（抗锯齿、像素比上限 2、`ACESFilmicToneMapping`）、`OrbitControls`（阻尼）与基础光照/暗色地面。
2. 程序化生成发光核心（`IcosahedronGeometry`，`MeshStandardMaterial` 的 `emissive` 与 `emissiveIntensity > 1`）、至少 3 颗环绕发光小球，以及一个低于辉光阈值的暗色基座用于对比。
3. 创建 `EffectComposer(renderer)`，调用 `setPixelRatio()` 与 `setSize()`，依次 `addPass()` 添加 `RenderPass(scene, camera)`、`UnrealBloomPass(new THREE.Vector2(w, h), strength, radius, threshold)` 与 `OutputPass()`。
4. 在动画循环中用 `THREE.Timer` 的 `timer.update()` / `timer.getDelta()` / `timer.getElapsed()` 驱动核心自转、上下浮动与小球公转；每帧调用 `composer.render()` 代替 `renderer.render()`。
5. 实现辉光开关（`B` 键或按钮切换 `bloomPass.enabled`）与三档预设（`1` / `2` / `3` 键修改 `bloomPass.strength`、`radius`、`threshold`），并更新 HUD 状态文本。
6. 监听 `resize`，同步 `camera.aspect`、`renderer.setSize()` 与 `composer.setSize()`；在 `beforeunload` 中释放 `composer`、`controls` 与 `renderer`。

## 评分要点（共 100 分）

| 项目             | 分值 | 说明                                                                |
| ---------------- | ---- | ------------------------------------------------------------------- |
| 场景与 HDR 材质  | 20   | 发光体与暗色对比清晰，`emissiveIntensity > 1` 使用正确              |
| 后期处理链       | 30   | EffectComposer / RenderPass / UnrealBloomPass / OutputPass 顺序正确 |
| Timer 动画与渲染 | 20   | 每帧 `timer.update()`，使用 `composer.render()` 且动画流畅          |
| 交互与参数调节   | 20   | 开关 `bloomPass.enabled`、三档预设修改 strength/radius/threshold    |
| 自适应与资源清理 | 10   | resize 同步 composer，卸载时释放资源且无控制台报错                  |

## 提示

- `UnrealBloomPass` 构造参数依次为 `(resolution, strength, radius, threshold)`；`threshold` 越低，参与泛光的像素越多。
- `OutputPass` 负责色调映射与 sRGB 转换，应放在链条最后；若缺失，画面颜色会偏暗或偏亮。
- 若整个画面都发光，先降低 `emissiveIntensity` 或提高 `threshold`，只让核心与小球超过阈值。
- 预览时请在 IDE 中开启「网络资源」，允许从 jsDelivr 加载 0.188.0 引擎与 addons。
