# 作业 08：全息能量核心——自定义 ShaderMaterial

## 任务描述

使用 `BABYLON.Effect.ShadersStore` 与 `BABYLON.ShaderMaterial` 编写一个 GLSL 全息能量球：片元着色器同时包含菲涅尔边缘光、纵向波纹与可开关的扫描线；在渲染回调中动态更新 `time`、`cameraPosition`、`glowColor` 等 uniform，并支持三套配色与扫描线开关。

## 具体要求

1. 引擎、场景、`ArcRotateCamera`、地面/网格、外层线框 `shell` 与两道能量环 `ringA` / `ringB` 已在 starter 中给出。
2. 向 `BABYLON.Effect.ShadersStore` 注册 `energyVertexShader`：读取 `position`、`normal`，使用 `world` 与 `worldViewProjection`，向片元着色器传递世界坐标 `vPositionW` 与世界法线 `vNormalW`（法线变换用 `(world * vec4(normal, 0.0)).xyz`）。
3. 注册 `energyFragmentShader`：声明 `cameraPosition`、`glowColor`、`time`、`scanSpeed`、`scanEnabled` 等 uniform；用 `pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.5)` 计算菲涅尔项，叠加 `sin(vPositionW.y * 6.0 - time * 2.2)` 波纹，并在 `scanEnabled > 0.5` 时用 `smoothstep` 生成滚动扫描线，输出带 alpha 的 `gl_FragColor`。
4. 创建 `ShaderMaterial('energy', scene, { vertex: 'energy', fragment: 'energy' }, options)`，`attributes` 至少含 `position` / `normal`，`uniforms` 列出上述全部 uniform 名，设置 `needAlphaBlending: true`、`backFaceCulling = false` 与 `alphaMode = BABYLON.Engine.ALPHA_ADD`，并赋给 `core`。
5. 通过 `setColor3('glowColor', ...)`、`setFloat('scanSpeed', ...)`、`setFloat('scanEnabled', ...)` 初始化自定义 uniform，并设置 `onError` 回调以便排查编译错误。
6. 在 `scene.onBeforeRenderObservable` 中用 `engine.getDeltaTime() / 1000` 累加 `time`，每帧调用 `energyMat.setFloat('time', time)` 与 `energyMat.setVector3('cameraPosition', camera.position)`，同时驱动 `core`、`shell`、`ringA`、`ringB` 帧率无关旋转并节流刷新 HUD。
7. 实现 `S` 键 / 按钮切换 `scanEnabled`，`1` / `2` / `3` 键与「切换配色」按钮切换青蓝 / 霓虹粉 / 极光绿三套配色（同步更新 `ringMat`、`shellMat` 的 `emissiveColor`）。
8. 调用 `engine.runRenderLoop(() => scene.render())`，监听 `resize` 执行 `engine.resize()`，并在 `beforeunload` 中释放 `scene` 与 `engine`。

## 评分要点（共 100 分）

| 项目             | 分值 | 说明                                                                           |
| ---------------- | ---- | ------------------------------------------------------------------------------ |
| GLSL 着色器      | 30   | 顶点/片元着色器正确注册，菲涅尔、波纹与扫描线效果清晰，无编译错误              |
| ShaderMaterial   | 25   | `attributes` / `uniforms` 完整，透明混合与双面渲染配置正确，uniform 初始化到位 |
| 逐帧 uniform     | 20   | `time` 与 `cameraPosition` 每帧更新，动画使用 `getDeltaTime()/1000` 帧率无关   |
| 交互与 HUD       | 15   | 扫描线开关、三套配色切换与按钮/键盘联动正常，HUD 显示状态与 FPS                |
| 自适应与资源清理 | 10   | resize 与 beforeunload 处理完整，无控制台报错                                  |

## 提示

- GLSL ES 1.00 使用 `attribute` / `varying` / `gl_FragColor`，且不支持 `mat3(mat4)` 构造；法线变换请用 `(world * vec4(normal, 0.0)).xyz`。
- 若球体纯黑或不可见，先检查 `attributes` 是否包含 `position` / `normal`，再看 `ShaderMaterial.onError` 输出的 GLSL 报错。
- 若透明混合无效，确认 `needAlphaBlending: true` 与 `alphaMode` 已设置；若看不到内部波纹，把 `backFaceCulling` 设为 `false`。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。预览时请在 IDE 中开启「网络资源」以允许从 jsDelivr 加载 Babylon.js。
