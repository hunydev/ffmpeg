import type {
  QuickRecipe,
  SavedPreset,
  ToolId,
  ToolUsageMap
} from "../../shared/types";

const KEY_PINNED = "ffmpeg-huny-pinned-tools-v1";
const KEY_USAGE = "ffmpeg-huny-tool-usage-v1";
const KEY_PRESETS = "ffmpeg-huny-saved-presets-v1";

export const DEFAULT_PINNED_TOOLS: ToolId[] = [
  "convert",
  "compress",
  "gif",
  "audio-extract"
];

export const QUICK_RECIPES: QuickRecipe[] = [
  {
    id: "kakao-8mb",
    title: "카톡 · 메신저 8MB 압축",
    subtitle: "큰 영상을 8MB 이하 MP4로 자동 맞춤",
    toolId: "compress",
    accent: "emerald",
    keywords: ["카톡", "카카오톡", "압축", "용량", "8mb", "줄이기", "메신저"],
    recommendedFor: ["video"],
    patch: { mode: "preset", presetId: "kakao-8mb" }
  },
  {
    id: "shorts-blur",
    title: "가로 영상 → 쇼츠·릴스 9:16",
    subtitle: "세로 9:16 비율 + 감성 블러 배경 자동 채우기",
    toolId: "transform",
    accent: "violet",
    keywords: ["쇼츠", "릴스", "틱톡", "9:16", "세로", "블러", "비율"],
    recommendedFor: ["video", "image"],
    patch: { aspectPreset: "9:16", fitMode: "pad-blur" }
  },
  {
    id: "hq-gif",
    title: "고화질 GIF 움짤 뽑기",
    subtitle: "2-Pass 팔레트 12fps · 480px 선명한 움짤",
    toolId: "gif",
    accent: "amber",
    keywords: ["gif", "움짤", "짤", "애니메이션", "webp"],
    recommendedFor: ["video"],
    patch: { format: "gif", fps: 12, width: 480, quality: "high" }
  },
  {
    id: "extract-mp3",
    title: "영상에서 MP3 음원 추출",
    subtitle: "192kbps 표준 음질 MP3 파일로 바로 저장",
    toolId: "audio-extract",
    accent: "cyan",
    keywords: ["mp3", "음원", "추출", "소리", "오디오", "노래"],
    recommendedFor: ["video"],
    patch: { action: "extract", format: "mp3", bitrate: "192k" }
  },
  {
    id: "mute-instant",
    title: "영상 소리 1초 무손실 제거",
    subtitle: "화질 저하·재인코딩 없이 소리만 깔끔하게 삭제",
    toolId: "audio-extract",
    accent: "rose",
    keywords: ["음소거", "무음", "소리 제거", "소리 없애기", "mute"],
    recommendedFor: ["video"],
    patch: { action: "mute" }
  },
  {
    id: "raw-pcm-wav",
    title: "AI Raw PCM → WAV 변환",
    subtitle: "16kHz Mono s16le 원시 PCM을 재생 가능한 WAV로",
    toolId: "convert",
    accent: "cyan",
    keywords: ["pcm", "raw", "stt", "tts", "gemini", "whisper", "wav", "원시"],
    recommendedFor: ["audio", "other"],
    patch: { targetFormat: "wav" },
    rawPcmPatch: { enabled: true, sampleFormat: "s16le", sampleRate: 16000, channels: 1 }
  },
  {
    id: "youtube-loudnorm",
    title: "유튜브 음량(-14 LUFS) 정규화",
    subtitle: "작거나 불균일한 녹음 음량을 방송 표준으로 자동 보정",
    toolId: "audio-studio",
    accent: "emerald",
    keywords: ["정규화", "음량", "목소리", "크게", "loudnorm", "유튜브", "팟캐스트"],
    recommendedFor: ["audio", "video"],
    patch: { normalize: true, format: "mp3", bitrate: "192k" }
  },
  {
    id: "privacy-strip",
    title: "영상·사진 개인정보 메타데이터 삭제",
    subtitle: "촬영 기기·GPS·인코더 흔적을 무손실로 완전 정리",
    toolId: "inspect",
    accent: "rose",
    keywords: ["메타데이터", "개인정보", "gps", "exif", "삭제", "프라이버시"],
    recommendedFor: ["video", "audio", "image"],
    patch: { stripAll: true }
  }
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPinnedTools(): ToolId[] {
  const stored = safeReadJson<ToolId[] | null>(KEY_PINNED, null);
  if (!Array.isArray(stored)) return [...DEFAULT_PINNED_TOOLS];
  return stored;
}

export function savePinnedTools(list: ToolId[]): void {
  safeWriteJson(KEY_PINNED, list);
}

export function togglePinnedTool(list: ToolId[], id: ToolId): ToolId[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [id, ...list];
}

export function movePinnedTool(list: ToolId[], id: ToolId, dir: -1 | 1): ToolId[] {
  const idx = list.indexOf(id);
  if (idx < 0) return list;
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = [...list];
  [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
  return copy;
}

export function loadToolUsage(): ToolUsageMap {
  return safeReadJson<ToolUsageMap>(KEY_USAGE, {});
}

export function recordToolUsage(current: ToolUsageMap, id: ToolId, now = Date.now()): ToolUsageMap {
  const prev = current[id] || { count: 0, lastUsedAt: 0 };
  const next: ToolUsageMap = {
    ...current,
    [id]: {
      count: prev.count + 1,
      lastUsedAt: now
    }
  };
  safeWriteJson(KEY_USAGE, next);
  return next;
}

export function clearToolUsage(): ToolUsageMap {
  safeWriteJson(KEY_USAGE, {});
  return {};
}

export function getFrequentTools(usage: ToolUsageMap, limit = 5): Array<{ id: ToolId; count: number; lastUsedAt: number }> {
  return (Object.entries(usage) as Array<[ToolId, { count: number; lastUsedAt: number }]>)
    .filter(([, rec]) => rec && rec.count > 0)
    .sort((a, b) => b[1].count - a[1].count || b[1].lastUsedAt - a[1].lastUsedAt)
    .slice(0, limit)
    .map(([id, rec]) => ({ id, count: rec.count, lastUsedAt: rec.lastUsedAt }));
}

export function loadSavedPresets(): SavedPreset[] {
  const list = safeReadJson<SavedPreset[]>(KEY_PRESETS, []);
  return Array.isArray(list) ? list : [];
}

export function savePresetsList(list: SavedPreset[]): void {
  safeWriteJson(KEY_PRESETS, list);
}
