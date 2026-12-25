import type {
  AudioExtractOptions,
  AudioStudioOptions,
  BuiltCommand,
  CompressOptions,
  ConvertOptions,
  FilterOptions,
  FramesOptions,
  GifOptions,
  MediaFileItem,
  MediaKind,
  MergeOptions,
  MetadataEditOptions,
  PcmSampleFormat,
  RawPcmInputConfig,
  SpeedOptions,
  SubtitleOptions,
  TransformOptions,
  TrimOptions
} from "../../shared/types";
import { formatFfmpegTimestamp, getBaseName, getMimeByExt } from "./formatters";

export function buildAtempoChain(speed: number): string {
  const clamped = Math.max(0.25, Math.min(4.0, speed));
  if (Math.abs(clamped - 1.0) < 0.001) return "atempo=1.0";
  const parts: number[] = [];
  let remaining = clamped;
  while (remaining > 2.0 + 1e-6) {
    parts.push(2.0);
    remaining /= 2.0;
  }
  while (remaining < 0.5 - 1e-6) {
    parts.push(0.5);
    remaining /= 0.5;
  }
  parts.push(Number(remaining.toFixed(4)));
  return parts.map((v) => `atempo=${v}`).join(",");
}

export function overlayCoords(position: FilterOptions["watermarkPosition"]): string {
  const pad = 24;
  switch (position) {
    case "top-left":
      return `${pad}:${pad}`;
    case "top-center":
      return `(main_w-overlay_w)/2:${pad}`;
    case "top-right":
      return `main_w-overlay_w-${pad}:${pad}`;
    case "center-left":
      return `${pad}:(main_h-overlay_h)/2`;
    case "center":
      return `(main_w-overlay_w)/2:(main_h-overlay_h)/2`;
    case "center-right":
      return `main_w-overlay_w-${pad}:(main_h-overlay_h)/2`;
    case "bottom-left":
      return `${pad}:main_h-overlay_h-${pad}`;
    case "bottom-center":
      return `(main_w-overlay_w)/2:main_h-overlay_h-${pad}`;
    case "bottom-right":
    default:
      return `main_w-overlay_w-${pad}:main_h-overlay_h-${pad}`;
  }
}

export function isAudioFormat(ext: string): boolean {
  return ["mp3", "wav", "m4a", "aac", "ogg", "opus", "flac", "aiff", "pcm"].includes(
    ext.toLowerCase()
  );
}

export function pcmFormatToCodec(fmt: PcmSampleFormat): string {
  return `pcm_${fmt}`;
}

export function buildRawPcmInputArgs(rawPcm?: RawPcmInputConfig | null): string[] {
  if (!rawPcm || !rawPcm.enabled) return [];
  return [
    "-f",
    rawPcm.sampleFormat,
    "-ar",
    String(Math.max(4000, Math.min(192000, Math.round(rawPcm.sampleRate)))),
    "-ac",
    String(rawPcm.channels)
  ];
}

export function isImageFormat(ext: string): boolean {
  return ["png", "jpg", "jpeg", "webp", "bmp", "tiff"].includes(ext.toLowerCase());
}

