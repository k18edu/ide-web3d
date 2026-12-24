# Three.js 02：光照、材质、阴影与几何体组合

## 一、学习目标

- 区分常用光源（AmbientLight、HemisphereLight、DirectionalLight、PointLight、SpotLight）的适用场景。
- 正确开启实时阴影，理解 `castShadow` / `receiveShadow` 与阴影相机边界。
- 使用 `MeshStandardMaterial` 的金属度与粗糙度表现不同质感。
- 用 `THREE.Group` 组织多个几何体，形成可整体变换的复合模型。

## 二、核心 API 讲解

### 1. 光源类型与强度

| 光源                                | 特点                                  | 是否投射阴影 |
| ----------------------------------- | ------------------------------------- | ------------ |
| `AmbientLight`                      | 均匀照亮所有物体，无方向感；常作补光  | 否           |
| `HemisphereLight(天色, 地色, 强度)` | 模拟天空与地面反射，色彩层次自然      | 否           |
| `DirectionalLight`                  | 平行光，模拟太阳；阴影性能较好        | 是           |
| `PointLight`                        | 点光源，向四周衰减，需设置 `distance` | 是           |
| `SpotLight`                         | 聚光灯，可设 `angle`、`penumbra`      | 是           |

自 Three.js r155 起光照强度采用物理单位，方向光 `intensity` 取 2~3、点光源常需 10~50 才能得到明显效果，不再需要旧的 `useLegacyLights` 开关。

### 2. 阴影三要素

```js
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(5, 8, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 30;
sun.shadow.bias = -0.0005;
scene.add(sun);

floor.receiveShadow = true; // 地面接收阴影
robot.traverse((o) => {
  if (o.isMesh) o.castShadow = true;
});
```

`DirectionalLight` 使用正交阴影相机，默认范围只有 ±5，场景较大时必须扩大 `shadow.camera` 四边，否则阴影会被裁掉。`bias` 为负值可缓解阴影粉刺（shadow acne），但过大会让阴影与物体脱离（peter panning）。

### 3. 材质对比与关键参数

```js
const metal = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  metalness: 0.85, // 0 = 非金属（塑料/木头），1 = 金属
  roughness: 0.25, // 0 = 镜面光滑，1 = 完全粗糙
});
```

- `MeshBasicMaterial`：不受光照影响，适合发光指示块或线框。
- `MeshLambertMaterial`：只计算漫反射，便宜但无高光。
- `MeshStandardMaterial`：基于 PBR，支持 `metalness` / `roughness`，本课主力材质。
- `MeshPhysicalMaterial`：在 Standard 基础上增加清漆 `clearcoat`、透射 `transmission` 等。
- `emissive` 与 `emissiveIntensity`：让材质自发光，但不会真正照亮周围物体（需要配合 PointLight）。

### 4. 用 Group 组织复合几何体

```js
const robot = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.9), metal);
body.position.y = 1.3;
robot.add(body);
scene.add(robot);
robot.rotation.y = Math.PI / 4; // 整体旋转，子物体相对位置保持不变
```

`Group` 本身不可渲染，但子对象的坐标都以 Group 为局部原点，非常适合搭建机器人、车辆或建筑。配合 `traverse()` 可批量设置 `castShadow`。

### 5. 常用程序化几何体

`BoxGeometry`、`SphereGeometry(r, widthSeg, heightSeg)`、`CylinderGeometry(rTop, rBottom, h, radialSeg)`、`ConeGeometry(r, h, radialSeg)`、`TorusGeometry(r, tube, radialSeg, tubularSeg)`、`CapsuleGeometry(r, length)`。所有几何体都无需外部文件，可随时用代码组合。

## 三、关键代码片段：批量开启阴影

```js
model.traverse((child) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
  }
});
```

## 四、常见错误与排查

| 现象                     | 原因与修正                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| 完全没有阴影             | 忘记 `renderer.shadowMap.enabled = true`，或光源/物体未设 `castShadow`、地面未设 `receiveShadow`。 |
| 阴影只出现一小块         | 平行光阴影相机默认范围太小；扩大 `shadow.camera.left/right/top/bottom`。                           |
| 表面出现条纹状自阴影     | 阴影深度精度不足；设置 `sun.shadow.bias = -0.0005` 或 `normalBias = 0.02`。                        |
| 金属材质发黑             | `metalness` 高时几乎只反射环境；降低 `metalness` 或增加 `HemisphereLight` / 环境贴图。             |
| `Group` 旋转后子物体错位 | 混淆了局部坐标与世界坐标；子物体的 `position` 是相对父 Group 的偏移。                              |

## 五、练习提示

1. 在 `example/app.js` 中观察机器人各部件如何以 `Group` 为局部原点摆放，并注意两张阴影（平行光 + 点光）。
2. 在 starter 中补全灯光、阴影配置与复合模型：完成一个带底座、主体、头部、发光天线的「展示机器人」。
3. 进阶尝试：把 `metalness` 从 0.1 调到 0.9 对比高光变化；给 `SpotLight` 设置 `angle = Math.PI / 6` 与 `penumbra = 0.5` 观察柔和边缘。
4. 注意性能：阴影贴图 2048×2048 比 1024×1024 更细腻，但显存与计算量约增加 4 倍，移动端建议 1024。
