import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Greeting } from "./Greeting";

function Counter({ initial = 0 }) {
  // TODO: 用 useState 管理 count，实现 -1 / +1 / 重置
  return (
    <div className="card">
      <h2>计数器</h2>
      <p>当前值：<b>{initial}</b></p>
      <button>-1</button>
      <button>+1</button>
      <button>重置</button>
    </div>
  );
}

function TodoList() {
  // TODO: 用 useState 管理 items 与 draft，实现添加与计数
  return (
    <div className="card">
      <h2>待办列表</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input placeholder="输入新任务" />
        <button>添加</button>
      </div>
      <ul>
        <li>示例任务</li>
      </ul>
      <p className="muted">共 0 项</p>
    </div>
  );
}

function App() {
  return (
    <>
      <h1>React 01：组件、JSX、props 与状态</h1>
      <p className="muted">函数组件 + props + useState。</p>
      <Counter initial={5} />
      <Greeting name="React 学习者" times={2} />
      <TodoList />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
