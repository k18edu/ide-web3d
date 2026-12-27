# Vue 01 - 响应式、模板与组合式 API

## 学习目标

- 理解 Vue 3 的响应式系统（ref / reactive）
- 掌握模板语法：插值、指令（v-if / v-for / v-model / v-on）
- 使用组合式 API（setup）组织逻辑
- 用 computed 派生状态

## 前置知识

- HTML / CSS 基础
- JavaScript ES6+（箭头函数、解构、数组方法）

## 课程内容

### 1. createApp 与挂载

```js
import { createApp } from "vue";
createApp({ template: "<div>hello</div>" }).mount("#app");
```

### 2. ref 响应式

```js
const count = ref(0);
count.value++; // 必须通过 .value 访问
```

模板中自动解包，直接写 `{{ count }}`。

### 3. 模板指令

- `v-if` / `v-else`：条件渲染
- `v-for`：列表渲染（需 `:key`）
- `v-model`：双向绑定
- `v-on`（`@`）：事件监听
- `:class` / `:style`：动态属性

### 4. 组合式 API setup

在 `setup()` 中定义状态与方法，返回给模板使用。逻辑可拆分为可复用的组合函数。

### 5. computed

```js
const total = computed(() => items.value.length);
```

依赖变化时自动重新计算，结果被缓存。

## 示例说明

`example/` 提供计数器与待办列表，演示 ref、computed、v-model、v-for、事件处理。

## 作业

实现一个任务面板：添加、切换完成、删除、按状态过滤。详见 `homework/README.md`。

## 延伸阅读

- Vue 3 官方文档：https://vuejs.org
- Composition API FAQ
