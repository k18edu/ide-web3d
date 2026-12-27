import { useState } from "react";

type GreetingProps = {
  name: string;
  times?: number;
};

// TODO: 补全 Greeting 组件：接收 name/times props，点击按钮计数
export function Greeting({ name, times = 1 }: GreetingProps) {
  return (
    <div style={{ padding: 12, border: "1px solid #334155", borderRadius: 8, marginBottom: 12 }}>
      <p>
        你好，<b>{name}</b>！
      </p>
    </div>
  );
}

export default Greeting;
