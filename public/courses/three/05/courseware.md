# Three.js 05：CanvasTexture 程序化纹理与 ShaderMaterial 着色器入门

## 一、学习目标

- 用 Canvas 2D API 在内存中绘制棋盘格与渐变图案，转成 `THREE.CanvasTexture`，零外部图片文件。
- 掌握纹理包裹（`RepeatWrapping`）、重复次数（`repeat`）、偏移（`offset`）与色彩空间（`SRGBColorSpace`）。
- 理解 `ShaderMaterial` 的结构：`uniforms`、顶点着色器、片元着色器与 `varying` 数据传递。
- 写出顶点波浪位移 + 片元菲涅尔（Fresnel）边缘辉光与颜色波动的自定义着色器。
- 在动画循环中通过 `material.uniforms.uTime.value` 把 `THREE.Timer` 时间送入 GPU。

## 二、核心 API 讲解

### 1. CanvasTexture：把 canvas 变成纹理

```js
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 256;
const ctx = canvas.getContext("2d"); // 用 fillRect / createLinearGradient 绘制图案
const texture = new THREE.CanvasTexture(canvas);
texture.colorSpace = THREE.SRGBColorSpace; // 颜色类贴图必须声明 sRGB
texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
texture.repeat.set(2, 2);
texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
```

`CanvasTexture` 不发起网络请求，构造时即标记 `needsUpdate = true`；若重画 canvas 需手动再设 `texture.needsUpdate = true`。颜色贴图设 `SRGBColorSpace`，法线/粗糙度等数据贴图保持默认 `NoColorSpace`。`RepeatWrapping` 让 UV 超出 `[0, 1]` 时平铺，配合 `repeat.set()` 控制密度。

### 2. 程序化棋盘格与渐变

```js
const ctx = canvas.getContext("2d");
const cell = canvas.width / 8;
for (let y = 0; y < 8; y++) {
  for (let x = 0; x < 8; x++) {
    ctx.fillStyle = (x + y) % 2 === 0 ? "#1e3a8a" : "#38bdf8";
    ctx.fillRect(x * cell, y * cell, cell, cell);
  }
}
// 再用 new THREE.CanvasTexture(canvas) 转纹理，属性设置见上方
```

渐变纹理可用 `ctx.createLinearGradient(0, 0, size, size)` + `addColorStop()` + `fillRect()` 绘制。

### 3. ShaderMaterial：自己写渲染管线

```js
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x0ea5e9) },
    uColorB: { value: new THREE.Color(0xf472b6) },
    uMap: { value: gradientTexture },
    uFresnelPower: { value: 2.4 },
  },
  vertexShader,
  fragmentShader,
});
```

`uniforms` 是 CPU 传入 GPU 的全局变量；`varying` 从顶点着色器传给片元着色器并自动插值。Three.js 自动注入 `position`、`normal`、`uv`、`modelViewMatrix`、`projectionMatrix`、`normalMatrix`，不要重复声明。

### 4. 顶点着色器：沿法线做波浪位移

```glsl
uniform float uTime;
varying vec3 vNormalView, vViewDir; varying vec2 vUv;
void main() {
  vUv = uv;
  float wave = sin(position.x * 3.0 + uTime * 2.0) * cos(position.y * 3.0 + uTime * 1.5) * 0.09;
  vec4 mvPosition = modelViewMatrix * vec4(position + normal * wave, 1.0);
  vNormalView = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
```

### 5. 片元着色器：菲涅尔 + 颜色波动 + 纹理混合

```glsl
uniform float uTime, uFresnelPower; uniform vec3 uColorA, uColorB;
uniform sampler2D uMap; varying vec3 vNormalView, vViewDir; varying vec2 vUv;
void main() {
  float fresnel = pow(1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0), uFresnelPower);
  float stripe = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 2.5);
  vec3 color = mix(mix(uColorA, uColorB, stripe), texture2D(uMap, vUv).rgb, 0.28) + fresnel * vec3(0.35, 0.8, 1.0);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
```

菲涅尔项在视线与表面接近垂直（边缘）时趋近 1，形成边缘辉光；`#include <colorspace_fragment>` 把线性颜色转换到输出色彩空间，与 `MeshStandardMaterial` 观感一致。

## 三、关键片段：在动画循环中更新 uniform

```js
const timer = new THREE.Timer();
function animate() {
  timer.update();
  requestAnimationFrame(animate);
  const t = timer.getElapsed();
  shaderMaterial.uniforms.uTime.value = t;
  checkerTexture.offset.x = t * 0.06; // UV 滚动
  renderer.render(scene, camera);
}
animate();
```

## 四、常见错误与排查

| 现象                                  | 原因与修正                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| GLSL 编译错误 `undeclared identifier` | 着色器拼写错误，或重复声明了 `position` / `uv` 等 Three.js 内置变量。        |
| 纹理颜色发灰或过暗                    | 颜色贴图未设 `SRGBColorSpace`；着色器输出缺 `<colorspace_fragment>`。        |
| 纹理被拉伸而非平铺                    | 未设 `wrapS/wrapT = THREE.RepeatWrapping`，或未调用 `texture.repeat.set()`。 |
| 重画 canvas 后纹理不更新              | 修改 canvas 后需再次设 `texture.needsUpdate = true`。                        |
| 着色器物体全黑 / 不受场景灯光影响     | `ShaderMaterial` 默认不参与光照，需自行写光照或改用 `MeshStandardMaterial`。 |
| 顶点位移无效                          | 几何体细分不足，或顶点着色器忘记把位移后的坐标传给 `gl_Position`。           |

## 五、练习提示

1. 运行 `example/app.js`：左侧棋盘环面用 `MeshStandardMaterial + CanvasTexture`，右侧球体用波浪位移与菲涅尔辉光的 `ShaderMaterial`。
2. 在 starter 中补全：绘制棋盘格纹理、设置包裹与色彩空间、编写 vertex/fragment shader 并在循环里更新 `uTime`。
3. 进阶尝试：把 `uFresnelPower` 做成按键可调 uniform，或用 `texture2D(uMap, vUv + uTime * 0.05)` 实现 UV 流动；记住 CanvasTexture 解决「纹理从哪来」，ShaderMaterial 解决「像素怎么算」。
