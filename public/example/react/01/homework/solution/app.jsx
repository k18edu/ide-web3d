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
  const [items, setItems] = useState([
    { id: 1, text: "学习 JSX", done: false },
    { id: 2, text: "理解 props", done: false },
    { id: 3, text: "掌握 useState", done: true },
  ]);
  const [draft, setDraft] = useState("");
  const nextId = () => Math.max(0, ...items.map((i) => i.id)) + 1;
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    setItems((prev) => [...prev, { id: nextId(), text: v, done: false }]);
    setDraft("");
  };
  const toggle = (id) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  const remove = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  return (
    <div className="card">
      <h2>待办列表</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="输入新任务" />
        <button onClick={add}>添加</button>
      </div>
      <ul>
        {items.map((it) => (
          <li key={it.id} className={it.done ? "done" : ""}>
            <input type="checkbox" checked={it.done} onChange={() => toggle(it.id)} />
            <span style={{ flex: 1 }}>{it.text}</span>
            <button className="danger" onClick={() => remove(it.id)}>删除</button>
          </li>
        ))}
      </ul>
      <p className="muted">共 {items.length} 项，已完成 {items.filter((i) => i.done).length} 项</p>
    </div>
  );
}

function App() {
  return (
    <>
      <h1>React 01：组件、JSX、props 与状态</h1>
      <p className="muted">函数组件 + props + useState。</p>
      <Counter initial={5} />
      <Greeting name="React 学习者" times={3} />
      <TodoList />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
