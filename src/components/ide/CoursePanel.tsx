import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, BookOpen, Code, GraduationCap, X } from "@phosphor-icons/react";
import { MarkdownMessage } from "../MarkdownMessage";
import { tCourse, tCourseValues } from "../../i18n/courseMessages";
import { useIdeStore } from "../../stores/ide";
import type { FileType } from "../../types/workspace";

type CourseEngine = "three" | "babylon";

type Course = {
  id: string;
  engine: CourseEngine;
  title: string;
  level: string;
  summary: string;
  courseware: string;
  example: string[];
  homework: string;
  starter: string[];
  solution: string[];
};

type SourceKind = "example" | "starter" | "solution";
type Progress = { done: number; total: number };
type DocsState = {
  courseId: string;
  courseware: string | null;
  homework: string | null;
  loading: boolean;
  failed: boolean;
};

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

// Cache the catalog request so reopening the panel (and StrictMode's double
// effect in development) does not re-fetch it. A failed request is cleared so
// the retry button can try again.
let catalogRequest: Promise<Course[]> | undefined;

function loadCatalog(): Promise<Course[]> {
  if (!catalogRequest) {
    catalogRequest = fetch(assetUrl("courses/catalog.json"))
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid course catalog");
        return data as Course[];
      })
      .catch((error: unknown) => {
        catalogRequest = undefined;
        throw error;
      });
  }
  return catalogRequest;
}

