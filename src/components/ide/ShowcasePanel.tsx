import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowSquareOut, CaretDown, CaretRight, Folder, X } from "@phosphor-icons/react";
import { tCourse, tCourseValues } from "../../i18n/courseMessages";
import { useIdeStore } from "../../stores/ide";
import {
  loadShowcaseCaseIndex,
  loadShowcaseCaseWorkspace,
  type ShowcaseCaseIndex,
  type ShowcaseCaseIndexEntry,
} from "../../utils/showcaseCases";

type ManifestEntry = {
  name: string;
  path: string;
  type: "folder" | "file";
  bytes?: number;
  children?: ManifestEntry[];
};

type ShowcaseManifest = {
  root: string;
  generatedAt: string;
  fileCount: number;
  entries: ManifestEntry[];
};

type PanelTab = "cases" | "files";

const showcaseBase = `${import.meta.env.BASE_URL}showcase/`;

function formatBytes(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ManifestRow({
  entry,
  depth,
  expanded,
  search,
  onToggle,
  onOpenFile,
}: {
  entry: ManifestEntry;
  depth: number;
  expanded: Set<string>;
  search: string;
  onToggle: (path: string) => void;
  onOpenFile: (entry: ManifestEntry) => void;
}) {
  const query = search.trim().toLowerCase();
  const children = entry.children ?? [];
  const visibleChildren = query
    ? children.filter((child) => {
        if (child.name.toLowerCase().includes(query)) return true;
        return (child.children ?? []).some((grand) => `${child.path}/${grand.name}`.toLowerCase().includes(query));
      })
    : children;
  if (query && entry.type === "folder" && !visibleChildren.length && !entry.path.toLowerCase().includes(query)) {
    return null;
  }
  const open = Boolean(query) || expanded.has(entry.path);
  return (
    <>
      <button
        type="button"
        className="ui-control block w-full px-3 py-1 text-left font-mono text-[10px]"
        style={{ paddingLeft: `${12 + depth * 12}px` }}
        onClick={() => (entry.type === "folder" ? onToggle(entry.path) : onOpenFile(entry))}
        title={showcaseBase + entry.path}
      >
        <span className="flex items-center gap-1.5">
          {entry.type === "folder" ? (
            <>
              <span className="text-dim">{open ? <CaretDown size={10} /> : <CaretRight size={10} />}</span>
              <Folder size={12} className="shrink-0 text-accent" />
              <span className="min-w-0 flex-1 truncate text-ink">{entry.name}</span>
            </>
          ) : (
            <>
              <span className="w-2.5 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-dim">{entry.name}</span>
              <span className="shrink-0 text-faint">{formatBytes(entry.bytes)}</span>
            </>
          )}
        </span>
      </button>
      {entry.type === "folder" && open
        ? visibleChildren.map((child) => (
            <ManifestRow
              key={child.path}
              entry={child}
              depth={depth + 1}
              expanded={expanded}
              search={search}
              onToggle={onToggle}
              onOpenFile={onOpenFile}
            />
          ))
        : null}
    </>
  );
}

export function ShowcasePanel({ onClose }: { onClose: () => void }) {
  const { i18n } = useTranslation();
  const { replaceWorkspace, selectFile, openPreview, runProject } = useIdeStore();
  const [index, setIndex] = useState<ShowcaseCaseIndex | null>(null);
  const [manifest, setManifest] = useState<ShowcaseManifest | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<PanelTab>("cases");
  const [search, setSearch] = useState("");
  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set());
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["case-sources", "landing-pages"]));
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [actionFailed, setActionFailed] = useState(false);
  const text = (key: string) => tCourse(key, i18n.language);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadShowcaseCaseIndex(),
      fetch(`${showcaseBase}manifest.json`).then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as ShowcaseManifest;
      }),
    ])
      .then(([caseIndex, fileManifest]) => {
        if (!active) return;
        setIndex(caseIndex);
        setManifest(fileManifest);
        setOpenCategories(new Set([...new Set(caseIndex.cases.map((item) => item.category))].slice(0, 2)));
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Failed to load showcase");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const grouped = useMemo(() => {
    const byCategory = new Map<string, ShowcaseCaseIndexEntry[]>();
    const query = search.trim().toLowerCase();
    for (const item of index?.cases ?? []) {
      if (query && !item.label.toLowerCase().includes(query) && !item.id.toLowerCase().includes(query)) continue;
      const list = byCategory.get(item.category) ?? [];
      list.push(item);
      byCategory.set(item.category, list);
    }
    return [...byCategory.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [index, search]);

  const openCase = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    setActionFailed(false);
    setNotice(text("showcaseLoadingCase"));
    try {
      const { files, folders, skippedAssets } = await loadShowcaseCaseWorkspace(id);
      if (!files.length) throw new Error("Empty case source");
      await replaceWorkspace({ files, folders });
      selectFile(files[0].id);
      openPreview();
      runProject();
      setNotice(
        tCourseValues("showcaseLoaded", { count: files.length }, i18n.language) +
          (skippedAssets ? ` · ${skippedAssets} assets` : ""),
      );
    } catch {
      setActionFailed(true);
      setNotice(text("showcaseCaseError"));
    } finally {
      setBusyId("");
    }
  };

  const toggleCategory = (category: string) => {
    setOpenCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const toggleFolder = (path: string) => {
    setExpandedFolders((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const openManifestFile = (entry: ManifestEntry) => {
    const match = entry.path.match(/^case-sources\/([^/]+)\.json$/);
    if (match && match[1] !== "index") {
      void openCase(match[1]);
      return;
    }
    window.open(`${showcaseBase}${entry.path}`, "_blank", "noopener,noreferrer");
  };

  return (
    <aside className="ui-surface fixed bottom-6 left-[52px] top-[54px] z-20 flex w-[min(440px,calc(100vw_-_52px))] flex-col overflow-hidden border-y-0 border-l-0 animate-[ui-slide-left_260ms_ease-out] max-[760px]:left-0 max-[760px]:top-[52px] max-[760px]:w-[min(440px,100vw)]">
      <header className="flex h-[43px] shrink-0 items-center justify-between border-b border-line px-3 font-mono text-[10px] tracking-[.1em] text-dim">
        <span className="flex items-center gap-2">
          <Folder size={13} />
          {text("showcaseTitle")}
        </span>
        <button
          className="ui-control px-1.5 py-0.5 text-base"
          onClick={onClose}
          aria-label={text("showcaseClose")}
          title={text("showcaseClose")}
        >
          <X size={13} />
        </button>
      </header>

      <div className="shrink-0 border-b border-line bg-canvas-deep px-3 py-2">
        <div className="flex items-center justify-between font-mono text-[9px] text-dim">
          <span>{text("showcaseDirectory")}</span>
          <span>{index ? tCourseValues("showcaseCases", { count: index.total }, i18n.language) : ""}</span>
        </div>
        <p className="mb-2 mt-1 text-[10px] leading-4 text-dim">{text("showcaseAssetsNote")}</p>
        <div className="flex gap-1">
          {(["cases", "files"] as PanelTab[]).map((mode) => (
            <button
              key={mode}
              className={`ui-control flex-1 justify-center px-2 py-1 font-mono text-[10px] ${
                tab === mode ? "border-accent/50 bg-accent/15 text-accent-bright" : "text-dim"
              }`}
              onClick={() => setTab(mode)}
              aria-pressed={tab === mode}
            >
              {text(mode === "cases" ? "showcaseTabCases" : "showcaseTabFiles")}
            </button>
          ))}
          <a
            className="ui-control justify-center px-2 py-1 font-mono text-[10px] text-accent-bright"
            href={`${showcaseBase}?p=%2Flab`}
            target="_blank"
            rel="noopener noreferrer"
            title={text("showcaseOpenSite")}
          >
            <ArrowSquareOut size={12} />
          </a>
        </div>
        <input
          className="ui-control mt-2 w-full px-2 py-1 font-mono text-[10px]"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={text("showcaseSearch")}
          aria-label={text("showcaseSearch")}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {notice ? (
          <p
            className={`m-0 border-b border-line px-3 py-1 font-mono text-[10px] ${actionFailed ? "text-danger" : "text-accent-bright"}`}
          >
            {notice}
          </p>
        ) : null}
        {error ? (
          <div className="p-4">
            <p className="m-0 text-[10px] text-danger" role="alert">
              {text("showcaseError")}: {error}
            </p>
            <button
              className="ui-control mt-3 px-2 py-1 font-mono text-[10px] text-accent-bright"
              onClick={() => window.location.reload()}
            >
              {text("showcaseRetry")}
            </button>
          </div>
        ) : !index && !manifest ? (
          <p className="m-0 px-3 py-4 font-mono text-[10px] text-dim">{text("showcaseLoading")}</p>
        ) : tab === "cases" ? (
          grouped.length ? (
            grouped.map(([category, cases]) => {
              const open = Boolean(search.trim()) || openCategories.has(category);
              return (
                <section key={category} className="border-b border-line">
                  <button
                    className="ui-control flex w-full items-center justify-between px-3 py-2 font-mono text-[9px] tracking-[.08em] text-dim"
                    onClick={() => toggleCategory(category)}
                  >
                    <span>
                      {open ? "▾" : "▸"} {category}
                    </span>
                    <span>{cases.length}</span>
                  </button>
                  {open
                    ? cases.map((item) => (
                        <div key={item.id} className="border-t border-line/60 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">
                              {item.label}
                            </span>
                            <span className="shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[9px] text-accent-bright">
                              {item.previewKind === "html" ? "HTML" : "TSX"}
                            </span>
                          </div>
                          <p className="mb-1.5 mt-1 font-mono text-[9px] text-dim">
                            {item.id} · {item.fileCount} 文件 · {formatBytes(item.bytes)}
                          </p>
                          <button
                            className="ui-control px-2 py-1 font-mono text-[10px] text-ink disabled:opacity-45"
                            disabled={Boolean(busyId)}
                            onClick={() => void openCase(item.id)}
                          >
                            {text("showcaseLoadCase")}
                          </button>
                        </div>
                      ))
                    : null}
                </section>
              );
            })
          ) : (
            <p className="m-0 px-3 py-4 font-mono text-[10px] text-dim">{text("showcaseSearch")}</p>
          )
        ) : (
          <div className="py-1">
            {(manifest?.entries ?? []).map((entry) => (
              <ManifestRow
                key={entry.path}
                entry={entry}
                depth={0}
                expanded={expandedFolders}
                search={search}
                onToggle={toggleFolder}
                onOpenFile={openManifestFile}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
