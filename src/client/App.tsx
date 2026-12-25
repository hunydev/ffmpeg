import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Terminal,
  UploadCloud
} from "lucide-react";
import type {
  AudioExtractOptions,
  AudioStudioOptions,
  BuiltCommand,
  CompressOptions,
  ConvertOptions,
  EngineState,
  FilterOptions,
  FramesOptions,
  GifOptions,
  MediaFileItem,
  MediaProbeReport,
  MergeOptions,
  MetadataEditOptions,
  OutputArtifact,
  QuickRecipe,
  RawPcmInputConfig,
  SavedPreset,
  SpeedOptions,
  SubtitleOptions,
  ToolId,
  ToolUsageMap,
  TransformOptions,
  TrimOptions
} from "../shared/types";
import { CommandPaletteModal } from "./components/CommandPaletteModal";
import { MediaDropzone } from "./components/MediaDropzone";
import { QuickHubBar } from "./components/QuickHubBar";
import { ResultPanel } from "./components/ResultPanel";
import {
  CompressPanel,
  ConvertPanel,
  FilterPanel,
  GifPanel,
  SpeedPanel,
  TransformPanel,
  TrimPanel
} from "./components/ToolPanelsA";
import {
  AudioExtractPanel,
  AudioStudioPanel,
  CliPanel,
  FramesPanel,
  InspectPanel,
  MergePanel,
  SubtitlePanel
} from "./components/ToolPanelsB";
import { ToolSidebar, getToolIcon } from "./components/ToolSidebar";
import { TopBar } from "./components/TopBar";
import {
  buildAudioExtractCommand,
  buildAudioStudioCommand,
  buildCompressCommand,
  buildConvertCommand,
  buildFilterCommand,
  buildFramesCommand,
  buildGifCommand,
  buildMergeCommand,
  buildMetadataEditCommand,
  buildSlideshowCommand,
  buildSpeedCommand,
  buildSubtitleCommand,
  buildTransformCommand,
  buildTrimCommand
} from "./lib/commandBuilders";
import { ffmpegEngine } from "./lib/ffmpegEngine";
import {
  estimatePcmDuration,
  formatCommandLine,
  isRawPcmExtension,
  parseShellArgs
} from "./lib/formatters";
import {
  executeBuiltCommand,
  executeCustomCli,
  generateSampleVideoViaFfmpeg
} from "./lib/jobRunner";
import {
  buildPcmPreviewWavBlobUrl,
  createMediaFileItem,
  createSampleWavFile
} from "./lib/mediaMeta";
import { renderTextOverlayPng } from "./lib/textOverlay";
import {
  DEFAULT_AUDIO_EXTRACT_OPTIONS,
  DEFAULT_AUDIO_STUDIO_OPTIONS,
  DEFAULT_COMPRESS_OPTIONS,
  DEFAULT_CONVERT_OPTIONS,
  DEFAULT_FILTER_OPTIONS,
  DEFAULT_FRAMES_OPTIONS,
  DEFAULT_GIF_OPTIONS,
  DEFAULT_MERGE_OPTIONS,
  DEFAULT_METADATA_EDIT_OPTIONS,
  DEFAULT_RAW_PCM_INPUT,
  DEFAULT_SPEED_OPTIONS,
  DEFAULT_SUBTITLE_OPTIONS,
  DEFAULT_TRANSFORM_OPTIONS,
  DEFAULT_TRIM_OPTIONS,
  getToolById
} from "./lib/toolsCatalog";
import {
  DEFAULT_PINNED_TOOLS,
  clearToolUsage,
  loadPinnedTools,
  loadSavedPresets,
  loadToolUsage,
  movePinnedTool,
  recordToolUsage,
  savePinnedTools,
  savePresetsList,
  togglePinnedTool
} from "./lib/userPrefs";

