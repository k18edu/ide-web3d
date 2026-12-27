import { createApp, ref, computed } from "https://esm.sh/vue@3.5.13";

const Counter = {
  props: { initial: { type: Number, default: 0 } },
  setup(props) {
    const count = ref(props.initial);
    const inc = () => (count.value += 1);
    const dec = () => (count.value -= 1);
    const reset = () => (count.value = props.initial);
    return { count, inc, dec, reset };
  },
  template: `
    <div class="card">
      <h2>计数器</h2>
      <p>当前值：<b>{{ count }}</b></p>
      <button @click="dec">-1</button>
      <button @click="inc">+1</button>
      <button @click="reset">重置</button>
    </div>
  `,
};

const TodoList = {
  setup() {
    const items = ref(["学习模板语法", "理解响应式", "掌握组合式 API"]);
    const draft = ref("");
    const total = computed(() => items.value.length);
    const add = () => {
      const v = draft.value.trim();
      if (!v) return;
      items.value.push(v);
      draft.value = "";
    };
    return { items, draft, total, add };
  },
  template: `
    <div class="card">
      <h2>待办列表</h2>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input v-model="draft" placeholder="输入新任务" />
        <button @click="add">添加</button>
      </div>
      <ul>
        <li v-for="(it, i) in items" :key="i">{{ it }}</li>
      </ul>
      <p class="muted">共 {{ total }} 项</p>
    </div>
  `,
};

createApp({
  components: { Counter, TodoList },
  template: `
    <div>
      <h1>Vue 01：响应式、模板与组合式 API</h1>
      <p class="muted">Options/Composition API + 模板语法，纯 CDN 加载 Vue 3。</p>
      <Counter :initial="5" />
      <TodoList />
    </div>
  `,
}).mount("#app");
