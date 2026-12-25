# Shader 04：Raymarching 光线步进与 3D SDF

## 一、学习目标

- 理解 Sphere Tracing（球体追踪）原理：沿射线每次前进当前 SDF 的距离，保证不会穿过表面。
- 构建 3D SDF 场景（球体、圆环、盒子与地面），并用材质 ID 区分不同物体。
- 用中心差分法从 3D SDF 求表面法线，实现漫反射、高光与菲涅尔。
- 实现软阴影（Soft Shadow）与指数雾，增强空间纵深感。
- 通过鼠标与时间控制环绕相机，支持形态融合、组装三种场景模式。

## 二、核心 API 讲解

### 1. 3D SDF 图元

```glsl
float sdSphere(vec3 p, float r) { return length(p) - r; }
float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float sdTorus(vec3 p, vec2 t) { // t.x 主半径，t.y 管半径
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
float sdPlane(vec3 p, float y) { return p.y - y; } // 水平地面
```

3D SDF 与 2D 版思路一致，只是距离与坐标从 `vec2` 扩展为 `vec3`。可以用 `mat2` 对 `p.xz` / `p.xy` 做旋转，让圆环与方块随时间自转。

### 2. Sphere Tracing：为什么步长取 SDF 值

```glsl
vec2 raymarch(vec3 ro, vec3 rd) {
  float t = 0.0, matId = -1.0;
  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t;
    vec2 h = mapScene(p); // h.x 距离，h.y 材质编号
    if (h.x < 0.001) { matId = h.y; break; }
    t += h.x;
    if (t > 30.0) break;
  }
  return vec2(t, matId);
}
```

`mapScene(p)` 返回的是「以 `p` 为球心、保证不与任何物体相交的最大安全球半径」。因此沿射线前进 `h.x` 永远不可能越过表面：远处一步跨很大，靠近表面时步长自动缩小，直到 `h.x < 0.001` 判定命中。这就是光线步进相比固定步长高效且精确的原因。

### 3. 中心差分求法线

```glsl
vec3 calcNormal(vec3 p) {
  const float e = 0.001;
  vec2 h = vec2(e, 0.0);
  return normalize(vec3(
    mapScene(p + h.xyy).x - mapScene(p - h.xyy).x,
    mapScene(p + h.yxy).x - mapScene(p - h.yxy).x,
    mapScene(p + h.yyx).x - mapScene(p - h.yyx).x
  ));
}
```

SDF 在表面附近的梯度方向就是法线方向。分别在 X / Y / Z 轴上前后各偏移 `e` 采样 6 次（也可用只采样 4 次的四面体法线优化），归一化后即得到单位法线。

### 4. 软阴影与光照

```glsl
float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0, t = 0.05;
  for (int i = 0; i < 32; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 8.0 * h / t); // 射线越贴近遮挡物，阴影越暗
    t += clamp(h, 0.02, 0.3);
    if (res < 0.005 || t > 12.0) break;
  }
  return clamp(res, 0.0, 1.0);
}
```

从命中点沿光源方向再跑一次光线步进，用 `h / t` 估计射线与最近遮挡物的夹角：完全被挡住时 `h → 0` 得到硬阴影，擦边时得到渐变半影。系数 8 越大阴影越锐利。配合 Lambert 漫反射、Blinn-Phong 高光与菲涅尔边缘光，即可获得有质感的 PBR 风格效果。

### 5. 射线相机与雾

```glsl
vec3 ro = vec3(4.5 * cos(angle), 2.2 + elev * 2.0, 4.5 * sin(angle));
vec3 f = normalize(ta - ro);
vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
vec3 u = cross(f, r);
vec3 rd = normalize(uv.x * r + uv.y * u + 1.6 * f); // 1.6 为焦距系数
```

`ro` 是相机位置（ray origin），`ta` 是注视点，`rd` 是每个像素的射线方向；`1.6` 越小视野越广（类似小 FOV 系数反过来）。最后用 `mix(col, fogColor, 1.0 - exp(-0.012 * t * t))` 让远处物体融入背景色，指数平方雾比线性雾更自然。

## 三、关键代码片段：材质 ID 与场景组合

```glsl
vec2 mapScene(vec3 p) {
  float ground = p.y + 1.2;
  float sphere = sdSphere(p - vec3(0.0, 0.18 * sin(u_time * 1.4), 0.0), 0.75);
  float torus = sdTorus(q, vec2(1.35, 0.10));
  float d = u_mode == 1 ? smin(sphere, torus, 0.25) : min(sphere, torus);
  vec2 res = vec2(ground, 1.0);
  if (d < res.x) res = vec2(d, 2.0);
  return res;
}
```

返回 `vec2(距离, 材质编号)` 可以一次步进同时拿到几何与材质信息：地面 `1.0` 用棋盘格暗色，主体 `2.0` 用青蓝高光材质。切换模式时只需改变组合算子（`min` / `smin` / 增加旋转方块），不必重写渲染器。

## 四、常见错误与排查

| 现象                              | 原因与修正                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| 画面空白或只显示天空              | 射线步进步数太少或最大距离太短；把循环提到 64~96 次、最大距离 30 以上。                           |
| 物体表面出现条纹、破洞            | 步长过大越过表面，或 `mapScene` 不是合法 SDF（如 `smin` 的 `k = 0` 导致除零）；确保距离估计保守。 |
| 法线全黑或光照反向                | 中心差分 `e` 过大/过小，或忘记 `normalize()`；取 `e = 0.001` 并归一化结果。                       |
| 软阴影出现黑白条纹（shadow acne） | 阴影射线起点紧贴表面；从 `p + n * 0.01` 出发，并把起始 `t` 设为 0.05 以上。                       |
| 圆环被压扁或方向不对              | `sdTorus` 默认环绕 Y 轴（在 XZ 平面）；要先旋转坐标 `p` 再调用。                                  |
| 相机旋转方向混乱或画面上下颠倒    | `cross` 顺序错误；`r = normalize(cross(up, f))`、`u = cross(f, r)` 对应右手系。                   |
| 帧率很低                          | 主循环与软阴影循环次数过多，或每帧多次调用 `mapScene`；先降低步数（如 64/24）再逐步加回。         |

## 五、练习提示

1. 运行 `example/app.js`：观察悬浮球、旋转圆环与棋盘地面的软阴影和雾效；移动鼠标环绕相机，按 `1` / `2` / `3` 切换「并集 / 平滑融合 / 增加旋转方块」。
2. 在 starter 中补全 8 处 TODO：3D SDF 图元、`mapScene` 与材质 ID、`raymarch`、`calcNormal`、`softShadow`、相机射线、光照与雾、交互与 HUD。
3. 进阶尝试：加入环境光遮蔽（AO，沿法线方向多次采样 SDF 比较期望距离与实际距离）；或把 `u_mode == 2` 的方块换成 `sdCapsule` 做机械臂；也可将菲涅尔项染色做出全息质感。
4. 记住 Raymarching 的四段式：构建 `mapScene` → 沿射线步进求交 → 中心差分解法线 → 光照 + 阴影 + 雾。
