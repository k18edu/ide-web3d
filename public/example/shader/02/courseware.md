# Shader 02：GLSL 距离场（SDF）与抗锯齿

## 一、学习目标

- 理解有向距离场（Signed Distance Field，SDF）：函数返回点到图形边界的距离，负值在内部、正值在外部。
- 掌握圆、矩形、圆角矩形与线段四种基础 2D SDF 的写法。
- 用 `min` / `max` / `smin` 实现并集、差集与平滑融合，用极坐标 `atan` 实现径向重复。
- 利用 `fwidth()` + `smoothstep()` 得到与分辨率无关的解析抗锯齿边缘。
- 用同一个距离值同时生成填充与描边，体会 SDF 相比传统绘制的优势。

## 二、核心 API 讲解

### 1. 什么是 SDF

SDF 函数输入一个点 `p`，返回它到形状边界的**带符号距离**：

- `d < 0`：点在形状内部；
- `d = 0`：点恰好在边界上；
- `d > 0`：点在形状外部，数值就是到边界的距离。

最简单的圆：`float sdCircle(vec2 p, float r) { return length(p) - r; }`。中心点 `length(0) = 0`，返回 `-r`，表示在内部距边界 `r`；距圆心 `r + 0.1` 的点返回 `0.1`。

### 2. 基础图元

```glsl
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;                       // b 为半宽、半高
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdRoundedBox(vec2 p, vec2 b, float r) {
  return sdBox(p, b - vec2(r)) - r;
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
```

`sdBox` 把点折叠到第一象限后计算：角点外侧用欧氏距离 `length(max(d, 0.0))`，内部或边侧用 `max(d.x, d.y)`。圆角矩形本质是「把盒子缩小 `r` 再向外扩张 `r`」，因此只需两次 `±r`。

### 3. 布尔运算与平滑融合

```glsl
float unionOp(float a, float b) { return min(a, b); }       // 并集
float subtractOp(float a, float b) { return max(a, -b); }   // 从 a 中挖去 b
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
```

- `min(a, b)` 取距离更小者，等价于两个形状合并；`max(a, -b)` 要求同时在 `a` 内且在 `b` 外，等价于挖孔。
- `smin`（polynomial smooth minimum）在两形状交界处制造柔和过渡，参数 `k` 越大融合越明显；改变 `k` 还能做出「液态融合」动画。

### 4. fwidth 解析抗锯齿

```glsl
float aa(float d) {
  float w = max(fwidth(d), 0.0015);
  return 1.0 - smoothstep(-w, w, d);
}
```

`fwidth(d)` 返回当前像素邻域内 `d` 的变化量，近似一个像素所对应的距离宽度。把 `smoothstep` 的过渡区间设为 `[-w, w]`，无论窗口多大、DPR 多高，边缘都稳定保持约 1 像素柔和度，不会出现锯齿或过粗的模糊边。

### 5. 用距离值画描边与极坐标重复

```glsl
float outline = 1.0 - smoothstep(0.006, 0.014, abs(d));
```

边界处 `d ≈ 0`，因此 `abs(d)` 小于阈值即为描边；不需要额外几何体就能给任意 SDF 加描边，甚至可以做发光外扩（`exp(-abs(d) * 20.0)`）。

极坐标重复则先算角度与半径 `a = atan(p.y, p.x); r = length(p)`，再把角度折回单个扇区 `sector = 2π / N`：

```glsl
float sector = 6.2831853 / 6.0;
float angle = mod(a + sector * 0.5, sector) - sector * 0.5;
vec2 q = vec2(cos(angle), sin(angle)) * r; // 在一个扇区内重复绘制
```

## 三、关键代码片段：同一 SDF 同时生成填充与轮廓

```glsl
float d = smin(sdRoundedBox(p, vec2(0.24), 0.06), sdCircle(p - vec2(0.2, 0.0), 0.18), 0.08);
vec3 col = mix(bg, fillColor, aa(d));
col += vec3(1.0) * (1.0 - smoothstep(0.006, 0.014, abs(d)));
```

`aa(d)` 控制内部填充，`abs(d)` 控制边界描边，二者共享同一距离场，天然严丝合缝。若把 `abs(d)` 换成 `smoothstep(0.0, 0.03, d)` 并取反，还能得到向外扩散的霓虹光晕。

## 四、常见错误与排查

| 现象                     | 原因与修正                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------- |
| 矩形变成菱形或边缘有折角 | `sdBox` 中漏了 `length(max(d, 0.0))` 或把 `b` 当成全宽而非半宽。                        |
| 圆角矩形出现负半径或炸裂 | `b - vec2(r)` 的 `r` 不能超过 `b` 的任一分量，否则盒子尺寸为负。                        |
| 差集后形状完全消失       | `max(a, -b)` 写反为 `max(-a, b)`；确认被挖形状与主体有重叠。                            |
| 边缘闪烁或锯齿           | 硬编码 `smoothstep(-0.003, 0.003, d)` 在不同分辨率下宽度不一致；改用 `fwidth(d)`。      |
| 使用 `fwidth` 报扩展错误 | `#version 300 es` 已内置导数函数，若用 GLSL ES 1.00 需开启 `OES_standard_derivatives`。 |
| 极坐标重复处出现接缝     | 角度折回范围未居中对称；按 `mod(a + sector * 0.5, sector) - sector * 0.5` 处理。        |
| 图形随窗口变成椭圆       | 坐标未用 `min(u_resolution.x, u_resolution.y)` 统一归一化。                             |

## 五、练习提示

1. 运行 `example/app.js`：观察圆角方框与鼠标控制圆球的平滑融合、网格背景、线段与外环；按 `1` / `2` / `3` 切换到极坐标重复、布尔挖孔与默认融合模式。
2. 在 starter 中补全 8 处 TODO：实现四种基础 SDF、`smin` 与 `aa`、构建主体与布尔/极坐标分支、叠加填充与描边、完成模式与主循环。
3. 进阶尝试：把 `abs(d)` 传入 `exp(-abs(d) * 25.0)` 做霓虹发光外圈；或把 `sdSegment` 与 `sdCircle` 用 `smin` 融合成一个「胶囊 + 圆」的抽象徽章；也可尝试 `smin` 的指数版本 `sminExp`。
4. 记住 SDF 的三个好处：距离即边界、布尔运算只需 `min/max`、抗锯齿与描边都从同一个 `d` 推导。
