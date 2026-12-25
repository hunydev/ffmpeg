import type { MediaKind } from "../../shared/types";

export const VIDEO_EXTENSIONS = new Set([
  "mp4",
  "mov",
  "webm",
  "mkv",
  "avi",
  "flv",
  "m4v",
  "ts",
  "mts",
  "3gp",
  "wmv",
  "mpg",
  "mpeg",
  "ogv"
]);

export const RAW_PCM_EXTENSIONS = new Set(["pcm", "raw", "l16", "ulaw", "alaw", "s16le", "f32le"]);

export const AUDIO_EXTENSIONS = new Set([
  "mp3",
  "wav",
  "m4a",
  "aac",
  "ogg",
  "oga",
  "opus",
  "flac",
  "wma",
  "aiff",
  "aif",
  "amr",
  "mka",
  "pcm",
  "raw",
  "l16",
  "ulaw",
  "alaw",
  "s16le",
  "f32le"
]);

export function isRawPcmExtension(ext: string): boolean {
  return RAW_PCM_EXTENSIONS.has(ext.toLowerCase());
}

export function getPcmBytesPerSample(fmt: string): number {
  switch (fmt) {
    case "u8":
    case "s8":
    case "mulaw":
    case "alaw":
      return 1;
    case "s24le":
      return 3;
    case "s32le":
    case "f32le":
    case "f32be":
      return 4;
    case "s16le":
    case "s16be":
    default:
      return 2;
  }
}

export function estimatePcmDuration(
  byteSize: number,
  sampleRate: number,
  channels: number,
  sampleFormat: string
): number {
  const bps = getPcmBytesPerSample(sampleFormat);
  const bytesPerSec = Math.max(1, sampleRate * channels * bps);
  return byteSize / bytesPerSec;
}

export const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "bmp",
  "tif",
  "tiff",
  "avif",
  "ico"
]);

export const SUBTITLE_EXTENSIONS = new Set(["srt", "vtt", "ass", "ssa"]);

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export function getBaseName(filename: string): string {
  const idx = filename.lastIndexOf(".");
  const raw = idx > 0 ? filename.slice(0, idx) : filename;
  return raw.replace(/[^\w가-힣\-_. ]+/g, "_").trim() || "output";
}

export function detectMediaKind(file: { name: string; type?: string }): MediaKind {
  const ext = getFileExtension(file.name);
  if (ext === "gif") return "video"; // Treat GIF as animated visual usable in video/gif tools
  if (VIDEO_EXTENSIONS.has(ext)) return "video";
  if (AUDIO_EXTENSIONS.has(ext)) return "audio";
  if (IMAGE_EXTENSIONS.has(ext)) return "image";
  if (SUBTITLE_EXTENSIONS.has(ext)) return "subtitle";
  if (file.type?.startsWith("video/")) return "video";
  if (file.type?.startsWith("audio/")) return "audio";
  if (file.type?.startsWith("image/")) return "image";
  return "other";
}

export function getMimeByExt(ext: string): string {
  const map: Record<string, string> = {
    mp4: "video/mp4",
    mov: "video/quicktime",
    webm: "video/webm",
    mkv: "video/x-matroska",
    avi: "video/x-msvideo",
    flv: "video/x-flv",
    ts: "video/mp2t",
    "3gp": "video/3gpp",
    gif: "image/gif",
    webp: "image/webp",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    bmp: "image/bmp",
    tiff: "image/tiff",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    m4a: "audio/mp4",
    aac: "audio/aac",
    ogg: "audio/ogg",
    opus: "audio/opus",
    flac: "audio/flac",
    aiff: "audio/aiff",
    pcm: "audio/L16",
    raw: "application/octet-stream",
    srt: "application/x-subrip",
    vtt: "text/vtt",
    zip: "application/zip"
  };
  return map[ext.toLowerCase()] || "application/octet-stream";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx++;
  }
  return `${value.toFixed(idx === 0 ? 0 : value >= 100 ? 1 : 2)} ${units[idx]}`;
}

export function formatTime(seconds: number | undefined | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return ms > 0 ? `${pad(mins)}:${pad(secs)}.${ms}` : `${pad(mins)}:${pad(secs)}`;
}

export function formatFfmpegTimestamp(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = (safe % 60).toFixed(3);
  const pad = (n: number) => String(n).padStart(2, "0");
  const secParts = secs.split(".");
  return `${pad(hrs)}:${pad(mins)}:${secParts[0].padStart(2, "0")}.${secParts[1]}`;
}

export function formatCommandLine(args: string[]): string {
  return (
    "ffmpeg " +
    args
      .map((arg) => {
        if (/[\s"'$`\\;&|<>()]/.test(arg)) {
          return `"${arg.replace(/"/g, '\\"')}"`;
        }
        return arg;
      })
      .join(" ")
  );
}

export function parseShellArgs(input: string): string[] {
  const trimmed = input.trim().replace(/^ffmpeg\s+/i, "");
  const args: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;
  let escape = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        args.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) {
    args.push(current);
  }
  return args;
}

export function translateFfmpegError(rawMessage: string, logs: string[]): string {
  const combined = `${rawMessage}\n${logs.slice(-15).join("\n")}`;

  if (/not divisible by 2|width not divisible|height not divisible/i.test(combined)) {
    return "영상의 가로 또는 세로 해상도가 홀수여서 H.264 인코딩이 거부되었습니다. 해상도를 짝수로 맞추거나 리사이즈 옵션을 선택해 주세요.";
  }
  if (/does not contain any stream|matches no streams|Stream map .* matches no streams/i.test(combined)) {
    return "입력 파일에 선택한 작업에 필요한 스트림(영상·오디오 또는 자막)이 들어있지 않습니다. 예를 들어 소리가 없는 영상에서 오디오 추출을 시도했거나 자막 트랙이 없는 파일일 수 있습니다.";
  }
  if (/Out of memory|memory access out of bounds|Cannot enlarge memory|RangeError/i.test(combined)) {
    return "브라우저 메모리(WASM 2GB 한도)가 부족합니다. 해상도를 720p 이하로 낮추거나 구간을 나누어 처리하거나, 상단 엔진 설정에서 싱글스레드 모드로 전환해 보세요.";
  }
  if (/Invalid data found when processing input/i.test(combined)) {
    return "입력 파일이 손상되었거나 FFmpeg가 읽을 수 없는 형식입니다. 파일 확장자와 실제 포맷을 확인해 주세요.";
  }
  if (/Unknown encoder|Encoder .* not found/i.test(combined)) {
    return "브라우저용 FFmpeg.wasm 빌드에 포함되지 않은 코덱입니다. H.264(MP4), VP8/VP9(WebM), AAC, MP3, Opus 등 지원 코덱으로 변경해 주세요.";
  }
  if (/Could not find tag for codec|not currently supported in container/i.test(combined)) {
    return "선택한 비디오/오디오 코덱과 출력 컨테이너 포맷이 서로 호환되지 않습니다. 코덱을 '자동(권장)'으로 두면 가장 알맞은 조합을 자동으로 선택합니다.";
  }
  if (/terminated|abort/i.test(combined)) {
    return "작업이 사용자에 의해 중단되었거나 엔진이 재초기화되었습니다.";
  }

  const lastErrorLine = [...logs]
    .reverse()
    .find((line) => /error|invalid|failed|unable|could not/i.test(line));
  if (lastErrorLine) {
    return `처리 중 오류가 발생했습니다: ${lastErrorLine.slice(0, 180)}`;
  }
  return rawMessage || "미디어 처리 중 알 수 없는 오류가 발생했습니다.";
}
