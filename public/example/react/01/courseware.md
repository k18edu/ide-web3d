# React 01：组件、JSX、props 与状态

## 一、学习目标

- 理解 React 的核心思想：UI 是状态的函数，`UI = f(state)`。
- 能在纯前端 Web IDE 中通过 CDN + `importmap` 加载 React 18，无需本地打包。
- 用函数组件 + JSX 描述界面，用 `props` 传递数据，用 `useState` 管理组件内部状态。
- 掌握事件处理、列表渲染（`map` + `key`）与受控输入。

## 二、核心概念讲解

### 1. importmap：浏览器直接解析裸模块名

React 18 的 ESM 版本通过 esm.sh 分发。页面中先声明映射，再写 `import`：

```html
<script type="importmap">
  {
    "imports": {
      "react": "https://esm.sh/react@18.3.1",
      "react-dom/client": "https://esm.sh/react-dom@18.3.1/client"
    }
  }
</script>
<script type="module" src="./app.js"></script>
```

`react-dom/client` 提供 `createRoot`，用于把 React 树挂载到 DOM 节点。

### 2. JSX：在 JS 中写标记

JSX 是 JavaScript 的语法扩展，编译后变成 `React.createElement(...)` 调用。在浏览器中直接使用 JSX 需要 Babel 转译；本课示例使用 esm.sh 提供的运行时 JSX 支持（文件扩展名为 `.js` 但按 JSX 解析）。关键规则：

- 标签名小写对应 HTML 元素，大写对应组件。
- 属性用驼峰：`className`、`onClick`、`onChange`。
- 表达式用 `{}` 包裹：`{count}`、`{items.map(...)}`。
- 组件必须返回单个根节点（或用 `<>...</>` Fragment）。

### 3. 函数组件与 props

```js
function Counter({ initial = 0 }) {
  return <p>计数：{initial}</p>;
}
<Counter initial={5} />;
```

`props` 是只读的，组件不能修改自己的 props。默认值用解构默认参数实现。

### 4. useState：组件内部状态

```js
const [count, setCount] = useState(0);
```

- `useState` 返回 `[当前值, 更新函数]`。
- 更新函数支持函数式更新：`setCount((c) => c + 1)`，避免闭包取到旧值。
- 状态更新触发重新渲染，React 只更新变化的 DOM。

### 5. 事件与受控输入

```js
<input value={draft} onChange={(e) => setDraft(e.target.value)} />
<button onClick={add}>添加</button>
```

受控组件：输入框的值由 state 驱动，每次按键都更新 state，再由 state 反映到输入框。

### 6. 列表渲染

```js
{
  items.map((it, i) => <li key={i}>{it}</li>);
}
```

`key` 帮助 React 识别列表项身份，避免不必要的 DOM 操作。优先用稳定 id，本课用索引仅作演示。

## 三、关键代码片段：函数式更新

```js
setCount((c) => c + 1); // 推荐：基于最新值
setCount(count + 1); // 可能在闭包中取到旧值
```

在定时器、异步回调中务必使用函数式更新。

## 四、常见错误与排查

| 现象                                                            | 原因与修正                                                                               |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 控制台报 `Failed to resolve module specifier "react"`           | 缺少 `importmap`，或写在模块脚本之后；必须放在模块脚本之前。                             |
| `createRoot is not a function`                                  | 导入路径写成 `react-dom` 而非 `react-dom/client`。                                       |
| 组件不更新                                                      | 直接修改 state 对象（如 `items.push(x)`）；必须用 `setItems([...items, x])` 创建新引用。 |
| 输入框无法输入                                                  | 忘记绑定 `onChange`，或 `value` 与 state 不一致。                                        |
| 列表警告 `Each child in a list should have a unique "key" prop` | `map` 返回的元素缺少 `key`。                                                             |

## 五、练习提示

1. 打开 `example/app.js`，观察 `Counter` 与 `TodoList` 如何各自管理独立状态。
2. 在 starter 中补全：实现 `Counter` 的 `+1/-1/重置`，实现 `TodoList` 的添加与计数。
3. 进阶尝试：给 TodoList 增加"删除某项"与"切换完成状态"功能。
4. 记住本课的三段式：定义组件 → 用 JSX 描述 UI → 用 useState 驱动交互。

(End of file - total 95 lines)
