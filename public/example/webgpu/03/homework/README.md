# 作业 03：WGSL 程序化图形展厅

## 任务描述

用 WGSL 片元着色器实现三种纯程序化效果，并把 Shader 02 的 SDF 思路迁移到 WebGPU：默认显示圆角方框与鼠标圆的平滑融合，按 `1` / `2` / `3` 切换到极坐标圆点重复与程序化波纹。

## 具体要求

1. 设备初始化、canvas 配置、resize 与 HUD 已在 starter 中给出。
2. 创建 32 字节 Uniform 缓冲（`Float32Array(8)`）与绑定组：WGSL 中 `struct Uniforms { data: vec4f, extra: vec4f }`，`data = (time, mouseX, mouseY, mode)`，`extra = (canvas.width, canvas.height, 0, 0)`，用 `@group(0) @binding(0) var<uniform> u`。
3. 编写 WGSL 辅助函数：`sdCircle(p, r)`、`sdRoundedBox(p, b, r)`、`smin(a, b, k)` 与 `aa(d)`（用 `fwidth(d)` 与 `smoothstep(-w, w, d)`）。
4. 在 `@fragment fn fs(@builtin(position) p: vec4f)` 中用 `min(res.x, res.y)` 归一化坐标 `uv` 与鼠标坐标 `m`，并绘制网格背景。
5. 默认模式（0）：圆角方框 + 随 `u_mouse` 移动的圆，用 `smin` 融合（系数随 `sin(t * 1.2)` 变化），以 `aa(d)` 填充、`abs(d)` 描边，叠加呼吸外环。
6. `mode == 1`：用 `atan2` 与 `floor` 把角度折回 6 个扇区，绘制 6 个重复圆点；`mode == 2`：用 `sin`/`cos` 叠加程序化波纹并叠加鼠标光晕后直接返回。
7. 渲染管线绑定 `bindGroupLayout` 与全屏三角形顶点入口；每帧写入 8 个 uniform 分量并调用 `setPipeline` → `setBindGroup(0, bindGroup)` → `draw(3)` → `submit()`；键盘 `1` / `2` / `3` 切换模式并节流刷新 HUD。

## 评分要点（共 100 分）

| 项目           | 分值 | 说明                                                         |
| -------------- | ---- | ------------------------------------------------------------ |
| Uniform 打包   | 20   | 32 字节 `vec4f` 结构、绑定组与每帧 `writeBuffer` 正确        |
| WGSL 基础函数  | 25   | SDF 图元、`smin`、`fwidth` 抗锯齿实现正确，函数声明顺序合法  |
| 三种模式效果   | 30   | 融合徽章、极坐标 6 重复、程序化波纹区分清晰且随鼠标/时间变化 |
| 坐标与渲染管线 | 15   | 等比例归一化、全屏三角形与显式管线布局正确                   |
| 交互与规范     | 10   | 键盘切换、HUD 节流与无编译错误                               |

## 提示

- WGSL 用 `atan2(y, x)` 而非 GLSL 的 `atan(y, x)`，且没有内置 `mod`；用 `a - floor((a + half) / sector) * sector` 折回角度。
- `let` 声明的值不可重新赋值，需要更新请用 `var`；函数须先声明后使用。
- 忘记写入 `u.extra.xy`（画布宽高）会导致归一化除以 0，画面全黑。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