export function buildConvertCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: ConvertOptions,
  rawPcm?: RawPcmInputConfig | null
): BuiltCommand {
  const ext = opts.targetFormat.toLowerCase();
  const base = getBaseName(source.name);
  const outputName = `${base}_converted.${ext}`;
  const pcmInArgs = buildRawPcmInputArgs(rawPcm);
  const args: string[] = [...pcmInArgs, "-i", inputVfs];

  if (isAudioFormat(ext)) {
    args.push("-vn");
    if (ext === "pcm") {
      const outFmt = opts.pcmOutputFormat || "s16le";
      args.push("-f", outFmt, "-c:a", pcmFormatToCodec(outFmt));
      if (opts.audioSampleRate !== "original") {
        args.push("-ar", opts.audioSampleRate);
      }
      if (opts.audioChannels !== "original") {
        args.push("-ac", opts.audioChannels);
      }
      args.push("-y", outputName);
      return {
        args,
        outputName,
        outputMime: getMimeByExt("pcm"),
        outputKind: "audio",
        summary: `${rawPcm?.enabled ? `Raw PCM (${rawPcm.sampleFormat})` : source.ext.toUpperCase()} → Raw PCM (${outFmt}) 변환`
      };
    }

    const aCodec =
      opts.audioCodec !== "auto" && opts.audioCodec !== "none"
        ? opts.audioCodec
        : ext === "mp3"
          ? "libmp3lame"
          : ext === "wav"
            ? "pcm_s16le"
            : ext === "flac"
              ? "flac"
              : ext === "ogg"
                ? "libvorbis"
                : ext === "opus"
                  ? "libopus"
                  : ext === "aiff"
                    ? "pcm_s16be"
                    : "aac";
    args.push("-c:a", aCodec);
    if (!["pcm_s16le", "pcm_s16be", "flac", "copy"].includes(aCodec)) {
      args.push("-b:a", opts.audioBitrate);
    }
    if (opts.audioSampleRate !== "original") {
      args.push("-ar", opts.audioSampleRate);
    }
    if (opts.audioChannels !== "original") {
      args.push("-ac", opts.audioChannels);
    }
    if (ext === "m4a") {
      args.push("-movflags", "+faststart");
    }
    args.push("-y", outputName);
    return {
      args,
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "audio",
      summary: `${rawPcm?.enabled ? `Raw PCM (${rawPcm.sampleFormat} · ${rawPcm.sampleRate}Hz)` : source.ext.toUpperCase()} → ${ext.toUpperCase()} 오디오 변환 (${aCodec})`
    };
  }

  if (isImageFormat(ext)) {
    const vf: string[] = [];
    if (opts.resolution !== "original") {
      vf.push(`scale=-2:${opts.resolution}:flags=lanczos`);
    }
    if (source.kind === "video") {
      args.push("-frames:v", "1");
    }
    if (vf.length > 0) {
      args.push("-vf", vf.join(","));
    }
    if (ext === "jpg" || ext === "jpeg") {
      args.push("-q:v", "2");
    } else if (ext === "webp") {
      args.push("-quality", "88");
    }
    args.push("-y", outputName);
    return {
      args,
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "image",
      summary: `${source.ext.toUpperCase()} → ${ext.toUpperCase()} 이미지 변환`
    };
  }

  // Video output
  const vf: string[] = [];
  if (opts.resolution !== "original") {
    vf.push(`scale=-2:${opts.resolution}:flags=lanczos`);
  }
  if (opts.fps !== "original") {
    vf.push(`fps=${opts.fps}`);
  }

  const resolvedVCodec =
    opts.videoCodec !== "auto"
      ? opts.videoCodec
      : ext === "webm"
        ? "libvpx"
        : ext === "avi"
          ? "mpeg4"
          : ext === "flv"
            ? "flv"
            : "libx264";

  const needsReencode = vf.length > 0 || resolvedVCodec !== "copy";

  if (!needsReencode) {
    args.push("-c:v", "copy");
  } else {
    const actualVCodec = resolvedVCodec === "copy" ? "libx264" : resolvedVCodec;
    if (actualVCodec === "libx264") {
      vf.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    }
    if (vf.length > 0) {
      args.push("-vf", vf.join(","));
    }
    args.push("-c:v", actualVCodec);
    if (actualVCodec === "libx264") {
      args.push("-preset", opts.preset, "-crf", String(opts.qualityCrf), "-pix_fmt", "yuv420p");
    } else if (actualVCodec === "libvpx-vp9") {
      args.push("-crf", String(opts.qualityCrf), "-b:v", "0", "-deadline", "good", "-cpu-used", "4");
    } else if (actualVCodec === "libvpx") {
      args.push("-crf", String(Math.max(10, opts.qualityCrf)), "-b:v", "1500k", "-deadline", "good", "-cpu-used", "4");
    } else if (actualVCodec === "mpeg4" || actualVCodec === "flv") {
      args.push("-q:v", String(Math.max(2, Math.round((opts.qualityCrf - 14) / 2))));
    }
  }

  if (opts.audioCodec === "none" || source.hasAudio === false) {
    args.push("-an");
  } else {
    const resolvedACodec =
      opts.audioCodec !== "auto"
        ? opts.audioCodec
        : ext === "webm"
          ? "libvorbis"
          : ext === "avi" || ext === "flv"
            ? "libmp3lame"
            : "aac";
    args.push("-c:a", resolvedACodec);
    if (!["copy", "flac", "pcm_s16le"].includes(resolvedACodec)) {
      args.push("-b:a", opts.audioBitrate);
    }
  }

  if (ext === "mp4" || ext === "mov") {
    args.push("-movflags", "+faststart");
  }

  args.push("-y", outputName);

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: "video",
    summary: `${source.ext.toUpperCase()} → ${ext.toUpperCase()} 변환 (${resolvedVCodec})`
  };
}

export function buildCompressCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: CompressOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const outputName = `${base}_compressed.mp4`;
  const args: string[] = ["-i", inputVfs];

  let crf = opts.crf;
  let maxHeight = opts.maxHeight;
  let fps = opts.fps;
  let audioBitrate = opts.audioBitrate;
  let targetMb: number | null = opts.mode === "target-mb" ? opts.targetSizeMb : null;

  if (opts.mode === "preset") {
    switch (opts.presetId) {
      case "kakao-8mb":
        targetMb = 7.6;
        maxHeight = "720";
        fps = "30";
        audioBitrate = "96k";
        break;
      case "discord-25mb":
        targetMb = 24;
        maxHeight = "1080";
        fps = "30";
        audioBitrate = "128k";
        break;
      case "high-quality":
        crf = 23;
        maxHeight = "original";
        audioBitrate = "128k";
        break;
      case "ultra-compact":
        crf = 32;
        maxHeight = "480";
        fps = "24";
        audioBitrate = "64k";
        break;
      case "web-balanced":
      default:
        crf = 27;
        maxHeight = "720";
        fps = "30";
        audioBitrate = "96k";
        break;
    }
  }

  const vf: string[] = [];
  if (maxHeight !== "original") {
    vf.push(`scale=-2:'min(ih,${maxHeight})':flags=lanczos`);
  }
  vf.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");
  if (fps !== "original") {
    vf.push(`fps=${fps}`);
  }
  args.push("-vf", vf.join(","));
  args.push("-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p");

  const duration = source.duration && source.duration > 0.5 ? source.duration : null;

  if (targetMb !== null && duration !== null) {
    const targetBytes = targetMb * 1024 * 1024;
    // Never inflate a file that is already smaller than the target cap: use smart CRF compression instead
    if (source.size > 0 && source.size <= targetBytes) {
      args.push("-crf", String(Math.max(26, crf)));
    } else {
      const totalBits = targetBytes * 8 * 0.92;
      const includeAudio = audioBitrate !== "mute" && source.hasAudio !== false;
      const audioKbps = includeAudio ? parseInt(audioBitrate, 10) || 96 : 0;
      const totalKbps = totalBits / duration / 1000;
      const sourceAvgKbps = source.size > 0 ? (source.size * 8) / duration / 1000 : Infinity;
      const cappedTotalKbps = Math.min(totalKbps, sourceAvgKbps * 0.85);
      const videoKbps = Math.max(120, Math.floor(cappedTotalKbps - audioKbps));
      args.push(
        "-b:v",
        `${videoKbps}k`,
        "-maxrate",
        `${Math.round(videoKbps * 1.25)}k`,
        "-bufsize",
        `${Math.round(videoKbps * 2)}k`
      );
    }
  } else {
    args.push("-crf", String(crf));
  }

  if (audioBitrate === "mute" || source.hasAudio === false) {
    args.push("-an");
  } else {
    args.push("-c:a", "aac", "-b:a", audioBitrate);
  }

  args.push("-movflags", "+faststart", "-y", outputName);

  return {
    args,
    outputName,
    outputMime: "video/mp4",
    outputKind: "video",
    summary:
      targetMb !== null
        ? `목표 용량 약 ${targetMb}MB 맞춤 압축 (H.264)`
        : `CRF ${crf} 용량 압축 (H.264)`
  };
}

