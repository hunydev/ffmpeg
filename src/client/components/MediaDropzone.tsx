import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  Volume2,
  VolumeX
} from "lucide-react";
import type { MediaFileItem, ToolDefinition, ToolId } from "../../shared/types";
import { formatBytes, formatTime } from "../lib/formatters";
import { getToolById, recommendToolsForKind } from "../lib/toolsCatalog";

interface MediaDropzoneProps {
  files: MediaFileItem[];
  activeTool: ToolDefinition;
  generatingSample: boolean;
  pcmPreviewUrl?: string | null;
  rawPcmEnabled?: boolean;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onClearFiles: () => void;
  onMoveFile: (id: string, dir: -1 | 1) => void;
  onGenerateSampleVideo: () => void;
  onGenerateSampleAudio: () => void;
  onSelectTool: (id: ToolId) => void;
  onPlayTimeChange: (sec: number) => void;
}

export function MediaDropzone({
  files,
  activeTool,
  generatingSample,
  pcmPreviewUrl,
  rawPcmEnabled,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  onMoveFile,
  onGenerateSampleVideo,
  onGenerateSampleAudio,
  onSelectTool,
  onPlayTimeChange
}: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const primary = files[0] || null;
  const recommendedIds = primary
    ? recommendToolsForKind(primary.kind).filter((id) => id !== activeTool.id)
    : [];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  const acceptHint = activeTool.multiFile
    ? "여러 파일 동시 선택·드래그 가능"
    : "MP4 · MOV · WebM · MKV · AVI · MP3 · WAV · FLAC · PNG · JPG · GIF 등 모든 FFmpeg 포맷";

  if (!primary) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragging
            ? "border-emerald-400 bg-emerald-500/10"
            : "border-slate-300 bg-white/80 hover:border-emerald-500/60 dark:border-slate-700/90 dark:bg-slate-900/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={activeTool.multiFile}
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onAddFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        <div className="mx-auto flex max-w-xl flex-col items-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-500 ring-1 ring-emerald-500/30">
            <UploadCloud className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
            미디어 파일을 여기에 끌어다 놓거나 선택하세요
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{acceptHint}</p>

          <div className="mt-5 flex w-full flex-col items-stretch justify-center gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              파일 선택하기
            </button>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                disabled={generatingSample}
                onClick={onGenerateSampleVideo}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:text-emerald-300"
              >
                {generatingSample ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-500" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                )}
                <span className="truncate">샘플 영상 체험</span>
              </button>

              <button
                type="button"
                disabled={generatingSample}
                onClick={onGenerateSampleAudio}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-cyan-500/50 hover:text-cyan-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:text-cyan-300"
              >
                <AudioLines className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
                <span className="truncate">샘플 오디오 체험</span>
              </button>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-slate-400 dark:text-slate-500">
            모든 파일은 사용자의 기기 메모리 안에서만 처리되며 외부 서버로 절대 전송되지 않습니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border bg-white/90 p-4 shadow-sm transition dark:bg-slate-900/60 ${
        dragging
          ? "border-emerald-400 ring-2 ring-emerald-500/30"
          : "border-slate-200/90 dark:border-slate-800/90"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple={activeTool.multiFile}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(e.target.files);
            e.target.value = "";
          }
        }}
      />

      {/* Top file header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            {primary.kind === "audio" ? (
              <AudioLines className="h-4 w-4" />
            ) : primary.kind === "image" ? (
              <ImageIcon className="h-4 w-4" />
            ) : (
              <Film className="h-4 w-4" />
            )}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="max-w-[240px] truncate text-sm font-bold text-slate-900 dark:text-white sm:max-w-[380px]">
                {primary.name}
              </span>
              {files.length > 1 && (
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                  +{files.length - 1}개 파일
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-code font-semibold uppercase dark:bg-slate-800">
                {primary.ext || "FILE"}
              </span>
              <span>{formatBytes(primary.size)}</span>
              {primary.width && primary.height && (
                <span>
                  {primary.width} × {primary.height}
                </span>
              )}
              {primary.duration !== undefined && <span>길이 {formatTime(primary.duration)}</span>}
              {primary.kind === "video" && primary.hasAudio === false && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <VolumeX className="h-3 w-3" /> 오디오 없음
                </span>
              )}
              {primary.kind === "video" && primary.hasAudio === true && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Volume2 className="h-3 w-3" /> 오디오 포함
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" />
            {activeTool.multiFile ? "파일 추가" : "다른 파일"}
          </button>
          <button
            type="button"
            onClick={onClearFiles}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-rose-400/50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            비우기
          </button>
        </div>
      </div>

      {/* Live Preview Player */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-950 dark:border-slate-800">
        {primary.kind === "video" && primary.ext !== "gif" ? (
          <video
            key={primary.objectUrl}
            src={primary.objectUrl}
            controls
            playsInline
            onTimeUpdate={(e) => onPlayTimeChange(e.currentTarget.currentTime)}
            className="mx-auto max-h-[240px] w-full object-contain sm:max-h-[300px]"
          />
        ) : primary.kind === "audio" || rawPcmEnabled ? (
          <div className="flex flex-col items-center justify-center gap-3 bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
              <AudioLines className="h-4 w-4" />
              <span>
                {rawPcmEnabled
                  ? pcmPreviewUrl
                    ? "Raw PCM 실시간 WAV 미리듣기 (아래 설정 변경 시 즉시 반영)"
                    : "Raw PCM 파일 (선택한 포맷은 변환 후 미리듣기 가능)"
                  : "오디오 미리듣기"}
              </span>
            </div>
            {(!rawPcmEnabled || pcmPreviewUrl) ? (
              <audio
                key={rawPcmEnabled ? pcmPreviewUrl || primary.objectUrl : primary.objectUrl}
                src={rawPcmEnabled && pcmPreviewUrl ? pcmPreviewUrl : primary.objectUrl}
                controls
                onTimeUpdate={(e) => onPlayTimeChange(e.currentTarget.currentTime)}
                className="w-full max-w-lg"
              />
            ) : (
              <p className="text-[11px] text-slate-400">
                아래에서 WAV / MP3 등 원하는 포맷을 선택하고 변환을 실행하면 즉시 재생할 수 있습니다.
              </p>
            )}
          </div>
        ) : (
          <img
            src={primary.objectUrl}
            alt={primary.name}
            className="mx-auto max-h-[280px] object-contain"
          />
        )}
      </div>

      {/* Multi-file queue list */}
      {files.length > 1 && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>업로드된 파일 목록 ({files.length}개) — 병합·슬라이드쇼는 이 순서대로 처리됩니다</span>
          </div>
          {files.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-xs dark:bg-slate-900"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono-code text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {idx + 1}
                </span>
                <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                  {item.name}
                </span>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {formatBytes(item.size)}
                  {item.duration ? ` · ${formatTime(item.duration)}` : ""}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onMoveFile(item.id, -1)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === files.length - 1}
                  onClick={() => onMoveFile(item.id, 1)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFile(item.id)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Smart tool recommendation chips */}
      {recommendedIds.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
          <span className="text-[11px] font-medium text-slate-400">이 파일로 바로 할 수 있는 작업:</span>
          {recommendedIds.slice(0, 4).map((tid) => {
            const t = getToolById(tid);
            return (
              <button
                key={tid}
                type="button"
                onClick={() => onSelectTool(tid)}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-emerald-500/15 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-emerald-300"
              >
                {t.shortTitle}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
