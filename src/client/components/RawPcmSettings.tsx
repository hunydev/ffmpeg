import { AudioWaveform, Info } from "lucide-react";
import type { PcmSampleFormat, RawPcmInputConfig } from "../../shared/types";
import { estimatePcmDuration, formatTime } from "../lib/formatters";

const PCM_PRESETS: Array<{
  label: string;
  sub: string;
  sampleFormat: PcmSampleFormat;
  sampleRate: number;
  channels: 1 | 2;
}> = [
  { label: "AI 음성 · STT", sub: "16kHz · Mono · s16le", sampleFormat: "s16le", sampleRate: 16000, channels: 1 },
  { label: "Gemini · TTS", sub: "24kHz · Mono · s16le", sampleFormat: "s16le", sampleRate: 24000, channels: 1 },
  { label: "CD 표준", sub: "44.1kHz · Stereo · s16le", sampleFormat: "s16le", sampleRate: 44100, channels: 2 },
  { label: "방송 · 스튜디오", sub: "48kHz · Stereo · s16le", sampleFormat: "s16le", sampleRate: 48000, channels: 2 },
  { label: "Float32 DSP", sub: "48kHz · Stereo · f32le", sampleFormat: "f32le", sampleRate: 48000, channels: 2 },
  { label: "전화 · VoIP", sub: "8kHz · Mono · μ-law", sampleFormat: "mulaw", sampleRate: 8000, channels: 1 }
];

export const PCM_FORMAT_OPTIONS: Array<{ value: PcmSampleFormat; label: string }> = [
  { value: "s16le", label: "s16le (16-bit Signed LE · 가장 흔함)" },
  { value: "s16be", label: "s16be (16-bit Signed BE)" },
  { value: "f32le", label: "f32le (32-bit Float LE)" },
  { value: "f32be", label: "f32be (32-bit Float BE)" },
  { value: "s24le", label: "s24le (24-bit Signed LE)" },
  { value: "s32le", label: "s32le (32-bit Signed LE)" },
  { value: "u8", label: "u8 (8-bit Unsigned)" },
  { value: "s8", label: "s8 (8-bit Signed)" },
  { value: "mulaw", label: "mulaw (G.711 μ-law 8-bit)" },
  { value: "alaw", label: "alaw (G.711 A-law 8-bit)" }
];

interface RawPcmSettingsProps {
  config: RawPcmInputConfig;
  fileSize?: number;
  autoDetected?: boolean;
  onChange: (next: RawPcmInputConfig) => void;
}

export function RawPcmSettings({
  config,
  fileSize,
  autoDetected = false,
  onChange
}: RawPcmSettingsProps) {
  const estDuration =
    fileSize && fileSize > 0
      ? estimatePcmDuration(fileSize, config.sampleRate, config.channels, config.sampleFormat)
      : null;

  return (
    <div
      className={`rounded-2xl border p-4 transition ${
        config.enabled
          ? "border-cyan-500/45 bg-cyan-500/[0.06] dark:bg-cyan-950/25"
          : "border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <AudioWaveform className="h-4 w-4 shrink-0 text-cyan-500" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            원시 오디오 (Raw PCM) 입력 설정
          </span>
          {autoDetected && (
            <span className="whitespace-nowrap rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
              PCM 자동 감지됨
            </span>
          )}
          {config.enabled && estDuration !== null && (
            <span className="whitespace-nowrap rounded-md bg-slate-200/80 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-cyan-300">
              추정 길이 {formatTime(estDuration)}
            </span>
          )}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
            className="h-4 w-4 accent-cyan-500"
          />
          Raw PCM 입력으로 해석
        </label>
      </div>

      {config.enabled && (
        <div className="mt-3.5 space-y-3.5">
          {/* One-click presets */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              자주 쓰는 Raw PCM 프리셋 (클릭 시 즉시 적용 · 상단 플레이어로 바로 미리듣기 가능)
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
              {PCM_PRESETS.map((p) => {
                const active =
                  config.sampleFormat === p.sampleFormat &&
                  config.sampleRate === p.sampleRate &&
                  config.channels === p.channels;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        enabled: true,
                        sampleFormat: p.sampleFormat,
                        sampleRate: p.sampleRate,
                        channels: p.channels
                      })
                    }
                    className={`rounded-xl border px-2.5 py-2 text-left transition ${
                      active
                        ? "border-cyan-500 bg-cyan-500/15 text-cyan-800 ring-1 ring-cyan-500/30 dark:text-cyan-200"
                        : "border-slate-200 bg-white text-slate-700 hover:border-cyan-400/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    <div className="text-[11px] font-bold">{p.label}</div>
                    <div className="mt-0.5 font-mono-code text-[10px] opacity-75">{p.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed parameters */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                샘플 포맷 (-f)
              </label>
              <select
                value={config.sampleFormat}
                onChange={(e) =>
                  onChange({ ...config, sampleFormat: e.target.value as PcmSampleFormat })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {PCM_FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                샘플레이트 (-ar, Hz)
              </label>
              <div className="flex gap-1.5">
                <select
                  value={
                    [8000, 16000, 22050, 24000, 32000, 44100, 48000, 96000].includes(
                      config.sampleRate
                    )
                      ? String(config.sampleRate)
                      : "custom"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "custom") {
                      onChange({ ...config, sampleRate: Number(e.target.value) });
                    }
                  }}
                  className="w-24 shrink-0 rounded-xl border border-slate-200 bg-white px-2 py-2 font-mono-code text-xs sm:w-28 dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="8000">8,000</option>
                  <option value="16000">16,000</option>
                  <option value="22050">22,050</option>
                  <option value="24000">24,000</option>
                  <option value="32000">32,000</option>
                  <option value="44100">44,100</option>
                  <option value="48000">48,000</option>
                  <option value="96000">96,000</option>
                  <option value="custom">직접 입력</option>
                </select>
                <input
                  type="number"
                  min={4000}
                  max={192000}
                  step={100}
                  value={config.sampleRate}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      sampleRate: Math.max(4000, Math.min(192000, Number(e.target.value) || 16000))
                    })
                  }
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                채널 수 (-ac)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {([1, 2] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => onChange({ ...config, channels: ch })}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      config.channels === ch
                        ? "border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                        : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {ch === 1 ? "모노 (1ch)" : "스테레오 (2ch)"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500" />
            <span>
              Raw PCM(.pcm/.raw) 파일은 헤더 정보가 없으므로 녹음/생성 당시의 샘플 포맷·샘플레이트·채널을 지정해야 합니다. 소리가 너무 빠르거나 느리게 들리면 샘플레이트(예: 16kHz ↔ 24kHz ↔ 48kHz)나 채널(모노 ↔ 스테레오)을 바꿔보세요.
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