export function buildGifCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: GifOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const ext = opts.format;
  const outputName = `${base}_animated.${ext}`;
  const args: string[] = [];

  if (opts.useRange && opts.endTime > opts.startTime) {
    args.push("-ss", formatFfmpegTimestamp(opts.startTime));
    args.push("-t", (opts.endTime - opts.startTime).toFixed(3));
  }
  args.push("-i", inputVfs);

  const width = Math.max(120, Math.min(1280, Math.round(opts.width)));
  const fps = Math.max(5, Math.min(30, Math.round(opts.fps)));

  if (ext === "gif") {
    const maxColors = opts.quality === "high" ? 256 : opts.quality === "medium" ? 160 : 96;
    const ditherExpr =
      opts.dither === "bayer"
        ? "bayer:bayer_scale=3"
        : opts.dither === "floyd_steinberg"
          ? "floyd_steinberg"
          : "none";
    const filter = `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${maxColors}:stats_mode=diff[p];[s1][p]paletteuse=dither=${ditherExpr}`;
    args.push("-vf", filter, "-loop", String(opts.loop), "-y", outputName);
  } else {
    const webpQ = opts.quality === "high" ? 82 : opts.quality === "medium" ? 68 : 50;
    args.push(
      "-vf",
      `fps=${fps},scale=${width}:-1:flags=lanczos`,
      "-c:v",
      "libwebp",
      "-lossless",
      "0",
      "-compression_level",
      "4",
      "-q:v",
      String(webpQ),
      "-loop",
      String(opts.loop),
      "-an",
      "-y",
      outputName
    );
  }

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: "image",
    summary: `고화질 ${ext.toUpperCase()} 움짤 생성 (${width}px, ${fps}fps)`
  };
}

export function buildTrimCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: TrimOptions,
  rawPcm?: RawPcmInputConfig | null
): BuiltCommand {
  const base = getBaseName(source.name);
  const start = Math.max(0, opts.startTime);
  const duration = Math.max(0.1, opts.endTime - start);
  const outExt =
    opts.outputFormat === "same"
      ? rawPcm?.enabled
        ? "wav"
        : source.ext || "mp4"
      : opts.outputFormat;
  const outputName = `${base}_trim.${outExt}`;
  const pcmInArgs = buildRawPcmInputArgs(rawPcm);
  const args: string[] = [];

  if (!opts.accurateMode && opts.outputFormat === "same" && !rawPcm?.enabled) {
    // Fast lossless stream copy
    args.push("-ss", formatFfmpegTimestamp(start), "-i", inputVfs, "-t", duration.toFixed(3), "-c", "copy");
    if (outExt === "mp4" || outExt === "mov") {
      args.push("-movflags", "+faststart");
    }
    args.push("-y", outputName);
  } else {
    // Accurate re-encode
    args.push(...pcmInArgs, "-ss", formatFfmpegTimestamp(start), "-i", inputVfs, "-t", duration.toFixed(3));
    if (isAudioFormat(outExt) || source.kind === "audio") {
      args.push("-vn");
      const aCodec =
        outExt === "mp3"
          ? "libmp3lame"
          : outExt === "wav"
            ? "pcm_s16le"
            : outExt === "flac"
              ? "flac"
              : outExt === "ogg"
                ? "libvorbis"
                : outExt === "opus"
                  ? "libopus"
                  : "aac";
      args.push("-c:a", aCodec);
      if (!["pcm_s16le", "flac"].includes(aCodec)) {
        args.push("-b:a", "192k");
      }
    } else {
      args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p");
      if (source.hasAudio !== false) {
        args.push("-c:a", "aac", "-b:a", "160k");
      } else {
        args.push("-an");
      }
      if (outExt === "mp4" || outExt === "mov") {
        args.push("-movflags", "+faststart");
      }
    }
    args.push("-y", outputName);
  }

  return {
    args,
    outputName,
    outputMime: getMimeByExt(outExt),
    outputKind: isAudioFormat(outExt) || source.kind === "audio" ? "audio" : "video",
    summary: `${formatFfmpegTimestamp(start).slice(0, 8)}부터 ${duration.toFixed(1)}초 구간 자르기 (${opts.accurateMode ? "프레임 정밀" : "초고속 무손실"})`
  };
}