const MAX_HISTORY_ITEMS = 8;

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    return (localStorage.getItem("ffmpeg-theme") as "dark" | "light") || "dark";
  });
  const [engine, setEngine] = useState<EngineState>(() => ffmpegEngine.getState());
  const [activeTool, setActiveTool] = useState<ToolId>("convert");
  const [files, setFiles] = useState<MediaFileItem[]>([]);
  const [playTime, setPlayTime] = useState(0);

  // User convenience preferences (persisted in localStorage)
  const [pinnedTools, setPinnedTools] = useState<ToolId[]>(() => loadPinnedTools());
  const [toolUsage, setToolUsage] = useState<ToolUsageMap>(() => loadToolUsage());
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [presetPromptOpen, setPresetPromptOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState("");
  const [globalDragging, setGlobalDragging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Secondary auxiliary files
  const [watermarkFile, setWatermarkFile] = useState<File | null>(null);
  const [subtitleFile, setSubtitleFile] = useState<File | null>(null);
  const [bgmFile, setBgmFile] = useState<File | null>(null);

  // Tool option states
  const [convertOpts, setConvertOpts] = useState<ConvertOptions>(DEFAULT_CONVERT_OPTIONS);
  const [compressOpts, setCompressOpts] = useState<CompressOptions>(DEFAULT_COMPRESS_OPTIONS);
  const [gifOpts, setGifOpts] = useState<GifOptions>(DEFAULT_GIF_OPTIONS);
  const [trimOpts, setTrimOpts] = useState<TrimOptions>(DEFAULT_TRIM_OPTIONS);
  const [transformOpts, setTransformOpts] = useState<TransformOptions>(DEFAULT_TRANSFORM_OPTIONS);
  const [speedOpts, setSpeedOpts] = useState<SpeedOptions>(DEFAULT_SPEED_OPTIONS);
  const [filterOpts, setFilterOpts] = useState<FilterOptions>(DEFAULT_FILTER_OPTIONS);
  const [mergeOpts, setMergeOpts] = useState<MergeOptions>(DEFAULT_MERGE_OPTIONS);
  const [subtitleOpts, setSubtitleOpts] = useState<SubtitleOptions>(DEFAULT_SUBTITLE_OPTIONS);
  const [audioExtractOpts, setAudioExtractOpts] = useState<AudioExtractOptions>(
    DEFAULT_AUDIO_EXTRACT_OPTIONS
  );
  const [audioStudioOpts, setAudioStudioOpts] = useState<AudioStudioOptions>(
    DEFAULT_AUDIO_STUDIO_OPTIONS
  );
  const [framesOpts, setFramesOpts] = useState<FramesOptions>(DEFAULT_FRAMES_OPTIONS);
  const [metaOpts, setMetaOpts] = useState<MetadataEditOptions>(DEFAULT_METADATA_EDIT_OPTIONS);
  const [rawPcmInput, setRawPcmInput] = useState<RawPcmInputConfig>(DEFAULT_RAW_PCM_INPUT);
  const [pcmPreviewUrl, setPcmPreviewUrl] = useState<string | null>(null);
  const [cliCommand, setCliCommand] = useState("");
  const [cliOutputName, setCliOutputName] = useState("output.mp4");

  // Probe & Execution states
  const [probe, setProbe] = useState<MediaProbeReport | null>(null);
  const [probing, setProbing] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [artifacts, setArtifacts] = useState<OutputArtifact[]>([]);
  const [history, setHistory] = useState<OutputArtifact[]>([]);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [generatingSample, setGeneratingSample] = useState(false);

  const expectedDurationRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef(0);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("ffmpeg-theme", theme);
  }, [theme]);

  // Subscribe to FFmpeg engine state, logs, and progress
  useEffect(() => {
    const unsubState = ffmpegEngine.subscribe(setEngine);
    const unsubLog = ffmpegEngine.onLog((line) => {
      setLogs((prev) => (prev.length > 250 ? [...prev.slice(-249), line] : [...prev, line]));
    });
    const unsubProg = ffmpegEngine.onProgress((ratio, timeSec) => {
      if (ratio >= 0 && ratio <= 1) {
        setProgress((prev) => Math.max(prev, ratio));
      } else if (timeSec !== undefined && expectedDurationRef.current > 0) {
        const computed = Math.min(0.99, timeSec / expectedDurationRef.current);
        setProgress((prev) => Math.max(prev, computed));
      }
    });
    return () => {
      unsubState();
      unsubLog();
      unsubProg();
    };
  }, []);

  const toolDef = getToolById(activeTool);
  const primary = files[0] || null;
  const rawPcmAutoDetected = Boolean(primary && isRawPcmExtension(primary.ext));
  const isCurrentToolPinned = pinnedTools.includes(activeTool);

  // Auto-toggle Raw PCM input when a .pcm/.raw/.l16/.ulaw/.alaw file is loaded
  useEffect(() => {
    if (!primary) {
      setRawPcmInput((prev) => (prev.enabled ? { ...prev, enabled: false } : prev));
      return;
    }
    const isPcm = isRawPcmExtension(primary.ext);
    if (isPcm) {
      const ext = primary.ext.toLowerCase();
      setRawPcmInput((prev) => ({
        ...prev,
        enabled: true,
        sampleFormat:
          ext === "ulaw"
            ? "mulaw"
            : ext === "alaw"
              ? "alaw"
              : ext === "f32le"
                ? "f32le"
                : ext === "l16"
                  ? "s16be"
                  : prev.sampleFormat
      }));
    } else {
      setRawPcmInput((prev) => (prev.enabled ? { ...prev, enabled: false } : prev));
    }
  }, [primary?.id]);

  // Build live WAV preview URL whenever Raw PCM input is enabled and settings change
  useEffect(() => {
    if (!primary || !rawPcmInput.enabled) {
      setPcmPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    let cancelled = false;
    buildPcmPreviewWavBlobUrl(
      primary.file,
      rawPcmInput.sampleFormat,
      rawPcmInput.sampleRate,
      rawPcmInput.channels
    ).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      setPcmPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    });

    const estDur = estimatePcmDuration(
      primary.size,
      rawPcmInput.sampleRate,
      rawPcmInput.channels,
      rawPcmInput.sampleFormat
    );
    setTrimOpts((prev) => ({
      ...prev,
      startTime: 0,
      endTime: Number(Math.max(0.5, estDur).toFixed(1))
    }));
    setAudioStudioOpts((prev) => ({
      ...prev,
      startTime: 0,
      endTime: Number(Math.max(0.5, estDur).toFixed(1))
    }));

    return () => {
      cancelled = true;
    };
  }, [
    primary?.id,
    rawPcmInput.enabled,
    rawPcmInput.sampleFormat,
    rawPcmInput.sampleRate,
    rawPcmInput.channels
  ]);

  // Sync range defaults when primary file changes
  useEffect(() => {
    if (!primary) return;
    const dur = primary.duration && primary.duration > 0 ? Number(primary.duration.toFixed(1)) : 10;
    setTrimOpts((prev) => ({ ...prev, startTime: 0, endTime: dur }));
    setGifOpts((prev) => ({ ...prev, startTime: 0, endTime: Math.min(5, dur) }));
    setAudioStudioOpts((prev) => ({ ...prev, startTime: 0, endTime: dur }));
    setFramesOpts((prev) => ({
      ...prev,
      snapshotTime: Math.min(1, Number((dur / 3).toFixed(1)))
    }));
    if (primary.width && primary.height) {
      setTransformOpts((prev) => ({
        ...prev,
        cropW: Math.floor(primary.width! / 2) * 2,
        cropH: Math.floor(primary.height! / 2) * 2
      }));
    }
    setProbe(null);
  }, [primary?.id]);

  // Add files helper
  const handleAddFiles = async (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;
    const items = await Promise.all(arr.map(createMediaFileItem));
    setError(null);

    if (toolDef.multiFile) {
      setFiles((prev) => [...prev, ...items]);
    } else {
      setFiles((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.objectUrl));
        return [items[0]];
      });
    }

    if (items.every((i) => i.kind === "audio")) {
      setMergeOpts((prev) => ({ ...prev, outputType: "audio" }));
      if (activeTool === "convert") {
        const isRawPcm = items.some((i) => isRawPcmExtension(i.ext));
        setConvertOpts((prev) => ({ ...prev, targetFormat: isRawPcm ? "wav" : "mp3" }));
      }
    } else if (items.every((i) => i.kind === "image")) {
      if (activeTool === "frames") {
        setFramesOpts((prev) => ({ ...prev, mode: "images-to-video" }));
      } else if (activeTool === "convert") {
        setConvertOpts((prev) => ({ ...prev, targetFormat: "webp" }));
      }
    }
  };

  // Global keyboard shortcuts (Ctrl+K palette, Ctrl+Enter execute) & Clipboard paste (Ctrl+V)
  const executeRef = useRef<() => void>(() => {});
  const addFilesRef = useRef<(f: File[]) => void>(() => {});
  addFilesRef.current = (f) => {
    handleAddFiles(f).then(() => showToast(`클립보드에서 ${f[0].name} 파일을 불러왔습니다`));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        if (!running && (activeTool === "cli" || files.length > 0)) {
          e.preventDefault();
          executeRef.current();
        }
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const pastedFiles = Array.from(e.clipboardData?.files || []);
      if (pastedFiles.length > 0) {
        e.preventDefault();
        addFilesRef.current(pastedFiles);
      }
    };

    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes("Files")) return;
      dragDepthRef.current += 1;
      setGlobalDragging(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes("Files")) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setGlobalDragging(false);
    };
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      dragDepthRef.current = 0;
      setGlobalDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
        addFilesRef.current(Array.from(e.dataTransfer.files));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("paste", onPaste);
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [running, activeTool, files.length]);

  // Favorites & Usage management
  const handleTogglePin = (id: ToolId) => {
    setPinnedTools((prev) => {
      const next = togglePinnedTool(prev, id);
      savePinnedTools(next);
      const added = next.includes(id);
      showToast(
        added
          ? `'${getToolById(id).shortTitle}' 도구를 즐겨찾기에 고정했습니다`
          : `'${getToolById(id).shortTitle}' 즐겨찾기를 해제했습니다`
      );
      return next;
    });
  };

  const handleMovePin = (id: ToolId, dir: -1 | 1) => {
    setPinnedTools((prev) => {
      const next = movePinnedTool(prev, id, dir);
      savePinnedTools(next);
      return next;
    });
  };

  const handleResetPins = () => {
    const next = [...DEFAULT_PINNED_TOOLS];
    setPinnedTools(next);
    savePinnedTools(next);
    showToast("기본 추천 즐겨찾기 목록으로 복원했습니다");
  };

  const handleClearUsage = () => {
    setToolUsage(clearToolUsage());
    showToast("자주 쓴 도구 사용 기록을 초기화했습니다");
  };

  // Current tool options snapshot / apply / reset
  const getCurrentToolOptions = (id: ToolId): unknown => {
    switch (id) {
      case "convert":
        return convertOpts;
      case "compress":
        return compressOpts;
      case "gif":
        return gifOpts;
      case "trim":
        return trimOpts;
      case "transform":
        return transformOpts;
      case "speed":
        return speedOpts;
      case "filters":
        return filterOpts;
      case "merge":
        return mergeOpts;
      case "subtitles":
        return subtitleOpts;
      case "audio-extract":
        return audioExtractOpts;
      case "audio-studio":
        return audioStudioOpts;
      case "frames":
        return framesOpts;
      case "inspect":
        return metaOpts;
      case "cli":
        return { cliCommand, cliOutputName };
    }
  };

  const applyOptionsPatch = (id: ToolId, patch: Record<string, unknown>) => {
    switch (id) {
      case "convert":
        setConvertOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "compress":
        setCompressOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "gif":
        setGifOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "trim":
        setTrimOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "transform":
        setTransformOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "speed":
        setSpeedOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "filters":
        setFilterOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "merge":
        setMergeOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "subtitles":
        setSubtitleOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "audio-extract":
        setAudioExtractOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "audio-studio":
        setAudioStudioOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "frames":
        setFramesOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "inspect":
        setMetaOpts((prev) => ({ ...prev, ...patch }));
        break;
      case "cli":
        if (typeof patch.cliCommand === "string") setCliCommand(patch.cliCommand);
        if (typeof patch.cliOutputName === "string") setCliOutputName(patch.cliOutputName);
        break;
    }
  };

  const handleResetCurrentToolOptions = () => {
    switch (activeTool) {
      case "convert":
        setConvertOpts(DEFAULT_CONVERT_OPTIONS);
        break;
      case "compress":
        setCompressOpts(DEFAULT_COMPRESS_OPTIONS);
        break;
      case "gif":
        setGifOpts(DEFAULT_GIF_OPTIONS);
        break;
      case "trim":
        setTrimOpts({ ...DEFAULT_TRIM_OPTIONS, endTime: primary?.duration || 10 });
        break;
      case "transform":
        setTransformOpts(DEFAULT_TRANSFORM_OPTIONS);
        break;
      case "speed":
        setSpeedOpts(DEFAULT_SPEED_OPTIONS);
        break;
      case "filters":
        setFilterOpts(DEFAULT_FILTER_OPTIONS);
        setWatermarkFile(null);
        break;
      case "merge":
        setMergeOpts(DEFAULT_MERGE_OPTIONS);
        break;
      case "subtitles":
        setSubtitleOpts(DEFAULT_SUBTITLE_OPTIONS);
        setSubtitleFile(null);
        break;
      case "audio-extract":
        setAudioExtractOpts(DEFAULT_AUDIO_EXTRACT_OPTIONS);
        setBgmFile(null);
        break;
      case "audio-studio":
        setAudioStudioOpts(DEFAULT_AUDIO_STUDIO_OPTIONS);
        break;
      case "frames":
        setFramesOpts(DEFAULT_FRAMES_OPTIONS);
        setBgmFile(null);
        break;
      case "inspect":
        setMetaOpts(DEFAULT_METADATA_EDIT_OPTIONS);
        break;
      case "cli":
        setCliCommand("");
        setCliOutputName("output.mp4");
        break;
    }
    showToast(`'${toolDef.shortTitle}' 옵션을 기본값으로 되돌렸습니다`);
  };

  const handleApplyRecipe = (recipe: QuickRecipe) => {
    setActiveTool(recipe.toolId);
    applyOptionsPatch(recipe.toolId, recipe.patch);
    if (recipe.rawPcmPatch) {
      setRawPcmInput((prev) => ({ ...prev, ...recipe.rawPcmPatch }));
    }
    showToast(`'${recipe.title}' 추천 설정을 적용했습니다`);
  };

  const handleSaveCurrentPreset = () => {
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    const newPreset: SavedPreset = {
      id: `preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      toolId: activeTool,
      options: getCurrentToolOptions(activeTool),
      rawPcm: rawPcmInput.enabled ? { ...rawPcmInput } : undefined,
      createdAt: Date.now()
    };
    const next = [newPreset, ...savedPresets].slice(0, 24);
    setSavedPresets(next);
    savePresetsList(next);
    setPresetPromptOpen(false);
    setPresetNameInput("");
    showToast(`'${trimmed}' 프리셋을 저장했습니다`);
  };

  const handleApplyPreset = (preset: SavedPreset) => {
    setActiveTool(preset.toolId);
    if (preset.options && typeof preset.options === "object") {
      applyOptionsPatch(preset.toolId, preset.options as Record<string, unknown>);
    }
    if (preset.rawPcm) {
      setRawPcmInput(preset.rawPcm);
    }
    showToast(`'${preset.name}' 내 프리셋을 불러왔습니다`);
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    savePresetsList(next);
    showToast("저장된 프리셋을 삭제했습니다");
  };

  const handleSelectTool = (nextId: ToolId) => {
    setActiveTool(nextId);
    setPresetPromptOpen(false);
    if (nextId === "cli" && !cliCommand.trim() && primary) {
      setCliCommand(`-i "${primary.name}" -c:v libx264 -preset veryfast -crf 23 -y output.mp4`);
      setCliOutputName("output.mp4");
    }
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleClearFiles = () => {
    files.forEach((f) => URL.revokeObjectURL(f.objectUrl));
    setFiles([]);
    setProbe(null);
  };

  const handleMoveFile = (id: string, dir: -1 | 1) => {
    setFiles((prev) => {
      const idx = prev.findIndex((f) => f.id === id);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const handleGenerateSampleVideo = async () => {
    setGeneratingSample(true);
    setError(null);
    try {
      const file = await generateSampleVideoViaFfmpeg();
      await handleAddFiles([file]);
      showToast("4초 테스트 영상(MP4)을 생성해 불러왔습니다");
    } catch (err) {
      setError(err instanceof Error ? err.message : "샘플 영상 생성 실패");
    } finally {
      setGeneratingSample(false);
    }
  };

  const handleGenerateSampleAudio = async () => {
    setGeneratingSample(true);
    setError(null);
    try {
      const file = createSampleWavFile();
      await handleAddFiles([file]);
      if (activeTool === "gif" || activeTool === "compress" || activeTool === "speed") {
        setActiveTool("audio-studio");
      }
      showToast("5초 테스트 오디오(WAV)를 불러왔습니다");
    } finally {
      setGeneratingSample(false);
    }
  };

  // Compute live command preview for transparency & CLI handoff
  const previewCommand = useMemo<BuiltCommand | null>(() => {
    if (activeTool === "cli") return null;
    const sampleSource: MediaFileItem = primary || {
      id: "preview",
      file: new File([], "input.mp4"),
      name: "input.mp4",
      size: 10_000_000,
      type: "video/mp4",
      ext: "mp4",
      kind: "video",
      objectUrl: "",
      duration: 15,
      hasAudio: true,
      hasVideo: true
    };
    const inName = primary ? `input.${primary.ext || "mp4"}` : "input.mp4";

    switch (activeTool) {
      case "convert":
        return buildConvertCommand(inName, sampleSource, convertOpts, rawPcmInput);
      case "compress":
        return buildCompressCommand(inName, sampleSource, compressOpts);
      case "gif":
        return buildGifCommand(inName, sampleSource, gifOpts);
      case "trim":
        return buildTrimCommand(inName, sampleSource, trimOpts, rawPcmInput);
      case "transform":
        return buildTransformCommand(inName, sampleSource, transformOpts);
      case "speed":
        return buildSpeedCommand(inName, sampleSource, speedOpts);
      case "filters":
        return buildFilterCommand(
          inName,
          sampleSource,
          filterOpts,
          filterOpts.watermarkMode !== "none" ? "watermark.png" : null
        );
      case "merge":
        return buildMergeCommand(
          (files.length >= 2 ? files : [sampleSource, sampleSource]).map(
            (f, idx) => `clip_${idx}.${f.ext || "mp4"}`
          ),
          files.length >= 2 ? files : [sampleSource, sampleSource],
          mergeOpts
        );
      case "subtitles":
        return buildSubtitleCommand(
          inName,
          sampleSource,
          subtitleOpts,
          subtitleFile ? `sub.${subtitleFile.name.split(".").pop() || "srt"}` : "subtitle.srt",
          subtitleOpts.action === "burn-banner" ? "banner.png" : null
        );
      case "audio-extract":
        return buildAudioExtractCommand(
          inName,
          sampleSource,
          audioExtractOpts,
          audioExtractOpts.action === "replace-audio" || audioExtractOpts.action === "mix-bgm"
            ? "bgm.mp3"
            : null
        );
      case "audio-studio":
        return buildAudioStudioCommand(inName, sampleSource, audioStudioOpts, rawPcmInput);
      case "frames":
        return framesOpts.mode === "images-to-video"
          ? buildSlideshowCommand(Math.max(1, files.length), framesOpts, bgmFile ? "bgm.mp3" : null)
          : buildFramesCommand(inName, sampleSource, framesOpts);
      case "inspect":
        return buildMetadataEditCommand(inName, sampleSource, metaOpts);
      default:
        return null;
    }
  }, [
    activeTool,
    primary,
    files,
    convertOpts,
    compressOpts,
    gifOpts,
    trimOpts,
    transformOpts,
    speedOpts,
    filterOpts,
    mergeOpts,
    subtitleOpts,
    subtitleFile,
    audioExtractOpts,
    audioStudioOpts,
    framesOpts,
    bgmFile,
    metaOpts,
    rawPcmInput
  ]);

  const handleRunProbe = async () => {
    if (!primary) return;
    setProbing(true);
    setError(null);
    try {
      const report = await ffmpegEngine.probeFile(primary.file);
      setProbe(report);
      setToolUsage((prev) => recordToolUsage(prev, "inspect"));
      setFiles((prev) =>
        prev.map((f) =>
          f.id === primary.id
            ? {
                ...f,
                duration: report.durationSec ?? f.duration,
                width: report.video?.width ?? f.width,
                height: report.video?.height ?? f.height,
                hasAudio: Boolean(report.audio),
                hasVideo: Boolean(report.video)
              }
            : f
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일 분석 중 오류가 발생했습니다.");
    } finally {
      setProbing(false);
    }
  };

  const pushResultsAndRecordUsage = (results: OutputArtifact[]) => {
    setArtifacts(results);
    setHistory((prev) => {
      const merged = [...results, ...prev];
      const kept = merged.slice(0, MAX_HISTORY_ITEMS);
      const dropped = merged.slice(MAX_HISTORY_ITEMS);
      dropped.forEach((d) => URL.revokeObjectURL(d.url));
      return kept;
    });
    setToolUsage((prev) => recordToolUsage(prev, activeTool));
    showToast(`작업이 완료되었습니다 (${results[0]?.name || `${results.length}개`})`);
  };

  const handleExecute = async () => {
    if (activeTool !== "cli" && files.length === 0) {
      setError("먼저 처리할 미디어 파일을 올려주세요.");
      return;
    }

    setRunning(true);
    setProgress(0.02);
    setLogs([]);
    setError(null);
    setArtifacts([]);

    try {
      const results: OutputArtifact[] = [];

      const isBatchSingle =
        files.length > 1 &&
        (activeTool === "convert" ||
          activeTool === "compress" ||
          (activeTool === "audio-extract" &&
            (audioExtractOpts.action === "extract" || audioExtractOpts.action === "mute")));

      if (isBatchSingle) {
        for (let i = 0; i < files.length; i++) {
          const item = files[i];
          setStatusLabel(`[${i + 1}/${files.length}] ${item.name} 처리 중...`);
          setProgress(i / files.length);
          expectedDurationRef.current = item.duration || 10;
          const vfsIn = `batch_in_${i}.${item.ext || "bin"}`;
          const built =
            activeTool === "convert"
              ? buildConvertCommand(vfsIn, item, convertOpts, rawPcmInput)
              : activeTool === "compress"
                ? buildCompressCommand(vfsIn, item, compressOpts)
                : buildAudioExtractCommand(vfsIn, item, audioExtractOpts);

          const out = await executeBuiltCommand({
            inputs: [{ vfsName: vfsIn, data: item.file }],
            built,
            originalSize: item.size
          });
          results.push(out);
        }
        setProgress(1);
        pushResultsAndRecordUsage(results);
        return;
      }

      if (activeTool === "cli") {
        const parsedArgs = parseShellArgs(cliCommand);
        if (parsedArgs.length === 0) {
          throw new Error("실행할 FFmpeg 명령어를 입력해 주세요.");
        }
        setStatusLabel("커스텀 FFmpeg 명령 실행 중...");
        expectedDurationRef.current = primary?.duration || 15;
        const out = await executeCustomCli({
          files,
          args: parsedArgs,
          outputFileName: cliOutputName
        });
        results.push(out);
      } else if (activeTool === "merge") {
        if (files.length < 2) {
          throw new Error("합칠 파일을 2개 이상 올려주세요.");
        }
        setStatusLabel(`${files.length}개 파일 병합 중...`);
        expectedDurationRef.current = files.reduce((acc, f) => acc + (f.duration || 5), 0);
        const vfsList = files.map((f, idx) => `clip_${idx}.${f.ext || "mp4"}`);
        const built = buildMergeCommand(vfsList, files, mergeOpts);
        const extraTextFiles =
          mergeOpts.mode === "copy"
            ? [
                {
                  vfsName: "concat_list.txt",
                  content: vfsList.map((n) => `file '${n}'`).join("\n")
                }
              ]
            : [];
        const out = await executeBuiltCommand({
          inputs: files.map((f, idx) => ({ vfsName: vfsList[idx], data: f.file })),
          extraTextFiles,
          built,
          originalSize: files.reduce((acc, f) => acc + f.size, 0)
        });
        results.push(out);
      } else if (activeTool === "frames" && framesOpts.mode === "images-to-video") {
        const imageFiles = files.filter((f) => f.kind === "image" || f.ext === "gif");
        if (imageFiles.length === 0) {
          throw new Error("슬라이드쇼를 만들 이미지 파일을 1장 이상 올려주세요.");
        }
        setStatusLabel(`이미지 ${imageFiles.length}장으로 슬라이드쇼 영상 제작 중...`);
        expectedDurationRef.current = imageFiles.length * framesOpts.slideDurationSec;
        const inputs = imageFiles.map((f, idx) => ({
          vfsName: `slide_${idx}.${f.ext || "png"}`,
          data: f.file as File | Uint8Array
        }));
        const bgmVfs = bgmFile ? `slide_bgm.${bgmFile.name.split(".").pop() || "mp3"}` : null;
        if (bgmFile && bgmVfs) {
          inputs.push({ vfsName: bgmVfs, data: bgmFile });
        }
        const lines: string[] = [];
        for (let i = 0; i < imageFiles.length; i++) {
          lines.push(`file 'slide_${i}.${imageFiles[i].ext || "png"}'`);
          lines.push(`duration ${framesOpts.slideDurationSec}`);
        }
        const last = imageFiles[imageFiles.length - 1];
        lines.push(`file 'slide_${imageFiles.length - 1}.${last.ext || "png"}'`);

        const built = buildSlideshowCommand(imageFiles.length, framesOpts, bgmVfs);
        const out = await executeBuiltCommand({
          inputs,
          extraTextFiles: [{ vfsName: "slides_list.txt", content: lines.join("\n") }],
          built,
          originalSize: imageFiles.reduce((a, b) => a + b.size, 0)
        });
        results.push(out);
      } else {
        const item = primary!;
        const vfsIn = `input.${item.ext || "mp4"}`;
        const inputs: Array<{ vfsName: string; data: File | Uint8Array }> = [
          { vfsName: vfsIn, data: item.file }
        ];
        expectedDurationRef.current = item.duration || 10;

        let built: BuiltCommand;

        if (activeTool === "convert") {
          built = buildConvertCommand(vfsIn, item, convertOpts, rawPcmInput);
        } else if (activeTool === "compress") {
          built = buildCompressCommand(vfsIn, item, compressOpts);
        } else if (activeTool === "gif") {
          if (gifOpts.useRange)
            expectedDurationRef.current = Math.max(1, gifOpts.endTime - gifOpts.startTime);
          built = buildGifCommand(vfsIn, item, gifOpts);
        } else if (activeTool === "trim") {
          expectedDurationRef.current = Math.max(1, trimOpts.endTime - trimOpts.startTime);
          built = buildTrimCommand(vfsIn, item, trimOpts, rawPcmInput);
        } else if (activeTool === "transform") {
          built = buildTransformCommand(vfsIn, item, transformOpts);
        } else if (activeTool === "speed") {
          built = buildSpeedCommand(vfsIn, item, speedOpts);
        } else if (activeTool === "filters") {
          let wmVfs: string | null = null;
          if (filterOpts.watermarkMode === "text") {
            const pngBytes = await renderTextOverlayPng({
              text: filterOpts.watermarkText,
              color: filterOpts.watermarkTextColor,
              background: filterOpts.watermarkBgEnabled,
              opacity: filterOpts.watermarkOpacity,
              fontSize: Math.max(24, Math.round((item.width || 960) * 0.042))
            });
            wmVfs = "wm_text.png";
            inputs.push({ vfsName: wmVfs, data: pngBytes });
          } else if (filterOpts.watermarkMode === "image") {
            if (!watermarkFile) throw new Error("합성할 로고 이미지를 선택해 주세요.");
            wmVfs = `wm_img.${watermarkFile.name.split(".").pop() || "png"}`;
            inputs.push({ vfsName: wmVfs, data: watermarkFile });
          }
          built = buildFilterCommand(vfsIn, item, filterOpts, wmVfs);
        } else if (activeTool === "subtitles") {
          let subVfs: string | null = null;
          let bannerVfs: string | null = null;
          if (subtitleOpts.action === "mux-soft") {
            if (!subtitleFile) throw new Error("합칠 자막 파일(.srt 또는 .vtt)을 선택해 주세요.");
            subVfs = `sub.${subtitleFile.name.split(".").pop() || "srt"}`;
            inputs.push({ vfsName: subVfs, data: subtitleFile });
          } else if (subtitleOpts.action === "burn-banner") {
            const pngBytes = await renderTextOverlayPng({
              text: subtitleOpts.bannerText,
              subtext: subtitleOpts.bannerSubtext,
              background: true,
              opacity: 0.94,
              fontSize: Math.max(26, Math.round((item.width || 960) * 0.044)),
              maxWidth: Math.round((item.width || 960) * 0.88)
            });
            bannerVfs = "caption_banner.png";
            inputs.push({ vfsName: bannerVfs, data: pngBytes });
          }
          built = buildSubtitleCommand(vfsIn, item, subtitleOpts, subVfs, bannerVfs);
        } else if (activeTool === "audio-extract") {
          let secondaryVfs: string | null = null;
          if (audioExtractOpts.action === "replace-audio" || audioExtractOpts.action === "mix-bgm") {
            if (!bgmFile) throw new Error("영상에 입힐 오디오 / BGM 파일을 선택해 주세요.");
            secondaryVfs = `bgm.${bgmFile.name.split(".").pop() || "mp3"}`;
            inputs.push({ vfsName: secondaryVfs, data: bgmFile });
          }
          built = buildAudioExtractCommand(vfsIn, item, audioExtractOpts, secondaryVfs);
        } else if (activeTool === "audio-studio") {
          built = buildAudioStudioCommand(vfsIn, item, audioStudioOpts, rawPcmInput);
        } else if (activeTool === "frames") {
          built = buildFramesCommand(vfsIn, item, framesOpts);
        } else {
          built = buildMetadataEditCommand(vfsIn, item, metaOpts);
        }

        setStatusLabel(`${built.summary} 진행 중...`);
        const out = await executeBuiltCommand({
          inputs,
          built,
          originalSize: item.size
        });
        results.push(out);
      }

      setProgress(1);
      pushResultsAndRecordUsage(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "작업 중 오류가 발생했습니다.");
    } finally {
      setRunning(false);
    }
  };

  executeRef.current = handleExecute;

  const handleCancelJob = () => {
    ffmpegEngine.reset();
    setRunning(false);
    setProgress(0);
    setError("작업을 중단하고 WASM 엔진을 안전하게 초기화했습니다.");
  };

  const handleContinueWithArtifact = async (art: OutputArtifact) => {
    const newFile = new File([art.blob], art.name, { type: art.mimeType });
    const item = await createMediaFileItem(newFile);
    if (activeTool === "merge" || (activeTool === "frames" && framesOpts.mode === "images-to-video")) {
      setFiles((prev) => [...prev, item]);
      showToast(`'${art.name}' 파일을 병합 목록에 추가했습니다`);
    } else {
      files.forEach((f) => URL.revokeObjectURL(f.objectUrl));
      setFiles([item]);
      showToast(`'${art.name}' 파일을 다음 작업의 입력으로 불러왔습니다`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearHistory = () => {
    const activeIds = new Set(artifacts.map((a) => a.id));
    history.forEach((h) => {
      if (!activeIds.has(h.id)) URL.revokeObjectURL(h.url);
    });
    setHistory((prev) => prev.filter((h) => activeIds.has(h.id)));
    showToast("이전 작업 기록을 비웠습니다");
  };

  const handleOpenInCli = (cmd: string, outName: string) => {
    setCliCommand(cmd.replace(/^ffmpeg\s+/i, ""));
    setCliOutputName(outName);
    setActiveTool("cli");
  };

  const previewCliText = previewCommand ? formatCommandLine(previewCommand.args) : "";

  const handleCopyPreview = () => {
    if (!previewCliText) return;
    navigator.clipboard.writeText(previewCliText).then(() => {
      setCopiedCmd(true);
      showToast("FFmpeg 명령어를 클립보드에 복사했습니다");
      window.setTimeout(() => setCopiedCmd(false), 1800);
    });
  };

  const primaryActionLabel =
    activeTool === "inspect"
      ? "메타데이터 변경사항 저장"
      : activeTool === "cli"
        ? "커스텀 명령 실행"
        : files.length > 1 &&
            (activeTool === "convert" ||
              activeTool === "compress" ||
              (activeTool === "audio-extract" &&
                (audioExtractOpts.action === "extract" || audioExtractOpts.action === "mute")))
          ? `${files.length}개 파일 일괄 실행`
          : `${toolDef.shortTitle} 실행`;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        engine={engine}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onPreloadEngine={() => {
          ffmpegEngine.ensureLoaded().catch(() => {});
        }}
        onChangeEngineMode={(mode) => {
          ffmpegEngine.setPreferredMode(mode).catch(() => {});
        }}
        onResetEngine={() => ffmpegEngine.reset()}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      {/* Ambient gradient glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[360px] bg-gradient-to-b from-emerald-500/[0.08] via-cyan-500/[0.04] to-transparent dark:from-emerald-500/[0.09] dark:via-cyan-500/[0.03]" />

      {/* Fullscreen Global Drag & Drop Overlay */}
      {globalDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-6 backdrop-blur-sm">
          <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-emerald-400 bg-slate-900/90 px-10 py-10 text-center shadow-2xl">
            <UploadCloud className="mb-3 h-12 w-12 text-emerald-400" />
            <div className="font-display text-lg font-bold text-white">
              여기에 파일을 놓아 바로 작업 시작
            </div>
            <p className="mt-1 text-xs text-slate-300">
              영상 · 오디오 · Raw PCM · 이미지 · 자막 모두 브라우저 로컬에서 안전하게 처리됩니다
            </p>
          </div>
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      <CommandPaletteModal
        open={paletteOpen}
        pinnedTools={pinnedTools}
        savedPresets={savedPresets}
        onClose={() => setPaletteOpen(false)}
        onSelectTool={handleSelectTool}
        onApplyRecipe={handleApplyRecipe}
        onApplyPreset={handleApplyPreset}
      />

      <main className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:flex-row">
        <ToolSidebar
          activeTool={activeTool}
          pinnedTools={pinnedTools}
          toolUsage={toolUsage}
          onSelectTool={handleSelectTool}
          onTogglePin={handleTogglePin}
          onMovePin={handleMovePin}
          onResetPins={handleResetPins}
        />

        <div className="min-w-0 flex-1 space-y-4 sm:space-y-5">
          {/* Recommended Quick Workflows, Frequent Tools & Saved Presets Hub */}
          <QuickHubBar
            primaryFile={primary}
            activeTool={activeTool}
            pinnedTools={pinnedTools}
            toolUsage={toolUsage}
            savedPresets={savedPresets}
            onApplyRecipe={handleApplyRecipe}
            onSelectTool={handleSelectTool}
            onTogglePin={handleTogglePin}
            onApplyPreset={handleApplyPreset}
            onDeletePreset={handleDeletePreset}
            onClearUsage={handleClearUsage}
          />

          {/* Active Tool Hero Header + Favorite / Save Preset / Reset Controls */}
          <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20">
                  {getToolIcon(activeTool, "h-5 w-5")}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                      {toolDef.title}
                    </h2>
                    {toolDef.badge && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        {toolDef.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                    {toolDef.description}
                  </p>
                </div>
              </div>

              {/* Tool Convenience Actions */}
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTogglePin(activeTool)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isCurrentToolPinned
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-400/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isCurrentToolPinned ? "fill-amber-400 text-amber-400" : ""}`} />
                  <span>{isCurrentToolPinned ? "즐겨찾기됨" : "즐겨찾기"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPresetPromptOpen((v) => !v);
                    setPresetNameInput(`${toolDef.shortTitle} 내 설정`);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-cyan-500/50 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-cyan-300"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-cyan-500" />
                  <span>프리셋 저장</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetCurrentToolOptions}
                  title="현재 도구 옵션을 기본값으로 되돌리기"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">초기화</span>
                </button>
              </div>
            </div>

            {/* Inline Save Preset Form */}
            {presetPromptOpen && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/[0.06] p-3">
                <input
                  type="text"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveCurrentPreset();
                    if (e.key === "Escape") setPresetPromptOpen(false);
                  }}
                  placeholder="프리셋 이름 (예: 블로그용 720p WebM)"
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrentPreset}
                  className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-cyan-400"
                >
                  저장
                </button>
                <button
                  type="button"
                  onClick={() => setPresetPromptOpen(false)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  취소
                </button>
              </div>
            )}
          </div>

          {/* Unified Dropzone + Preview Player */}
          <MediaDropzone
            files={files}
            activeTool={toolDef}
            generatingSample={generatingSample}
            pcmPreviewUrl={pcmPreviewUrl}
            rawPcmEnabled={rawPcmInput.enabled}
            onAddFiles={handleAddFiles}
            onRemoveFile={handleRemoveFile}
            onClearFiles={handleClearFiles}
            onMoveFile={handleMoveFile}
            onGenerateSampleVideo={handleGenerateSampleVideo}
            onGenerateSampleAudio={handleGenerateSampleAudio}
            onSelectTool={handleSelectTool}
            onPlayTimeChange={setPlayTime}
          />

          {/* Tool Options Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60">
            {activeTool === "convert" && (
              <ConvertPanel
                options={convertOpts}
                source={primary}
                rawPcm={rawPcmInput}
                rawPcmAutoDetected={rawPcmAutoDetected}
                onChangeRawPcm={setRawPcmInput}
                onChange={setConvertOpts}
              />
            )}
            {activeTool === "compress" && (
              <CompressPanel options={compressOpts} onChange={setCompressOpts} />
            )}
            {activeTool === "gif" && (
              <GifPanel
                options={gifOpts}
                source={primary}
                currentPlayTime={playTime}
                onChange={setGifOpts}
              />
            )}
            {activeTool === "trim" && (
              <TrimPanel
                options={trimOpts}
                source={primary}
                currentPlayTime={playTime}
                rawPcm={rawPcmInput}
                rawPcmAutoDetected={rawPcmAutoDetected}
                onChangeRawPcm={setRawPcmInput}
                onChange={setTrimOpts}
              />
            )}
            {activeTool === "transform" && (
              <TransformPanel options={transformOpts} onChange={setTransformOpts} />
            )}
            {activeTool === "speed" && (
              <SpeedPanel options={speedOpts} onChange={setSpeedOpts} />
            )}
            {activeTool === "filters" && (
              <FilterPanel
                options={filterOpts}
                watermarkFile={watermarkFile}
                onWatermarkFileChange={setWatermarkFile}
                onChange={setFilterOpts}
              />
            )}
            {activeTool === "merge" && (
              <MergePanel options={mergeOpts} fileCount={files.length} onChange={setMergeOpts} />
            )}
            {activeTool === "subtitles" && (
              <SubtitlePanel
                options={subtitleOpts}
                subtitleFile={subtitleFile}
                onSubtitleFileChange={setSubtitleFile}
                onChange={setSubtitleOpts}
              />
            )}
            {activeTool === "audio-extract" && (
              <AudioExtractPanel
                options={audioExtractOpts}
                bgmFile={bgmFile}
                onBgmFileChange={setBgmFile}
                onChange={setAudioExtractOpts}
              />
            )}
            {activeTool === "audio-studio" && (
              <AudioStudioPanel
                options={audioStudioOpts}
                source={primary}
                currentPlayTime={playTime}
                rawPcm={rawPcmInput}
                rawPcmAutoDetected={rawPcmAutoDetected}
                onChangeRawPcm={setRawPcmInput}
                onChange={setAudioStudioOpts}
              />
            )}
            {activeTool === "frames" && (
              <FramesPanel
                options={framesOpts}
                source={primary}
                currentPlayTime={playTime}
                bgmFile={bgmFile}
                onBgmFileChange={setBgmFile}
                onChange={setFramesOpts}
              />
            )}
            {activeTool === "inspect" && (
              <InspectPanel
                probe={probe}
                probing={probing}
                hasFile={Boolean(primary)}
                metaOptions={metaOpts}
                onRunProbe={handleRunProbe}
                onChangeMeta={setMetaOpts}
              />
            )}
            {activeTool === "cli" && (
              <CliPanel
                files={files}
                cliCommand={cliCommand}
                outputFileName={cliOutputName}
                onChangeCommand={setCliCommand}
                onChangeOutputName={setCliOutputName}
              />
            )}

            {/* Action Bar + Transparent Generated CLI Strip */}
            <div className="mt-6 space-y-3 border-t border-slate-200/80 pt-5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {previewCommand ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{previewCommand.summary}</span>
                    </span>
                  ) : (
                    <span>입력한 FFmpeg 명령을 브라우저 WASM 엔진에서 직접 실행합니다.</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={running || (activeTool !== "cli" && files.length === 0)}
                  onClick={handleExecute}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{running ? "처리 중..." : primaryActionLabel}</span>
                  <kbd className="hidden rounded bg-black/20 px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-white/90 md:inline">
                    Ctrl ↵
                  </kbd>
                </button>
              </div>

              {/* Transparent FFmpeg command preview */}
              {previewCommand && (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-950 px-3 py-2 text-[11px] dark:border-slate-800">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <code className="min-w-0 flex-1 truncate font-mono-code text-slate-300">
                    {previewCliText}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPreview}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> 복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> 복사
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInCli(previewCliText, previewCommand.outputName)}
                    className="hidden shrink-0 rounded-md bg-emerald-500/20 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/30 sm:inline-flex"
                  >
                    CLI에서 편집
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Progress, Logs, Output Results & Session History */}
          <ResultPanel
            running={running}
            progress={progress}
            statusLabel={statusLabel}
            logs={logs}
            error={error}
            artifacts={artifacts}
            history={history}
            onCancel={handleCancelJob}
            onContinueWithArtifact={handleContinueWithArtifact}
            onOpenCommandInCli={handleOpenInCli}
            onClearHistory={handleClearHistory}
          />
        </div>
      </main>

      {/* Non-intrusive Toast Feedback */}
      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-slate-900/95 px-4 py-2 text-xs font-semibold text-emerald-200 shadow-xl backdrop-blur-md">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>{toast}</span>
          </div>
        </div>
      )}

      <footer className="mt-8 border-t border-slate-200/80 py-5 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4">
          <span className="font-display font-semibold text-slate-700 dark:text-slate-300">
            ffmpeg.huny.dev
          </span>
          <span>·</span>
          <span>Powered by FFmpeg.wasm &amp; Cloudflare Workers</span>
          <span>·</span>
          <span>Ctrl+K 빠른 작업 검색 · Ctrl+V 클립보드 붙여넣기 · 100% 브라우저 로컬 처리</span>
          <span>·</span>
          <a
            href="https://huny.dev"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            huny.dev
          </a>
        </div>
      </footer>
    </div>
  );
}
