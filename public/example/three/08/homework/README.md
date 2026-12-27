# 作业 08：星际巡航——沿闭合轨道飞行的飞船

## 任务描述

基于本课学习的 `CatmullRomCurve3` 与 `AnimationMixer`，让一艘程序化飞船沿闭合发光轨道匀速飞行，机头始终顺着轨道切线方向，并支持「自由视角 / 跟随视角」切换与暂停飞行。

## 具体要求

1. 场景、相机、渲染器、`OrbitControls`、星空、闭合轨道（`TubeGeometry`）与飞船模型已在 starter 中给出。
2. 以 `samples = 120`、`duration = 12` 秒对 `curve` 等距采样：用 `curve.getPointAt(u)` 取位置、`curve.getTangentAt(u)` 取切线，采样参数统一用 `u = (i % samples) / samples` 保证首尾闭合。
3. 用 `THREE.Matrix4().lookAt(pos, pos.clone().add(tangent), up)` 与 `Quaternion.setFromRotationMatrix()` 计算朝向，把位置与四元数分别写入扁平数组 `positionValues`、`quaternionValues`，并记录 `times`。
4. 创建 `VectorKeyframeTrack('.position', times, positionValues)` 与 `QuaternionKeyframeTrack('.quaternion', times, quaternionValues)`，组装为 `AnimationClip('cruise', duration, tracks)`，由 `AnimationMixer(ship)` 播放。
5. 在轨道上 `u = 0`、`1/3`、`2/3` 处放置 3 颗发光信标，便于观察飞船飞行进度。
6. 实现 `updateCamera(dt)`：跟随模式下用飞船局部 `-Z` 轴经四元数变换得到前向向量，把相机放到飞船后上方，并用 `1 - Math.exp(-k * dt)` 指数平滑 `camera.position.lerp()` 与 `controls.target.lerp()`；切换模式时同步 `controls.enabled`。
7. 实现 `C` 键 / 按钮切换跟随模式、`Space` 键 / 按钮切换 `action.paused`，并在 HUD 中显示相机模式、暂停状态与飞行进度百分比。
8. 动画循环中用 `THREE.Timer` 的 `timer.update()` / `timer.getDelta()` 调用 `mixer.update(dt)` 与 `updateCamera(dt)`；监听 `resize` 更新相机与渲染器，`beforeunload` 中释放 mixer、controls、几何体、材质与 renderer。

## 评分要点（共 100 分）

| 项目               | 分值 | 说明                                                                      |
| ------------------ | ---- | ------------------------------------------------------------------------- |
| 曲线等距采样       | 20   | 使用 `getPointAt` / `getTangentAt`，首尾闭合且首尾采样一致                |
| 关键帧轨道与 Mixer | 30   | 位置与四元数两条轨道正确，`AnimationClip` + `AnimationMixer` 驱动匀速飞行 |
| 朝向与信标         | 15   | 机头始终顺切线（局部 `-Z` 对齐），3 颗信标位于轨道上                      |
| 相机跟随与交互     | 20   | 指数平滑跟随不抖动，`C` / `Space` 与按钮可用，HUD 显示进度                |
| 自适应与资源清理   | 15   | `Timer` 驱动帧率无关动画，resize 与 dispose 完整，无控制台报错            |

## 提示

- 若飞船倒着飞：把机头建在局部 `-Z`，因为 `Matrix4.lookAt()` 让局部 `-Z` 指向目标点。
- 若闭合处突然掉头：检查最后一个采样点是否用了 `u % 1`，并确认四元数已归一化。
- `action.time / clip.duration` 即当前飞行进度（0~1），可换算成百分比显示在 HUD 上。
- 在 `starter/` 的 `app.js` 中补全所有 `TODO` 区域；完成后可与 `solution/` 对照检查。预览时请在 IDE 中开启「网络资源」以允许从 jsDelivr 加载 Three.js。
