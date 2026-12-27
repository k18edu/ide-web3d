import { createApp, ref, computed } from "https://esm.sh/vue@3.5.13";

const app = createApp({
  setup() {
    const tasks = ref([
      { id: 1, text: "阅读 Composition API 文档", done: true },
      { id: 2, text: "完成 v-model 绑定", done: false },
    ]);
    const draft = ref("");
    const filter = ref("all");
    let nextId = 3;

    const filteredTasks = computed(() => {
      if (filter.value === "active") return tasks.value.filter((t) => !t.done);
      if (filter.value === "done") return tasks.value.filter((t) => t.done);
      return tasks.value;
    });
    const activeCount = computed(() => tasks.value.filter((t) => !t.done).length);

    const add = () => {
      const v = draft.value.trim();
      if (!v) return;
      tasks.value.push({ id: nextId++, text: v, done: false });
      draft.value = "";
    };
    const toggle = (id) => {
      const t = tasks.value.find((x) => x.id === id);
      if (t) t.done = !t.done;
    };
    const remove = (id) => {
      tasks.value = tasks.value.filter((x) => x.id !== id);
    };

    return { tasks, draft, filter, filteredTasks, activeCount, add, toggle, remove };
  },
  template: `
    <div>
      <h1>任务面板</h1>
      <div class="card">
        <div class="row">
          <input v-model="draft" @keyup.enter="add" placeholder="新任务" />
          <button @click="add">添加</button>
        </div>
        <div class="filters row">
          <button :class="{ active: filter === 'all' }" @click="filter = 'all'">全部</button>
          <button :class="{ active: filter === 'active' }" @click="filter = 'active'">进行中</button>
          <button :class="{ active: filter === 'done' }" @click="filter = 'done'">已完成</button>
        </div>
      </div>
      <ul>
        <li v-for="t in filteredTasks" :key="t.id">
          <input type="checkbox" :checked="t.done" @change="toggle(t.id)" />
          <span :class="{ done: t.done }">{{ t.text }}</span>
          <button class="danger" @click="remove(t.id)">删除</button>
        </li>
      </ul>
      <p class="muted">活跃：{{ activeCount }} / 总计：{{ tasks.length }}</p>
    </div>
  `,
});

app.mount("#app");
