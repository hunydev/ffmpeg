import {
  FileText,
  Info,
  Loader2,
  Music,
  ScanSearch,
  ShieldAlert,
  Terminal,
  Upload
} from "lucide-react";
import type {
  AudioExtractOptions,
  AudioStudioOptions,
  FramesOptions,
  MediaFileItem,
  MediaProbeReport,
  MergeOptions,
  MetadataEditOptions,
  RawPcmInputConfig,
  SubtitleOptions
} from "../../shared/types";
import { formatBytes } from "../lib/formatters";
import { RawPcmSettings } from "./RawPcmSettings";
import { TimeRangePicker } from "./TimeRangePicker";

/* -------------------------------------------------------------------------- */
/* 8. Merge / Concat Panel                                                    */
/* -------------------------------------------------------------------------- */
export function MergePanel({
  options,
  fileCount,
  onChange
}: {
  options: MergeOptions;
  fileCount: number;
  onChange: (next: MergeOptions) => void;
}) {
  return (
    <div className="space-y-4">
      {fileCount < 2 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          상단 파일 영역에서 <strong>2개 이상의 영상 또는 오디오 파일</strong>을 추가하세요. 위/아래 화살표로 합쳐질 순서를 자유롭게 바꿀 수 있습니다.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange({ ...options, mode: "reencode" })}
          className={`rounded-xl border p-3.5 text-left transition ${
            options.mode === "reencode"
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold">안전 자동 규격 통일 병합 (권장)</div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            해상도·코덱·FPS가 다른 영상도 깨짐 없이 매끄럽게 이어붙입니다
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...options, mode: "copy" })}
          className={`rounded-xl border p-3.5 text-left transition ${
            options.mode === "copy"
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold">초고속 무손실 병합 (-c copy)</div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            같은 기기에서 찍은 동일 포맷·해상도 파일일 때 1초 만에 병합합니다
          </div>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold">출력 종류</label>
          <select
            value={options.outputType}
            onChange={(e) =>
              onChange({ ...options, outputType: e.target.value as MergeOptions["outputType"] })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="video">영상 합치기 (MP4)</option>
            <option value="audio">오디오 합치기</option>
          </select>
        </div>

        {options.outputType === "video" && options.mode === "reencode" ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold">통일 해상도</label>
              <select
                value={`${options.targetWidth}x${options.targetHeight}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split("x").map(Number);
                  onChange({ ...options, targetWidth: w, targetHeight: h });
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="1920x1080">1920 × 1080 (Full HD 가로)</option>
                <option value="1280x720">1280 × 720 (HD 가로 · 권장)</option>
                <option value="720x1280">720 × 1280 (쇼츠·릴스 세로)</option>
                <option value="1080x1080">1080 × 1080 (정사각형)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">프레임레이트</label>
              <select
                value={options.fps}
                onChange={(e) => onChange({ ...options, fps: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value={30}>30 fps</option>
                <option value={24}>24 fps</option>
                <option value={60}>60 fps</option>
              </select>
            </div>
          </>
        ) : options.outputType === "audio" ? (
          <div>
            <label className="mb-1 block text-xs font-semibold">오디오 포맷</label>
            <select
              value={options.audioFormat}
              onChange={(e) =>
                onChange({ ...options, audioFormat: e.target.value as MergeOptions["audioFormat"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="mp3">MP3</option>
              <option value="wav">WAV</option>
              <option value="m4a">M4A</option>
            </select>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Subtitles Panel                                                         */
/* -------------------------------------------------------------------------- */
export function SubtitlePanel({
  options,
  subtitleFile,
  onSubtitleFileChange,
  onChange
}: {
  options: SubtitleOptions;
  subtitleFile: File | null;
  onSubtitleFileChange: (f: File | null) => void;
  onChange: (next: SubtitleOptions) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {(
          [
            ["mux-soft", "자막 트랙 합치기", ".srt/.vtt 파일을 영상 내부에 삽입"],
            ["burn-banner", "한글 배너 자막 입히기", "영상 상·하단에 한글 제목/캡션 고정 합성"],
            ["extract", "내장 자막 추출", "영상 속 자막을 SRT/VTT 파일로 저장"]
          ] as const
        ).map(([act, title, desc]) => (
          <button
            key={act}
            type="button"
            onClick={() => onChange({ ...options, action: act })}
            className={`rounded-xl border p-3.5 text-left transition ${
              options.action === act
                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
            }`}
          >
            <div className="text-xs font-bold">{title}</div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
          </button>
        ))}
      </div>

      {options.action === "mux-soft" && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
              <FileText className="h-4 w-4" />
              {subtitleFile ? subtitleFile.name : "자막 파일 (.srt, .vtt) 선택"}
              <input
                type="file"
                accept=".srt,.vtt,.ass,.ssa"
                className="hidden"
                onChange={(e) => onSubtitleFileChange(e.target.files?.[0] || null)}
              />
            </label>
            <select
              value={options.outputContainer}
              onChange={(e) =>
                onChange({
                  ...options,
                  outputContainer: e.target.value as SubtitleOptions["outputContainer"]
                })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="mp4">MP4 (mov_text)</option>
              <option value="mkv">MKV (SRT 호환 최고)</option>
            </select>
            <select
              value={options.language}
              onChange={(e) => onChange({ ...options, language: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="kor">한국어 (kor)</option>
              <option value="eng">영어 (eng)</option>
              <option value="jpn">일본어 (jpn)</option>
            </select>
          </div>
          <p className="text-[11px] text-slate-500">
            재인코딩 없이 초고속으로 자막 트랙이 추가되며, 플레이어에서 자막을 켜고 끌 수 있습니다.
          </p>
        </div>
      )}

      {options.action === "burn-banner" && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div>
            <label className="mb-1 block text-xs font-semibold">메인 캡션 문구 (한글·이모지 지원)</label>
            <input
              type="text"
              value={options.bannerText}
              onChange={(e) => onChange({ ...options, bannerText: e.target.value })}
              placeholder="예: 제주도 3박 4일 브이로그 ✈️"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">보조 설명 문구 (선택)</label>
              <input
                type="text"
                value={options.bannerSubtext}
                onChange={(e) => onChange({ ...options, bannerSubtext: e.target.value })}
                placeholder="예: 2026.12 · Edited with ffmpeg.huny.dev"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">배치 위치</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["bottom", "하단 자막 위치"],
                    ["top", "상단 타이틀 위치"]
                  ] as const
                ).map(([p, lbl]) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange({ ...options, bannerPosition: p })}
                    className={`rounded-lg border py-2 text-xs font-semibold ${
                      options.bannerPosition === p
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {options.action === "extract" && (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <span className="text-xs font-semibold">추출할 자막 포맷:</span>
          {(["srt", "vtt"] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => onChange({ ...options, extractFormat: fmt })}
              className={`rounded-lg border px-3.5 py-1.5 font-mono-code text-xs font-bold uppercase ${
                options.extractFormat === fmt
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              .{fmt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Audio Extract / Mute / BGM Panel                                       */
/* -------------------------------------------------------------------------- */
export function AudioExtractPanel({
  options,
  bgmFile,
  onBgmFileChange,
  onChange
}: {
  options: AudioExtractOptions;
  bgmFile: File | null;
  onBgmFileChange: (f: File | null) => void;
  onChange: (next: AudioExtractOptions) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(
          [
            ["extract", "오디오 추출", "영상에서 음원만 저장"],
            ["mute", "소리 제거 (음소거)", "무손실 초고속 음소거"],
            ["replace-audio", "오디오 교체", "기존 소리를 새 파일로"],
            ["mix-bgm", "BGM 배경음악 깔기", "원음 + BGM 볼륨 믹싱"]
          ] as const
        ).map(([act, title, desc]) => (
          <button
            key={act}
            type="button"
            onClick={() => onChange({ ...options, action: act })}
            className={`rounded-xl border p-3 text-left transition ${
              options.action === act
                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
            }`}
          >
            <div className="text-xs font-bold">{title}</div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
          </button>
        ))}
      </div>

      {options.action === "extract" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">오디오 포맷</label>
            <select
              value={options.format}
              onChange={(e) =>
                onChange({ ...options, format: e.target.value as AudioExtractOptions["format"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="mp3">MP3 (범용)</option>
              <option value="wav">WAV (무압축)</option>
              <option value="m4a">M4A (AAC)</option>
              <option value="flac">FLAC (무손실)</option>
              <option value="ogg">OGG</option>
              <option value="opus">Opus (초경량)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">비트레이트</label>
            <select
              value={options.bitrate}
              onChange={(e) =>
                onChange({ ...options, bitrate: e.target.value as AudioExtractOptions["bitrate"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="320k">320 kbps (최고음질)</option>
              <option value="256k">256 kbps</option>
              <option value="192k">192 kbps (표준 권장)</option>
              <option value="128k">128 kbps</option>
              <option value="96k">96 kbps</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">샘플레이트</label>
            <select
              value={options.sampleRate}
              onChange={(e) =>
                onChange({
                  ...options,
                  sampleRate: e.target.value as AudioExtractOptions["sampleRate"]
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="original">원본 유지</option>
              <option value="48000">48,000 Hz (영상 표준)</option>
              <option value="44100">44,100 Hz (CD 표준)</option>
              <option value="22050">22,050 Hz (음성 경량)</option>
            </select>
          </div>
        </div>
      )}

      {(options.action === "replace-audio" || options.action === "mix-bgm") && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-cyan-500/60 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300">
              <Music className="h-4 w-4" />
              {bgmFile ? bgmFile.name : "입힐 오디오 / BGM 파일 선택 (MP3, WAV, M4A)"}
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => onBgmFileChange(e.target.files?.[0] || null)}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={options.loopBgm}
                onChange={(e) => onChange({ ...options, loopBgm: e.target.checked })}
                className="accent-emerald-500"
              />
              영상이 더 길면 BGM 자동 반복
            </label>
          </div>

          {options.action === "mix-bgm" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold">영상 원본 소리 볼륨</span>
                  <span className="font-mono-code text-emerald-500">
                    {Math.round(options.originalVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={0}
                  max={2}
                  step={0.05}
                  value={options.originalVolume}
                  onChange={(e) => onChange({ ...options, originalVolume: Number(e.target.value) })}
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold">배경음악(BGM) 볼륨</span>
                  <span className="font-mono-code text-cyan-500">
                    {Math.round(options.bgmVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="studio-slider w-full"
                  min={0.05}
                  max={2}
                  step={0.05}
                  value={options.bgmVolume}
                  onChange={(e) => onChange({ ...options, bgmVolume: Number(e.target.value) })}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Audio Studio Panel                                                     */
/* -------------------------------------------------------------------------- */
export function AudioStudioPanel({
  options,
  source,
  currentPlayTime,
  rawPcm,
  rawPcmAutoDetected,
  onChangeRawPcm,
  onChange
}: {
  options: AudioStudioOptions;
  source: MediaFileItem | null;
  currentPlayTime: number;
  rawPcm: RawPcmInputConfig;
  rawPcmAutoDetected: boolean;
  onChangeRawPcm: (next: RawPcmInputConfig) => void;
  onChange: (next: AudioStudioOptions) => void;
}) {
  return (
    <div className="space-y-5">
      {(rawPcmAutoDetected || rawPcm.enabled) && (
        <RawPcmSettings
          config={rawPcm}
          fileSize={source?.size}
          autoDetected={rawPcmAutoDetected}
          onChange={onChangeRawPcm}
        />
      )}

      {/* Loudness normalization highlight */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
        <div>
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
            유튜브·팟캐스트 표준 음량 정규화 (Loudnorm -14 LUFS)
          </div>
          <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
            너무 작거나 들쭉날쭉한 녹음 파일의 음량을 방송 표준에 맞춰 균일하고 또렷하게 자동 보정합니다
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold">
          <input
            type="checkbox"
            checked={options.normalize}
            onChange={(e) => onChange({ ...options, normalize: e.target.checked })}
            className="h-4 w-4 accent-emerald-500"
          />
          활성화
        </label>
      </div>

      {/* Sliders */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { key: "volumeDb" as const, label: "음량 증폭/감소", min: -20, max: 20, step: 1, unit: "dB" },
          { key: "bassDb" as const, label: "저음 (Bass EQ)", min: -12, max: 12, step: 1, unit: "dB" },
          { key: "trebleDb" as const, label: "고음 (Treble EQ)", min: -12, max: 12, step: 1, unit: "dB" },
          { key: "fadeInSec" as const, label: "페이드 인", min: 0, max: 8, step: 0.5, unit: "초" },
          { key: "fadeOutSec" as const, label: "페이드 아웃", min: 0, max: 8, step: 0.5, unit: "초" },
          { key: "speed" as const, label: "재생 속도", min: 0.5, max: 2.0, step: 0.05, unit: "x" }
        ].map((s) => (
          <div key={s.key}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{s.label}</span>
              <span className="font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                {options[s.key] > 0 && s.unit === "dB" ? `+${options[s.key]}` : options[s.key]}
                {s.unit}
              </span>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={s.min}
              max={s.max}
              step={s.step}
              value={options[s.key]}
              onChange={(e) => onChange({ ...options, [s.key]: Number(e.target.value) })}
            />
          </div>
        ))}
      </div>

      {/* Effects & Output Specs */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">출력 포맷</label>
          <select
            value={options.format}
            onChange={(e) =>
              onChange({ ...options, format: e.target.value as AudioStudioOptions["format"] })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="mp3">MP3</option>
            <option value="wav">WAV</option>
            <option value="m4a">M4A</option>
            <option value="flac">FLAC</option>
            <option value="ogg">OGG</option>
            <option value="opus">Opus</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">비트레이트</label>
          <select
            value={options.bitrate}
            onChange={(e) =>
              onChange({ ...options, bitrate: e.target.value as AudioStudioOptions["bitrate"] })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="320k">320k</option>
            <option value="256k">256k</option>
            <option value="192k">192k</option>
            <option value="128k">128k</option>
            <option value="96k">96k</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">채널</label>
          <select
            value={options.channels}
            onChange={(e) =>
              onChange({ ...options, channels: e.target.value as AudioStudioOptions["channels"] })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="original">원본 유지</option>
            <option value="2">스테레오 (2ch)</option>
            <option value="1">모노 (1ch · 용량 절약)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">샘플레이트</label>
          <select
            value={options.sampleRate}
            onChange={(e) =>
              onChange({
                ...options,
                sampleRate: e.target.value as AudioStudioOptions["sampleRate"]
              })
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="original">원본 유지</option>
            <option value="48000">48 kHz</option>
            <option value="44100">44.1 kHz</option>
            <option value="22050">22.05 kHz</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={options.echo}
            onChange={(e) => onChange({ ...options, echo: e.target.checked })}
            className="accent-emerald-500"
          />
          에코(공간감) 이펙트
        </label>
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={options.reverse}
            onChange={(e) => onChange({ ...options, reverse: e.target.checked })}
            className="accent-emerald-500"
          />
          오디오 역재생
        </label>
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={options.useTrim}
            onChange={(e) => onChange({ ...options, useTrim: e.target.checked })}
            className="accent-emerald-500"
          />
          특정 구간만 잘라서 편집
        </label>
      </div>

      {options.useTrim && (
        <TimeRangePicker
          duration={source?.duration || 30}
          startTime={options.startTime}
          endTime={options.endTime}
          currentPlayTime={currentPlayTime}
          onChange={(s, e) => onChange({ ...options, startTime: s, endTime: e })}
          label="오디오 자르기 구간"
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. Frames & Slideshow Panel                                               */
/* -------------------------------------------------------------------------- */
export function FramesPanel({
  options,
  source,
  currentPlayTime,
  bgmFile,
  onBgmFileChange,
  onChange
}: {
  options: FramesOptions;
  source: MediaFileItem | null;
  currentPlayTime: number;
  bgmFile: File | null;
  onBgmFileChange: (f: File | null) => void;
  onChange: (next: FramesOptions) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {(
          [
            ["snapshot", "한 장면 스냅샷 캡처", "원하는 초의 고화질 정지 화면 추출"],
            ["interval", "일정 간격 프레임 일괄 추출", "매 N초마다 자동 캡처 후 ZIP 저장"],
            ["images-to-video", "이미지 → 슬라이드쇼 MP4", "여러 사진(+BGM)을 영상으로 제작"]
          ] as const
        ).map(([m, title, desc]) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange({ ...options, mode: m })}
            className={`rounded-xl border p-3.5 text-left transition ${
              options.mode === m
                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
            }`}
          >
            <div className="text-xs font-bold">{title}</div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
          </button>
        ))}
      </div>

      {options.mode === "snapshot" && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/50">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold">캡처 시점 (초)</span>
              <button
                type="button"
                onClick={() => onChange({ ...options, snapshotTime: Number(currentPlayTime.toFixed(1)) })}
                className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                현재 재생 위치({currentPlayTime.toFixed(1)}초) 적용
              </button>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={0}
              max={Math.max(1, source?.duration || 30)}
              step={0.1}
              value={options.snapshotTime}
              onChange={(e) => onChange({ ...options, snapshotTime: Number(e.target.value) })}
            />
            <div className="mt-1 font-mono-code text-xs text-slate-500">
              선택 시점: {options.snapshotTime.toFixed(1)}초
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">이미지 포맷</label>
            <div className="flex gap-2">
              {(["png", "jpg", "webp"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onChange({ ...options, imageFormat: fmt })}
                  className={`flex-1 rounded-lg border py-2 font-mono-code text-xs font-bold uppercase ${
                    options.imageFormat === fmt
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {options.mode === "interval" && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div>
            <label className="mb-1 block text-xs font-semibold">추출 간격 (초마다 1장)</label>
            <input
              type="number"
              min={0.5}
              max={60}
              step={0.5}
              value={options.intervalSec}
              onChange={(e) =>
                onChange({ ...options, intervalSec: Math.max(0.2, Number(e.target.value) || 1) })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">최대 장수 (ZIP 저장)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={options.maxFrames}
              onChange={(e) =>
                onChange({
                  ...options,
                  maxFrames: Math.max(1, Math.min(60, Number(e.target.value) || 12))
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">포맷</label>
            <select
              value={options.imageFormat}
              onChange={(e) =>
                onChange({ ...options, imageFormat: e.target.value as FramesOptions["imageFormat"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="png">PNG (무손실)</option>
              <option value="jpg">JPG (가벼움)</option>
              <option value="webp">WebP</option>
            </select>
          </div>
        </div>
      )}

      {options.mode === "images-to-video" && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">사진 1장당 표시 시간 (초)</label>
              <input
                type="number"
                min={0.3}
                max={15}
                step={0.5}
                value={options.slideDurationSec}
                onChange={(e) =>
                  onChange({
                    ...options,
                    slideDurationSec: Math.max(0.3, Number(e.target.value) || 2)
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">영상 해상도</label>
              <select
                value={`${options.slideWidth}x${options.slideHeight}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split("x").map(Number);
                  onChange({ ...options, slideWidth: w, slideHeight: h });
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="1280x720">1280 × 720 (16:9 가로)</option>
                <option value="1920x1080">1920 × 1080 (Full HD)</option>
                <option value="720x1280">720 × 1280 (9:16 세로)</option>
                <option value="1080x1080">1080 × 1080 (1:1 정사각형)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">배경음악 (선택)</label>
              <label className="flex cursor-pointer items-center gap-1.5 truncate rounded-xl border border-dashed border-cyan-500/50 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{bgmFile ? bgmFile.name : "BGM 파일 추가"}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => onBgmFileChange(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            상단 파일 영역에 여러 장의 이미지(JPG/PNG/WebP)를 올리면 목록 순서대로 슬라이드쇼 MP4가 만들어집니다.
          </p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. Inspect & Metadata Panel                                               */
/* -------------------------------------------------------------------------- */
export function InspectPanel({
  probe,
  probing,
  hasFile,
  metaOptions,
  onRunProbe,
  onChangeMeta
}: {
  probe: MediaProbeReport | null;
  probing: boolean;
  hasFile: boolean;
  metaOptions: MetadataEditOptions;
  onRunProbe: () => void;
  onChangeMeta: (next: MetadataEditOptions) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
        <div>
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            FFmpeg 스트림·코덱 정밀 분석
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            컨테이너, 비디오/오디오 코덱, 픽셀 포맷, FPS, 비트레이트, 숨겨진 태그까지 해부합니다
          </div>
        </div>
        <button
          type="button"
          disabled={!hasFile || probing}
          onClick={onRunProbe}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {probing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="h-3.5 w-3.5" />}
          {probing ? "분석 중..." : "정밀 분석 실행"}
        </button>
      </div>

      {probe && (
        <div className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] text-slate-400">컨테이너 · 크기</div>
              <div className="mt-1 font-mono-code text-xs font-bold">{probe.container}</div>
              <div className="text-[11px] text-slate-500">{formatBytes(probe.size)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] text-slate-400">재생 길이 · 총 비트레이트</div>
              <div className="mt-1 font-mono-code text-xs font-bold">{probe.durationText || "-"}</div>
              <div className="text-[11px] text-slate-500">
                {probe.bitrateKbps ? `${probe.bitrateKbps.toLocaleString()} kb/s` : "-"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] text-slate-400">비디오 스트림</div>
              <div className="mt-1 font-mono-code text-xs font-bold">
                {probe.video ? `${probe.video.codec.toUpperCase()} · ${probe.video.resolution}` : "없음"}
              </div>
              <div className="text-[11px] text-slate-500">
                {probe.video ? [probe.video.fps, probe.video.pixelFormat].filter(Boolean).join(" · ") : "-"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] text-slate-400">오디오 스트림</div>
              <div className="mt-1 font-mono-code text-xs font-bold">
                {probe.audio ? `${probe.audio.codec.toUpperCase()} · ${probe.audio.channels || ""}` : "없음"}
              </div>
              <div className="text-[11px] text-slate-500">
                {probe.audio ? [probe.audio.sampleRate, probe.audio.bitrate].filter(Boolean).join(" · ") : "-"}
              </div>
            </div>
          </div>

          {Object.keys(probe.metadata).length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold">
                <Info className="h-3.5 w-3.5 text-cyan-500" />
                감지된 메타데이터 태그 ({Object.keys(probe.metadata).length})
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {Object.entries(probe.metadata).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-900"
                  >
                    <span className="font-mono-code text-[11px] text-slate-500">{k}</span>
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Metadata Strip / Editor */}
      <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            메타데이터 편집 & 프라이버시 삭제 (무손실 저장)
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <input
              type="checkbox"
              checked={metaOptions.stripAll}
              onChange={(e) => onChangeMeta({ ...metaOptions, stripAll: e.target.checked })}
              className="accent-amber-500"
            />
            기존 메타데이터(촬영기기·GPS·인코더) 전부 삭제
          </label>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["title", "제목 (Title)"],
              ["artist", "아티스트 / 작성자"],
              ["album", "앨범 / 프로젝트"],
              ["year", "연도 (예: 2026)"],
              ["comment", "메모 (Comment)"]
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="mb-1 block text-[11px] text-slate-500">{label}</label>
              <input
                type="text"
                value={metaOptions[field]}
                onChange={(e) => onChangeMeta({ ...metaOptions, [field]: e.target.value })}
                placeholder="비워두면 변경 안 함"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 14. Pro Custom CLI Panel                                                   */
/* -------------------------------------------------------------------------- */
export function CliPanel({
  files,
  cliCommand,
  outputFileName,
  onChangeCommand,
  onChangeOutputName
}: {
  files: MediaFileItem[];
  cliCommand: string;
  outputFileName: string;
  onChangeCommand: (cmd: string) => void;
  onChangeOutputName: (name: string) => void;
}) {
  const firstInput = files[0]?.name || "input.mp4";
  const recipes = [
    {
      label: "720p H.264 압축",
      cmd: `-i "${firstInput}" -vf "scale=-2:720" -c:v libx264 -preset veryfast -crf 24 -c:a aac -b:a 128k -y output.mp4`,
      out: "output.mp4"
    },
    {
      label: "MP3 320k 추출",
      cmd: `-i "${firstInput}" -vn -c:a libmp3lame -b:a 320k -y audio.mp3`,
      out: "audio.mp3"
    },
    {
      label: "고화질 15fps GIF",
      cmd: `-i "${firstInput}" -vf "fps=15,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" -y anim.gif`,
      out: "anim.gif"
    },
    {
      label: "흑백 + 2배속",
      cmd: `-i "${firstInput}" -vf "hue=s=0,setpts=0.5*PTS" -af "atempo=2.0" -c:v libx264 -preset veryfast -y fast_bw.mp4`,
      out: "fast_bw.mp4"
    },
    {
      label: "오디오 스펙트럼 파형 영상",
      cmd: `-i "${firstInput}" -filter_complex "[0:a]showwaves=s=1280x360:mode=cline:colors=0x34d399|0x22d3ee[v]" -map "[v]" -map 0:a -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac -y waveform.mp4`,
      out: "waveform.mp4"
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500">빠른 레시피:</span>
        {recipes.map((r) => (
          <button
            key={r.label}
            type="button"
            onClick={() => {
              onChangeCommand(r.cmd);
              onChangeOutputName(r.out);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {r.label}
          </button>
        ))}
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-500">가상 파일시스템 입력 파일명:</span>
          {files.map((f) => (
            <span
              key={f.id}
              className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-code font-semibold text-emerald-700 dark:bg-slate-800 dark:text-emerald-300"
            >
              {f.name}
            </span>
          ))}
        </div>
      )}

      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold">
          <Terminal className="h-3.5 w-3.5 text-emerald-500" />
          FFmpeg 인자 (`ffmpeg` 생략 가능)
        </label>
        <textarea
          rows={4}
          value={cliCommand}
          onChange={(e) => onChangeCommand(e.target.value)}
          placeholder={`-i "${firstInput}" -c:v libx264 -crf 23 -y output.mp4`}
          className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono-code text-xs leading-relaxed text-emerald-300 outline-none focus:border-emerald-500 dark:border-slate-700"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs font-semibold">다운로드할 출력 파일명</label>
          <input
            type="text"
            value={outputFileName}
            onChange={(e) => onChangeOutputName(e.target.value)}
            placeholder="명령어 마지막 출력 파일명 (예: output.mp4)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>
    </div>
  );
}
