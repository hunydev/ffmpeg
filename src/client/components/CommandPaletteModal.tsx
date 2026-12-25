import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, CornerDownLeft, Search, Sparkles, Star, X } from "lucide-react";
import type { QuickRecipe, SavedPreset, ToolId } from "../../shared/types";
import { TOOLS_CATALOG, getToolById } from "../lib/toolsCatalog";
import { QUICK_RECIPES } from "../lib/userPrefs";
import { getToolIcon } from "./ToolSidebar";

interface CommandPaletteModalProps {
  open: boolean;
  pinnedTools: ToolId[];
  savedPresets: SavedPreset[];
  onClose: () => void;
  onSelectTool: (id: ToolId) => void;
  onApplyRecipe: (recipe: QuickRecipe) => void;
  onApplyPreset: (preset: SavedPreset) => void;
}

type PaletteEntry =
  | { kind: "recipe"; id: string; title: string; subtitle: string; toolId: ToolId; recipe: QuickRecipe }
  | { kind: "preset"; id: string; title: string; subtitle: string; toolId: ToolId; preset: SavedPreset }
  | { kind: "tool"; id: string; title: string; subtitle: string; toolId: ToolId; pinned: boolean };

export function CommandPaletteModal({
  open,
  pinnedTools,
  savedPresets,
  onClose,
  onSelectTool,
  onApplyRecipe,
  onApplyPreset
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    // 1. Saved Presets
    for (const p of savedPresets) {
      const t = getToolById(p.toolId);
      if (
        !q ||
        p.name.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.shortTitle.toLowerCase().includes(q)
      ) {
        list.push({
          kind: "preset",
          id: `preset_${p.id}`,
          title: p.name,
          subtitle: `내 저장 프리셋 · ${t.shortTitle}`,
          toolId: p.toolId,
          preset: p
        });
      }
    }

    // 2. Quick Recipes
    for (const r of QUICK_RECIPES) {
      if (
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        list.push({
          kind: "recipe",
          id: `recipe_${r.id}`,
          title: r.title,
          subtitle: r.subtitle,
          toolId: r.toolId,
          recipe: r
        });
      }
    }

    // 3. All 14 Tools (pinned first)
    const sortedTools = [...TOOLS_CATALOG].sort((a, b) => {
      const aPin = pinnedTools.includes(a.id) ? 1 : 0;
      const bPin = pinnedTools.includes(b.id) ? 1 : 0;
      return bPin - aPin;
    });

    for (const t of sortedTools) {
      if (
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.shortTitle.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      ) {
        list.push({
          kind: "tool",
          id: `tool_${t.id}`,
          title: t.title,
          subtitle: t.tagline,
          toolId: t.id,
          pinned: pinnedTools.includes(t.id)
        });
      }
    }

    return list;
  }, [query, savedPresets, pinnedTools]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const handleChoose = (entry: PaletteEntry) => {
    if (entry.kind === "recipe") onApplyRecipe(entry.recipe);
    else if (entry.kind === "preset") onApplyPreset(entry.preset);
    else onSelectTool(entry.toolId);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(entries.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && entries[selectedIdx]) {
      e.preventDefault();
      handleChoose(entries[selectedIdx]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 px-3 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#0b1120]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-emerald-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="하고 싶은 작업을 입력하세요 (예: 카톡 압축, 쇼츠, pcm, 소리 제거, 움짤)"
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              검색어와 일치하는 작업이나 도구가 없습니다.
            </div>
          ) : (
            <div className="space-y-1">
              {entries.map((entry, idx) => {
                const active = idx === selectedIdx;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => handleChoose(entry)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active
                        ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        entry.kind === "recipe"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : entry.kind === "preset"
                            ? "bg-cyan-500/15 text-cyan-500"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {getToolIcon(entry.toolId, "h-4 w-4")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold">{entry.title}</span>
                        {entry.kind === "recipe" && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Sparkles className="h-2.5 w-2.5" /> 추천 레시피
                          </span>
                        )}
                        {entry.kind === "preset" && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                            <Bookmark className="h-2.5 w-2.5" /> 내 프리셋
                          </span>
                        )}
                        {entry.kind === "tool" && entry.pinned && (
                          <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.subtitle}
                      </p>
                    </div>
                    {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800 dark:bg-slate-950/60">
          <span>↑↓ 이동 · Enter 실행 · Esc 닫기</span>
          <span>Ctrl+K 언제든 열기</span>
        </div>
      </div>
    </div>
  );
}
