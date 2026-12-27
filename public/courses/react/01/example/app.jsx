import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Greeting } from "./Greeting";

function Counter({ initial = 0 }) {
  const [count, setCount] = useState(initial);
  return (
    <div className="card">
      <h2>计数器</h2>
      <p>当前值：<b>{count}</b></p>
      <button onClick={() => setCount((c) => c - 1)}>-1</button>
      <button onClick={() => setCount((c) => c + 1)}>+1</button>
      <button onClick={() => setCount(0)}>重置</button>
    </div>
  );
}

function TodoList() {
  const [items, setItems] = useState(["学习 JSX", "理解 props", "掌握 useState"]);
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    setItems((prev) => [...prev, v]);
    setDraft("");
  };
  return (
    <div className="card">
      <h2>待办列表</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="输入新任务" />
        <button onClick={add}>添加</button>
      </div>
      <ul>
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
      <p className="muted">共 {items.length} 项</p>
    </div>
  );
}

function App() {
  return (
    <>
      <h1>React 01：组件、JSX、props 与状态</h1>
      <p className="muted">函数组件 + props + useState，纯 CDN 加载，无需打包。</p>
      <Counter initial={5} />
      <Greeting name="React 学习者" times={3} />
      <TodoList />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
