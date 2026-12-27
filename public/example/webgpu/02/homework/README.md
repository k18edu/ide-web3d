# 作业 02：旋转彩色四边形——顶点缓冲与 Uniform

## 任务描述

用交错顶点缓冲绘制一个彩色四边形，通过 Uniform Buffer 与 BindGroup 向 WGSL 传入时间、转速与鼠标位置，让四边形在顶点着色器中平滑旋转，并支持鼠标调速与 `Space` 暂停。

## 具体要求

1. 设备初始化、canvas 配置、resize 与 HUD 已在 starter 中给出。
2. 创建顶点缓冲：6 个顶点组成四边形，每个顶点 5 个 float（位置 `x, y` + 颜色 `r, g, b`），`usage` 包含 `GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST`，用 `device.queue.writeBuffer()` 上传。
3. 创建 16 字节 Uniform 缓冲（`Float32Array([time, speed, mouseX, mouseY])`），`usage` 包含 `UNIFORM | COPY_DST`；创建 `BindGroupLayout`（binding 0，visibility 含 VERTEX 与 FRAGMENT，`buffer: { type: 'uniform' }`）与 `BindGroup`。
4. 编写 WGSL：`struct Uniforms { data: vec4f }` 与 `@group(0) @binding(0) var<uniform> u`；顶点入口接收 `@location(0) position: vec2f` 与 `@location(1) color: vec3f`，用 `u.data.x * u.data.y` 作为角度做 2D 旋转，并通过 `VSOut` 把颜色传给片元入口；片元入口用 `sin(u.data.x * 3.0)` 做亮度脉冲。
5. 创建 `createPipelineLayout({ bindGroupLayouts })` 与渲染管线，`vertex.buffers[0]` 声明 `arrayStride: 20` 与两个属性（`shaderLocation: 0, offset: 0, format: 'float32x2'`；`shaderLocation: 1, offset: 8, format: 'float32x3'`）。
6. 监听 `pointermove` 更新 `mouseX/mouseY`（`speed = 0.4 + mouseX * 2.2`），监听 `Space` 切换 `paused` 并阻止默认滚动。
7. 在 `frame(now)` 中用 `dt = Math.min((now - lastFrame)/1000, 0.05)` 累加 `time`（仅未暂停时），每帧 `writeBuffer` 更新 uniform，然后 `setPipeline` → `setBindGroup(0, bindGroup)` → `setVertexBuffer(0, vertexBuffer)` → `draw(6)` → `submit()`，并节流刷新 HUD。

## 评分要点（共 100 分）

| 项目             | 分值 | 说明                                                             |
| ---------------- | ---- | ---------------------------------------------------------------- |
| 顶点缓冲与布局   | 25   | 交错数据、`arrayStride` 与 `attributes` offset/format 逐字节正确 |
| Uniform 与绑定组 | 25   | 16 字节对齐、BindGroupLayout/BindGroup/PipelineLayout 配置正确   |
| WGSL 变换与插值  | 25   | 顶点旋转、颜色经 `@location` 插值传递、片元脉冲正常              |
| 动画与交互       | 15   | 帧率无关 `time` 累计，暂停相位连续，鼠标调速与 HUD 生效          |
| 渲染提交与规范   | 10   | `setBindGroup`/`setVertexBuffer`/`draw(6)`/`submit()` 顺序完整   |

## 提示

- WGSL uniform 结构按 16 字节对齐，把多个标量打包进一个 `vec4f` 可避免 padding 计算错误。
- 暂停时请冻结累计 `time`，不要停止 `requestAnimationFrame`，否则恢复瞬间角度会跳变。
- 四边形由两个三角形组成，共 6 个顶点；顶点顺序错乱会导致缺角或只剩一半。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
