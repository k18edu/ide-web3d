# Babylon 游戏 01 - 用 Babylon.js 制作收集游戏

## 学习目标

- 用 Babylon.js 搭建游戏场景（地面、玩家、道具）
- 实现键盘输入与角色移动
- 实现碰撞检测与计分
- 理解游戏循环（onBeforeRenderObservable）

## 前置知识

- JavaScript 基础
- Babylon.js 入门（Engine / Scene / Mesh）

## 课程内容

### 1. 场景搭建

地面、玩家球体、金币圆柱，分别赋予不同材质颜色。

### 2. 输入处理

监听 keydown/keyup，维护 input 状态对象，避免按键抖动。

### 3. 游戏循环

在 `scene.onBeforeRenderObservable` 中更新位置、检测边界、检测碰撞。

### 4. 碰撞与计分

用 `BABYLON.Vector3.Distance` 判断距离，销毁金币并加分。

## 示例说明

`example/` 提供完整可运行的收集金币小游戏。

## 作业

在 `starter/` 中补全移动、边界与碰撞逻辑，详见 `homework/README.md`。

## 延伸阅读

- Babylon.js 官方文档：https://doc.babylonjs.com
