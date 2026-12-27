# Babylon.js 08：自定义 ShaderMaterial 与 GLSL——全息能量球

## 一、学习目标

- 理解 `BABYLON.Effect.ShadersStore` 的命名约定，在纯前端页面中注册 GLSL 顶点/片元着色器。
- 用 `BABYLON.ShaderMaterial` 声明 `attributes` 与 `uniforms`，将自定义着色器应用到网格。
- 在片元着色器中实现菲涅尔边缘光（Fresnel）、波浪调制与全息扫描线。
- 在 `scene.onBeforeRenderObservable` 中动态更新 `time`、`glowColor` 等 uniform，并支持运行时开关与配色切换。
- 掌握自定义材质透明混合、双面渲染与帧率无关动画的注意事项。

## 二、核心 API 讲解

### 1. ShadersStore：按名称注册 GLSL

Babylon.js 把着色器源码存放在 `BABYLON.Effect.ShadersStore` 中，键名格式为 `<着色器名><VertexShader | FragmentShader>`。当 `ShaderMaterial` 的 `vertex` / `fragment` 都填 `"energy"` 时，引擎会查找 `energyVertexShader` 与 `energyFragmentShader`：

```js
BABYLON.Effect.ShadersStore["energyVertexShader"] = `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 world;
  uniform mat4 worldViewProjection;
  varying vec3 vPositionW;
  varying vec3 vNormalW;
  void main(void) {
    vec4 worldPos = world * vec4(position, 1.0);
    vPositionW = worldPos.xyz;
    vNormalW = normalize((world * vec4(normal, 0.0)).xyz);
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;
```

使用默认 WebGL 引擎（`new BABYLON.Engine(canvas, true)`）时采用 GLSL ES 1.00 语法：`attribute`、`varying`、`gl_FragColor`。注意 GLSL ES 1.00 不支持 `mat3(mat4)` 构造，因此法线变换写 `(world * vec4(normal, 0.0)).xyz` 更稳妥。

### 2. ShaderMaterial：声明属性与 uniforms

```js
const energyMat = new BABYLON.ShaderMaterial(
  "energy",
  scene,
  { vertex: "energy", fragment: "energy" },
  {
    attributes: ["position", "normal", "uv"],
    uniforms: ["world", "worldViewProjection", "cameraPosition", "time", "glowColor", "scanSpeed", "scanEnabled"],
    needAlphaBlending: true,
  },
);
energyMat.backFaceCulling = false; // 全息效果常需要看到背面
energyMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
```

- `attributes` 必须包含着色器实际读取的顶点属性，否则引擎不会把顶点缓冲绑定到对应 location；本例读取了 `position` 与 `normal`，`uv` 可按需保留。
- `uniforms` 列出所有自定义与内置 uniform 名。`world` 与 `worldViewProjection` 由 Babylon 在每次绘制时自动赋值；其余自定义 uniform 需手动 `setFloat` / `setColor3` / `setVector3`。
- `needAlphaBlending: true` 让材质进入透明渲染队列；`alphaMode = BABYLON.Engine.ALPHA_ADD` 使用加法混合，适合发光全息体；若希望半透明遮挡，可改用 `ALPHA_COMBINE`。

### 3. 片元着色器：菲涅尔 + 波纹 + 扫描线

```glsl
precision highp float;
varying vec3 vPositionW;
varying vec3 vNormalW;
uniform vec3 cameraPosition;
uniform vec3 glowColor;
uniform float time;
uniform float scanSpeed;
uniform float scanEnabled;

void main(void) {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPositionW);
  float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.5);
  float wave = 0.5 + 0.5 * sin(vPositionW.y * 6.0 - time * 2.2);
  float scan = 0.0;
  if (scanEnabled > 0.5) {
    scan = smoothstep(0.86, 1.0, 0.5 + 0.5 * sin((vPositionW.y - time * scanSpeed) * 14.0));
  }
  vec3 color = glowColor * (0.25 + 0.35 * wave)
             + glowColor * fresnel * 1.6
             + vec3(0.85, 0.95, 1.0) * scan * 0.65;
  float alpha = clamp(0.42 + fresnel * 0.55 + scan * 0.25, 0.0, 1.0);
  gl_FragColor = vec4(color, alpha);
}
```

- 菲涅尔项 `1 - |dot(N, V)|` 在视线与表面几乎平行（轮廓处）接近 1，因此边缘更亮，是「能量罩 / 全息球」最常用的技巧。
- 所有动画相位都由 `time` 驱动，且 `uniform` 每帧更新一次即可让整个表面持续流动，无需重建几何体。
- `smoothstep(0.86, 1.0, ...)` 把正弦波压成窄亮带，形成向上滚扫的扫描线。

### 4. 动态更新 uniform 与帧率无关动画

```js
let time = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  time += dt;
  energyMat.setFloat("time", time);
  energyMat.setVector3("cameraPosition", camera.position);
  core.rotation.y += 0.25 * dt;
});
```

`setFloat` / `setColor3` / `setVector3` 只是把数值存入材质的 uniform 缓存，绘制时自动上传 GPU，开销很低。`engine.getDeltaTime()` 返回毫秒，除以 1000 转换成秒后再累加，可保证 60 Hz 与 144 Hz 屏幕上波纹速度一致。

### 5. 运行时切换效果与资源释放

```js
scanEnabled = !scanEnabled;
energyMat.setFloat("scanEnabled", scanEnabled ? 1 : 0);
energyMat.setColor3("glowColor", presets[0]);
```

切换扫描线或配色只需修改 uniform，不必重新编译着色器；只有修改 GLSL 源码或 `attributes` / `uniforms` 列表才会触发重新编译。退出前依次调用 `scene.dispose()` 与 `engine.dispose()`，Babylon 会自动释放材质与其持有的着色器程序。

## 三、关键代码片段：GLSL 着色器编译错误排查

```js
BABYLON.Effect.ShadersStore["energyFragmentShader"] = fragmentSource;
const mat = new BABYLON.ShaderMaterial("energy", scene, { vertex: "energy", fragment: "energy" }, options);
mat.onError = (effect, errors) => console.error("Shader compile failed:", errors);
```

`ShaderMaterial` 提供 `onError` 回调，编译或链接失败时可直接拿到 GLSL 报错行号；也可在浏览器控制台搜索 `BABYLON.Effect` 开头的日志。改完着色器源码后刷新页面即可重新编译。

## 四、常见错误与排查

| 现象                           | 原因与修正                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| 网格变成纯黑或完全不可见       | 着色器编译失败，或 `attributes` 漏掉 `position` / `normal`；检查控制台与 `onError` 回调。 |
| `gl_Position` 相关编译错误     | 误用 GLSL ES 3.00 的 `in` / `out` 语法；WebGL 引擎需使用 `attribute` / `varying`。        |
| `mat3(world)` 报语法错误       | GLSL ES 1.00 不支持从 `mat4` 构造 `mat3`；改为 `(world * vec4(normal, 0.0)).xyz`。        |
| 自定义 uniform 始终为 0        | `uniforms` 数组漏写该名称，或忘记调用 `setFloat` / `setColor3`。                          |
| 物体透明但没有混合效果         | 未设置 `needAlphaBlending: true`（或未启用 `ALPHA_ADD` / `ALPHA_COMBINE`）。              |
| 只能看到球体正面、内部波纹缺失 | `backFaceCulling` 仍为 `true`；全息材质通常设为 `false`。                                 |
| 菲涅尔边缘忽明忽暗或出现黑斑   | `dot(N, V)` 未归一化，或对 `world` 缩放后未重新归一化法线。                               |
| 波纹动画在 120 Hz 屏上明显变快 | 用帧数而不是 `engine.getDeltaTime() / 1000` 累加 `time`。                                 |

## 五、练习提示

1. 运行 `example/app.js`：观察全息能量球的菲涅尔边缘、内部波纹与上下滚动的扫描线；按 `S` 开关扫描线，按 `1` / `2` / `3` 切换青 / 粉 / 绿三套配色。
2. 在 starter 中补全 8 处 TODO：注册顶点与片元着色器、创建 `ShaderMaterial` 并设置混合与双面、添加轨道环、在渲染回调中更新 uniform 与动画、实现 HUD/交互、完成 resize 与资源释放。
3. 进阶尝试：在顶点着色器里用 `sin(position.y * 8.0 + time * 3.0)` 沿法线做顶点位移，让能量球真正「呼吸」；或把 `glowColor` 绑定到 `Matrix` 的 `Color3` 做平滑渐变；也可把菲涅尔指数 `2.5` 暴露成 uniform 实时调参。
4. 记住 Babylon 自定义着色器三步走：写入 `ShadersStore` → 创建 `ShaderMaterial` 声明 `attributes` / `uniforms` → 每帧更新 uniform。
