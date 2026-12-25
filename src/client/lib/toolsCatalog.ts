import type {
  AudioExtractOptions,
  AudioStudioOptions,
  CompressOptions,
  ConvertOptions,
  FilterOptions,
  FramesOptions,
  GifOptions,
  MediaKind,
  MergeOptions,
  MetadataEditOptions,
  RawPcmInputConfig,
  SpeedOptions,
  SubtitleOptions,
  ToolCategory,
  ToolDefinition,
  ToolId,
  TransformOptions,
  TrimOptions
} from "../../shared/types";

export const TOOL_CATEGORIES: Array<{
  id: ToolCategory;
  label: string;
  description: string;
}> = [
  {
    id: "convert",
    label: "변환 & 압축",
    description: "포맷 변환, 용량 줄이기, 움짤 만들기"
  },
  {
    id: "video",
    label: "영상 편집",
    description: "자르기, 비율·회전, 배속, 색감·워터마크, 병합, 자막"
  },
  {
    id: "audio",
    label: "오디오 스튜디오",
    description: "음원 추출, 음소거, BGM 믹싱, 음량·EQ·정규화"
  },
  {
    id: "pro",
    label: "추출 · 분석 · 전문가",
    description: "프레임 캡처, 슬라이드쇼, 정보 분석, 직접 CLI"
  }
];

