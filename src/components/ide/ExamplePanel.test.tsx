import { I18nextProvider } from "react-i18next";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { tCourse } from "../../i18n/courseMessages";
import { useIdeStore } from "../../stores/ide";
import { ExamplePanel } from "./ExamplePanel";

const base = "/ide-web3d/";
const catalog = [
  {
    id: "three-01",
    engine: "three",
    title: "Three.js 入门：场景、相机、渲染器与旋转立方体",
    level: "入门",
    summary: "搭建 Three.js 最小渲染管线。",
    courseware: "example/three/01/courseware.md",
    example: ["example/three/01/example/index.html", "example/three/01/example/app.js"],
    homework: "example/three/01/homework/README.md",
    starter: ["example/three/01/homework/starter/index.html", "example/three/01/homework/starter/app.js"],
    solution: ["example/three/01/homework/solution/index.html", "example/three/01/homework/solution/app.js"],
  },
  {
    id: "babylon-01",
    engine: "babylon",
    title: "Babylon.js 入门：Engine、Scene 与 ArcRotateCamera",
    level: "入门",
    summary: "使用 CDN 全局 BABYLON 创建场景。",
    courseware: "example/babylon/01/courseware.md",
    example: ["example/babylon/01/example/index.html", "example/babylon/01/example/app.js"],
    homework: "example/babylon/01/homework/README.md",
    starter: ["example/babylon/01/homework/starter/index.html", "example/babylon/01/homework/starter/app.js"],
    solution: ["example/babylon/01/homework/solution/index.html", "example/babylon/01/homework/solution/app.js"],
  },
  {
    id: "shader-01",
    engine: "shader",
    title: "Shader 01：WebGL2 与第一个 GLSL 着色器",
    level: "入门",
    summary: "用纯 WebGL2 编译顶点与片元着色器。",
    courseware: "example/shader/01/courseware.md",
    example: ["example/shader/01/example/index.html", "example/shader/01/example/app.js"],
    homework: "example/shader/01/homework/README.md",
    starter: ["example/shader/01/homework/starter/index.html", "example/shader/01/homework/starter/app.js"],
    solution: ["example/shader/01/homework/solution/index.html", "example/shader/01/homework/solution/app.js"],
  },
  {
    id: "webgpu-01",
    engine: "webgpu",
    title: "WebGPU 01：初始化与第一个三角形",
    level: "入门",
    summary: "用 WGSL 与 WebGPU 渲染管线绘制全屏三角形。",
    courseware: "example/webgpu/01/courseware.md",
    example: ["example/webgpu/01/example/index.html", "example/webgpu/01/example/app.js"],
    homework: "example/webgpu/01/homework/README.md",
    starter: ["example/webgpu/01/homework/starter/index.html", "example/webgpu/01/homework/starter/app.js"],
    solution: ["example/webgpu/01/homework/solution/index.html", "example/webgpu/01/homework/solution/app.js"],
  },
];

const texts: Record<string, string> = {
  "example/catalog.json": JSON.stringify(catalog),
  "example/three/01/courseware.md": "# 课件标题\n\n课件正文",
  "example/three/01/homework/README.md": "# 作业标题\n\n作业正文",
  "example/three/01/example/index.html": '<html><body><script src="./app.js"></script></body></html>',
  "example/three/01/example/app.js": "console.log('example')",
  "example/three/01/homework/starter/index.html": "<html><body>starter</body></html>",
  "example/three/01/homework/starter/app.js": "console.log('starter')",
  "example/three/01/homework/solution/index.html": "<html><body>solution</body></html>",
  "example/three/01/homework/solution/app.js": "console.log('solution')",
  "example/shader/01/courseware.md": "# Shader 课件标题\n\n课件正文",
  "example/shader/01/homework/README.md": "# Shader 作业标题\n\n作业正文",
  "example/webgpu/01/courseware.md": "# WebGPU 课件标题\n\n课件正文",
  "example/webgpu/01/homework/README.md": "# WebGPU 作业标题\n\n作业正文",
};

function responseFor(path: string, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 404,
    text: () => Promise.resolve(texts[path] ?? ""),
    json: () => Promise.resolve(JSON.parse(texts[path] ?? "[]")),
  } as Response;
}

const fetchMock = vi.fn<(input: RequestInfo | URL) => Promise<Response>>();
let resolveSource: ((value: Response) => void) | undefined;

function renderPanel() {
  return render(
    <I18nextProvider i18n={i18n}>
      <ExamplePanel onClose={vi.fn()} />
    </I18nextProvider>,
  );
}

