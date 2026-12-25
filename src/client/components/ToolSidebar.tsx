import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Camera,
  Captions,
  Crop,
  FastForward,
  FileSearch,
  Film,
  Flame,
  LayoutGrid,
  Layers,
  Minimize2,
  Music,
  RotateCcw,
  Scissors,
  Search,
  Settings2,
  Sliders,
  Sparkles,
  Star,
  Terminal,
  X
} from "lucide-react";
import type { ToolId, ToolUsageMap } from "../../shared/types";
import { TOOL_CATEGORIES, TOOLS_CATALOG, getToolById } from "../lib/toolsCatalog";
import { getFrequentTools } from "../lib/userPrefs";

export function getToolIcon(id: ToolId, className = "h-4 w-4") {
  switch (id) {
    case "convert":
      return <ArrowLeftRight className={className} />;
    case "compress":
      return <Minimize2 className={className} />;
    case "gif":
      return <Film className={className} />;
    case "trim":
      return <Scissors className={className} />;
    case "transform":
      return <Crop className={className} />;
    case "speed":
      return <FastForward className={className} />;
    case "filters":
      return <Sparkles className={className} />;
    case "merge":
      return <Layers className={className} />;
    case "subtitles":
      return <Captions className={className} />;
    case "audio-extract":
      return <Music className={className} />;
    case "audio-studio":
      return <Sliders className={className} />;
    case "frames":
      return <Camera className={className} />;
    case "inspect":
      return <FileSearch className={className} />;
    case "cli":
      return <Terminal className={className} />;
  }
}

interface ToolSidebarProps {
  activeTool: ToolId;
  pinnedTools: ToolId[];
  toolUsage: ToolUsageMap;
  onSelectTool: (id: ToolId) => void;
  onTogglePin: (id: ToolId) => void;
  onMovePin: (id: ToolId, dir: -1 | 1) => void;
  onResetPins: () => void;
}