export const TOOLS_CATALOG: ToolDefinition[] = [
  {
    id: "convert",
    category: "convert",
    title: "만능 포맷 변환기",
    shortTitle: "포맷 변환",
    tagline: "영상 · 오디오 · 이미지 어떤 포맷이든 원하는 형식으로",
    description:
      "MP4, WebM, MOV, MKV, AVI부터 MP3, WAV, M4A, FLAC, Opus, PNG, JPG, WebP까지 클릭 몇 번으로 변환합니다. 여러 파일을 한 번에 변환할 수 있습니다.",
    accepts: ["video", "audio", "image"],
    multiFile: true,
    badge: "인기"
  },
  {
    id: "compress",
    category: "convert",
    title: "스마트 용량 압축",
    shortTitle: "용량 압축",
    tagline: "카톡(8MB)·디스코드(25MB) 맞춤 또는 목표 용량(MB) 자동 계산",
    description:
      "화질 손실을 최소화하면서 영상 파일 크기를 확 줄입니다. 목표 용량(MB)을 적으면 비트레이트를 자동으로 역산해 맞춰줍니다.",
    accepts: ["video"],
    multiFile: true,
    badge: "추천"
  },
  {
    id: "gif",
    category: "convert",
    title: "고화질 GIF · WebP 움짤",
    shortTitle: "GIF 움짤",
    tagline: "2-Pass 팔레트 최적화로 계단 현상 없는 선명한 움짤",
    description:
      "원하는 구간만 골라 선명한 GIF 또는 초경량 애니메이션 WebP로 변환합니다. FPS·가로 크기·디더링을 직관적으로 조절하세요.",
    accepts: ["video"],
    multiFile: false
  },
  {
    id: "trim",
    category: "video",
    title: "영상·오디오 자르기",
    shortTitle: "자르기",
    tagline: "타임라인 슬라이더로 구간 선택 · 초고속 무손실 커팅 지원",
    description:
      "영상을 보면서 시작·종료 지점을 지정해 필요한 부분만 깔끔하게 추출합니다. 재인코딩 없는 초고속 무손실 자르기와 프레임 단위 정밀 자르기를 선택할 수 있습니다.",
    accepts: ["video", "audio"],
    multiFile: false
  },
  {
    id: "transform",
    category: "video",
    title: "크기 · SNS 비율 · 회전",
    shortTitle: "비율·회전",
    tagline: "유튜브 16:9, 쇼츠·릴스 9:16, 인스타 1:1 원클릭 변환",
    description:
      "세로 영상을 가로로(블러 배경 채우기), 가로 영상을 쇼츠 비율로(중앙 크롭), 또는 90° 회전·좌우반전·직접 자르기(Crop)까지 한 번에 처리합니다.",
    accepts: ["video", "image"],
    multiFile: false
  },
  {
    id: "speed",
    category: "video",
    title: "배속 · 슬로우 · 역재생",
    shortTitle: "배속·역재생",
    tagline: "0.25배속 슬로우부터 4배속 타임랩스, 부메랑 효과까지",
    description:
      "영상과 오디오 속도를 자연스럽게 조절하거나 거꾸로 재생합니다. 정재생 뒤 역재생을 이어붙이는 SNS 부메랑 효과도 원클릭으로 만들 수 있습니다.",
    accepts: ["video"],
    multiFile: false
  },
  {
    id: "filters",
    category: "video",
    title: "색감 · 필터 · 워터마크",
    shortTitle: "필터·워터마크",
    tagline: "감성 색감 프리셋 + 한글 텍스트·로고 워터마크 합성",
    description:
      "밝기·대비·채도 보정, 흑백/시네마틱/빈티지 룩, 블러·샤픈·노이즈 제거, 페이드 인/아웃과 함께 한글 텍스트 또는 PNG 로고 워터마크를 원하는 위치에 올립니다.",
    accepts: ["video", "image"],
    multiFile: false,
    badge: "한글 지원"
  },
  {
    id: "merge",
    category: "video",
    title: "영상 · 오디오 합치기",
    shortTitle: "이어붙이기",
    tagline: "여러 클립의 순서를 정해 하나의 완성 파일로 병합",
    description:
      "해상도나 코덱이 다른 영상도 자동으로 규격을 통일해 안전하게 이어붙이거나, 같은 포맷의 파일을 무손실로 초고속 병합합니다.",
    accepts: ["video", "audio"],
    multiFile: true
  },
  {
    id: "subtitles",
    category: "video",
    title: "자막 합치기 · 추출",
    shortTitle: "자막 도구",
    tagline: "SRT/VTT 자막 트랙 추가, 내장 자막 추출, 한글 배너 캡션",
    description:
      "외부 .srt / .vtt 자막 파일을 영상에 소프트 자막 트랙으로 삽입하거나, 영상 속 자막을 추출하거나, 상·하단 한글 배너 캡션을 직접 영상에 입힙니다.",
    accepts: ["video"],
    multiFile: false
  },
  {
    id: "audio-extract",
    category: "audio",
    title: "오디오 추출 · 음소거 · BGM",
    shortTitle: "추출·BGM",
    tagline: "영상에서 소리만 빼기, 소리 없애기, 배경음악 깔기",
    description:
      "영상의 음원만 MP3/WAV/FLAC으로 추출하거나, 소리를 무손실로 완전히 제거하거나, 새 오디오로 교체·BGM 믹싱(원음/BGM 볼륨 밸런스)까지 해결합니다.",
    accepts: ["video"],
    multiFile: true
  },
  {
    id: "audio-studio",
    category: "audio",
    title: "오디오 마스터링 스튜디오",
    shortTitle: "오디오 편집",
    tagline: "음량 증폭, 유튜브 -14 LUFS 정규화, EQ, 페이드, 배속",
    description:
      "작은 목소리 키우기, 방송 표준 라우드니스 정규화(loudnorm), 저음·고음 EQ, 에코, 페이드 인/아웃, 모노/스테레오 및 샘플레이트 변환을 지원합니다.",
    accepts: ["audio", "video"],
    multiFile: false
  },
  {
    id: "frames",
    category: "pro",
    title: "프레임 추출 & 슬라이드쇼",
    shortTitle: "프레임·슬라이드",
    tagline: "영상에서 고화질 장면 캡처(ZIP) · 사진 여러 장으로 영상 제작",
    description:
      "특정 시점의 고화질 스냅샷을 뽑거나 매 N초마다 프레임을 일괄 추출(ZIP)합니다. 반대로 여러 장의 이미지와 BGM을 합쳐 슬라이드쇼 MP4 영상도 만들 수 있습니다.",
    accepts: ["video", "image"],
    multiFile: true
  },
  {
    id: "inspect",
    category: "pro",
    title: "미디어 분석 & 메타데이터",
    shortTitle: "정보·메타데이터",
    tagline: "코덱·비트레이트·스트림 정밀 해부 및 개인정보 메타데이터 삭제",
    description:
      "파일 내부의 비디오/오디오 코덱, 픽셀 포맷, FPS, 샘플레이트, 태그를 한눈에 확인하고, 위치·촬영기기 등 메타데이터를 깨끗이 제거하거나 제목·아티스트를 수정합니다.",
    accepts: ["video", "audio", "image"],
    multiFile: false
  },
  {
    id: "cli",
    category: "pro",
    title: "전문가 커스텀 CLI",
    shortTitle: "커스텀 CLI",
    tagline: "FFmpeg.wasm의 모든 필터와 옵션을 제한 없이 직접 실행",
    description:
      "GUI 도구에서 생성된 명령어를 바로 가져와 수정하거나, 여러 입력 파일과 복잡한 filter_complex 명령어를 브라우저 로컬에서 그대로 실행합니다.",
    accepts: ["video", "audio", "image", "subtitle", "other"],
    multiFile: true,
    badge: "PRO"
  }
];

export function getToolById(id: ToolId): ToolDefinition {
  return TOOLS_CATALOG.find((t) => t.id === id) || TOOLS_CATALOG[0];
}