describe("ExamplePanel", () => {
  const store = useIdeStore.getState();
  const replaceWorkspace = vi.spyOn(store, "replaceWorkspace").mockResolvedValue(undefined);
  const selectFile = vi.spyOn(store, "selectFile").mockImplementation(() => undefined);
  const openPreview = vi.spyOn(store, "openPreview").mockImplementation(() => undefined);
  const runProject = vi.spyOn(store, "runProject").mockImplementation(() => undefined);

  beforeEach(async () => {
    await i18n.changeLanguage("en");
    vi.stubEnv("BASE_URL", base);
    resolveSource = undefined;
    fetchMock.mockReset();
    fetchMock.mockImplementation((input) => {
      const href = String(input);
      if (!href.startsWith(base)) return Promise.resolve(responseFor("", false));
      return Promise.resolve(responseFor(href.slice(base.length)));
    });
    vi.stubGlobal("fetch", fetchMock);
    replaceWorkspace.mockClear();
    selectFile.mockClear();
    openPreview.mockClear();
    runProject.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("shows a catalog error and recovers on retry", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementationOnce(() => Promise.resolve(responseFor("example/catalog.json", false)));
    renderPanel();
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load the examples catalog.");
    expect(fetchMock).toHaveBeenCalledWith(`${base}example/catalog.json`);

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(catalog[0].title)).toBeInTheDocument();
    expect(screen.getAllByText("Three.js").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Babylon.js").length).toBeGreaterThan(0);
  });

  it("renders courseware and homework and loads example files into the workspace", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByText(catalog[0].title));
    expect(await screen.findByRole("heading", { name: "课件标题" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "作业标题" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Load example source" }));
    await waitFor(() =>
      expect(replaceWorkspace).toHaveBeenCalledWith({
        files: [
          {
            id: "index.html",
            name: "index.html",
            path: "index.html",
            type: "html",
            content: texts["example/three/01/example/index.html"],
          },
          {
            id: "app.js",
            name: "app.js",
            path: "app.js",
            type: "tsx",
            content: texts["example/three/01/example/app.js"],
          },
        ],
        folders: [],
      }),
    );
    expect(selectFile).toHaveBeenCalledWith("index.html");
    expect(openPreview).toHaveBeenCalled();
    expect(runProject).toHaveBeenCalled();
    expect(screen.getByText("Loaded 2 files into the workspace.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to examples" }));
    expect(screen.getByText(catalog[1].title)).toBeInTheDocument();
  });

  it("disables the actions while loading starter or solution sources", async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(await screen.findByText(catalog[0].title));
    await screen.findByRole("heading", { name: "课件标题" });

    await user.click(screen.getByRole("button", { name: "Load starter code" }));
    await waitFor(() => expect(replaceWorkspace).toHaveBeenCalledTimes(1));
    expect(replaceWorkspace.mock.calls[0][0].files.map((file) => file.content)).toEqual([
      texts["example/three/01/homework/starter/index.html"],
      texts["example/three/01/homework/starter/app.js"],
    ]);

    await user.click(screen.getByRole("button", { name: "Load reference solution" }));
    await waitFor(() => expect(replaceWorkspace).toHaveBeenCalledTimes(2));
    expect(replaceWorkspace.mock.calls[1][0].files.map((file) => file.content)).toEqual([
      texts["example/three/01/homework/solution/index.html"],
      texts["example/three/01/homework/solution/app.js"],
    ]);
  });

  it("reports source load failures without changing the workspace", async () => {
    const user = userEvent.setup();
    const pending = new Promise<Response>((resolve) => {
      resolveSource = resolve;
    });
    fetchMock.mockImplementation((input) => {
      const path = String(input).slice(base.length);
      if (path === "example/three/01/example/app.js") return pending;
      return Promise.resolve(responseFor(path));
    });
    renderPanel();
    await user.click(await screen.findByText(catalog[0].title));
    await screen.findByRole("heading", { name: "课件标题" });

    await user.click(screen.getByRole("button", { name: "Load example source" }));
    expect(screen.getByRole("button", { name: "Load starter code" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Loading files… 1/2");

    resolveSource?.(responseFor("example/three/01/example/app.js", false));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load the source files.");
    expect(replaceWorkspace).not.toHaveBeenCalled();
  });

  it("tracks completion progress and launches cases from the gallery", async () => {
    const user = userEvent.setup();
    localStorage.removeItem("web-ide:course-progress:v1");
    renderPanel();
    expect(await screen.findByText("0 / 4 completed")).toBeInTheDocument();

    await user.click(await screen.findByText(catalog[0].title));
    await user.click(screen.getByRole("button", { name: "Mark as completed" }));
    await user.click(screen.getByRole("button", { name: "Back to examples" }));
    expect(screen.getByText("1 / 4 completed")).toBeInTheDocument();
    expect(localStorage.getItem("web-ide:course-progress:v1")).toContain("three-01");

    await user.click(screen.getByRole("button", { name: "CASE GALLERY" }));
    await user.click(screen.getAllByRole("button", { name: "Open case" })[0]);
    await waitFor(() => expect(replaceWorkspace).toHaveBeenCalled());
    expect(openPreview).toHaveBeenCalled();
  });

  it("groups and filters shader courses", async () => {
    const user = userEvent.setup();
    renderPanel();
    expect(await screen.findByText(catalog[2].title)).toBeInTheDocument();
    expect(screen.getAllByText("GLSL Shader").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "GLSL Shader" }));
    expect(screen.getByText(catalog[2].title)).toBeInTheDocument();
    expect(screen.queryByText(catalog[0].title)).not.toBeInTheDocument();
    expect(screen.queryByText(catalog[1].title)).not.toBeInTheDocument();
  });

  it("groups and filters webgpu courses", async () => {
    const user = userEvent.setup();
    renderPanel();
    expect(await screen.findByText(catalog[3].title)).toBeInTheDocument();
    expect(screen.getAllByText("WebGPU").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "WebGPU" }));
    expect(screen.getByText(catalog[3].title)).toBeInTheDocument();
    expect(screen.queryByText(catalog[0].title)).not.toBeInTheDocument();
    expect(screen.queryByText(catalog[2].title)).not.toBeInTheDocument();
  });

  it("resolves localized messages from i18next language or navigator language", () => {
    expect(tCourse("loadExample", "en")).toBe("Load example source");
    expect(tCourse("loadExample", "zh-CN")).toBe("加载示例源码");
    expect(tCourse("missing.key", "fr")).toBe("missing.key");
  });
});