async function fetchText(path: string): Promise<string> {
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function toWorkspaceFile(coursePath: string) {
  const name = coursePath.split("/").pop() ?? coursePath;
  const type: FileType = name.toLowerCase().endsWith(".html") ? "html" : "tsx";
  return { id: name, name, path: name, type, content: "" };
}

export function CoursePanel({ onClose }: { onClose: () => void }) {
  const { i18n } = useTranslation();
  const { replaceWorkspace, selectFile, openPreview, runProject } = useIdeStore();
  const [catalog, setCatalog] = useState<Course[] | null>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [selected, setSelected] = useState<Course | null>(null);
  const [docs, setDocs] = useState<DocsState | null>(null);
  const [busyKind, setBusyKind] = useState<SourceKind | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const [noticeCount, setNoticeCount] = useState<number | null>(null);
  const locale = i18n.language;
  const text = (key: string) => tCourse(key, locale);
  const catalogLoading = catalog === null && !catalogFailed;

  useEffect(() => {
    let active = true;
    void loadCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setCatalogFailed(true);
      });
    return () => {
      active = false;
    };
  }, [retryToken]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    void Promise.all([fetchText(selected.courseware), fetchText(selected.homework)])
      .then(([coursewareText, homeworkText]) => {
        if (!active) return;
        setDocs((current) =>
          current?.courseId === selected.id
            ? { ...current, courseware: coursewareText, homework: homeworkText, loading: false }
            : current,
        );
      })
      .catch(() => {
        if (!active) return;
        setDocs((current) =>
          current?.courseId === selected.id ? { ...current, loading: false, failed: true } : current,
        );
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const openCourse = (course: Course) => {
    setSelected(course);
    setDocs({ courseId: course.id, courseware: null, homework: null, loading: true, failed: false });
    setActionFailed(false);
    setNoticeCount(null);
    setProgress(null);
  };

  const backToList = () => {
    setSelected(null);
    setDocs(null);
    setActionFailed(false);
    setNoticeCount(null);
    setProgress(null);
  };

  const loadSources = async (kind: SourceKind) => {
    if (!selected || busyKind) return;
    const paths = selected[kind];
    if (!paths.length) return;
    setBusyKind(kind);
    setProgress({ done: 0, total: paths.length });
    setActionFailed(false);
    setNoticeCount(null);
    try {
      const files = await Promise.all(
        paths.map(async (coursePath) => {
          const content = await fetchText(coursePath);
          setProgress((current) => (current ? { ...current, done: current.done + 1 } : current));
          return { ...toWorkspaceFile(coursePath), content };
        }),
      );
      await replaceWorkspace({ files, folders: [] });
      selectFile(files[0].id);
      openPreview();
      runProject();
      setNoticeCount(files.length);
    } catch {
      setActionFailed(true);
    } finally {
      setBusyKind(null);
      setProgress(null);
    }
  };

  const groups: { engine: CourseEngine; label: string; items: Course[] }[] = [
    {
      engine: "three",
      label: tCourse("three", locale),
      items: (catalog ?? []).filter((item) => item.engine === "three"),
    },
    {
      engine: "babylon",
      label: tCourse("babylon", locale),
      items: (catalog ?? []).filter((item) => item.engine === "babylon"),
    },
  ];

  return (
    <aside className="ui-surface fixed bottom-6 left-[52px] top-[54px] z-20 flex w-[min(360px,calc(100vw_-_52px))] flex-col overflow-hidden border-y-0 border-l-0 animate-[ui-slide-left_260ms_ease-out] max-[760px]:left-0 max-[760px]:top-[52px] max-[760px]:w-[min(360px,100vw)]">
      <header className="flex h-[43px] shrink-0 items-center justify-between border-b border-line px-3 font-mono text-[10px] tracking-[.1em] text-dim">
        <span className="flex items-center gap-2">
          <BookOpen size={13} />
          {text("title")}
        </span>
        <button
          className="ui-control px-1.5 py-0.5 text-base"
          onClick={onClose}
          aria-label={text("close")}
          title={text("close")}
        >
          <X size={13} />
        </button>
      </header>

      {selected ? (
        <>
          <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
            <button
              className="ui-control flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] text-dim"
              onClick={backToList}
              aria-label={text("back")}
              title={text("back")}
            >
              <ArrowLeft size={12} />
              {text("back")}
            </button>
            <span className="ml-auto rounded border border-line px-1.5 py-0.5 font-mono text-[9px] text-accent-bright">
              {selected.level}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-3 py-3 text-[12px] leading-5 text-ink">
            <h2 className="m-0 text-[14px] font-semibold leading-6 text-ink">{selected.title}</h2>
            <p className="mb-4 mt-1 text-[11px] leading-4 text-dim">{selected.summary}</p>
            <section className="border-t border-line pt-3">
              <h3 className="m-0 font-mono text-[9px] font-normal tracking-[.1em] text-dim">{text("courseware")}</h3>
              <div className="mt-2 text-[11px] text-ink">
                {docs?.loading ? (
                  <p className="m-0 text-faint">{text("loadingDocument")}</p>
                ) : docs?.failed ? (
                  <p className="m-0 text-[10px] text-danger" role="alert">
                    {text("documentError")}
                  </p>
                ) : (
                  docs?.courseware && <MarkdownMessage content={docs.courseware} />
                )}
              </div>
            </section>
            <section className="mt-4 border-t border-line pt-3">
              <h3 className="m-0 font-mono text-[9px] font-normal tracking-[.1em] text-dim">{text("homework")}</h3>
              <div className="mt-2 text-[11px] text-ink">
                {docs?.loading ? (
                  <p className="m-0 text-faint">{text("loadingDocument")}</p>
                ) : docs?.failed ? (
                  <p className="m-0 text-[10px] text-danger" role="alert">
                    {text("documentError")}
                  </p>
                ) : (
                  docs?.homework && <MarkdownMessage content={docs.homework} />
                )}
              </div>
            </section>
          </div>
          <footer className="shrink-0 border-t border-line bg-canvas-deep p-3">
            <div className="grid gap-1.5">
              <button
                className="ui-button-primary w-full justify-center px-3 py-2 text-[11px] disabled:opacity-45"
                disabled={busyKind !== null}
                onClick={() => void loadSources("example")}
              >
                <Code size={12} />
                {text("loadExample")}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  className="ui-control justify-center px-2 py-2 text-[10px] text-ink disabled:opacity-45"
                  disabled={busyKind !== null}
                  onClick={() => void loadSources("starter")}
                >
                  <GraduationCap size={12} />
                  {text("loadStarter")}
                </button>
                <button
                  className="ui-control justify-center px-2 py-2 text-[10px] text-ink disabled:opacity-45"
                  disabled={busyKind !== null}
                  onClick={() => void loadSources("solution")}
                >
                  <BookOpen size={12} />
                  {text("loadSolution")}
                </button>
              </div>
            </div>
            {busyKind && (
              <p className="mb-0 mt-2 font-mono text-[10px] text-dim" role="status">
                {text("loadingFiles")}
                {progress ? ` ${progress.done}/${progress.total}` : ""}
              </p>
            )}
            {actionFailed && (
              <p className="mb-0 mt-2 text-[10px] text-danger" role="alert">
                {text("sourceError")}
              </p>
            )}
            {noticeCount !== null && !busyKind && !actionFailed && (
              <p className="mb-0 mt-2 text-[10px] text-success" role="status">
                {tCourseValues("loaded", { count: noticeCount }, locale)}
              </p>
            )}
          </footer>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          {catalogLoading ? (
            <p className="m-0 px-3 py-4 font-mono text-[10px] text-dim">{text("loading")}</p>
          ) : catalogFailed ? (
            <div className="p-4">
              <p className="m-0 text-[10px] text-danger" role="alert">
                {text("loadError")}
              </p>
              <button
                className="ui-control mt-3 px-2 py-1 font-mono text-[10px] text-accent-bright"
                onClick={() => {
                  setCatalog(null);
                  setCatalogFailed(false);
                  setRetryToken((token) => token + 1);
                }}
              >
                {text("retry")}
              </button>
            </div>
          ) : (
            groups.map((group) =>
              group.items.length ? (
                <section key={group.engine} className="border-b border-line">
                  <div className="flex items-center justify-between px-3 py-2 font-mono text-[9px] tracking-[.08em] text-dim">
                    <span>{group.label}</span>
                    <span>{tCourseValues("courseCount", { count: group.items.length }, locale)}</span>
                  </div>
                  {group.items.map((course) => (
                    <button
                      key={course.id}
                      className="ui-control block w-full px-3 py-2.5 text-left"
                      onClick={() => openCourse(course)}
                    >
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">{course.title}</span>
                        <span className="shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[9px] text-accent-bright">
                          {course.level}
                        </span>
                        <ArrowRight size={11} className="shrink-0 text-faint" />
                      </span>
                      <span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-dim">{course.summary}</span>
                    </button>
                  ))}
                </section>
              ) : null,
            )
          )}
        </div>
      )}
    </aside>
  );
}
