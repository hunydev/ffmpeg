import { Clock, Flag } from "lucide-react";
import { formatTime } from "../lib/formatters";

interface TimeRangePickerProps {
  duration: number;
  startTime: number;
  endTime: number;
  currentPlayTime?: number;
  onChange: (nextStart: number, nextEnd: number) => void;
  label?: string;
}

export function TimeRangePicker({
  duration,
  startTime,
  endTime,
  currentPlayTime,
  onChange,
  label = "구간 선택"
}: TimeRangePickerProps) {
  const maxDur = Math.max(1, Number.isFinite(duration) && duration > 0 ? duration : 60);
  const safeStart = Math.max(0, Math.min(startTime, maxDur - 0.1));
  const safeEnd = Math.max(safeStart + 0.1, Math.min(endTime, maxDur));

  const startPct = (safeStart / maxDur) * 100;
  const widthPct = Math.max(1, ((safeEnd - safeStart) / maxDur) * 100);
  const selectedLen = Math.max(0.1, safeEnd - safeStart);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Clock className="h-3.5 w-3.5 text-emerald-500" />
          <span>{label}</span>
          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono-code text-[11px] text-emerald-700 dark:text-emerald-300">
            선택 길이: {formatTime(selectedLen)}
          </span>
        </div>
        {currentPlayTime !== undefined && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const t = Number(currentPlayTime.toFixed(1));
                onChange(Math.min(t, safeEnd - 0.2), safeEnd);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-300"
            >
              <Flag className="h-3 w-3 text-emerald-500" />
              현재 위치({formatTime(currentPlayTime)})를 시작점으로
            </button>
            <button
              type="button"
              onClick={() => {
                const t = Number(currentPlayTime.toFixed(1));
                onChange(safeStart, Math.max(safeStart + 0.2, Math.min(maxDur, t)));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-cyan-500/50 hover:text-cyan-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-cyan-300"
            >
              <Flag className="h-3 w-3 text-cyan-500" />
              종료점으로
            </button>
          </div>
        )}
      </div>

      {/* Visual timeline bar */}
      <div className="relative mb-4 h-7 overflow-hidden rounded-xl bg-slate-200/90 dark:bg-slate-800/90">
        <div
          className="absolute top-0 bottom-0 rounded-lg border-x-2 border-emerald-400 bg-gradient-to-r from-emerald-500/35 to-cyan-500/35"
          style={{ left: `${startPct}%`, width: `${widthPct}%` }}
        />
        {currentPlayTime !== undefined && maxDur > 0 && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-amber-400 shadow"
            style={{ left: `${Math.min(100, (currentPlayTime / maxDur) * 100)}%` }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3 font-mono-code text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <span>00:00</span>
          <span>
            {formatTime(safeStart)} ~ {formatTime(safeEnd)}
          </span>
          <span>{formatTime(maxDur)}</span>
        </div>
      </div>

      {/* Dual sliders + numeric inputs */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">시작 시점 (초)</span>
            <span className="font-mono-code font-semibold text-emerald-600 dark:text-emerald-400">
              {formatTime(safeStart)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              className="studio-slider flex-1"
              min={0}
              max={Math.max(0.1, Number((maxDur - 0.1).toFixed(1)))}
              step={0.1}
              value={safeStart}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onChange(v, Math.max(v + 0.2, safeEnd));
              }}
            />
            <input
              type="number"
              min={0}
              max={maxDur}
              step={0.1}
              value={Number(safeStart.toFixed(1))}
              onChange={(e) => {
                const v = Math.max(0, Math.min(maxDur - 0.1, parseFloat(e.target.value) || 0));
                onChange(v, Math.max(v + 0.2, safeEnd));
              }}
              className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono-code text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">종료 시점 (초)</span>
            <span className="font-mono-code font-semibold text-cyan-600 dark:text-cyan-400">
              {formatTime(safeEnd)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              className="studio-slider flex-1"
              min={0.1}
              max={Number(maxDur.toFixed(1))}
              step={0.1}
              value={safeEnd}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onChange(Math.min(safeStart, v - 0.2), Math.max(0.2, v));
              }}
            />
            <input
              type="number"
              min={0.1}
              max={maxDur}
              step={0.1}
              value={Number(safeEnd.toFixed(1))}
              onChange={(e) => {
                const v = Math.max(0.1, Math.min(maxDur, parseFloat(e.target.value) || maxDur));
                onChange(Math.min(safeStart, v - 0.1), v);
              }}
              className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono-code text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
