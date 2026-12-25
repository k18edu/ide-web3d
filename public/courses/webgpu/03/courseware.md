# WebGPU 03：WGSL 片元着色器与程序化图形

## 一、学习目标

- 把 Shader 系列学过的 SDF、平滑融合与 `fwidth` 抗锯齿思路迁移到 WGSL。
- 掌握 WGSL 与 GLSL 的关键语法差异：`let`/`var`、`vec3f`、函数返回类型、`atan2`、没有内置 `mod`。
- 用 32 字节 Uniform（`data: vec4f` + `extra: vec4f`）向片元着色器传递时间、鼠标、分辨率与模式。
- 在同一个 WGSL 片元入口内实现 SDF 融合徽章、极坐标重复与程序化波纹三种效果。

## 二、核心 API 讲解

### 1. WGSL 与 GLSL 的常见差异

| 功能        | GLSL ES 3.00          | WGSL                                    |
| ----------- | --------------------- | --------------------------------------- |
| 顶点输入    | `in vec2 a_position;` | `@location(0) position: vec2f` 函数参数 |
| 片元输出    | `out vec4 fragColor;` | `-> @location(0) vec4f` 返回类型        |
| 内置变量    | `gl_FragCoord`        | `@builtin(position) p: vec4f` 参数      |
| 常量 / 变量 | `const` / `float`     | `let`（不可变）/ `var`（可变）/ `f32`   |
| 向量简写    | `vec3`                | `vec3f`（等价于 `vec3<f32>`）           |
| 反正切      | `atan(y, x)`          | `atan2(y, x)`                           |
| 取模        | `mod(x, y)`           | 无内置 `mod`，用 `x - floor(x / y) * y` |
| 导数抗锯齿  | `fwidth(d)`           | `fwidth(d)`（片元阶段内置）             |
| 着色器入口  | `void main()`         | `@vertex fn vs()` / `@fragment fn fs()` |

### 2. 打包多组 Uniform 数据

```wgsl
struct Uniforms {
  data: vec4f,  // x=time, y=mouseX, z=mouseY, w=mode
  extra: vec4f, // xy=canvas 宽高（物理像素）
};
@group(0) @binding(0) var<uniform> u: Uniforms;
```

```js
const uniformData = new Float32Array(8); // 32 字节，天然满足 16 字节对齐
uniformData[0] = time;
uniformData[1] = mouseX;
uniformData[2] = mouseY;
uniformData[3] = mode;
uniformData[4] = canvas.width;
uniformData[5] = canvas.height;
device.queue.writeBuffer(uniformBuffer, 0, uniformData);
```

两个 `vec4f` 共 32 字节，既不浪费对齐空间，也避免单独 `f32` 成员导致的 padding 问题。在片元着色器中用 `u.data.w` 接收模式值，并用 `i32(u.data.w)` 转成整数比较。

### 3. 归一化坐标与 SDF 函数

```wgsl
@fragment
fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let res = u.extra.xy;
  let minSide = min(res.x, res.y);
  let uv = (p.xy - 0.5 * res) / minSide; // 中心为原点、正圆不变形
  let m = (vec2f(u.data.y, u.data.z) * res - 0.5 * res) / minSide;
  // ...
}
fn sdCircle(p: vec2f, r: f32) -> f32 { return length(p) - r; }
fn sdRoundedBox(p: vec2f, b: vec2f, r: f32) -> f32 {
  let d = abs(p) - b + vec2f(r);
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
fn aa(d: f32) -> f32 {
  let w = max(fwidth(d), 0.0015);
  return 1.0 - smoothstep(-w, w, d);
}
```

WGSL 函数必须定义在使用之前（或至少在同一模块中，建议按依赖顺序书写）；`max(d, vec2f(0.0))` 按分量运算，与 GLSL 一致。

### 4. 极坐标重复与波纹

```wgsl
let sector = 6.2831853 / 6.0;
let a = atan2(uv.y, uv.x);
let wrapped = a - floor((a + sector * 0.5) / sector) * sector;
let q = vec2f(cos(wrapped), sin(wrapped)) * length(uv);
let dots = sdCircle(q - vec2f(0.30, 0.0), 0.075);
```

`atan2` 返回 `[-π, π]`，用 `floor` 实现欧几里得取模，把角度折回单个扇区后即可重复绘制 6 个圆点；这比 GLSL 的 `mod` 写法更具通用性，也可直接迁移到其他语言。

## 三、关键代码片段：多模式共享一套管线

```js
uniformData[3] = mode; // 0=融合徽章, 1=极坐标重复, 2=程序化波纹
device.queue.writeBuffer(uniformBuffer, 0, uniformData);
```

模式切换只更新一个 `f32`，无需重建管线或重新编译着色器，是 Uniform 驱动效果切换的标准做法；相比第 01 课为每种配色创建一条管线，这种方式更灵活、显存占用更低。

## 四、常见错误与排查

| 现象                                       | 原因与修正                                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `unknown builtin 'mod'` / `atan`           | WGSL 用 `atan2(y, x)`，无 `mod` 内置函数；用 `x - floor(x / y) * y` 替代。                |
| 报 `struct member must be 16-byte aligned` | Uniform 中混用单独 `f32` 与 `vec4f`；统一用 `vec4f` 打包并让 JS `Float32Array` 长度匹配。 |
| 报 `function must be declared before use`  | 把辅助函数（如 `smin`）移到调用它的 `fs` 之前。                                           |
| 画面全黑但无编译错误                       | 忘记 `setBindGroup(0, bindGroup)`，或 `u.extra.xy` 未写入实际画布宽高导致坐标为 NaN。     |
| 图形被拉成椭圆                             | 归一化时分开了 `res.x` / `res.y`；统一除以 `min(res.x, res.y)`。                          |
| 边缘闪烁                                   | `fwidth` 在 `let` 导数计算前被分支跳过；保证在统一控制流中调用 `aa()`。                   |
| `let` 变量报无法重新赋值                   | WGSL 的 `let` 不可变，需要修改请用 `var`。                                                |

## 五、练习提示

1. 运行 `example/app.js`：默认显示圆角方框与鼠标控制圆的平滑融合；按 `1` / `2` / `3` 切换融合徽章、极坐标重复与程序化波纹。
2. 在 starter 中补全 8 处 TODO：32 字节 Uniform 与绑定组、WGSL 的 `sdCircle`/`sdRoundedBox`/`smin`/`aa`、坐标归一化、三种模式分支与主循环。
3. 进阶尝试：在 WGSL 中加入 2D Value Noise（哈希 + 平滑插值）替代波纹；或把 `smin` 的 `k` 绑定到鼠标横坐标做实时液态融合；也可把本课的 SDF 函数与 Shader 02 的 GLSL 版本逐行对照，体会语言差异。
4. 记住 WGSL 的 uniform 打包原则：按 `vec4f` 分组，JS 侧用对应长度的 `Float32Array`，逐帧 `writeBuffer` 即可。
