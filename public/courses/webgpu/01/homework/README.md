# 作业 01：WebGPU 首个渲染程序

## 任务描述

从零搭建 WebGPU 最小渲染管线：获取适配器与设备、配置 canvas、编写 WGSL 全屏三角形与三个片元入口、创建三条配色管线，并用命令编码器逐帧绘制，支持 `1` / `2` / `3` 切换配色。

## 具体要求

1. 检查 `navigator.gpu` 与 `requestAdapter()`，失败时在 HUD 显示明确提示并终止；调用 `requestDevice()` 后监听 `device.lost` 与 `uncapturederror`。
2. 用 `canvas.getContext('webgpu')` 与 `navigator.gpu.getPreferredCanvasFormat()` 调用 `context.configure({ device, format, alphaMode: 'opaque' })`。
3. 编写 WGSL：顶点入口 `vs` 用 `@builtin(vertex_index)` 从 `array<vec2f, 3>` 返回全屏三角形；片元入口 `fsA` / `fsB` / `fsC` 使用 `@builtin(position)` 与 `@location(0)` 分别输出青蓝、琥珀、紫色并叠加对角线微光。
4. 调用 `device.createShaderModule({ code })`，再分别为 `fsA` / `fsB` / `fsC` 创建 `device.createRenderPipeline()`，`layout: 'auto'`，颜色目标格式与 canvas 一致。
5. 监听 `1` / `2` / `3` 切换 `mode` 并刷新 HUD（显示配色名、canvas 格式与顶点数）。
6. 实现 `resize()`：按 `min(devicePixelRatio, 2)` 同步 `canvas.width/height`。
7. 在 `frame()` 中创建 `CommandEncoder` → `beginRenderPass`（`clearValue`、`loadOp: 'clear'`、`storeOp: 'store'`，视图来自 `context.getCurrentTexture().createView()`）→ `setPipeline(pipelines[mode])` → `draw(3)` → `pass.end()` → `device.queue.submit([encoder.finish()])`，并 `requestAnimationFrame(frame)` 持续渲染。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                                         |
| ------------------ | ---- | ---------------------------------------------------------------------------- |
| 设备初始化         | 20   | WebGPU 支持检测、adapter/device 获取、设备丢失与错误监听完整                 |
| Canvas 配置        | 15   | 使用 `getPreferredCanvasFormat()` 并正确 `configure()`，DPR 自适应           |
| WGSL 着色器        | 25   | 全屏三角形顶点入口与三个片元入口语法正确，输出 `@location(0) vec4f`          |
| 渲染管线与命令提交 | 30   | 三条管线配置正确，colorAttachment 参数完整，`draw(3)` 与 `submit()` 顺序正确 |
| 交互与规范         | 10   | 键盘切换配色与 HUD 正常，无控制台报错                                        |

## 提示

- WebGPU 需要安全上下文（HTTPS 或 `localhost`）与支持 WebGPU 的浏览器；若 `navigator.gpu` 不存在，先检查运行环境而不是代码逻辑。
- WGSL 使用 `vec2f`/`vec3f`/`vec4f` 或完整写法 `vec4<f32>`，不要写成 GLSL 的 `vec4`。
- 忘记 `device.queue.submit([encoder.finish()])` 时画面不会更新，这是入门阶段最常见的错误。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
