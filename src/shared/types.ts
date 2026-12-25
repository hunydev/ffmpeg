export type ToolCategory = "convert" | "video" | "audio" | "pro";

export type ToolId =
  | "convert"
  | "compress"
  | "gif"
  | "trim"
  | "transform"
  | "speed"
  | "filters"
  | "merge"
  | "subtitles"
  | "audio-extract"
  | "audio-studio"
  | "frames"
  | "inspect"
  | "cli";

export type MediaKind = "video" | "audio" | "image" | "subtitle" | "other";

export type EngineMode = "auto" | "mt" | "st";

export type EngineStatus =
  | "idle"
  | "loading"
  | "ready"
  | "running"
  | "error";

export interface EngineState {
  status: EngineStatus;
  mode: "mt" | "st";
  preferredMode: EngineMode;
  crossOriginIsolated: boolean;
  loadProgress: number; // 0..1
  loadMessage: string;
  cached: boolean;
  error: string | null;
}

export interface MediaFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  ext: string;
  kind: MediaKind;
  objectUrl: string;
  duration?: number;
  width?: number;
  height?: number;
  hasAudio?: boolean;
  hasVideo?: boolean;
}

export interface ProbeStreamInfo {
  index: string;
  type: "video" | "audio" | "subtitle" | "data";
  codec: string;
  details: string;
}

export interface MediaProbeReport {
  filename: string;
  size: number;
  container: string;
  durationSec: number | null;
  durationText: string | null;
  bitrateKbps: number | null;
  video?: {
    codec: string;
    resolution: string;
    width: number | null;
    height: number | null;
    fps: string | null;
    pixelFormat: string | null;
    bitrate: string | null;
  };
  audio?: {
    codec: string;
    sampleRate: string | null;
    channels: string | null;
    bitrate: string | null;
  };
  streams: ProbeStreamInfo[];
  metadata: Record<string, string>;
  rawOutput: string;
}

export interface OutputArtifact {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  originalSize?: number;
  blob: Blob;
  url: string;
  kind: MediaKind;
  command: string;
  elapsedMs: number;
  createdAt: number;
}

export interface ToolDefinition {
  id: ToolId;
  category: ToolCategory;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  accepts: MediaKind[];
  multiFile: boolean;
  badge?: string;
}

export type PcmSampleFormat =
  | "s16le"
  | "s16be"
  | "f32le"
  | "f32be"
  | "s24le"
  | "s32le"
  | "u8"
  | "s8"
  | "mulaw"
  | "alaw";

export interface RawPcmInputConfig {
  enabled: boolean;
  sampleFormat: PcmSampleFormat;
  sampleRate: number;
  channels: 1 | 2;
}

export interface ConvertOptions {
  targetFormat: string;
  videoCodec: "auto" | "libx264" | "libvpx" | "libvpx-vp9" | "mpeg4" | "copy";
  audioCodec: "auto" | "aac" | "libmp3lame" | "libopus" | "libvorbis" | "flac" | "pcm_s16le" | "copy" | "none";
  qualityCrf: number; // 18..36
  resolution: "original" | "2160" | "1440" | "1080" | "720" | "480" | "360";
  fps: "original" | "60" | "30" | "24" | "15";
  audioBitrate: "320k" | "256k" | "192k" | "128k" | "96k" | "64k";
  audioSampleRate: "original" | "48000" | "44100" | "24000" | "16000" | "8000";
  audioChannels: "original" | "2" | "1";
  pcmOutputFormat: PcmSampleFormat;
  preset: "ultrafast" | "veryfast" | "fast" | "medium";
}

export interface CompressOptions {
  mode: "preset" | "target-mb" | "crf";
  presetId: "kakao-8mb" | "discord-25mb" | "web-balanced" | "high-quality" | "ultra-compact";
  targetSizeMb: number;
  crf: number;
  maxHeight: "original" | "1080" | "720" | "480" | "360";
  fps: "original" | "30" | "24";
  audioBitrate: "128k" | "96k" | "64k" | "mute";
}

export interface GifOptions {
  format: "gif" | "webp";
  startTime: number;
  endTime: number;
  useRange: boolean;
  fps: number;
  width: number;
  quality: "high" | "medium" | "small";
  dither: "bayer" | "floyd_steinberg" | "none";
  loop: number; // 0 = infinite
}

export interface TrimOptions {
  startTime: number;
  endTime: number;
  accurateMode: boolean; // false = -c copy (lossless fast), true = re-encode exact
  outputFormat: "same" | "mp4" | "mp3" | "wav";
}

