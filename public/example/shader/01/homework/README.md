# 作业 01：呼吸光球与交互渐变

## 任务描述

用纯 WebGL2 与 GLSL ES 3.00 编写第一个片元着色器：在深色渐变背景上绘制一个随时间呼吸的发光圆球，叠加跟随鼠标的柔光，并支持 `1` / `2` / `3` 三种着色模式切换。不使用任何 3D 引擎或外部 CDN。

## 具体要求

1. 获取 `#gl` 画布的 `webgl2` 上下文，若不支持则在 HUD 中提示并终止。
2. 补全 `compile(type, source)` 与 `createProgram(vsSource, fsSource)`：编译顶点/片元着色器，失败时抛出 `getShaderInfoLog()` / `getProgramInfoLog()` 的日志，成功链接后返回 program。
3. 创建 VAO 与 VBO，上传全屏三角形顶点 `[-1,-1, 3,-1, -1,3]`，用 `getAttribLocation` 绑定 `a_position` 并调用 `vertexAttribPointer`。
4. 缓存 `u_resolution`、`u_time`、`u_mouse`、`u_mode` 四个 uniform 的位置。
5. 监听 `pointermove`，把鼠标坐标换算成 `[0, 1]` 且 Y 轴向上（与 `gl_FragCoord` 一致）；监听 `keydown` 的 `1` / `2` / `3` 切换 `mode` 并刷新 HUD。
6. 实现 `resize()`：按 `min(devicePixelRatio, 2)` 同步 `canvas.width/height` 与 `gl.viewport()`。
7. 在 `fragmentSource` 中用 `gl_FragCoord.xy / u_resolution` 绘制纵向背景渐变，用 `length(p)` 与 `smoothstep` 绘制半径随 `sin(u_time * 1.8)` 呼吸的圆球与柔和光晕，再叠加鼠标光晕。
8. 在 `render()` 中每帧调用 `useProgram`、`bindVertexArray`、写入四个 uniform 与 `drawArrays(gl.TRIANGLES, 0, 3)`，并按模式分支实现能量波纹与暖色遮罩；用节流计时器刷新 HUD。

## 评分要点（共 100 分）

| 项目             | 分值 | 说明                                                               |
| ---------------- | ---- | ------------------------------------------------------------------ |
| WebGL2 管线      | 25   | 着色器编译/链接带错误日志，VAO/VBO 与全屏三角形配置正确            |
| uniform 与交互   | 20   | 四个 uniform 位置缓存正确，鼠标 Y 轴翻转正确，键盘切换三种模式生效 |
| 片元着色器效果   | 30   | 渐变、呼吸圆球、光晕边缘柔和，无椭圆拉伸与硬锯齿                   |
| 自适应与渲染循环 | 15   | DPR 上限 2、resize 同步 viewport 与分辨率，每帧 `drawArrays` 正常  |
| 代码规范         | 10   | GLSL 版本声明在首行，命名清晰，无控制台报错                        |

## 提示

- `#version 300 es` 必须是 GLSL 源码第一行，前面不能有空行；片元着色器要写 `precision highp float;` 与 `out vec4 fragColor;`。
- 用 `min(u_resolution.x, u_resolution.y)` 归一化坐标，圆才不会随窗口宽高比被拉成椭圆。
- `smoothstep(edge0, edge1, x)` 要求 `edge0 < edge1`；反向遮罩请写 `1.0 - smoothstep(...)`，不要交换两个边界。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
