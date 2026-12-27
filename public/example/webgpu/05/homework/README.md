# 作业 05：3D 实例化立方体阵列——深度缓冲与相机矩阵

## 任务描述

用 WebGPU 搭建完整的 3D 渲染管线：程序化生成立方体顶点与索引、手写列主序透视与视图矩阵、创建 `depth24plus` 深度纹理，并通过实例化一次绘制 64 个带法线光照的立方体，支持拖拽环绕相机与三种阵列布局。

## 具体要求

1. 设备初始化与 HUD 已在 starter 中给出。
2. 程序化生成立方体 6 个面的 24 个顶点（每顶点 `position vec3f` + `normal vec3f`，共 6 float）与 36 个 `Uint16Array` 索引，创建 `VERTEX | COPY_DST` 与 `INDEX | COPY_DST` 缓冲并上传。
3. 创建 96 字节 Uniform 缓冲：`viewProj: mat4x4f`（64B）、`lightDir: vec4f`（16B）、`params: vec4f`（16B，x=time、y=mode、z=instanceCount），并创建绑定组与绑定组布局。
4. 手写列主序矩阵函数 `perspective(fovY, aspect, near, far)`（WebGPU 深度范围 `[0, 1]`，col2 为 `far*nf, -1`，col3 为 `far*near*nf, 0`）与 `lookAt(eye, target, up)`，以及 `multiply(a, b)`，每帧按 `viewProj = proj * view` 写入 uniform 前 16 个 float。
5. 编写 WGSL：顶点入口接收 `@location(0) position`、`@location(1) normal` 与 `@builtin(instance_index) ii`，按 `mode` 计算 8×8 波浪网格 / 螺旋 / 环形三种实例偏移，对顶点与法线做绕 Y 轴旋转并乘 `viewProj`；片元入口归一化法线后做 Lambert 漫反射与高光。
6. 创建渲染管线：`arrayStride: 24`、`float32x3@0` 与 `float32x3@12`、`indexFormat: 'uint16'`、`cullMode: 'back'`、`depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }`。
7. 实现拖拽旋转相机（球坐标 `yaw/pitch`，限制 pitch 范围）与 `1` / `2` / `3` 切换布局；`resize()` 中按 DPR 同步 canvas 并 `destroy()` 旧深度纹理后重建 `depth24plus` 纹理。
8. 渲染通道同时提供 `colorAttachments` 与 `depthStencilAttachment`（`depthClearValue: 1.0`、`depthLoadOp: 'clear'`），调用 `setVertexBuffer` → `setIndexBuffer(indexBuffer, 'uint16')` → `drawIndexed(36, 64)` → `submit()`。

## 评分要点（共 100 分）

| 项目           | 分值 | 说明                                                                      |
| -------------- | ---- | ------------------------------------------------------------------------- |
| 几何与索引缓冲 | 15   | 24 顶点 + 36 索引、法线属性与 `INDEX` usage 正确                          |
| 矩阵与 Uniform | 25   | 列主序透视/视图矩阵、乘法顺序与 96 字节 uniform 布局正确                  |
| 深度缓冲       | 20   | `depth24plus` 纹理创建、resize 重建与 `depthStencilAttachment` 配置正确   |
| 实例化与光照   | 25   | `@builtin(instance_index)` 三种布局、`drawIndexed(36, 64)` 与法线光照正确 |
| 相机交互与规范 | 15   | 拖拽环绕、模式切换、HUD 与无控制台报错                                    |

## 提示

- 若立方体外表面消失只剩内部，先用 `cullMode: 'none'` 排查，再检查三角形绕向是否为从外侧看的逆时针。
- WGSL 矩阵按列主序读取，JS `Float32Array` 的前 16 个数必须按列填充；`viewProj = proj * view` 不可颠倒。
- 深度纹理不会随 canvas 自动缩放，resize 时必须 `destroy()` 旧纹理再按新尺寸重建。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。本课完全离线运行，无需开启「网络资源」。
