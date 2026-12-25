import { useState } from "react";
import {
  ArrowLeftRight,
  Camera,
  Captions,
  Crop,
  FastForward,
  FileSearch,
  Film,
  Layers,
  Minimize2,
  Music,
  Scissors,
  Search,
  Sliders,
  Sparkles,
  Terminal,
  X
} from "lucide-react";
import type { ToolId } from "../../shared/types";
import { TOOL_CATEGORIES, TOOLS_CATALOG } from "../lib/toolsCatalog";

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
  onSelectTool: (id: ToolId) => void;
}

export function ToolSidebar({ activeTool, onSelectTool }: ToolSidebarProps) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const filtered = normalized
    ? TOOLS_CATALOG.filter(
        (t) =>
          t.title.toLowerCase().includes(normalized) ||
          t.shortTitle.toLowerCase().includes(normalized) ||
          t.tagline.toLowerCase().includes(normalized) ||
          t.description.toLowerCase().includes(normalized)
      )
    : TOOLS_CATALOG;

  return (
    <>
      {/* Mobile / Tablet horizontal quick picker */}
      <div className="mb-4 lg:hidden">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {TOOLS_CATALOG.map((tool) => {
            const active = tool.id === activeTool;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
                }`}
              >
                {getToolIcon(tool.id, "h-3.5 w-3.5")}
                <span>{tool.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Studio Sidebar */}
      <aside className="hidden w-[272px] shrink-0 lg:block">
        <div className="sticky top-[78px] flex max-h-[calc(100vh-96px)] flex-col rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/60">
          {/* Quick tool search */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="도구 검색 (예: 움짤, mp3, 압축)"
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
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => onSelectTool(tool.id)}
                          className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                            active
                              ? "bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-emerald-700 ring-1 ring-emerald-500/35 dark:text-emerald-300"
                              : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                          }`}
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
