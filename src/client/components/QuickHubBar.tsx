import { useMemo, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Flame,
  RotateCcw,
  Sparkles,
  Star,
  Trash2
} from "lucide-react";
import type {
  MediaFileItem,
  QuickRecipe,
  SavedPreset,
  ToolId,
  ToolUsageMap
} from "../../shared/types";
import { isRawPcmExtension } from "../lib/formatters";
import { getToolById } from "../lib/toolsCatalog";
import { QUICK_RECIPES, getFrequentTools } from "../lib/userPrefs";
import { getToolIcon } from "./ToolSidebar";

interface QuickHubBarProps {
  primaryFile: MediaFileItem | null;
  activeTool: ToolId;
  pinnedTools: ToolId[];
  toolUsage: ToolUsageMap;
  savedPresets: SavedPreset[];
  onApplyRecipe: (recipe: QuickRecipe) => void;
  onSelectTool: (id: ToolId) => void;
  onTogglePin: (id: ToolId) => void;
  onApplyPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onClearUsage: () => void;
}

const ACCENT_STYLES: Record<QuickRecipe["accent"], string> = {
  emerald: "border-emerald-500/30 bg-emerald-500/[0.07] hover:border-emerald-500/60",
  cyan: "border-cyan-500/30 bg-cyan-500/[0.07] hover:border-cyan-500/60",
  amber: "border-amber-500/30 bg-amber-500/[0.07] hover:border-amber-500/60",
  violet: "border-violet-500/30 bg-violet-500/[0.07] hover:border-violet-500/60",
  rose: "border-rose-500/30 bg-rose-500/[0.07] hover:border-rose-500/60"
};

const ICON_BADGE_STYLES: Record<QuickRecipe["accent"], string> = {
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  cyan: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-400"
};

export function QuickHubBar({
  primaryFile,
  activeTool,
  pinnedTools,
  toolUsage,
  savedPresets,
  onApplyRecipe,
  onSelectTool,
  onTogglePin,
  onApplyPreset,
  onDeletePreset,
  onClearUsage
}: QuickHubBarProps) {
  const [expanded, setExpanded] = useState(true);
  const [tab, setTab] = useState<"recipes" | "frequent" | "presets">("recipes");

  const frequentList = useMemo(() => getFrequentTools(toolUsage, 6), [toolUsage]);

  // Prioritize recipes matching the currently uploaded file
  const orderedRecipes = useMemo(() => {
    if (!primaryFile) return QUICK_RECIPES;
    const isPcm = isRawPcmExtension(primaryFile.ext);
    return [...QUICK_RECIPES].sort((a, b) => {
      const score = (r: QuickRecipe) => {
        if (isPcm && r.id === "raw-pcm-wav") return 100;
        if (primaryFile.kind === "video" && primaryFile.size > 8 * 1024 * 1024 && r.id === "kakao-8mb") {
          return 90;
        }
        if (r.recommendedFor?.includes(primaryFile.kind)) return 50;
        return 0;
      };
      return score(b) - score(a);
    });
  }, [primaryFile]);

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white/90 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/60">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setTab("recipes");
              setExpanded(true);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              tab === "recipes" && expanded
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            추천 빠른 작업
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("frequent");
              setExpanded(true);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              tab === "frequent" && expanded
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            자주 쓰는 기능
            {(pinnedTools.length > 0 || frequentList.length > 0) && (
              <span className="rounded-full bg-slate-200/80 px-1.5 py-0.2 text-[10px] dark:bg-slate-800">
                {pinnedTools.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("presets");
              setExpanded(true);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              tab === "presets" && expanded
                ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 text-cyan-500" />
            내 프리셋
            {savedPresets.length > 0 && (
              <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.2 text-[10px] text-cyan-700 dark:text-cyan-300">
                {savedPresets.length}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <span>{expanded ? "접기" : "펼치기"}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Expandable Body */}
      {expanded && (
        <div className="border-t border-slate-200/80 p-3.5 dark:border-slate-800/80">
          {tab === "recipes" && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {orderedRecipes.map((recipe) => {
                const isContextMatch = Boolean(
                  primaryFile &&
                    ((isRawPcmExtension(primaryFile.ext) && recipe.id === "raw-pcm-wav") ||
                      (primaryFile.kind === "video" &&
                        primaryFile.size > 8 * 1024 * 1024 &&
                        recipe.id === "kakao-8mb"))
                );
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => onApplyRecipe(recipe)}
                    className={`group flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition active:scale-[0.99] ${ACCENT_STYLES[recipe.accent]}`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ICON_BADGE_STYLES[recipe.accent]}`}
                    >
                      {getToolIcon(recipe.toolId, "h-4 w-4")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {recipe.title}
                        </span>
                        {isContextMatch && (
                          <span className="shrink-0 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            추천
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {recipe.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "frequent" && (
            <div className="space-y-3">
              {/* Pinned Favorites */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    고정 즐겨찾기 (사이드바·도구 상단 ★ 버튼으로 자유롭게 관리)
                  </span>
                </div>
                {pinnedTools.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {pinnedTools.map((id) => {
                      const t = getToolById(id);
                      const isActive = activeTool === id;
                      return (
                        <div
                          key={id}
                          className={`inline-flex items-center overflow-hidden rounded-xl border text-xs transition ${
                            isActive
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectTool(id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold hover:text-emerald-600 dark:hover:text-emerald-300"
                          >
                            {getToolIcon(id, "h-3.5 w-3.5")}
                            <span>{t.shortTitle}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onTogglePin(id)}
                            title="즐겨찾기 해제"
                            className="border-l border-slate-200/80 px-2 py-1.5 text-amber-400 hover:bg-rose-500/10 hover:text-rose-500 dark:border-slate-800"
                          >
                            <Star className="h-3 w-3 fill-current" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    고정된 즐겨찾기가 없습니다. 도구 옆 별표(★)를 눌러 자주 쓰는 도구를 고정해 보세요.
                  </p>
                )}
              </div>

              {/* Auto-tracked Frequent Tools */}
              <div className="border-t border-slate-200/70 pt-3 dark:border-slate-800/70">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3 w-3 text-orange-500" />
                    최근 자주 실행한 도구 (자동 집계)
                  </span>
                  {frequentList.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearUsage}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      사용 기록 초기화
                    </button>
                  )}
                </div>
                {frequentList.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {frequentList.map(({ id, count }) => {
                      const t = getToolById(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onSelectTool(id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/60 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:text-emerald-300"
                        >
                          {getToolIcon(id, "h-3.5 w-3.5 text-emerald-500")}
                          <span>{t.shortTitle}</span>
                          <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            {count}회
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    작업을 실행하면 내가 가장 자주 쓰는 도구가 이곳에 자동으로 집계됩니다.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "presets" && (
            <div>
              {savedPresets.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {savedPresets.map((preset) => {
                    const t = getToolById(preset.toolId);
                    return (
                      <div
                        key={preset.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => onApplyPreset(preset)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                            {getToolIcon(preset.toolId, "h-3.5 w-3.5")}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {preset.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              {t.shortTitle} 프리셋 · 클릭해 적용
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(preset.id)}
                          title="프리셋 삭제"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  아직 저장된 내 프리셋이 없습니다. 원하는 도구 옵션을 맞춘 뒤 도구 상단의{" "}
                  <strong className="text-cyan-600 dark:text-cyan-300">프리셋 저장</strong> 버튼을 눌러 나만의 원클릭 설정을 보관해 보세요.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
