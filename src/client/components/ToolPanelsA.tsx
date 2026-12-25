import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  RotateCw,
  SlidersHorizontal
} from "lucide-react";
import type {
  CompressOptions,
  ConvertOptions,
  FilterOptions,
  GifOptions,
  MediaFileItem,
  PcmSampleFormat,
  RawPcmInputConfig,
  SpeedOptions,
  TransformOptions,
  TrimOptions
} from "../../shared/types";
import { PCM_FORMAT_OPTIONS, RawPcmSettings } from "./RawPcmSettings";
import { TimeRangePicker } from "./TimeRangePicker";

/* -------------------------------------------------------------------------- */
/* 1. Convert Panel                                                           */
/* -------------------------------------------------------------------------- */
export function ConvertPanel({
  options,
  source,
  rawPcm,
  rawPcmAutoDetected,
  onChangeRawPcm,
  onChange
}: {
  options: ConvertOptions;
  source: MediaFileItem | null;
  rawPcm: RawPcmInputConfig;
  rawPcmAutoDetected: boolean;
  onChangeRawPcm: (next: RawPcmInputConfig) => void;
  onChange: (next: ConvertOptions) => void;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const videoFormats = [
    { ext: "mp4", label: "MP4", desc: "가장 높은 호환성 (H.264)" },
    { ext: "webm", label: "WebM", desc: "웹 최적화 오픈 포맷" },
    { ext: "mov", label: "MOV", desc: "Apple QuickTime" },
    { ext: "mkv", label: "MKV", desc: "고화질 다중 트랙" },
    { ext: "avi", label: "AVI", desc: "클래식 윈도우 호환" },
    { ext: "flv", label: "FLV", desc: "플래시/스트리밍" },
    { ext: "ts", label: "TS", desc: "방송 MPEG-TS" }
  ];

  const audioFormats = [
    { ext: "mp3", label: "MP3", desc: "범용 표준 오디오" },
    { ext: "wav", label: "WAV", desc: "무압축 스튜디오 원본" },
    { ext: "m4a", label: "M4A", desc: "AAC 고효율 음원" },
    { ext: "flac", label: "FLAC", desc: "무손실 압축 음원" },
    { ext: "ogg", label: "OGG", desc: "Vorbis 오픈 오디오" },
    { ext: "opus", label: "Opus", desc: "초저용량 고음질" },
    { ext: "pcm", label: "PCM (Raw)", desc: "헤더 없는 원시 PCM 출력" }
  ];

  const imageFormats = [
    { ext: "png", label: "PNG", desc: "무손실 투명 지원" },
    { ext: "jpg", label: "JPG", desc: "가벼운 사진 포맷" },
    { ext: "webp", label: "WebP", desc: "차세대 웹 이미지" },
    { ext: "bmp", label: "BMP", desc: "비트맵 원본" }
  ];

  const currentGroup = videoFormats.some((f) => f.ext === options.targetFormat)
    ? "video"
    : audioFormats.some((f) => f.ext === options.targetFormat)
      ? "audio"
      : "image";

  const formats =
    currentGroup === "video"
      ? videoFormats
      : currentGroup === "audio"
        ? audioFormats
        : imageFormats;

  return (
    <div className="space-y-5">
      {/* Raw PCM Input Config (auto-enabled for .pcm/.raw or toggleable anytime for audio/unknown files) */}
      {(rawPcmAutoDetected || rawPcm.enabled || currentGroup === "audio" || source?.kind === "audio" || source?.kind === "other") && (
        <RawPcmSettings
          config={rawPcm}
          fileSize={source?.size}
          autoDetected={rawPcmAutoDetected}
          onChange={onChangeRawPcm}
        />
      )}

      {/* Format Group Tabs */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
            출력 포맷 선택
          </label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            {(
              [
                ["video", "영상"],
                ["audio", "오디오"],
                ["image", "이미지"]
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  const first = k === "video" ? "mp4" : k === "audio" ? "mp3" : "png";
                  onChange({ ...options, targetFormat: first });
                }}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  currentGroup === k
                    ? "bg-white text-emerald-600 shadow-xs dark:bg-slate-800 dark:text-emerald-300"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {formats.map((f) => {
            const selected = options.targetFormat === f.ext;
            return (
              <button
                key={f.ext}
                type="button"
                onClick={() => onChange({ ...options, targetFormat: f.ext })}
                className={`rounded-xl border p-3 text-left transition ${
                  selected
                    ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
                }`}
              >
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {f.label}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {f.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Quality Controls */}
      {currentGroup === "video" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              해상도
            </label>
            <select
              value={options.resolution}
              onChange={(e) =>
                onChange({ ...options, resolution: e.target.value as ConvertOptions["resolution"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="original">원본 해상도 유지 (권장)</option>
              <option value="2160">4K UHD (2160p)</option>
              <option value="1440">QHD (1440p)</option>
              <option value="1080">Full HD (1080p)</option>
              <option value="720">HD (720p)</option>
              <option value="480">SD (480p)</option>
              <option value="360">저용량 (360p)</option>
            </select>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                화질 (CRF — 낮을수록 고화질)
              </span>
              <span className="font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                CRF {options.qualityCrf}
              </span>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={18}
              max={35}
              step={1}
              value={options.qualityCrf}
              onChange={(e) => onChange({ ...options, qualityCrf: Number(e.target.value) })}
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>최고 화질 (18)</span>
              <span>표준 권장 (23)</span>
              <span>초저용량 (35)</span>
            </div>
          </div>
        </div>
      )}

      {currentGroup === "audio" && (
        <div className="grid gap-4 sm:grid-cols-3">
          {options.targetFormat === "pcm" ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                출력 PCM 포맷
              </label>
              <select
                value={options.pcmOutputFormat}
                onChange={(e) =>
                  onChange({ ...options, pcmOutputFormat: e.target.value as PcmSampleFormat })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
              >
                {PCM_FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                음질 비트레이트
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["320k", "256k", "192k", "128k", "96k", "64k"] as const).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => onChange({ ...options, audioBitrate: br })}
                    className={`rounded-lg border py-1.5 font-mono-code text-xs font-semibold transition ${
                      options.audioBitrate === br
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    }`}
                  >
                    {br}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              출력 샘플레이트
            </label>
            <select
              value={options.audioSampleRate}
              onChange={(e) =>
                onChange({
                  ...options,
                  audioSampleRate: e.target.value as ConvertOptions["audioSampleRate"]
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="original">입력 그대로 유지</option>
              <option value="48000">48,000 Hz (영상/스튜디오)</option>
              <option value="44100">44,100 Hz (CD 표준)</option>
              <option value="24000">24,000 Hz (TTS/고음질 음성)</option>
              <option value="16000">16,000 Hz (STT/AI 음성)</option>
              <option value="8000">8,000 Hz (전화/초경량)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              출력 채널
            </label>
            <select
              value={options.audioChannels}
              onChange={(e) =>
                onChange({
                  ...options,
                  audioChannels: e.target.value as ConvertOptions["audioChannels"]
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="original">입력 그대로 유지</option>
              <option value="2">스테레오 (2ch)</option>
              <option value="1">모노 (1ch)</option>
            </select>
          </div>
        </div>
      )}

      {/* Collapsible Advanced Codec Options */}
      {currentGroup === "video" && (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-500" />
              고급 코덱 · 프레임레이트 · 인코딩 속도 설정
            </span>
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showAdvanced && (
            <div className="grid gap-3 border-t border-slate-200/80 p-3.5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">비디오 코덱</label>
                <select
                  value={options.videoCodec}
                  onChange={(e) =>
                    onChange({ ...options, videoCodec: e.target.value as ConvertOptions["videoCodec"] })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="auto">자동 (권장)</option>
                  <option value="libx264">H.264 (libx264)</option>
                  <option value="libvpx">VP8 (WebM 고속)</option>
                  <option value="libvpx-vp9">VP9 (WebM 고압축)</option>
                  <option value="mpeg4">MPEG-4</option>
                  <option value="copy">재인코딩 안함 (Copy)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">오디오 코덱</label>
                <select
                  value={options.audioCodec}
                  onChange={(e) =>
                    onChange({ ...options, audioCodec: e.target.value as ConvertOptions["audioCodec"] })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="auto">자동 (권장)</option>
                  <option value="aac">AAC</option>
                  <option value="libmp3lame">MP3</option>
                  <option value="libopus">Opus</option>
                  <option value="libvorbis">Vorbis</option>
                  <option value="copy">원본 유지 (Copy)</option>
                  <option value="none">오디오 제거</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">프레임레이트</label>
                <select
                  value={options.fps}
                  onChange={(e) =>
                    onChange({ ...options, fps: e.target.value as ConvertOptions["fps"] })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="original">원본 유지</option>
                  <option value="60">60 fps</option>
                  <option value="30">30 fps</option>
                  <option value="24">24 fps (영화)</option>
                  <option value="15">15 fps</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">인코딩 속도</label>
                <select
                  value={options.preset}
                  onChange={(e) =>
                    onChange({ ...options, preset: e.target.value as ConvertOptions["preset"] })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="ultrafast">초고속 (ultrafast)</option>
                  <option value="veryfast">빠름 · 권장 (veryfast)</option>
                  <option value="fast">균형 (fast)</option>
                  <option value="medium">고효율 (medium)</option>
                </select>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Compress Panel                                                          */
/* -------------------------------------------------------------------------- */
export function CompressPanel({
  options,
  onChange
}: {
  options: CompressOptions;
  onChange: (next: CompressOptions) => void;
}) {
  const presets: Array<{
    id: CompressOptions["presetId"];
    title: string;
    badge: string;
    desc: string;
  }> = [
    { id: "kakao-8mb", title: "카카오톡 · 메신저", badge: "≤ 8 MB", desc: "720p · 30fps 자동 용량 맞춤" },
    { id: "discord-25mb", title: "디스코드 · 슬랙 공유", badge: "≤ 25 MB", desc: "1080p · 30fps 고화질 맞춤" },
    { id: "web-balanced", title: "웹·블로그 균형 압축", badge: "추천", desc: "화질과 용량의 최적 밸런스 (CRF 27)" },
    { id: "high-quality", title: "고화질 경량화", badge: "선명함", desc: "원본 해상도 유지 · 체감 손실 최소" },
    { id: "ultra-compact", title: "초경량 극한 압축", badge: "최소 용량", desc: "480p · 24fps 초소형 파일" }
  ];

  return (
    <div className="space-y-4">
      <div className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs sm:inline-flex sm:w-auto dark:border-slate-800 dark:bg-slate-950">
        {(
          [
            ["preset", "원클릭 프리셋"],
            ["target-mb", "목표 용량(MB)"],
            ["crf", "세부 화질(CRF)"]
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange({ ...options, mode: m })}
            className={`rounded-lg px-2 py-1.5 text-center font-semibold transition sm:px-3 ${
              options.mode === m
                ? "bg-white text-emerald-600 shadow-xs dark:bg-slate-800 dark:text-emerald-300"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {options.mode === "preset" && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {presets.map((p) => {
            const active = options.presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChange({ ...options, presetId: p.id })}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{p.title}</span>
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {p.badge}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{p.desc}</p>
              </button>
            );
          })}
        </div>
      )}

      {options.mode === "target-mb" && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/50">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
              원하는 목표 파일 크기 (MB)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={500}
                step={1}
                value={options.targetSizeMb}
                onChange={(e) =>
                  onChange({ ...options, targetSizeMb: Math.max(1, Number(e.target.value) || 8) })
                }
                className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-code text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="text-xs font-semibold text-slate-500">MB 이하로 자동 비트레이트 계산</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[5, 8, 10, 25, 50].map((mb) => (
                <button
                  key={mb}
                  type="button"
                  onClick={() => onChange({ ...options, targetSizeMb: mb })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[11px] font-semibold hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                >
                  {mb}MB
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                최대 해상도 제한
              </label>
              <select
                value={options.maxHeight}
                onChange={(e) =>
                  onChange({ ...options, maxHeight: e.target.value as CompressOptions["maxHeight"] })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="original">원본 유지</option>
                <option value="1080">최대 1080p</option>
                <option value="720">최대 720p (권장)</option>
                <option value="480">최대 480p</option>
                <option value="360">최대 360p</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {options.mode === "crf" && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="font-semibold">압축 강도 (CRF)</span>
              <span className="font-mono-code font-bold text-emerald-500">{options.crf}</span>
            </div>
            <input
              type="range"
              className="studio-slider w-full"
              min={20}
              max={38}
              value={options.crf}
              onChange={(e) => onChange({ ...options, crf: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">최대 해상도</label>
            <select
              value={options.maxHeight}
              onChange={(e) =>
                onChange({ ...options, maxHeight: e.target.value as CompressOptions["maxHeight"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="original">원본 유지</option>
              <option value="1080">1080p</option>
              <option value="720">720p</option>
              <option value="480">480p</option>
              <option value="360">360p</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">오디오 비트레이트</label>
            <select
              value={options.audioBitrate}
              onChange={(e) =>
                onChange({ ...options, audioBitrate: e.target.value as CompressOptions["audioBitrate"] })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="128k">128k (표준)</option>
              <option value="96k">96k (절약)</option>
              <option value="64k">64k (최소)</option>
              <option value="mute">오디오 제거</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. GIF / WebP Panel                                                        */
/* -------------------------------------------------------------------------- */
export function GifPanel({
  options,
  source,
  currentPlayTime,
  onChange
}: {
  options: GifOptions;
  source: MediaFileItem | null;
  currentPlayTime: number;
  onChange: (next: GifOptions) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["gif", "고화질 GIF (2-Pass 팔레트)", "모든 메신저·블로그·노션 호환"],
            ["webp", "애니메이션 WebP", "GIF 대비 60~80% 더 작은 초경량 움짤"]
          ] as const
        ).map(([fmt, title, desc]) => (
          <button
            key={fmt}
            type="button"
            onClick={() => onChange({ ...options, format: fmt })}
            className={`rounded-xl border p-3.5 text-left transition ${
              options.format === fmt
                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
            }`}
          >
            <div className="text-xs font-bold text-slate-900 dark:text-white">{title}</div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={options.useRange}
          onChange={(e) => onChange({ ...options, useRange: e.target.checked })}
          className="h-4 w-4 rounded accent-emerald-500"
        />
        원하는 구간만 잘라서 움짤 만들기
      </label>

      {options.useRange && (
        <TimeRangePicker
          duration={source?.duration || 30}
          startTime={options.startTime}
          endTime={options.endTime}
          currentPlayTime={currentPlayTime}
          onChange={(s, e) => onChange({ ...options, startTime: s, endTime: e })}
          label="움짤 구간"
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="font-semibold">프레임 (FPS)</span>
            <span className="font-mono-code font-bold text-emerald-500">{options.fps} fps</span>
          </div>
          <input
            type="range"
            className="studio-slider w-full"
            min={6}
            max={25}
            step={1}
            value={options.fps}
            onChange={(e) => onChange({ ...options, fps: Number(e.target.value) })}
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>가벼움 (8)</span>
            <span>부드러움 (15)</span>
            <span>매우 부드러움 (24)</span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="font-semibold">가로 크기</span>
            <span className="font-mono-code font-bold text-emerald-500">{options.width} px</span>
          </div>
          <input
            type="range"
            className="studio-slider w-full"
            min={240}
            max={960}
            step={40}
            value={options.width}
            onChange={(e) => onChange({ ...options, width: Number(e.target.value) })}
          />
          <div className="mt-1 flex gap-1">
            {[320, 480, 640, 800].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChange({ ...options, width: w })}
                className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-code text-[10px] hover:bg-emerald-500/20 dark:bg-slate-800"
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold">화질 · 색상 수</label>
          <select
            value={options.quality}
            onChange={(e) => onChange({ ...options, quality: e.target.value as GifOptions["quality"] })}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="high">고화질 (256색 · 선명함)</option>
            <option value="medium">표준 균형 (160색)</option>
            <option value="small">초저용량 (96색)</option>
          </select>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Trim Panel                                                              */
/* -------------------------------------------------------------------------- */
export function TrimPanel({
  options,
  source,
  currentPlayTime,
  rawPcm,
  rawPcmAutoDetected,
  onChangeRawPcm,
  onChange
}: {
  options: TrimOptions;
  source: MediaFileItem | null;
  currentPlayTime: number;
  rawPcm: RawPcmInputConfig;
  rawPcmAutoDetected: boolean;
  onChangeRawPcm: (next: RawPcmInputConfig) => void;
  onChange: (next: TrimOptions) => void;
}) {
  return (
    <div className="space-y-4">
      {(rawPcmAutoDetected || rawPcm.enabled) && (
        <RawPcmSettings
          config={rawPcm}
          fileSize={source?.size}
          autoDetected={rawPcmAutoDetected}
          onChange={onChangeRawPcm}
        />
      )}

      <TimeRangePicker
        duration={source?.duration || 30}
        startTime={options.startTime}
        endTime={options.endTime}
        currentPlayTime={currentPlayTime}
        onChange={(s, e) => onChange({ ...options, startTime: s, endTime: e })}
        label="잘라낼 구간"
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange({ ...options, accurateMode: false })}
          className={`rounded-xl border p-3.5 text-left transition ${
            !options.accurateMode
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            초고속 무손실 커팅 (-c copy)
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            재인코딩 없이 1초 만에 완료 · 키프레임 단위로 약간의 오차 가능
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...options, accurateMode: true })}
          className={`rounded-xl border p-3.5 text-left transition ${
            options.accurateMode
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            프레임 정밀 커팅 (권장)
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            지정한 0.1초 지점까지 정확하게 절단 · 모든 플레이어 호환
          </div>
        </button>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
          출력 형식
        </label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["same", "원본 포맷 그대로"],
              ["mp4", "MP4 영상으로 저장"],
              ["mp3", "MP3 오디오만 추출"],
              ["wav", "WAV 무압축 오디오"]
            ] as const
          ).map(([fmt, label]) => (
            <button
              key={fmt}
              type="button"
              onClick={() =>
                onChange({
                  ...options,
                  outputFormat: fmt,
                  accurateMode: fmt !== "same" ? true : options.accurateMode
                })
              }
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                options.outputFormat === fmt
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Transform (Resize / Aspect / Crop / Rotate) Panel                       */
/* -------------------------------------------------------------------------- */
export function TransformPanel({
  options,
  onChange
}: {
  options: TransformOptions;
  onChange: (next: TransformOptions) => void;
}) {
  const presets: Array<{ id: TransformOptions["aspectPreset"]; title: string; sub: string }> = [
    { id: "original", title: "원본 비율", sub: "회전/반전/크롭만" },
    { id: "16:9", title: "16:9 유튜브", sub: "1280 × 720" },
    { id: "9:16", title: "9:16 쇼츠·릴스", sub: "720 × 1280" },
    { id: "1:1", title: "1:1 인스타", sub: "1080 × 1080" },
    { id: "4:5", title: "4:5 피드", sub: "1080 × 1350" },
    { id: "4:3", title: "4:3 클래식", sub: "1280 × 960" },
    { id: "custom", title: "직접 입력", sub: "해상도 지정" }
  ];

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-200">
          화면 비율 & 해상도 프리셋
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...options, aspectPreset: p.id })}
              className={`rounded-xl border p-2.5 text-left transition ${
                options.aspectPreset === p.id
                  ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">{p.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{p.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {options.aspectPreset !== "original" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">화면 채우기 방식</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ["pad-blur", "감성 블러 배경"],
                  ["crop", "꽉 채우기 (중앙 크롭)"],
                  ["pad-black", "검정 여백 (레터박스)"],
                  ["pad-white", "흰색 여백"]
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChange({ ...options, fitMode: mode })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                    options.fitMode === mode
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {options.aspectPreset === "custom" && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold">가로 (px)</label>
                  <input
                    type="number"
                    min={64}
                    max={3840}
                    step={2}
                    value={options.width}
                    onChange={(e) => onChange({ ...options, width: Number(e.target.value) || 1280 })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold">세로 (px)</label>
                  <input
                    type="number"
                    min={64}
                    max={3840}
                    step={2}
                    disabled={options.keepAspect}
                    value={options.height}
                    onChange={(e) => onChange({ ...options, height: Number(e.target.value) || 720 })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-code text-xs disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={options.keepAspect}
                  onChange={(e) => onChange({ ...options, keepAspect: e.target.checked })}
                  className="accent-emerald-500"
                />
                가로 기준으로 세로 비율 자동 맞춤
              </label>
            </div>
          )}
        </div>
      )}

      {/* Rotation & Flip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold">회전 각도</label>
          <div className="grid grid-cols-4 gap-1.5">
            {([0, 90, 180, 270] as const).map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => onChange({ ...options, rotation: deg })}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold transition ${
                  options.rotation === deg
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                <RotateCw className="h-3 w-3" />
                {deg}°
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold">반전 (뒤집기)</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...options, flipH: !options.flipH })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition ${
                options.flipH
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              좌우 반전 (거울)
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...options, flipV: !options.flipV })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition ${
                options.flipV
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              }`}
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
              상하 반전
            </button>
          </div>
        </div>
      </div>

      {/* Custom Crop Toggle */}
      <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={options.useCustomCrop}
            onChange={(e) => onChange({ ...options, useCustomCrop: e.target.checked })}
            className="accent-emerald-500"
          />
          특정 픽셀 영역 직접 잘라내기 (Custom Crop)
        </label>
        {options.useCustomCrop && (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ["cropX", "시작 X"],
                ["cropY", "시작 Y"],
                ["cropW", "너비 W"],
                ["cropH", "높이 H"]
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="mb-1 block text-[11px] text-slate-500">{label}</label>
                <input
                  type="number"
                  min={0}
                  value={options[field]}
                  onChange={(e) => onChange({ ...options, [field]: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Speed & Reverse Panel                                                   */
/* -------------------------------------------------------------------------- */
export function SpeedPanel({
  options,
  onChange
}: {
  options: SpeedOptions;
  onChange: (next: SpeedOptions) => void;
}) {
  const quickSpeeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-200">재생 속도 배율</span>
          <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-mono-code font-bold text-emerald-600 dark:text-emerald-300">
            {options.speed.toFixed(2)}x
          </span>
        </div>
        <input
          type="range"
          className="studio-slider w-full"
          min={0.25}
          max={4.0}
          step={0.05}
          value={options.speed}
          onChange={(e) => onChange({ ...options, speed: Number(e.target.value) })}
        />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {quickSpeeds.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onChange({ ...options, speed: sp })}
              className={`rounded-lg border px-2.5 py-1 font-mono-code text-xs font-semibold transition ${
                Math.abs(options.speed - sp) < 0.01
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange({ ...options, reverse: !options.reverse, boomerang: false })}
          className={`rounded-xl border p-3.5 text-left transition ${
            options.reverse
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold text-slate-900 dark:text-white">역재생 (Reverse)</div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            영상과 소리를 끝에서 처음으로 거꾸로 재생합니다
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...options, boomerang: !options.boomerang, reverse: false })}
          className={`rounded-xl border p-3.5 text-left transition ${
            options.boomerang
              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
          }`}
        >
          <div className="text-xs font-bold text-slate-900 dark:text-white">부메랑 효과 (Boomerang)</div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            정방향 재생 후 곧바로 역재생을 이어붙여 반복감을 줍니다
          </div>
        </button>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={options.keepAudioPitch}
            disabled={options.muteAudio || options.boomerang}
            onChange={(e) => onChange({ ...options, keepAudioPitch: e.target.checked })}
            className="accent-emerald-500"
          />
          배속 시 목소리 톤(음정) 자연스럽게 유지 (atempo)
        </label>
        <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={options.muteAudio}
            onChange={(e) => onChange({ ...options, muteAudio: e.target.checked })}
            className="accent-emerald-500"
          />
          오디오 음소거 (타임랩스용)
        </label>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Filters & Watermark Panel                                               */
/* -------------------------------------------------------------------------- */
export function FilterPanel({
  options,
  watermarkFile,
  onWatermarkFileChange,
  onChange
}: {
  options: FilterOptions;
  watermarkFile: File | null;
  onWatermarkFileChange: (f: File | null) => void;
  onChange: (next: FilterOptions) => void;
}) {
  const presets: Array<{ id: FilterOptions["preset"]; label: string; swatch: string }> = [
    { id: "none", label: "원본", swatch: "from-slate-400 to-slate-600" },
    { id: "cinematic", label: "시네마틱", swatch: "from-teal-700 to-amber-700" },
    { id: "vivid", label: "선명·생동", swatch: "from-emerald-400 to-cyan-500" },
    { id: "grayscale", label: "흑백 모노", swatch: "from-zinc-300 to-zinc-800" },
    { id: "sepia", label: "세피아", swatch: "from-amber-400 to-amber-900" },
    { id: "vintage", label: "빈티지 필름", swatch: "from-orange-300 to-stone-700" },
    { id: "warm", label: "따뜻하게", swatch: "from-rose-400 to-amber-500" },
    { id: "cool", label: "차갑게", swatch: "from-sky-400 to-indigo-600" }
  ];

  const positions: Array<{ id: FilterOptions["watermarkPosition"]; label: string }> = [
    { id: "top-left", label: "↖" },
    { id: "top-center", label: "↑" },
    { id: "top-right", label: "↗" },
    { id: "center-left", label: "←" },
    { id: "center", label: "●" },
    { id: "center-right", label: "→" },
    { id: "bottom-left", label: "↙" },
    { id: "bottom-center", label: "↓" },
    { id: "bottom-right", label: "↘" }
  ];

  return (
    <div className="space-y-5">
      {/* Color look presets */}
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-200">
          감성 색감 프리셋
        </label>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...options, preset: p.id })}
              className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition ${
                options.preset === p.id
                  ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60"
              }`}
            >
              <span className={`h-6 w-full rounded-lg bg-gradient-to-br ${p.swatch}`} />
              <span className="text-[11px] font-semibold">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { key: "brightness" as const, label: "밝기", min: -0.4, max: 0.4, step: 0.02 },
          { key: "contrast" as const, label: "대비", min: 0.5, max: 2.0, step: 0.05 },
          { key: "saturation" as const, label: "채도", min: 0, max: 2.5, step: 0.05 },
          { key: "blur" as const, label: "블러 (흐림)", min: 0, max: 8, step: 0.5 },
          { key: "sharpen" as const, label: "샤픈 (선명)", min: 0, max: 2, step: 0.1 },
          { key: "fadeInSec" as const, label: "페이드 인 (초)", min: 0, max: 5, step: 0.5 }
        ].map((s) => (
          <div key={s.key}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">{s.label}</span>
              <span className="font-mono-code font-semibold text-emerald-600 dark:text-emerald-400">
                {options[s.key]}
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

      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-600 dark:text-slate-300">페이드 아웃(초)</span>
          <input
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={options.fadeOutSec}
            onChange={(e) => onChange({ ...options, fadeOutSec: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono-code text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={options.denoise}
            onChange={(e) => onChange({ ...options, denoise: e.target.checked })}
            className="accent-emerald-500"
          />
          노이즈 제거 (hqdn3d)
        </label>
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={options.deinterlace}
            onChange={(e) => onChange({ ...options, deinterlace: e.target.checked })}
            className="accent-emerald-500"
          />
          디인터레이스 (yadif)
        </label>
      </div>

      {/* Watermark Section */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            워터마크 합성 (한글 텍스트 · PNG 로고)
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
            {(
              [
                ["none", "없음"],
                ["text", "한글 텍스트"],
                ["image", "이미지 로고"]
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ ...options, watermarkMode: m })}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  options.watermarkMode === m
                    ? "bg-emerald-500 text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {options.watermarkMode !== "none" && (
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <div className="space-y-3">
              {options.watermarkMode === "text" ? (
                <>
                  <input
                    type="text"
                    value={options.watermarkText}
                    onChange={(e) => onChange({ ...options, watermarkText: e.target.value })}
                    placeholder="예: © huny.dev · 무단 배포 금지"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      글자색
                      <input
                        type="color"
                        value={options.watermarkTextColor}
                        onChange={(e) => onChange({ ...options, watermarkTextColor: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={options.watermarkBgEnabled}
                        onChange={(e) => onChange({ ...options, watermarkBgEnabled: e.target.checked })}
                        className="accent-emerald-500"
                      />
                      반투명 다크 배지 배경
                    </label>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-emerald-500/50 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
                    <ImagePlus className="h-4 w-4" />
                    {watermarkFile ? watermarkFile.name : "PNG / WebP 로고 이미지 선택"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => onWatermarkFileChange(e.target.files?.[0] || null)}
                    />
                  </label>
                  {watermarkFile && (
                    <button
                      type="button"
                      onClick={() => onWatermarkFileChange(null)}
                      className="text-xs text-rose-500 hover:underline"
                    >
                      제거
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span>투명도</span>
                    <span className="font-mono-code">{Math.round(options.watermarkOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={options.watermarkOpacity}
                    onChange={(e) => onChange({ ...options, watermarkOpacity: Number(e.target.value) })}
                  />
                </div>
                {options.watermarkMode === "image" && (
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span>로고 크기 (영상 폭 대비)</span>
                      <span className="font-mono-code">{options.watermarkScale}%</span>
                    </div>
                    <input
                      type="range"
                      className="studio-slider w-full"
                      min={8}
                      max={50}
                      step={2}
                      value={options.watermarkScale}
                      onChange={(e) => onChange({ ...options, watermarkScale: Number(e.target.value) })}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 9-grid position picker */}
            <div>
              <div className="mb-1 text-center text-[11px] font-semibold text-slate-500">위치 (9분할)</div>
              <div className="grid grid-cols-3 gap-1">
                {positions.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onChange({ ...options, watermarkPosition: pos.id })}
                    className={`h-8 rounded-lg border text-xs font-bold transition ${
                      options.watermarkPosition === pos.id
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-200 bg-white text-slate-500 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
