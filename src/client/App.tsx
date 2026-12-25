import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Play,
  Sparkles,
  Terminal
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
  RawPcmInputConfig,
  SpeedOptions,
  SubtitleOptions,
  ToolId,
  TransformOptions,
  TrimOptions
} from "../shared/types";
import { MediaDropzone } from "./components/MediaDropzone";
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

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    return (localStorage.getItem("ffmpeg-theme") as "dark" | "light") || "dark";
  });
  const [engine, setEngine] = useState<EngineState>(() => ffmpegEngine.getState());
  const [activeTool, setActiveTool] = useState<ToolId>("convert");
  const [files, setFiles] = useState<MediaFileItem[]>([]);
  const [playTime, setPlayTime] = useState(0);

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
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [generatingSample, setGeneratingSample] = useState(false);

  const expectedDurationRef = useRef<number>(0);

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
    setTrimOpts((prev) => ({ ...prev, startTime: 0, endTime: Number(Math.max(0.5, estDur).toFixed(1)) }));
    setAudioStudioOpts((prev) => ({ ...prev, startTime: 0, endTime: Number(Math.max(0.5, estDur).toFixed(1)) }));

    return () => {
      cancelled = true;
    };
  }, [primary?.id, rawPcmInput.enabled, rawPcmInput.sampleFormat, rawPcmInput.sampleRate, rawPcmInput.channels]);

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

    // Automatically align merge output type when audio files are added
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
      // Enrich file metadata with real probed values!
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

  const handleExecute = async () => {
    if (activeTool !== "cli" && files.length === 0) {
      setError("먼저 처리할 미디어 파일을 올려주세요.");
      return;
    }

    setRunning(true);
    setProgress(0.02);
    setLogs([]);
    setError(null);
    artifacts.forEach((a) => URL.revokeObjectURL(a.url));
    setArtifacts([]);

    try {
      const results: OutputArtifact[] = [];

      // Batch-capable single-input tools: convert, compress, audio-extract (extract/mute)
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
        setArtifacts(results);
        return;
      }

      // Single / Multi-input specialized flows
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
        // FFmpeg concat demuxer quirk: repeat last file entry so its duration is respected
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
        // Single primary file tools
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
          if (gifOpts.useRange) expectedDurationRef.current = Math.max(1, gifOpts.endTime - gifOpts.startTime);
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
      setArtifacts(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "작업 중 오류가 발생했습니다.");
    } finally {
      setRunning(false);
    }
  };

  const handleCancelJob = () => {
    ffmpegEngine.reset();
    setRunning(false);
    setProgress(0);
    setError("작업을 중단하고 WASM 엔진을 안전하게 초기화했습니다.");
  };

  const handleContinueWithArtifact = async (art: OutputArtifact) => {
    const newFile = new File([art.blob], art.name, { type: art.mimeType });
    const item = await createMediaFileItem(newFile);
    files.forEach((f) => URL.revokeObjectURL(f.objectUrl));
    setFiles([item]);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    <div className="min-h-screen flex flex-col">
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
      />

      {/* Ambient gradient glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[360px] bg-gradient-to-b from-emerald-500/[0.08] via-cyan-500/[0.04] to-transparent dark:from-emerald-500/[0.09] dark:via-cyan-500/[0.03]" />

      <main className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:flex-row">
        <ToolSidebar
          activeTool={activeTool}
          onSelectTool={(nextId) => {
            setActiveTool(nextId);
            if (nextId === "cli" && !cliCommand.trim() && primary) {
              setCliCommand(`-i "${primary.name}" -c:v libx264 -preset veryfast -crf 23 -y output.mp4`);
              setCliOutputName("output.mp4");
            }
          }}
        />

        <div className="min-w-0 flex-1 space-y-4 sm:space-y-5">
          {/* Active Tool Hero Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20">
                {getToolIcon(activeTool, "h-5 w-5")}
              </div>
              <div>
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
            onSelectTool={setActiveTool}
            onPlayTimeChange={setPlayTime}
          />

          {/* Tool Options Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/60">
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
                      <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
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
                  {running ? "처리 중..." : primaryActionLabel}
                </button>
              </div>

              {/* Transparent FFmpeg command preview for learning & pro handoff */}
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

          {/* Progress, Logs & Output Results */}
          <ResultPanel
            running={running}
            progress={progress}
            statusLabel={statusLabel}
            logs={logs}
            error={error}
            artifacts={artifacts}
            onCancel={handleCancelJob}
            onContinueWithArtifact={handleContinueWithArtifact}
            onOpenCommandInCli={handleOpenInCli}
          />
        </div>
      </main>

      <footer className="mt-8 border-t border-slate-200/80 py-5 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4">
          <span className="font-display font-semibold text-slate-700 dark:text-slate-300">
            ffmpeg.huny.dev
          </span>
          <span>·</span>
          <span>Powered by FFmpeg.wasm &amp; Cloudflare Workers</span>
          <span>·</span>
          <span>100% 브라우저 로컬 처리 (개인정보 및 미디어 파일 외부 전송 없음)</span>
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
