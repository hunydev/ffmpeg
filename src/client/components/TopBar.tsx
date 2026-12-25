import {
  Cpu,
  Github,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Zap
} from "lucide-react";
import type { EngineMode, EngineState } from "../../shared/types";

interface TopBarProps {
  engine: EngineState;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onPreloadEngine: () => void;
  onChangeEngineMode: (mode: EngineMode) => void;
  onResetEngine: () => void;
  onOpenCommandPalette: () => void;
}

export function TopBar({
  engine,
  theme,
  onToggleTheme,
  onPreloadEngine,
  onChangeEngineMode,
  onResetEngine,
  onOpenCommandPalette
}: TopBarProps) {
  const statusColor =
    engine.status === "ready"
      ? "bg-emerald-500"
      : engine.status === "running"
        ? "bg-cyan-400 animate-pulse"
        : engine.status === "loading"
          ? "bg-amber-400 animate-pulse"
          : engine.status === "error"
            ? "bg-rose-500"
            : "bg-slate-400";

  const statusText =
    engine.status === "ready"
      ? engine.mode === "mt"
        ? "엔진 준비 · MT(실험)"
        : "엔진 준비 · 표준"
      : engine.status === "running"
        ? "미디어 처리 중..."
        : engine.status === "loading"
          ? `엔진 로딩 ${Math.round(engine.loadProgress * 100)}%`
          : engine.status === "error"
            ? "엔진 오류"
            : "WASM 엔진 대기";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#070b14]/85">
      <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-lg shadow-emerald-500/20">
            <img src="/favicon.svg" alt="ffmpeg.huny.dev" className="h-9 w-9 rounded-lg" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                ffmpeg<span className="text-emerald-500">.huny.dev</span>
              </h1>
              <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 sm:inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                100% 로컬 처리 · 업로드 없음
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 md:block">
              설치 없이 브라우저에서 바로 쓰는 올인원 FFmpeg.wasm 영상·오디오 스튜디오
            </p>
          </div>
        </div>

        {/* Engine Status & Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Quick Command Palette Trigger */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="원하는 작업 빠르게 찾기 (Ctrl+K)"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 transition hover:border-emerald-500/50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-white sm:px-3"
          >
            <Search className="h-3.5 w-3.5 text-emerald-500" />
            <span className="hidden md:inline">작업 검색...</span>
            <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 xl:inline">
              Ctrl K
            </kbd>
          </button>

          {/* Compact Mobile Engine Status Pill */}
          <button
            type="button"
            onClick={() => {
              if (engine.status === "idle") {
                onPreloadEngine();
              } else if (engine.status === "ready" && engine.crossOriginIsolated) {
                onChangeEngineMode(engine.mode === "mt" ? "st" : "mt");
              } else if (engine.status === "error") {
                onResetEngine();
              }
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-100/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 lg:hidden"
            title="FFmpeg WASM 엔진 상태"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusColor}`} />
            <span>
              {engine.status === "loading"
                ? `${Math.round(engine.loadProgress * 100)}%`
                : engine.status === "running"
                  ? "처리중"
                  : engine.status === "ready"
                    ? engine.mode === "mt"
                      ? "MT"
                      : "ST"
                    : "WASM"}
            </span>
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/80 lg:flex">
            <span className={`h-2 w-2 rounded-full ${statusColor}`} />
            <span className="font-medium text-slate-700 dark:text-slate-200">{statusText}</span>

            {engine.status === "idle" && (
              <button
                type="button"
                onClick={onPreloadEngine}
                className="ml-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
              >
                미리 로드
              </button>
            )}

            {engine.status === "loading" && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
            )}

            <div className="mx-1 h-3.5 w-px bg-slate-300 dark:bg-slate-700" />

            <button
              type="button"
              onClick={() => onChangeEngineMode(engine.mode === "mt" ? "st" : "mt")}
              disabled={engine.status === "running" || engine.status === "loading" || (!engine.crossOriginIsolated && engine.mode === "st")}
              title={
                engine.crossOriginIsolated
                  ? "표준 안정 모드(ST, 권장)와 멀티스레드 실험 모드(MT)를 전환합니다"
                  : "현재 브라우저 환경은 표준(ST) 모드만 지원합니다"
              }
              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200/70 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {engine.mode === "mt" ? (
                <>
                  <Zap className="h-3 w-3 text-emerald-500" />
                  <span>MT</span>
                </>
              ) : (
                <>
                  <Cpu className="h-3 w-3 text-cyan-500" />
                  <span>ST</span>
                </>
              )}
            </button>

            {(engine.status === "ready" || engine.status === "error") && (
              <button
                type="button"
                onClick={onResetEngine}
                title="FFmpeg WASM 메모리 초기화"
                className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <a
            href="https://github.com/hunydev/ffmpeg"
            target="_blank"
            rel="noreferrer"
            title="GitHub Repository (hunydev/ffmpeg)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Engine Loading Progress Strip */}
      {engine.status === "loading" && (
        <div className="border-t border-slate-200/70 bg-slate-50/90 px-4 py-1.5 dark:border-slate-800/70 dark:bg-slate-900/90">
          <div className="mx-auto flex max-w-[1520px] items-center gap-3 text-xs">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-500" />
            <span className="truncate text-slate-600 dark:text-slate-300">{engine.loadMessage}</span>
            <div className="ml-auto h-1.5 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:w-56">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-200"
                style={{ width: `${Math.max(5, Math.round(engine.loadProgress * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