export function buildTransformCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: TransformOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const isImg = source.kind === "image";
  const ext = isImg ? (source.ext === "png" ? "png" : "jpg") : "mp4";
  const outputName = `${base}_edited.${ext}`;
  const args: string[] = ["-i", inputVfs];

  const filters: string[] = [];

  // 1. Custom crop first if enabled
  if (opts.useCustomCrop && opts.cropW > 0 && opts.cropH > 0) {
    filters.push(`crop=${Math.round(opts.cropW)}:${Math.round(opts.cropH)}:${Math.round(opts.cropX)}:${Math.round(opts.cropY)}`);
  }

  // 2. Rotation & Flip
  if (opts.rotation === 90) filters.push("transpose=1");
  else if (opts.rotation === 180) filters.push("transpose=1,transpose=1");
  else if (opts.rotation === 270) filters.push("transpose=2");
  if (opts.flipH) filters.push("hflip");
  if (opts.flipV) filters.push("vflip");

  // 3. Target aspect / resize
  const aspectTargets: Record<string, [number, number]> = {
    "16:9": [1280, 720],
    "9:16": [720, 1280],
    "1:1": [1080, 1080],
    "4:5": [1080, 1350],
    "4:3": [1280, 960]
  };

  let targetW = opts.width;
  let targetH = opts.height;
  if (opts.aspectPreset !== "original" && opts.aspectPreset !== "custom") {
    [targetW, targetH] = aspectTargets[opts.aspectPreset];
  }

  let useBlurPadComplex = false;

  if (opts.aspectPreset !== "original") {
    const evenW = Math.max(64, Math.floor(targetW / 2) * 2);
    const evenH = Math.max(64, Math.floor(targetH / 2) * 2);

    if (opts.aspectPreset === "custom" && opts.keepAspect) {
      filters.push(`scale=${evenW}:-2:flags=lanczos`);
    } else if (opts.fitMode === "crop") {
      filters.push(
        `scale=${evenW}:${evenH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${evenW}:${evenH}`
      );
    } else if (opts.fitMode === "pad-black" || opts.fitMode === "pad-white") {
      const color = opts.fitMode === "pad-white" ? "white" : "black";
      filters.push(
        `scale=${evenW}:${evenH}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${evenW}:${evenH}:(ow-iw)/2:(oh-ih)/2:${color}`
      );
    } else if (opts.fitMode === "pad-blur") {
      useBlurPadComplex = true;
      const pre = filters.length > 0 ? `${filters.join(",")},` : "";
      const fc = `[0:v]${pre}split[bg][fg];[bg]scale=${evenW}:${evenH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${evenW}:${evenH},boxblur=20:5[bgb];[fg]scale=${evenW}:${evenH}:force_original_aspect_ratio=decrease:flags=lanczos[fgs];[bgb][fgs]overlay=(W-w)/2:(H-h)/2,setsar=1[vout]`;
      args.push("-filter_complex", fc, "-map", "[vout]");
      if (!isImg && source.hasAudio !== false) {
        args.push("-map", "0:a?");
      }
    } else {
      filters.push(`scale=${evenW}:${evenH}:flags=lanczos`);
    }
  }

  if (!useBlurPadComplex) {
    if (!isImg) {
      filters.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    }
    if (filters.length > 0) {
      args.push("-vf", filters.join(","));
    }
  }

  if (isImg) {
    args.push("-y", outputName);
  } else {
    args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p");
    if (source.hasAudio !== false) {
      args.push("-c:a", "aac", "-b:a", "160k");
    } else {
      args.push("-an");
    }
    args.push("-movflags", "+faststart", "-y", outputName);
  }

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: isImg ? "image" : "video",
    summary: `크기·비율·회전 편집 (${opts.aspectPreset === "original" ? "원본 비율" : opts.aspectPreset})`
  };
}

export function buildSpeedCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: SpeedOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const outputName = `${base}_${opts.boomerang ? "boomerang" : opts.reverse ? "reverse" : `${opts.speed}x`}.mp4`;
  const args: string[] = ["-i", inputVfs];
  const speed = Math.max(0.25, Math.min(4.0, opts.speed));
  const ptsFactor = (1 / speed).toFixed(4);
  const includeAudio = !opts.muteAudio && source.hasAudio !== false;

  if (opts.boomerang) {
    if (includeAudio) {
      const aSpeed = Math.abs(speed - 1) > 0.01 ? `,${buildAtempoChain(speed)}` : "";
      const fc = `[0:v]setpts=${ptsFactor}*PTS,scale=trunc(iw/2)*2:trunc(ih/2)*2,split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0[vout];[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo${aSpeed},asplit[a1][a2];[a2]areverse[ar];[a1][ar]concat=n=2:v=0:a=1[aout]`;
      args.push("-filter_complex", fc, "-map", "[vout]", "-map", "[aout]");
    } else {
      const fc = `[0:v]setpts=${ptsFactor}*PTS,scale=trunc(iw/2)*2:trunc(ih/2)*2,split[v1][v2];[v2]reverse[vr];[v1][vr]concat=n=2:v=1:a=0[vout]`;
      args.push("-filter_complex", fc, "-map", "[vout]", "-an");
    }
  } else {
    const vf: string[] = [];
    if (Math.abs(speed - 1) > 0.01) {
      vf.push(`setpts=${ptsFactor}*PTS`);
    }
    if (opts.reverse) {
      vf.push("reverse");
    }
    vf.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    args.push("-vf", vf.join(","));

    if (includeAudio) {
      const af: string[] = [];
      if (Math.abs(speed - 1) > 0.01) {
        if (opts.keepAudioPitch) {
          af.push(buildAtempoChain(speed));
        } else {
          af.push(`asetrate=44100*${speed.toFixed(3)},aresample=44100`);
        }
      }
      if (opts.reverse) {
        af.push("areverse");
      }
      if (af.length > 0) {
        args.push("-af", af.join(","));
      }
    } else {
      args.push("-an");
    }
  }

  args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p");
  if (includeAudio) {
    args.push("-c:a", "aac", "-b:a", "160k");
  }
  args.push("-movflags", "+faststart", "-y", outputName);

  return {
    args,
    outputName,
    outputMime: "video/mp4",
    outputKind: "video",
    summary: opts.boomerang
      ? `부메랑 효과 (${speed}x 정방향 + 역방향)`
      : `${speed}x 배속${opts.reverse ? " + 역재생" : ""}`
  };
}

