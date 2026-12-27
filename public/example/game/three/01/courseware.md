# Three.js 游戏 01 - 收集金币

## 学习目标

- 用 Three.js 搭建游戏场景
- 实现键盘输入与角色移动
- 实现碰撞检测与计分
- 用 requestAnimationFrame 驱动游戏循环

## 前置知识

- JavaScript 基础
- Three.js 入门

## 课程内容

### 1. 场景搭建

地面、玩家球体、金币圆柱，分别赋予不同材质。

### 2. 输入处理

监听 keydown/keyup，维护 input 状态对象。

### 3. 游戏循环

在 requestAnimationFrame 中更新位置、检测边界、检测碰撞、相机跟随。

### 4. 碰撞与计分

用 Vector3.distanceTo 判断距离，移除金币并加分。

## 示例说明

`example/` 提供完整可运行的收集金币小游戏。

## 作业

在 `starter/` 中补全移动、边界与碰撞逻辑。

## 延伸阅读

- Three.js 官方文档：https://threejs.org
