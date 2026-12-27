import { createApp, ref, computed } from "https://esm.sh/vue@3.5.13";

// TODO 1: 用 ref 定义响应式状态 tasks (数组)、draft (字符串)、filter ('all' | 'active' | 'done')
// TODO 2: 用 computed 派生 filteredTasks / activeCount
// TODO 3: 实现 add()：把 draft 加入 tasks（含 done=false），清空 draft
// TODO 4: 实现 toggle(id)：切换 tasks 中对应项的 done
// TODO 5: 实现 remove(id)：移除对应项
// TODO 6: 模板中用 v-for 渲染，v-model 绑定 draft 与 filter

const app = createApp({
  setup() {
    const tasks = ref([{ id: 1, text: "示例任务", done: false }]);
    const draft = ref("");
    const filter = ref("all");
    const filteredTasks = computed(() => tasks.value);
    const activeCount = computed(() => tasks.value.length);
    const add = () => {};
    const toggle = (id) => {};
    const remove = (id) => {};
    return { tasks, draft, filter, filteredTasks, activeCount, add, toggle, remove };
  },
  template: `
    <div>
      <h1>任务面板（待完成）</h1>
      <p class="muted">请按 TODO 完成响应式、模板与事件。</p>
      <div class="card">
        <div class="row">
          <input v-model="draft" placeholder="新任务" />
          <button @click="add">添加</button>
        </div>
      </div>
      <ul>
        <li v-for="t in filteredTasks" :key="t.id">
          <span :class="{ done: t.done }">{{ t.text }}</span>
        </li>
      </ul>
      <p class="muted">活跃：{{ activeCount }}</p>
    </div>
  `,
});

app.mount("#app");