export function buildFilterCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: FilterOptions,
  watermarkVfs?: string | null
): BuiltCommand {
  const base = getBaseName(source.name);
  const isImg = source.kind === "image";
  const ext = isImg ? (source.ext === "png" ? "png" : "jpg") : "mp4";
  const outputName = `${base}_filtered.${ext}`;
  const args: string[] = ["-i", inputVfs];
  if (watermarkVfs) {
    args.push("-i", watermarkVfs);
  }

  const vf: string[] = [];
  if (opts.deinterlace && !isImg) {
    vf.push("yadif");
  }
  if (opts.denoise) {
    vf.push("hqdn3d=3:2:4:3");
  }

  // Preset color looks
  switch (opts.preset) {
    case "grayscale":
      vf.push("hue=s=0");
      break;
    case "sepia":
      vf.push("colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131");
      break;
    case "cinematic":
      vf.push("eq=contrast=1.15:saturation=0.88:brightness=-0.03,curves=b='0/0.05 1/0.92'");
      break;
    case "vivid":
      vf.push("eq=contrast=1.12:saturation=1.45:brightness=0.02");
      break;
    case "cool":
      vf.push("colorbalance=bs=0.14:bm=0.08:rs=-0.08");
      break;
    case "warm":
      vf.push("colorbalance=rs=0.14:rm=0.08:bs=-0.10");
      break;
    case "vintage":
      vf.push("eq=contrast=0.92:saturation=0.72:gamma=1.08,colorbalance=rs=0.1:gs=0.04:bs=-0.12");
      break;
    case "none":
    default:
      break;
  }

  const hasEq =
    Math.abs(opts.brightness) > 0.005 ||
    Math.abs(opts.contrast - 1) > 0.005 ||
    Math.abs(opts.saturation - 1) > 0.005 ||
    Math.abs(opts.gamma - 1) > 0.005;

  if (hasEq) {
    vf.push(
      `eq=brightness=${opts.brightness.toFixed(2)}:contrast=${opts.contrast.toFixed(2)}:saturation=${opts.saturation.toFixed(2)}:gamma=${opts.gamma.toFixed(2)}`
    );
  }

  if (opts.blur > 0) {
    vf.push(`gblur=sigma=${opts.blur.toFixed(1)}`);
  }
  if (opts.sharpen > 0) {
    vf.push(`unsharp=5:5:${opts.sharpen.toFixed(2)}:5:5:0.0`);
  }

  if (!isImg && opts.fadeInSec > 0) {
    vf.push(`fade=t=in:st=0:d=${opts.fadeInSec.toFixed(2)}`);
  }
  if (!isImg && opts.fadeOutSec > 0 && source.duration && source.duration > opts.fadeOutSec) {
    const st = Math.max(0, source.duration - opts.fadeOutSec);
    vf.push(`fade=t=out:st=${st.toFixed(2)}:d=${opts.fadeOutSec.toFixed(2)}`);
  }

  if (watermarkVfs) {
    const baseChain = vf.length > 0 ? `[0:v]${vf.join(",")},scale=trunc(iw/2)*2:trunc(ih/2)*2[base]` : `[0:v]scale=trunc(iw/2)*2:trunc(ih/2)*2[base]`;
    const wmRatio = Math.max(0.08, Math.min(0.8, opts.watermarkScale / 100));
    const alpha = Math.max(0.1, Math.min(1, opts.watermarkOpacity)).toFixed(2);
    const wmChain =
      opts.watermarkMode === "image"
        ? `[1:v][base]scale2ref=w=main_w*${wmRatio.toFixed(2)}:h=ow/mdar[wm][ref];[wm]format=rgba,colorchannelmixer=aa=${alpha}[wma];[ref][wma]overlay=${overlayCoords(opts.watermarkPosition)}[vout]`
        : `[1:v]format=rgba[wma];[base][wma]overlay=${overlayCoords(opts.watermarkPosition)}[vout]`;

    args.push("-filter_complex", `${baseChain};${wmChain}`, "-map", "[vout]");
    if (!isImg && source.hasAudio !== false) {
      args.push("-map", "0:a?");
    }
  } else {
    if (!isImg) {
      vf.push("scale=trunc(iw/2)*2:trunc(ih/2)*2");
    }
    if (vf.length > 0) {
      args.push("-vf", vf.join(","));
    }
  }

  if (!isImg) {
    args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p");
    if (source.hasAudio !== false) {
      const af: string[] = [];
      if (opts.fadeInSec > 0) af.push(`afade=t=in:st=0:d=${opts.fadeInSec.toFixed(2)}`);
      if (opts.fadeOutSec > 0 && source.duration && source.duration > opts.fadeOutSec) {
        af.push(`afade=t=out:st=${Math.max(0, source.duration - opts.fadeOutSec).toFixed(2)}:d=${opts.fadeOutSec.toFixed(2)}`);
      }
      if (af.length > 0) args.push("-af", af.join(","));
      args.push("-c:a", "aac", "-b:a", "160k");
    } else {
      args.push("-an");
    }
    args.push("-movflags", "+faststart");
  }

  args.push("-y", outputName);

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: isImg ? "image" : "video",
    summary: `색감·필터${watermarkVfs ? " + 워터마크" : ""} 적용`
  };
}