export function ToolSidebar({
  activeTool,
  pinnedTools,
  toolUsage,
  onSelectTool,
  onTogglePin,
  onMovePin,
  onResetPins
}: ToolSidebarProps) {
  const [query, setQuery] = useState("");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [managingPins, setManagingPins] = useState(false);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const normalized = query.trim().toLowerCase();

  const frequentTop = useMemo(() => getFrequentTools(toolUsage, 4), [toolUsage]);

  // Mobile quick bar puts pinned tools first, then remaining tools
  const mobileOrderedTools = useMemo(() => {
    const pinnedSet = new Set(pinnedTools);
    const pinnedDefs = pinnedTools.map((id) => getToolById(id));
    const rest = TOOLS_CATALOG.filter((t) => !pinnedSet.has(t.id));
    return [...pinnedDefs, ...rest];
  }, [pinnedTools]);

  useEffect(() => {
    const el = chipRefs.current[activeTool];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeTool]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileDrawerOpen]);

  const filtered = normalized
    ? TOOLS_CATALOG.filter(
        (t) =>
          t.title.toLowerCase().includes(normalized) ||
          t.shortTitle.toLowerCase().includes(normalized) ||
          t.tagline.toLowerCase().includes(normalized) ||
          t.description.toLowerCase().includes(normalized)
      )
    : TOOLS_CATALOG;

  const handlePick = (id: ToolId) => {
    onSelectTool(id);
    setMobileDrawerOpen(false);
    setQuery("");
  };

  return (
    <>
      {/* Mobile / Tablet Quick Bar + All-Tools Drawer Trigger */}
      <div className="lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 transition active:scale-95 dark:text-emerald-300"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>전체 ({TOOLS_CATALOG.length})</span>
          </button>

          <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto py-0.5">
            {mobileOrderedTools.map((tool) => {
              const active = tool.id === activeTool;
              const isPinned = pinnedTools.includes(tool.id);
              return (
                <button
                  key={tool.id}
                  ref={(node) => {
                    chipRefs.current[tool.id] = node;
                  }}
                  type="button"
                  onClick={() => handlePick(tool.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? "border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"
                  }`}
                >
                  {isPinned && !active && (
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  )}
                  {getToolIcon(tool.id, "h-3.5 w-3.5")}
                  <span>{tool.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Categorized Bottom Sheet Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full flex-col rounded-t-3xl border-t border-slate-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  FFmpeg 스튜디오 전체 도구
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  별표(★)를 눌러 자주 쓰는 도구를 상단에 고정할 수 있습니다
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="도구 검색 (예: pcm, 움짤, 압축, 자막)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-4 overflow-y-auto pr-1">
              {!normalized && pinnedTools.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-500">
                      <Star className="h-3 w-3 fill-amber-400" /> 즐겨찾기 고정
                    </span>
                    <button
                      type="button"
                      onClick={onResetPins}
                      className="text-[10px] font-semibold text-slate-400 hover:text-emerald-500"
                    >
                      기본 추천 복원
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pinnedTools.map((id) => {
                      const t = getToolById(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handlePick(id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-200"
                        >
                          {getToolIcon(id, "h-3.5 w-3.5")}
                          <span>{t.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {TOOL_CATEGORIES.map((cat) => {
                const items = filtered.filter((t) => t.category === cat.id);
                if (items.length === 0) return null;
                return (
                  <div key={cat.id}>
                    <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {cat.label}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {items.map((tool) => {
                        const active = tool.id === activeTool;
                        const isPinned = pinnedTools.includes(tool.id);
                        return (
                          <div
                            key={tool.id}
                            className={`relative flex items-start gap-2 rounded-2xl border p-2.5 text-left transition ${
                              active
                                ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-slate-200 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handlePick(tool.id)}
                              className="flex min-w-0 flex-1 items-start gap-2 text-left"
                            >
                              <span
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                                  active
                                    ? "bg-emerald-500 text-white"
                                    : "bg-white text-slate-500 shadow-xs dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {getToolIcon(tool.id, "h-3.5 w-3.5")}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold">{tool.shortTitle}</div>
                                <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                                  {tool.tagline}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePin(tool.id)}
                              title={isPinned ? "즐겨찾기 해제" : "즐겨찾기 고정"}
                              className={`shrink-0 rounded-lg p-1 ${
                                isPinned
                                  ? "text-amber-400"
                                  : "text-slate-300 hover:text-amber-400 dark:text-slate-600"
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-current" : ""}`} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Studio Sidebar */}
      <aside className="hidden w-[280px] shrink-0 lg:block">
        <div className="sticky top-[78px] flex max-h-[calc(100vh-96px)] flex-col rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/60">
          {/* Quick tool search */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="도구 검색 (예: 움짤, pcm, 압축)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-7 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500/60 focus:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:bg-slate-950"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-4 overflow-y-auto pr-1">
            {/* Pinned Favorites + Frequent Management Section */}
            {!normalized && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-2 dark:bg-amber-500/[0.05]">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    즐겨찾기 · 자주 쓰는 기능
                  </span>
                  <div className="flex items-center gap-1">
                    {managingPins && (
                      <button
                        type="button"
                        onClick={onResetPins}
                        title="기본 추천 즐겨찾기 복원"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-emerald-600 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setManagingPins((v) => !v)}
                      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                        managingPins
                          ? "bg-amber-500 text-white"
                          : "text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Settings2 className="h-2.5 w-2.5" />
                      {managingPins ? "완료" : "관리"}
                    </button>
                  </div>
                </div>

                {pinnedTools.length > 0 ? (
                  <div className="space-y-0.5">
                    {pinnedTools.map((id, idx) => {
                      const tool = getToolById(id);
                      const active = id === activeTool;
                      const count = toolUsage[id]?.count || 0;
                      return (
                        <div
                          key={id}
                          className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition ${
                            active
                              ? "bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300"
                              : "text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/70"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handlePick(id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {getToolIcon(id, "h-3.5 w-3.5 shrink-0 text-emerald-500")}
                            <span className="truncate font-semibold">{tool.shortTitle}</span>
                            {count > 0 && !managingPins && (
                              <span className="ml-auto rounded bg-slate-200/80 px-1 py-0.2 font-mono-code text-[9px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {count}
                              </span>
                            )}
                          </button>

                          {managingPins && (
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMovePin(id, -1)}
                                className="rounded p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25 dark:hover:text-white"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === pinnedTools.length - 1}
                                onClick={() => onMovePin(id, 1)}
                                className="rounded p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25 dark:hover:text-white"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onTogglePin(id)}
                                title="고정 해제"
                                className="rounded p-0.5 text-amber-400 hover:text-rose-500"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-1 py-1 text-[11px] text-slate-400">
                    아래 도구에 마우스를 올려 ★ 고정해 보세요
                  </p>
                )}

                {/* Auto-frequent strip (for unpinned tools that user used often) */}
                {frequentTop.some((f) => !pinnedTools.includes(f.id)) && (
                  <div className="mt-2 border-t border-amber-500/20 pt-1.5">
                    <div className="mb-1 flex items-center gap-1 px-1 text-[10px] font-semibold text-slate-400">
                      <Flame className="h-2.5 w-2.5 text-orange-400" />
                      최근 자주 사용
                    </div>
                    <div className="flex flex-wrap gap-1 px-1">
                      {frequentTop
                        .filter((f) => !pinnedTools.includes(f.id))
                        .slice(0, 3)
                        .map(({ id, count }) => {
                          const t = getToolById(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handlePick(id)}
                              className="inline-flex items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-emerald-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-300"
                            >
                              <span>{t.shortTitle}</span>
                              <span className="font-mono-code text-[9px] opacity-65">{count}</span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Category Tool List */}
            {TOOL_CATEGORIES.map((cat) => {
              const items = filtered.filter((t) => t.category === cat.id);
              if (items.length === 0) return null;

              return (
                <div key={cat.id}>
                  <div className="mb-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {cat.label}
                  </div>
                  <div className="space-y-1">
                    {items.map((tool) => {
                      const active = tool.id === activeTool;
                      const isPinned = pinnedTools.includes(tool.id);
                      return (
                        <div
                          key={tool.id}
                          className={`group flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition ${
                            active
                              ? "bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-emerald-700 ring-1 ring-emerald-500/35 dark:text-emerald-300"
                              : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handlePick(tool.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                                active
                                  ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                                  : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-800 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700 dark:group-hover:text-white"
                              }`}
                            >
                              {getToolIcon(tool.id, "h-3.5 w-3.5")}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-[13px] font-semibold">
                                  {tool.shortTitle}
                                </span>
                                {tool.badge && (
                                  <span
                                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                      active
                                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-200"
                                        : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                                    }`}
                                  >
                                    {tool.badge}
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {tool.tagline}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onTogglePin(tool.id)}
                            title={isPinned ? "즐겨찾기 해제" : "즐겨찾기에 고정"}
                            className={`shrink-0 rounded-lg p-1 transition ${
                              isPinned
                                ? "text-amber-400 opacity-100"
                                : "text-slate-400 opacity-0 group-hover:opacity-100 hover:text-amber-400"
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-current" : ""}`} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700">
                검색어와 일치하는 도구가 없습니다.
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
