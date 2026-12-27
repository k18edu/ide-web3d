import { I18nextProvider } from "react-i18next";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { CoursePanel } from "./CoursePanel";

const base = "/ide-web3d/";
const catalog = {
  levels: [
    {
      id: "primary",
      shortTitle: "初级",
      title: "初级课程 · Web3D 动效入门",
      summary: "零基础入门：会写会改",
      hours: "2 课时 × 45 分钟",
      lessons: [
        {
          id: "primary-01",
          number: 1,
          title: "认识 Web3D：网页如何动起来",
          summary: "浏览器渲染四步",
          file: "course/01-primary/第01课-认识Web3D-网页如何动起来.md",
        },
        {
          id: "primary-02",
          number: 2,
          title: "HTML + CSS 基础：搭一个页面骨架",
          summary: "盒模型与 Grid",
          file: "course/01-primary/第02课-HTML+CSS基础-搭一个页面骨架.md",
        },
      ],
    },
    {
      id: "middle",
      shortTitle: "中级",
      title: "中级课程 · Three.js 与 WebGL 组件实战",
      summary: "工程实战：能独立复刻商业组件",
      hours: "1 课时 × 45 分钟",
      lessons: [
        {
          id: "middle-01",
          number: 1,
          title: "工程化起步：Vite + React + TypeScript",
          summary: "scripts 语义",
          file: "course/02-middle/第01课-工程化起步-Vite+React+TypeScript.md",
        },
      ],
    },
  ],
};

const texts: Record<string, string> = {
  "course/catalog.json": JSON.stringify(catalog),
  "course/01-primary/第01课-认识Web3D-网页如何动起来.md": "# 第 1 课：认识 Web3D\n\n正文一",
  "course/01-primary/第02课-HTML+CSS基础-搭一个页面骨架.md": "# 第 2 课：HTML + CSS\n\n正文二",
  "course/02-middle/第01课-工程化起步-Vite+React+TypeScript.md": "# 第 1 课：工程化起步\n\n正文三",
};

function responseFor(path: string, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 404,
    text: () => Promise.resolve(texts[path] ?? ""),
    json: () => Promise.resolve(JSON.parse(texts[path] ?? "{}")),
  } as Response;
}

const fetchMock = vi.fn<(input: RequestInfo | URL) => Promise<Response>>();

function renderPanel() {
  return render(
    <I18nextProvider i18n={i18n}>
      <CoursePanel onClose={vi.fn()} />
    </I18nextProvider>,
  );
}

describe("CoursePanel", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    vi.stubEnv("BASE_URL", base);
    fetchMock.mockReset();
    fetchMock.mockImplementation((input) => {
      const href = String(input);
      if (!href.startsWith(base)) return Promise.resolve(responseFor("", false));
      return Promise.resolve(responseFor(href.slice(base.length)));
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("shows a catalog error and recovers on retry", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementationOnce(() => Promise.resolve(responseFor("course/catalog.json", false)));
    renderPanel();
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load the course catalog.");
    expect(fetchMock).toHaveBeenCalledWith(`${base}course/catalog.json`);

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(catalog.levels[0].lessons[0].title)).toBeInTheDocument();
    expect(screen.getByText(catalog.levels[1].lessons[0].title)).toBeInTheDocument();
  });

  it("renders lesson markdown, navigates lessons and tracks completion", async () => {
    const user = userEvent.setup();
    localStorage.removeItem("web-ide:commercial-course-progress:v1");
    renderPanel();
    expect(await screen.findByText("0 / 3 completed")).toBeInTheDocument();

    await user.click(screen.getByText(catalog.levels[0].lessons[0].title));
    expect(await screen.findByRole("heading", { name: "第 1 课：认识 Web3D" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark as completed" }));
    await user.click(screen.getByRole("button", { name: "Back to courses" }));
    expect(screen.getByText("1 / 3 completed")).toBeInTheDocument();
    expect(localStorage.getItem("web-ide:commercial-course-progress:v1")).toContain("primary-01");

    await user.click(screen.getByText(catalog.levels[0].lessons[0].title));
    await screen.findByRole("heading", { name: "第 1 课：认识 Web3D" });
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("heading", { name: "第 2 课：HTML + CSS" })).toBeInTheDocument();
  });

  it("filters levels and reports lesson load errors", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((input) => {
      const href = String(input);
      if (href.endsWith(".md")) return Promise.resolve(responseFor("", false));
      return Promise.resolve(responseFor(href.slice(base.length)));
    });
    renderPanel();
    expect(await screen.findByText(catalog.levels[0].lessons[0].title)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "中级" }));
    expect(screen.getByText(catalog.levels[1].lessons[0].title)).toBeInTheDocument();
    expect(screen.queryByText(catalog.levels[0].lessons[0].title)).not.toBeInTheDocument();

    await user.click(screen.getByText(catalog.levels[1].lessons[0].title));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Unable to load this lesson."));
  });
});