export function buildMergeCommand(
  inputVfsList: string[],
  files: MediaFileItem[],
  opts: MergeOptions
): BuiltCommand {
  const isAudio = opts.outputType === "audio" || files.every((f) => f.kind === "audio");
  const ext = isAudio ? opts.audioFormat : "mp4";
  const outputName = `merged_${files.length}files.${ext}`;

  if (opts.mode === "copy") {
    return {
      args: [
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        "concat_list.txt",
        "-c",
        "copy",
        ...(ext === "mp4" ? ["-movflags", "+faststart"] : []),
        "-y",
        outputName
      ],
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: isAudio ? "audio" : "video",
      summary: `${files.length}개 파일 무손실 고속 병합`
    };
  }

  const args: string[] = [];
  for (const vfs of inputVfsList) {
    args.push("-i", vfs);
  }

  if (isAudio) {
    const inputs = inputVfsList.map((_, i) => `[${i}:a]`).join("");
    const fc = `${inputs}concat=n=${inputVfsList.length}:v=0:a=1[aout]`;
    const aCodec =
      ext === "mp3" ? "libmp3lame" : ext === "wav" ? "pcm_s16le" : "aac";
    args.push("-filter_complex", fc, "-map", "[aout]", "-c:a", aCodec);
    if (aCodec !== "pcm_s16le") args.push("-b:a", "192k");
    args.push("-y", outputName);
    return {
      args,
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "audio",
      summary: `${files.length}개 오디오 트랙 이어붙이기`
    };
  }

  const w = Math.floor(opts.targetWidth / 2) * 2;
  const h = Math.floor(opts.targetHeight / 2) * 2;
  const allHaveAudio = files.every((f) => f.hasAudio !== false);
  const parts: string[] = [];
  const concatInputs: string[] = [];

  for (let i = 0; i < inputVfsList.length; i++) {
    parts.push(
      `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=${opts.fps}[v${i}]`
    );
    if (allHaveAudio) {
      parts.push(
        `[${i}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo[a${i}]`
      );
      concatInputs.push(`[v${i}][a${i}]`);
    } else {
      concatInputs.push(`[v${i}]`);
    }
  }

  if (allHaveAudio) {
    parts.push(`${concatInputs.join("")}concat=n=${inputVfsList.length}:v=1:a=1[vout][aout]`);
    args.push(
      "-filter_complex",
      parts.join(";"),
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "22",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-movflags",
      "+faststart",
      "-y",
      outputName
    );
  } else {
    parts.push(`${concatInputs.join("")}concat=n=${inputVfsList.length}:v=1:a=0[vout]`);
    args.push(
      "-filter_complex",
      parts.join(";"),
      "-map",
      "[vout]",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "22",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-y",
      outputName
    );
  }

  return {
    args,
    outputName,
    outputMime: "video/mp4",
    outputKind: "video",
    summary: `${files.length}개 영상 안전 병합 (${w}×${h}, ${opts.fps}fps)`
  };
}

export function buildSubtitleCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: SubtitleOptions,
  subtitleVfs?: string | null,
  bannerPngVfs?: string | null
): BuiltCommand {
  const base = getBaseName(source.name);

  if (opts.action === "extract") {
    const ext = opts.extractFormat;
    const outputName = `${base}_subtitle.${ext}`;
    return {
      args: ["-i", inputVfs, "-map", "0:s:0", "-c:s", ext === "vtt" ? "webvtt" : "srt", "-y", outputName],
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "subtitle",
      summary: `영상에서 내장 자막(${ext.toUpperCase()}) 추출`
    };
  }

  if (opts.action === "burn-banner" && bannerPngVfs) {
    const outputName = `${base}_captioned.mp4`;
    const pos = opts.bannerPosition === "top" ? "(main_w-overlay_w)/2:28" : "(main_w-overlay_w)/2:main_h-overlay_h-36";
    const args = [
      "-i",
      inputVfs,
      "-i",
      bannerPngVfs,
      "-filter_complex",
      `[0:v]scale=trunc(iw/2)*2:trunc(ih/2)*2[base];[base][1:v]overlay=${pos}[vout]`,
      "-map",
      "[vout]",
      ...(source.hasAudio !== false ? ["-map", "0:a?", "-c:a", "aac", "-b:a", "160k"] : ["-an"]),
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "21",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-y",
      outputName
    ];
    return {
      args,
      outputName,
      outputMime: "video/mp4",
      outputKind: "video",
      summary: `한글 자막 배너 하드섭 합성`
    };
  }

  // Soft subtitle muxing
  const ext = opts.outputContainer;
  const outputName = `${base}_subbed.${ext}`;
  const subCodec = ext === "mp4" ? "mov_text" : "srt";
  const args = [
    "-i",
    inputVfs,
    "-i",
    subtitleVfs || "subtitle.srt",
    "-map",
    "0:v",
    "-map",
    "0:a?",
    "-map",
    "1:0",
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-c:s",
    subCodec,
    `-metadata:s:s:0`,
    `language=${opts.language || "kor"}`,
    ...(ext === "mp4" ? ["-movflags", "+faststart"] : []),
    "-y",
    outputName
  ];
  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: "video",
    summary: `소프트 자막 트랙 합치기 (${ext.toUpperCase()})`
  };
}

