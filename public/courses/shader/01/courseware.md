# Shader 01：WebGL2 与第一个 GLSL 着色器

## 一、学习目标

- 理解 WebGL2 的最小绘制流程：创建上下文 → 编译着色器 → 链接程序 → 上传顶点 → `drawArrays`。
- 掌握 GLSL ES 3.00 的基本结构：`#version 300 es`、顶点属性 `in`、片元输出 `out vec4`。
- 用 `gl_FragCoord` 与 `u_resolution` 把像素坐标归一化到 `[0, 1]`，绘制渐变与圆形。
- 通过 `uniform` 把 `u_time`、`u_mouse`、`u_mode` 从 JavaScript 传入 GPU，实现实时交互。
- 正确处理 `devicePixelRatio` 与窗口缩放，避免画面模糊或拉伸。

## 二、核心 API 讲解

### 1. 全屏三角形：最省顶点数的画布覆盖技巧

WebGL 中一切绘制都从顶点开始。要逐像素运行片元着色器，只需一个覆盖裁剪空间 `[-1, 1]` 的大三角形：

```js
const vertices = new Float32Array([-1, -1, 3, -1, -1, 3]);
```

顶点着色器把所有顶点直接输出为裁剪坐标，不需要矩阵变换：

```glsl
#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
```

三角形三条边延伸到屏幕外，光栅化后恰好覆盖整个视口，比两个三角形组成的矩形少一个顶点、少一次三角形装配。

### 2. 编译与链接着色器程序

```js
function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || "Shader compile failed");
  }
  return shader;
}
function createProgram(vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "Program link failed");
  }
  return program;
}
```

编译失败时务必读取 `getShaderInfoLog()`，它会给出 GLSL 报错行号；链接失败则读 `getProgramInfoLog()`，常见原因是顶点着色器的 `out` 与片元着色器的 `in` 名称或类型不一致。

### 3. 片元着色器：归一化坐标与渐变

```glsl
#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
out vec4 fragColor;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;   // 左下角 (0,0)，右上角 (1,1)
  vec3 col = mix(vec3(0.04, 0.06, 0.16), vec3(0.12, 0.55, 0.85), uv.y);
  fragColor = vec4(col, 1.0);
}
```

`gl_FragCoord.xy` 是像素中心坐标（单位：物理像素），除以 `u_resolution` 得到与分辨率无关的 `[0, 1]` 坐标。`mix(a, b, t)` 在 `t = 0` 取 `a`、`t = 1` 取 `b`，是着色器里最常用的线性插值函数。

### 4. uniform：JavaScript → GPU 的数据桥梁

```js
const uTime = gl.getUniformLocation(program, "u_time");
const uResolution = gl.getUniformLocation(program, "u_resolution");
gl.uniform1f(uTime, (now - start) / 1000);
gl.uniform2f(uResolution, canvas.width, canvas.height);
```

`uniform` 在一次绘制中对所有像素值相同，适合传递分辨率、时间、鼠标与模式等全局参数。类型对应为：`float → uniform1f`、`vec2 → uniform2f`、`int → uniform1i`、`vec3 → uniform3f`。`getUniformLocation` 只需在初始化时查询一次，缓存起来复用。

### 5. 正确的 DPR 与 resize 处理

```js
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
```

`canvas.width/height` 是绘制缓冲区的真实像素数，而 CSS 的 `width/height` 决定显示尺寸。高 DPI 屏上不乘 `dpr` 会发虚；上限取 2 可避免 3x 屏上片元数量暴增导致掉帧。每次尺寸变化后还要 `gl.viewport(0, 0, canvas.width, canvas.height)`。

## 三、关键代码片段：圆形、距离与抗锯齿

```glsl
vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
float d = length(p) - 0.22;                       // 圆的 signed distance，负值在内部
float mask = 1.0 - smoothstep(-0.004, 0.004, d);  // 约 2 像素的柔和边缘
```

用 `min(u_resolution.x, u_resolution.y)` 归一化可保证圆在任何宽高比下都是正圆，不会被拉伸成椭圆。`smoothstep(edge0, edge1, x)` 在 `[edge0, edge1]` 内做平滑过渡，比 `if (d < 0.0)` 的硬边更自然，也不会出现锯齿。

## 四、常见错误与排查

| 现象                                 | 原因与修正                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| 画面全黑且无报错                     | 忘记 `gl.useProgram()` / `gl.bindVertexArray()`，或三角形顶点写错未覆盖视口。           |
| `#version 300 es` 报语法错误         | `#version` 必须是 GLSL 源码第一行，前面不能有空行或注释；也需确认上下文是 `webgl2`。    |
| 片元着色器报 `undeclared identifier` | 少写 `precision highp float;`，或使用了未声明的 uniform / varying。                     |
| 编译成功但链接失败                   | 顶点 `out` 与片元 `in` 名称或类型不一致；或未在片元着色器声明 `out vec4 fragColor;`。   |
| 圆被拉成椭圆                         | 用 `u_resolution.x` 和 `y` 分别归一化；应除以 `min(x, y)` 或先校正宽高比。              |
| 高 DPI 屏上画面模糊                  | 只设置了 CSS 尺寸，未把 `canvas.width/height` 乘以 `devicePixelRatio`。                 |
| 改了窗口大小后画面被拉伸             | 未同步 `u_resolution` 与 `gl.viewport()`。                                              |
| 鼠标位置与画面上下颠倒               | WebGL 的 `gl_FragCoord` 原点在左下角，DOM 事件在左上角；需 `y = 1 - offsetY / height`。 |

## 五、练习提示

1. 运行 `example/app.js`：观察渐变背景、呼吸光球与鼠标光晕；按 `1` / `2` / `3` 切换三种着色模式，移动鼠标改变光晕位置。
2. 在 starter 中补全 8 处 TODO：编译/链接程序、创建全屏三角形、缓存 uniform 位置、resize、基础渐变、圆形遮罩、鼠标交互与主循环。
3. 进阶尝试：用 `sin(u_time)` 让背景色在两种配色间往返；或把 `u_mouse` 作为第二个圆心，用 `smoothstep` 混合两个光晕；也可把 `gl_FragCoord.xy` 归一化到 `[-1, 1]` 后绘制多层同心圆。
4. 记住 WebGL2 的最小骨架：编译 `VERTEX_SHADER` + `FRAGMENT_SHADER` → `linkProgram` → `VAO` + `VBO` → 每帧更新 `uniform` → `drawArrays(TRIANGLES, 0, 3)`。
