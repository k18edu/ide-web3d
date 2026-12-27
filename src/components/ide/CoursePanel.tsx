import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle, X } from "@phosphor-icons/react";
import { MarkdownMessage } from "../MarkdownMessage";
import { tCourse, tCourseValues } from "../../i18n/courseMessages";

type Lesson = {
  id: string;
  number: number;
  title: string;
  summary: string;
  file: string;
};

type Level = {
  id: string;
  shortTitle: string;
  title: string;
  summary: string;
  hours: string;
  lessons: Lesson[];
};

type Catalog = { levels: Level[] };
type Selected = { level: Level; lesson: Lesson };
type DocState = { lessonId: string; content: string | null; loading: boolean; failed: boolean };

const PROGRESS_KEY = "web-ide:commercial-course-progress:v1";

function loadCompleted(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function saveCompleted(ids: string[]) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(ids));
  } catch {
    // Progress is best-effort; private browsing may block storage.
  }
}

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

// Cache the catalog request so reopening the panel (and StrictMode's double
// effect in development) does not re-fetch it. A failed request is cleared so
// the retry button can try again.
let catalogRequest: Promise<Catalog> | undefined;

function loadCatalog(): Promise<Catalog> {
  if (!catalogRequest) {
    catalogRequest = fetch(assetUrl("course/catalog.json"))
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: unknown = await response.json();
        if (!data || typeof data !== "object" || !Array.isArray((data as Catalog).levels)) {
          throw new Error("Invalid course catalog");
        }
        return data as Catalog;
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

export function CoursePanel({ onClose }: { onClose: () => void }) {
  const { i18n } = useTranslation();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [doc, setDoc] = useState<DocState | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [completed, setCompleted] = useState<string[]>(loadCompleted);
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
    void fetchText(selected.lesson.file)
      .then((content) => {
        if (!active) return;
        setDoc((current) =>
          current?.lessonId === selected.lesson.id ? { ...current, content, loading: false } : current,
        );
      })
      .catch(() => {
        if (!active) return;
        setDoc((current) =>
          current?.lessonId === selected.lesson.id ? { ...current, loading: false, failed: true } : current,
        );
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const openLesson = (level: Level, lesson: Lesson) => {
    setSelected({ level, lesson });
    setDoc({ lessonId: lesson.id, content: null, loading: true, failed: false });
  };

  const backToList = () => {
    setSelected(null);
    setDoc(null);
  };

  const toggleCompleted = () => {
    if (!selected) return;
    setCompleted((current) => {
      const next = current.includes(selected.lesson.id)
        ? current.filter((id) => id !== selected.lesson.id)
        : [...current, selected.lesson.id];
      saveCompleted(next);
      return next;
    });
  };

  const flat: Selected[] = (catalog?.levels ?? []).flatMap((level) =>
    level.lessons.map((lesson) => ({ level, lesson })),
  );
  const selectedIndex = selected ? flat.findIndex((item) => item.lesson.id === selected.lesson.id) : -1;
  const previous = selectedIndex > 0 ? flat[selectedIndex - 1] : undefined;
  const next = selectedIndex >= 0 ? flat[selectedIndex + 1] : undefined;
  const doneCount = flat.filter((item) => completed.includes(item.lesson.id)).length;
  const levels = (catalog?.levels ?? []).filter((level) => filter === "all" || level.id === filter);

  return (
    <aside className="ui-surface fixed bottom-6 left-[52px] top-[54px] z-20 flex w-[min(440px,calc(100vw_-_52px))] flex-col overflow-hidden border-y-0 border-l-0 animate-[ui-slide-left_260ms_ease-out] max-[760px]:left-0 max-[760px]:top-[52px] max-[760px]:w-[min(440px,100vw)]">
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

      {catalog && flat.length > 0 && (
        <div className="shrink-0 border-b border-line bg-canvas-deep px-3 py-2">
          <div className="flex items-center justify-between font-mono text-[9px] text-dim">
            <span>{text("pathTitle")}</span>
            <span>{tCourseValues("progress", { done: doneCount, total: flat.length }, locale)}</span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded bg-line">
            <div
              className="h-full bg-accent transition-[width]"
              style={{ width: `${flat.length ? (doneCount / flat.length) * 100 : 0}%` }}
            />
          </div>
          {!selected && catalog.levels.length > 1 && (
            <div className="mt-2 flex gap-1">
              {[{ id: "all", shortTitle: text("allLevels") }, ...catalog.levels].map((level) => (
                <button
                  key={level.id}
                  className={`ui-control flex-1 justify-center px-2 py-1 font-mono text-[10px] ${
                    filter === level.id ? "border-accent/50 bg-accent/15 text-accent-bright" : "text-dim"
                  }`}
                  onClick={() => setFilter(level.id)}
                  aria-pressed={filter === level.id}
                >
                  {level.shortTitle}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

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
            <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[9px] text-accent-bright">
              {selected.level.shortTitle}
            </span>
            <span className="ml-auto flex items-center gap-1">
              {previous && (
                <button
                  className="ui-control px-1.5 py-0.5 font-mono text-[9px] text-dim"
                  onClick={() => openLesson(previous.level, previous.lesson)}
                  title={previous.lesson.title}
                >
                  {text("prevLesson")}
                </button>
              )}
              {next && (
                <button
                  className="ui-control px-1.5 py-0.5 font-mono text-[9px] text-dim"
                  onClick={() => openLesson(next.level, next.lesson)}
                  title={next.lesson.title}
                >
                  {text("nextLesson")}
                </button>
              )}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-3 py-3 text-[12px] leading-5 text-ink">
            {doc?.loading ? (
              <p className="m-0 text-[11px] text-faint">{text("lessonLoading")}</p>
            ) : doc?.failed ? (
              <p className="m-0 text-[10px] text-danger" role="alert">
                {text("lessonError")}
              </p>
            ) : (
              doc?.content && <MarkdownMessage content={doc.content} />
            )}
          </div>
          <footer className="shrink-0 border-t border-line bg-canvas-deep p-3">
            <button
              className={`ui-control w-full justify-center px-2 py-1.5 text-[10px] ${
                completed.includes(selected.lesson.id) ? "border-success/40 bg-success/15 text-success" : "text-dim"
              }`}
              onClick={toggleCompleted}
              aria-pressed={completed.includes(selected.lesson.id)}
            >
              <CheckCircle size={12} />
              {text(completed.includes(selected.lesson.id) ? "markedDone" : "markDone")}
            </button>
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
            levels.map((level) => (
              <section key={level.id} className="border-b border-line">
                <div className="border-b border-line bg-canvas-deep px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">{level.title}</span>
                    <span className="shrink-0 font-mono text-[9px] text-dim">
                      {tCourseValues("lessonCount", { count: level.lessons.length }, locale)}
                    </span>
                  </div>
                  <p className="mb-0 mt-1 text-[10px] leading-4 text-dim">
                    {level.summary} · {level.hours}
                  </p>
                </div>
                {level.lessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    className="ui-control flex w-full items-start gap-2 rounded-none border-x-0 border-t-0 px-3 py-2.5 text-left"
                    onClick={() => openLesson(level, lesson)}
                  >
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-[10px] text-faint">
                      {String(lesson.number).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        {completed.includes(lesson.id) && (
                          <CheckCircle size={11} weight="fill" className="shrink-0 text-success" />
                        )}
                        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">{lesson.title}</span>
                        <ArrowRight size={11} className="shrink-0 text-faint" />
                      </span>
                      {lesson.summary && (
                        <span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-dim">{lesson.summary}</span>
                      )}
                    </span>
                  </button>
                ))}
              </section>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