export function buildAudioExtractCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: AudioExtractOptions,
  secondaryAudioVfs?: string | null
): BuiltCommand {
  const base = getBaseName(source.name);

  if (opts.action === "mute") {
    const ext = source.ext === "webm" ? "webm" : "mp4";
    const outputName = `${base}_muted.${ext}`;
    return {
      args: [
        "-i",
        inputVfs,
        "-c:v",
        "copy",
        "-an",
        ...(ext === "mp4" ? ["-movflags", "+faststart"] : []),
        "-y",
        outputName
      ],
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "video",
      summary: "영상 오디오 무손실 제거 (음소거)"
    };
  }

  if (opts.action === "replace-audio" && secondaryAudioVfs) {
    const outputName = `${base}_new_audio.mp4`;
    const args: string[] = ["-i", inputVfs];
    if (opts.loopBgm) {
      args.push("-stream_loop", "-1");
    }
    args.push(
      "-i",
      secondaryAudioVfs,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      opts.bitrate,
      "-shortest",
      "-movflags",
      "+faststart",
      "-y",
      outputName
    );
    return {
      args,
      outputName,
      outputMime: "video/mp4",
      outputKind: "video",
      summary: "영상 오디오를 새 오디오로 교체"
    };
  }

  if (opts.action === "mix-bgm" && secondaryAudioVfs) {
    const outputName = `${base}_bgm_mixed.mp4`;
    const args: string[] = ["-i", inputVfs];
    if (opts.loopBgm) {
      args.push("-stream_loop", "-1");
    }
    args.push(
      "-i",
      secondaryAudioVfs,
      "-filter_complex",
      `[0:a]volume=${opts.originalVolume.toFixed(2)}[a0];[1:a]volume=${opts.bgmVolume.toFixed(2)}[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
      "-map",
      "0:v:0",
      "-map",
      "[aout]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      opts.bitrate,
      "-movflags",
      "+faststart",
      "-y",
      outputName
    );
    return {
      args,
      outputName,
      outputMime: "video/mp4",
      outputKind: "video",
      summary: `배경음악(BGM) 믹싱 (원음 ${Math.round(opts.originalVolume * 100)}% / BGM ${Math.round(opts.bgmVolume * 100)}%)`
    };
  }

  // Extract audio from video
  const ext = opts.format;
  const outputName = `${base}_audio.${ext}`;
  const codecMap: Record<AudioExtractOptions["format"], string> = {
    mp3: "libmp3lame",
    wav: "pcm_s16le",
    m4a: "aac",
    flac: "flac",
    ogg: "libvorbis",
    opus: "libopus"
  };
  const aCodec = codecMap[ext];
  const args: string[] = ["-i", inputVfs, "-vn", "-c:a", aCodec];
  if (!["pcm_s16le", "flac"].includes(aCodec)) {
    args.push("-b:a", opts.bitrate);
  }
  if (opts.sampleRate !== "original") {
    args.push("-ar", opts.sampleRate);
  }
  if (ext === "m4a") {
    args.push("-movflags", "+faststart");
  }
  args.push("-y", outputName);

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: "audio",
    summary: `영상에서 ${ext.toUpperCase()} 오디오 추출`
  };
}

export function buildAudioStudioCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: AudioStudioOptions,
  rawPcm?: RawPcmInputConfig | null
): BuiltCommand {
  const base = getBaseName(source.name);
  const ext = opts.format;
  const outputName = `${base}_edited.${ext}`;
  const pcmInArgs = buildRawPcmInputArgs(rawPcm);
  const args: string[] = [...pcmInArgs];

  if (opts.useTrim && opts.endTime > opts.startTime) {
    args.push("-ss", formatFfmpegTimestamp(opts.startTime));
    args.push("-t", (opts.endTime - opts.startTime).toFixed(3));
  }
  args.push("-i", inputVfs, "-vn");

  const af: string[] = [];
  if (Math.abs(opts.volumeDb) >= 0.5) {
    af.push(`volume=${opts.volumeDb > 0 ? "+" : ""}${opts.volumeDb}dB`);
  }
  if (Math.abs(opts.bassDb) >= 0.5) {
    af.push(`bass=g=${opts.bassDb}:f=110:w=0.6`);
  }
  if (Math.abs(opts.trebleDb) >= 0.5) {
    af.push(`treble=g=${opts.trebleDb}:f=3500:w=0.6`);
  }
  if (opts.echo) {
    af.push("aecho=0.8:0.88:60:0.4");
  }
  if (Math.abs(opts.speed - 1.0) > 0.01) {
    af.push(buildAtempoChain(opts.speed));
  }
  if (opts.reverse) {
    af.push("areverse");
  }
  if (opts.fadeInSec > 0) {
    af.push(`afade=t=in:st=0:d=${opts.fadeInSec.toFixed(2)}`);
  }
  const effectiveDuration =
    opts.useTrim && opts.endTime > opts.startTime
      ? opts.endTime - opts.startTime
      : source.duration || 0;
  if (opts.fadeOutSec > 0 && effectiveDuration > opts.fadeOutSec) {
    const st = Math.max(0, effectiveDuration / opts.speed - opts.fadeOutSec);
    af.push(`afade=t=out:st=${st.toFixed(2)}:d=${opts.fadeOutSec.toFixed(2)}`);
  }
  if (opts.normalize) {
    af.push("loudnorm=I=-14:TP=-1.5:LRA=11");
  }

  if (af.length > 0) {
    args.push("-af", af.join(","));
  }

  const codecMap: Record<AudioStudioOptions["format"], string> = {
    mp3: "libmp3lame",
    wav: "pcm_s16le",
    m4a: "aac",
    flac: "flac",
    ogg: "libvorbis",
    opus: "libopus"
  };
  const aCodec = codecMap[ext];
  args.push("-c:a", aCodec);
  if (!["pcm_s16le", "flac"].includes(aCodec)) {
    args.push("-b:a", opts.bitrate);
  }
  if (opts.sampleRate !== "original") {
    args.push("-ar", opts.sampleRate);
  }
  if (opts.channels !== "original") {
    args.push("-ac", opts.channels);
  }
  if (ext === "m4a") {
    args.push("-movflags", "+faststart");
  }
  args.push("-y", outputName);

  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: "audio",
    summary: `오디오 마스터링·편집 → ${ext.toUpperCase()}${opts.normalize ? " (라우드니스 -14 LUFS)" : ""}`
  };
}

export function buildFramesCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: FramesOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const ext = opts.imageFormat;

  if (opts.mode === "snapshot") {
    const outputName = `${base}_frame_${Math.round(opts.snapshotTime * 10)}.${ext}`;
    const args = [
      "-ss",
      formatFfmpegTimestamp(opts.snapshotTime),
      "-i",
      inputVfs,
      "-frames:v",
      "1"
    ];
    if (ext === "jpg") args.push("-q:v", String(opts.jpgQuality));
    args.push("-y", outputName);
    return {
      args,
      outputName,
      outputMime: getMimeByExt(ext),
      outputKind: "image",
      summary: `${formatFfmpegTimestamp(opts.snapshotTime).slice(0, 8)} 시점 스냅샷 캡처 (${ext.toUpperCase()})`
    };
  }

  // Interval frame extraction (returns multiple files -> zipped by runner)
  const pattern = `frame_%04d.${ext}`;
  const fpsExpr = `fps=1/${Math.max(0.2, opts.intervalSec)}`;
  const args = [
    "-i",
    inputVfs,
    "-vf",
    fpsExpr,
    "-frames:v",
    String(Math.max(1, Math.min(60, opts.maxFrames)))
  ];
  if (ext === "jpg") args.push("-q:v", String(opts.jpgQuality));
  args.push("-y", pattern);

  return {
    args,
    outputName: `${base}_frames.zip`,
    outputMime: "application/zip",
    outputKind: "other",
    multiOutputPattern: pattern,
    summary: `${opts.intervalSec}초 간격 최대 ${opts.maxFrames}장 프레임 추출`
  };
}

export function buildSlideshowCommand(
  imageCount: number,
  opts: FramesOptions,
  bgmVfs?: string | null
): BuiltCommand {
  const w = Math.floor(opts.slideWidth / 2) * 2;
  const h = Math.floor(opts.slideHeight / 2) * 2;
  const outputName = `slideshow_${imageCount}imgs.mp4`;
  const args: string[] = [
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    "slides_list.txt"
  ];
  if (bgmVfs) {
    args.push("-i", bgmVfs);
  }
  args.push(
    "-vf",
    `scale=${w}:${h}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=${opts.slideFps}`,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "21",
    "-pix_fmt",
    "yuv420p"
  );
  if (bgmVfs) {
    args.push("-c:a", "aac", "-b:a", "160k", "-shortest");
  } else {
    args.push("-an");
  }
  args.push("-movflags", "+faststart", "-y", outputName);

  return {
    args,
    outputName,
    outputMime: "video/mp4",
    outputKind: "video",
    summary: `이미지 ${imageCount}장 슬라이드쇼 MP4 생성 (${w}×${h})`
  };
}

export function buildMetadataEditCommand(
  inputVfs: string,
  source: MediaFileItem,
  opts: MetadataEditOptions
): BuiltCommand {
  const base = getBaseName(source.name);
  const ext = source.ext || "mp4";
  const outputName = `${base}_meta.${ext}`;
  const args: string[] = ["-i", inputVfs];

  if (opts.stripAll) {
    args.push("-map_metadata", "-1");
  }
  if (opts.title.trim()) args.push("-metadata", `title=${opts.title.trim()}`);
  if (opts.artist.trim()) args.push("-metadata", `artist=${opts.artist.trim()}`);
  if (opts.album.trim()) args.push("-metadata", `album=${opts.album.trim()}`);
  if (opts.year.trim()) args.push("-metadata", `date=${opts.year.trim()}`);
  if (opts.comment.trim()) args.push("-metadata", `comment=${opts.comment.trim()}`);

  args.push("-c", "copy");
  if (ext === "mp4" || ext === "mov" || ext === "m4a") {
    args.push("-movflags", "+faststart");
  }
  args.push("-y", outputName);

  const kind: MediaKind = source.kind === "audio" ? "audio" : source.kind === "image" ? "image" : "video";
  return {
    args,
    outputName,
    outputMime: getMimeByExt(ext),
    outputKind: kind,
    summary: opts.stripAll ? "모든 메타데이터 제거(프라이버시 정리)" : "미디어 메타데이터 태그 저장"
  };
}
