import { useState } from "react";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Loader2,
  Square,
  Terminal,
  Trash2,
  Wand2
} from "lucide-react";
import type { OutputArtifact } from "../../shared/types";
import { formatBytes } from "../lib/formatters";
import { downloadArtifactsAsZip } from "../lib/jobRunner";

interface ResultPanelProps {
  running: boolean;
  progress: number;
  statusLabel: string;
  logs: string[];
  error: string | null;
  artifacts: OutputArtifact[];
  history: OutputArtifact[];
  onCancel: () => void;
  onContinueWithArtifact: (artifact: OutputArtifact) => void;
  onOpenCommandInCli: (command: string, outputName: string) => void;
  onClearHistory: () => void;
}

export function ResultPanel({
  running,
  progress,
  statusLabel,
  logs,
  error,
  artifacts,
  history,
  onCancel,
  onContinueWithArtifact,
  onOpenCommandInCli,
  onClearHistory
}: ResultPanelProps) {
  const [showLogs, setShowLogs] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const pastHistory = history.filter((h) => !artifacts.some((a) => a.id === h.id));

  if (!running && !error && artifacts.length === 0 && pastHistory.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      {/* Running Progress Card */}
      {running && (
        <div className="rounded-2xl border border-emerald-500/40 bg-white/95 p-5 shadow-lg shadow-emerald-500/5 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {statusLabel || "브라우저에서 FFmpeg.wasm 처리 중..."}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  파일은 서버에 전송되지 않고 내 기기 CPU에서 직접 인코딩됩니다
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-code text-base font-bold text-emerald-600 dark:text-emerald-400">
                {Math.round(progress * 100)}%
              </span>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
              >
                <Square className="h-3 w-3 fill-current" />
                중단
              </button>
            </div>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-200"
              style={{ width: `${Math.max(4, Math.round(progress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Friendly Error Card */}
      {error && !running && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-200">
          <div className="font-bold">작업을 완료할 수 없었습니다</div>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{error}</p>
        </div>
      )}

      {/* Completed Results */}
      {artifacts.length > 0 && !running && (
        <div className="rounded-2xl border border-emerald-500/35 bg-white/95 p-5 shadow-lg shadow-emerald-500/5 dark:bg-slate-900/75">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                작업 완료 ({artifacts.length}개 결과물)
              </h3>
            </div>
            {artifacts.length > 1 && (
              <button
                type="button"
                onClick={() => downloadArtifactsAsZip(artifacts)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-400"
              >
                <Archive className="h-3.5 w-3.5" />
                전체 ZIP 일괄 다운로드
              </button>
            )}
          </div>

          <div className="space-y-4">
            {artifacts.map((art) => {
              const deltaPct =
                art.originalSize && art.originalSize > 0
                  ? Math.round(((art.size - art.originalSize) / art.originalSize) * 100)
                  : null;

              return (
                <div
                  key={art.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  {/* Result Media Preview */}
                  {art.kind === "video" && (
                    <div className="bg-black">
                      <video
                        src={art.url}
                        controls
                        playsInline
                        className="mx-auto max-h-[260px] w-full object-contain sm:max-h-[320px]"
                      />
                    </div>
                  )}
                  {art.kind === "image" && (
                    <div className="flex justify-center bg-slate-950 p-3">
                      <img
                        src={art.url}
                        alt={art.name}
                        className="max-h-[300px] rounded-lg object-contain"
                      />
                    </div>
                  )}
                  {art.kind === "audio" && !art.name.toLowerCase().endsWith(".pcm") && (
                    <div className="bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 p-4">
                      <audio src={art.url} controls className="mx-auto w-full max-w-lg" />
                    </div>
                  )}
                  {art.kind === "audio" && art.name.toLowerCase().endsWith(".pcm") && (
                    <div className="bg-slate-900 px-4 py-3 text-center text-xs text-cyan-300">
                      헤더 없는 Raw PCM 출력 파일입니다. 바로 다운로드하거나 &lsquo;이어서 편집&rsquo;을 눌러 WAV/MP3로 변환·미리듣기할 수 있습니다.
                    </div>
                  )}

                  {/* Metadata & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <div className="truncate font-mono-code text-xs font-bold text-slate-900 dark:text-white">
                        {art.name}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {art.originalSize ? (
                          <span className="inline-flex items-center gap-1">
                            {formatBytes(art.originalSize)}
                            <ArrowRight className="h-3 w-3" />
                            <strong className="text-slate-800 dark:text-slate-200">
                              {formatBytes(art.size)}
                            </strong>
                          </span>
                        ) : (
                          <span>{formatBytes(art.size)}</span>
                        )}

                        {deltaPct !== null && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono-code font-bold ${
                              deltaPct <= 0
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {deltaPct <= 0 ? `${deltaPct}% 절감` : `+${deltaPct}%`}
                          </span>
                        )}

                        <span>처리 시간 {(art.elapsedMs / 1000).toFixed(2)}초</span>
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                      {art.kind !== "other" && art.kind !== "subtitle" && (
                        <button
                          type="button"
                          onClick={() => onContinueWithArtifact(art)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/60 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-emerald-300"
                        >
                          <Wand2 className="h-3.5 w-3.5 text-emerald-500" />
                          이어서 편집
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenCommandInCli(art.command, art.name)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title="실행된 FFmpeg 명령어를 전문가 CLI 모드에서 편집"
                      >
                        <Terminal className="h-3.5 w-3.5" />
                        CLI
                      </button>

                      <a
                        href={art.url}
                        download={art.name}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition hover:brightness-110 sm:flex-none"
                      >
                        <Download className="h-3.5 w-3.5" />
                        다운로드
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsible FFmpeg Engine Log Console */}
      {logs.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={() => setShowLogs((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5" />
              FFmpeg 실행 로그 보기 ({logs.length}줄)
            </span>
            {showLogs ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showLogs && (
            <pre className="max-h-56 overflow-auto border-t border-slate-200 bg-slate-950 p-3 font-mono-code text-[11px] leading-relaxed text-slate-300 dark:border-slate-800">
              {logs.join("\n")}
            </pre>
          )}
        </div>
      )}

      {/* Session Job History */}
      {pastHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between px-3.5 py-2">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              <History className="h-3.5 w-3.5 text-cyan-500" />
              <span>이전 작업 기록 ({pastHistory.length}건 · 세션 내 즉시 재다운로드)</span>
              {showHistory ? (
                <ChevronUp className="ml-1 h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="ml-1 h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" />
              비우기
            </button>
          </div>

          {showHistory && (
            <div className="divide-y divide-slate-200/70 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {pastHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono-code font-semibold text-slate-800 dark:text-slate-100">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatBytes(item.size)} · {(item.elapsedMs / 1000).toFixed(2)}초
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.kind !== "other" && item.kind !== "subtitle" && (
                      <button
                        type="button"
                        onClick={() => onContinueWithArtifact(item)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-emerald-500/50 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        이어서 편집
                      </button>
                    )}
                    <a
                      href={item.url}
                      download={item.name}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                    >
                      <Download className="h-3 w-3" />
                      다운로드
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
