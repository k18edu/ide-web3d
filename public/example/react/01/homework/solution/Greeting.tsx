import { useState } from "react";

type GreetingProps = {
  name: string;
  times?: number;
};

export function Greeting({ name, times = 1 }: GreetingProps) {
  const [count, setCount] = useState(0);
  return (
    <div style={{ padding: 12, border: "1px solid #334155", borderRadius: 8, marginBottom: 12 }}>
      <p>
        你好，<b>{name}</b>！
        {Array.from({ length: times })
          .map((_, i) => "👋")
          .join("")}
      </p>
      <button onClick={() => setCount((c) => c + 1)}>点击 {count} 次</button>
    </div>
  );
}

export default Greeting;
