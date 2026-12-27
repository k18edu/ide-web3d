# 作业 04：GPU 粒子力场——Compute Shader 与实例化

## 任务描述

用 WebGPU Compute Shader 在 GPU 上并行模拟 4096 个粒子，再用实例化四边形绘制发光粒子云；鼠标作为力场中心，支持涡旋、引力与斥力三种模式切换。

## 具体要求

1. 设备初始化、canvas 配置与 HUD 已在 starter 中给出。
2. 初始化 `count = 4096` 个粒子数据（`Float32Array(count * 4)`，每个粒子 `pos.x, pos.y, vel.x, vel.y`），创建 `GPUBufferUsage.STORAGE | COPY_DST` 的 `particleBuffer` 并上传。
3. 创建 32 字节 Uniform 缓冲：`data = (dt, time, mouseX, mouseY)`，`extra = (count, aspect, mode, 0)`；创建两套 `BindGroupLayout`：计算阶段 binding 0 为 `storage`（visibility COMPUTE）、渲染阶段 binding 0 为 `read-only-storage`（visibility VERTEX），binding 1 均为 `uniform`，再分别创建 `computeBindGroup` 与 `renderBindGroup`。
4. 编写 Compute WGSL：`struct Particle { pos: vec2f, vel: vec2f }`、`@group(0) @binding(0) var<storage, read_write> particles: array<Particle>`、`@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) gid: vec3u)`；先做 `i >= u32(u.extra.x)` 越界检查，再按 `mode` 计算涡旋/引力/斥力，更新 `p.vel = (p.vel + force * dt) * 0.985`、`p.pos += p.vel * dt` 并做边界反弹。
5. 编写 Render WGSL：`@group(0) @binding(0) var<storage, read> particles: array<Particle>`；顶点入口用 `@builtin(vertex_index)` 与 `@builtin(instance_index)` 从 6 顶点小四边形与 `particles[ii]` 生成实例位置，颜色按速度从青蓝渐变到粉色；片元入口输出带 alpha 的颜色。
6. 创建 `computePipeline`（`dispatchWorkgroups(Math.ceil(count / 64))`）与 `renderPipeline`（加法混合：`srcFactor: 'src-alpha', dstFactor: 'one'`）。
7. 在每帧的同一个 `CommandEncoder` 中依次录制 `beginComputePass()` 与 `beginRenderPass()`，渲染阶段调用 `draw(6, count)`，最后 `device.queue.submit([encoder.finish()])`；鼠标控制力场中心，`1` / `2` / `3` 切换模式并刷新 HUD。

## 评分要点（共 100 分）

| 项目           | 分值 | 说明                                                                    |
| -------------- | ---- | ----------------------------------------------------------------------- |
| Storage Buffer | 20   | 16 字节粒子结构、`STORAGE                                               | COPY_DST` 与两套绑定布局区分正确 |
| Compute Shader | 30   | `@workgroup_size(64)`、越界检查、三种力场与边界反弹实现正确             |
| 实例化渲染     | 20   | `instance_index` 读取粒子、`draw(6, count)` 与加法混合配置正确          |
| 双通道调度     | 15   | `dispatchWorkgroups(ceil(count/64))`、Compute→Render 顺序与单帧提交正确 |
| 交互与规范     | 15   | 鼠标力场中心、模式切换、HUD 与无设备错误                                |

## 提示

- 顶点着色器阶段不能使用 `read_write` storage，必须用 `read-only-storage`；因此计算与渲染需要两套 BindGroup。
- 粒子总数不一定是 64 的整数倍，Compute Shader 开头必须做越界检查，否则会触发设备丢失。
- `draw(6, count)` 的第一个参数是每个实例的顶点数，第二个才是实例数量；漏写第二个参数只会画出一个粒子。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