export interface TransformOptions {
  aspectPreset: "original" | "16:9" | "9:16" | "1:1" | "4:5" | "4:3" | "custom";
  fitMode: "crop" | "pad-black" | "pad-white" | "pad-blur" | "stretch";
  width: number;
  height: number;
  keepAspect: boolean;
  useCustomCrop: boolean;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
}

export interface SpeedOptions {
  speed: number; // 0.25 .. 4.0
  reverse: boolean;
  boomerang: boolean;
  keepAudioPitch: boolean;
  muteAudio: boolean;
}

export interface FilterOptions {
  preset: "none" | "grayscale" | "sepia" | "cinematic" | "vivid" | "cool" | "warm" | "vintage";
  brightness: number; // -0.5 .. 0.5
  contrast: number; // 0.5 .. 2.0
  saturation: number; // 0 .. 2.5
  gamma: number; // 0.5 .. 2.0
  blur: number; // 0 .. 10
  sharpen: number; // 0 .. 2
  denoise: boolean;
  deinterlace: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  watermarkMode: "none" | "text" | "image";
  watermarkText: string;
  watermarkTextColor: string;
  watermarkBgEnabled: boolean;
  watermarkPosition:
    | "top-left"
    | "top-center"
    | "top-right"
    | "center-left"
    | "center"
    | "center-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";
  watermarkOpacity: number; // 0.1 .. 1.0
  watermarkScale: number; // 10 .. 50 (% of width)
}

export interface MergeOptions {
  mode: "reencode" | "copy";
  targetWidth: number;
  targetHeight: number;
  fps: number;
  outputType: "video" | "audio";
  audioFormat: "mp3" | "wav" | "m4a";
}

export interface SubtitleOptions {
  action: "mux-soft" | "extract" | "burn-banner";
  extractFormat: "srt" | "vtt";
  outputContainer: "mp4" | "mkv";
  language: string;
  bannerText: string;
  bannerSubtext: string;
  bannerPosition: "bottom" | "top";
}

export interface AudioExtractOptions {
  action: "extract" | "mute" | "replace-audio" | "mix-bgm";
  format: "mp3" | "wav" | "m4a" | "flac" | "ogg" | "opus";
  bitrate: "320k" | "256k" | "192k" | "128k" | "96k";
  sampleRate: "original" | "48000" | "44100" | "22050";
  originalVolume: number; // 0 .. 2
  bgmVolume: number; // 0 .. 2
  loopBgm: boolean;
}

export interface AudioStudioOptions {
  format: "mp3" | "wav" | "m4a" | "flac" | "ogg" | "opus";
  bitrate: "320k" | "256k" | "192k" | "128k" | "96k";
  sampleRate: "original" | "48000" | "44100" | "22050";
  channels: "original" | "2" | "1";
  volumeDb: number; // -20 .. +20
  normalize: boolean;
  fadeInSec: number;
  fadeOutSec: number;
  bassDb: number; // -12 .. +12
  trebleDb: number; // -12 .. +12
  speed: number; // 0.5 .. 2.0
  reverse: boolean;
  echo: boolean;
  useTrim: boolean;
  startTime: number;
  endTime: number;
}

export interface FramesOptions {
  mode: "snapshot" | "interval" | "images-to-video";
  snapshotTime: number;
  intervalSec: number;
  maxFrames: number;
  imageFormat: "png" | "jpg" | "webp";
  jpgQuality: number; // 2..15 (lower is better)
  slideDurationSec: number;
  slideWidth: number;
  slideHeight: number;
  slideFps: number;
}

export interface MetadataEditOptions {
  stripAll: boolean;
  title: string;
  artist: string;
  album: string;
  comment: string;
  year: string;
}

export interface BuiltCommand {
  args: string[];
  outputName: string;
  outputMime: string;
  outputKind: MediaKind;
  summary: string;
  multiOutputPattern?: string;
}

export interface ToolUsageRecord {
  count: number;
  lastUsedAt: number;
}

export type ToolUsageMap = Partial<Record<ToolId, ToolUsageRecord>>;

export interface SavedPreset {
  id: string;
  name: string;
  toolId: ToolId;
  options: unknown;
  rawPcm?: RawPcmInputConfig;
  createdAt: number;
}

export interface QuickRecipe {
  id: string;
  title: string;
  subtitle: string;
  toolId: ToolId;
  accent: "emerald" | "cyan" | "amber" | "violet" | "rose";
  keywords: string[];
  recommendedFor?: MediaKind[];
  patch: Record<string, unknown>;
  rawPcmPatch?: Partial<RawPcmInputConfig>;
}