export function recommendToolsForKind(kind: MediaKind): ToolId[] {
  switch (kind) {
    case "audio":
      return ["audio-studio", "convert", "trim", "merge", "inspect"];
    case "image":
      return ["convert", "frames", "transform", "filters", "inspect"];
    case "video":
    default:
      return ["convert", "compress", "gif", "trim", "audio-extract"];
  }
}

export const DEFAULT_RAW_PCM_INPUT: RawPcmInputConfig = {
  enabled: false,
  sampleFormat: "s16le",
  sampleRate: 16000,
  channels: 1
};

export const DEFAULT_CONVERT_OPTIONS: ConvertOptions = {
  targetFormat: "mp4",
  videoCodec: "auto",
  audioCodec: "auto",
  qualityCrf: 23,
  resolution: "original",
  fps: "original",
  audioBitrate: "192k",
  audioSampleRate: "original",
  audioChannels: "original",
  pcmOutputFormat: "s16le",
  preset: "veryfast"
};

export const DEFAULT_COMPRESS_OPTIONS: CompressOptions = {
  mode: "preset",
  presetId: "web-balanced",
  targetSizeMb: 8,
  crf: 28,
  maxHeight: "720",
  fps: "30",
  audioBitrate: "96k"
};

export const DEFAULT_GIF_OPTIONS: GifOptions = {
  format: "gif",
  startTime: 0,
  endTime: 5,
  useRange: false,
  fps: 12,
  width: 480,
  quality: "high",
  dither: "bayer",
  loop: 0
};

export const DEFAULT_TRIM_OPTIONS: TrimOptions = {
  startTime: 0,
  endTime: 10,
  accurateMode: true,
  outputFormat: "same"
};

export const DEFAULT_TRANSFORM_OPTIONS: TransformOptions = {
  aspectPreset: "16:9",
  fitMode: "pad-blur",
  width: 1280,
  height: 720,
  keepAspect: true,
  useCustomCrop: false,
  cropX: 0,
  cropY: 0,
  cropW: 640,
  cropH: 360,
  rotation: 0,
  flipH: false,
  flipV: false
};

export const DEFAULT_SPEED_OPTIONS: SpeedOptions = {
  speed: 1.5,
  reverse: false,
  boomerang: false,
  keepAudioPitch: true,
  muteAudio: false
};

export const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  preset: "none",
  brightness: 0,
  contrast: 1,
  saturation: 1,
  gamma: 1,
  blur: 0,
  sharpen: 0,
  denoise: false,
  deinterlace: false,
  fadeInSec: 0,
  fadeOutSec: 0,
  watermarkMode: "none",
  watermarkText: "ffmpeg.huny.dev",
  watermarkTextColor: "#ffffff",
  watermarkBgEnabled: true,
  watermarkPosition: "bottom-right",
  watermarkOpacity: 0.9,
  watermarkScale: 20
};

export const DEFAULT_MERGE_OPTIONS: MergeOptions = {
  mode: "reencode",
  targetWidth: 1280,
  targetHeight: 720,
  fps: 30,
  outputType: "video",
  audioFormat: "mp3"
};

export const DEFAULT_SUBTITLE_OPTIONS: SubtitleOptions = {
  action: "mux-soft",
  extractFormat: "srt",
  outputContainer: "mp4",
  language: "kor",
  bannerText: "ffmpeg.huny.dev에서 편집된 영상",
  bannerSubtext: "",
  bannerPosition: "bottom"
};

export const DEFAULT_AUDIO_EXTRACT_OPTIONS: AudioExtractOptions = {
  action: "extract",
  format: "mp3",
  bitrate: "192k",
  sampleRate: "original",
  originalVolume: 1.0,
  bgmVolume: 0.35,
  loopBgm: true
};

export const DEFAULT_AUDIO_STUDIO_OPTIONS: AudioStudioOptions = {
  format: "mp3",
  bitrate: "192k",
  sampleRate: "original",
  channels: "original",
  volumeDb: 0,
  normalize: true,
  fadeInSec: 0,
  fadeOutSec: 0,
  bassDb: 0,
  trebleDb: 0,
  speed: 1.0,
  reverse: false,
  echo: false,
  useTrim: false,
  startTime: 0,
  endTime: 10
};

export const DEFAULT_FRAMES_OPTIONS: FramesOptions = {
  mode: "snapshot",
  snapshotTime: 0,
  intervalSec: 1,
  maxFrames: 12,
  imageFormat: "png",
  jpgQuality: 3,
  slideDurationSec: 2,
  slideWidth: 1280,
  slideHeight: 720,
  slideFps: 30
};

export const DEFAULT_METADATA_EDIT_OPTIONS: MetadataEditOptions = {
  stripAll: false,
  title: "",
  artist: "",
  album: "",
  comment: "",
  year: ""
};
