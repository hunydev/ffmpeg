import { describe, expect, it } from "vitest";
import type { MediaFileItem } from "../src/shared/types";
import {
  buildAtempoChain,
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
} from "../src/client/lib/commandBuilders";
import { parseProbeLogs } from "../src/client/lib/ffmpegEngine";
import { formatCommandLine, parseShellArgs, translateFfmpegError } from "../src/client/lib/formatters";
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
  DEFAULT_TRIM_OPTIONS
} from "../src/client/lib/toolsCatalog";
import { estimatePcmDuration, isRawPcmExtension } from "../src/client/lib/formatters";

const mockVideo: MediaFileItem = {
  id: "v1",
  file: new File(["abc"], "vacation_clip.mov", { type: "video/quicktime" }),
  name: "vacation_clip.mov",
  size: 12_000_000,
  type: "video/quicktime",
  ext: "mov",
  kind: "video",
  objectUrl: "blob:mock",
  duration: 20,
  width: 1920,
  height: 1080,
  hasVideo: true,
  hasAudio: true
};

const mockSilentVideo: MediaFileItem = {
  ...mockVideo,
  id: "v2",
  name: "screen_silent.mp4",
  ext: "mp4",
  hasAudio: false
};

describe("FFmpeg command builders", () => {
  it("chains atempo filters cleanly for extreme speeds", () => {
    expect(buildAtempoChain(0.25)).toBe("atempo=0.5,atempo=0.5");
    expect(buildAtempoChain(4.0)).toBe("atempo=2,atempo=2");
    expect(buildAtempoChain(1.5)).toBe("atempo=1.5");
    expect(buildAtempoChain(0.4)).toBe("atempo=0.5,atempo=0.8");
  });

  it("builds convert command for video, audio, and image targets", () => {
    const mp4 = buildConvertCommand("in.mov", mockVideo, {
      ...DEFAULT_CONVERT_OPTIONS,
      targetFormat: "mp4",
      resolution: "720"
    });
    expect(mp4.outputName).toBe("vacation_clip_converted.mp4");
    expect(mp4.args).toContain("libx264");
    expect(mp4.args).toContain("yuv420p");
    expect(mp4.args).toContain("+faststart");

    const mp3 = buildConvertCommand("in.mov", mockVideo, {
      ...DEFAULT_CONVERT_OPTIONS,
      targetFormat: "mp3"
    });
    expect(mp3.outputKind).toBe("audio");
    expect(mp3.args).toContain("-vn");
    expect(mp3.args).toContain("libmp3lame");

    const png = buildConvertCommand("in.mov", mockVideo, {
      ...DEFAULT_CONVERT_OPTIONS,
      targetFormat: "png"
    });
    expect(png.outputKind).toBe("image");
    expect(png.args).toContain("-frames:v");
  });

  it("calculates target bitrate automatically for target-MB compression and avoids inflating small files", () => {
    const cmd = buildCompressCommand("in.mov", mockVideo, {
      ...DEFAULT_COMPRESS_OPTIONS,
      mode: "preset",
      presetId: "kakao-8mb"
    });
    expect(cmd.args).toContain("-b:v");
    expect(cmd.args).toContain("-maxrate");
    expect(cmd.outputName).toBe("vacation_clip_compressed.mp4");

    // Small video (963 KB < 7.6 MB target) should use smart CRF instead of inflating bitrate
    const smallVideo: MediaFileItem = { ...mockVideo, size: 963_000, duration: 4 };
    const smallCmd = buildCompressCommand("small.mp4", smallVideo, {
      ...DEFAULT_COMPRESS_OPTIONS,
      mode: "preset",
      presetId: "kakao-8mb"
    });
    expect(smallCmd.args).toContain("-crf");
    expect(smallCmd.args).not.toContain("-b:v");
  });

  it("builds 2-pass palette GIF and animated WebP commands", () => {
    const gif = buildGifCommand("in.mov", mockVideo, {
      ...DEFAULT_GIF_OPTIONS,
      useRange: true,
      startTime: 2,
      endTime: 6
    });
    expect(gif.args).toContain("-ss");
    expect(gif.args.join(" ")).toContain("palettegen");
    expect(gif.args.join(" ")).toContain("paletteuse");

    const webp = buildGifCommand("in.mov", mockVideo, {
      ...DEFAULT_GIF_OPTIONS,
      format: "webp"
    });
    expect(webp.args).toContain("libwebp");
  });

  it("handles lossless and accurate trim modes", () => {
    const fast = buildTrimCommand("in.mov", mockVideo, {
      ...DEFAULT_TRIM_OPTIONS,
      startTime: 5,
      endTime: 12,
      accurateMode: false
    });
    expect(fast.args).toContain("-c");
    expect(fast.args).toContain("copy");

    const exact = buildTrimCommand("in.mov", mockVideo, {
      ...DEFAULT_TRIM_OPTIONS,
      startTime: 5,
      endTime: 12,
      accurateMode: true
    });
    expect(exact.args).toContain("libx264");
  });

  it("supports blur-pad 9:16 transform and silent video speed/boomerang", () => {
    const tr = buildTransformCommand("in.mov", mockVideo, {
      ...DEFAULT_TRANSFORM_OPTIONS,
      aspectPreset: "9:16",
      fitMode: "pad-blur",
      rotation: 90
    });
    expect(tr.args).toContain("-filter_complex");
    expect(tr.args.join(" ")).toContain("boxblur");

    const boomSilent = buildSpeedCommand("in.mp4", mockSilentVideo, {
      ...DEFAULT_SPEED_OPTIONS,
      boomerang: true,
      speed: 2.0
    });
    expect(boomSilent.args).toContain("-an");
    expect(boomSilent.args.join(" ")).not.toContain("[0:a]");
  });

  it("builds filter + watermark, merge, subtitle, audio, frames, slideshow, and metadata commands", () => {
    const flt = buildFilterCommand(
      "in.mov",
      mockVideo,
      { ...DEFAULT_FILTER_OPTIONS, preset: "cinematic", watermarkMode: "text" },
      "wm.png"
    );
    expect(flt.args).toContain("-filter_complex");
    expect(flt.args).toContain("wm.png");

    const mrg = buildMergeCommand(["a.mp4", "b.mp4"], [mockVideo, mockVideo], DEFAULT_MERGE_OPTIONS);
    expect(mrg.args.join(" ")).toContain("concat=n=2:v=1:a=1");

    const sub = buildSubtitleCommand("in.mov", mockVideo, DEFAULT_SUBTITLE_OPTIONS, "kor.srt");
    expect(sub.args).toContain("mov_text");

    const bgm = buildAudioExtractCommand(
      "in.mov",
      mockVideo,
      { ...DEFAULT_AUDIO_EXTRACT_OPTIONS, action: "mix-bgm" },
      "bgm.mp3"
    );
    expect(bgm.args.join(" ")).toContain("amix=inputs=2");

    const aud = buildAudioStudioCommand("in.mov", mockVideo, {
      ...DEFAULT_AUDIO_STUDIO_OPTIONS,
      volumeDb: 4,
      normalize: true,
      bassDb: 3
    });
    expect(aud.args.join(" ")).toContain("loudnorm");
    expect(aud.args.join(" ")).toContain("volume=+4dB");

    const frm = buildFramesCommand("in.mov", mockVideo, {
      ...DEFAULT_FRAMES_OPTIONS,
      mode: "interval",
      intervalSec: 2
    });
    expect(frm.multiOutputPattern).toBe("frame_%04d.png");

    const slide = buildSlideshowCommand(5, DEFAULT_FRAMES_OPTIONS, "bgm.mp3");
    expect(slide.args).toContain("slides_list.txt");

    const meta = buildMetadataEditCommand("in.mov", mockVideo, {
      ...DEFAULT_METADATA_EDIT_OPTIONS,
      stripAll: true,
      title: "Clean Video"
    });
    expect(meta.args).toContain("-map_metadata");
    expect(meta.args).toContain("-1");
  });

  it("parses shell args, formats CLI, translates errors, and parses FFmpeg probe output", () => {
    const parsed = parseShellArgs('ffmpeg -i "my video.mp4" -vf "scale=1280:-2" out.mp4');
    expect(parsed).toEqual(["-i", "my video.mp4", "-vf", "scale=1280:-2", "out.mp4"]);
    expect(formatCommandLine(parsed)).toContain('"my video.mp4"');

    expect(translateFfmpegError("height not divisible by 2", [])).toContain("홀수");
    expect(translateFfmpegError("Out of memory", [])).toContain("메모리");

    const report = parseProbeLogs("demo.mp4", 102400, [
      "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'demo.mp4':",
      "  Metadata:",
      "    major_brand     : isom",
      "    encoder         : Lavf60.3.100",
      "  Duration: 00:00:12.50, start: 0.000000, bitrate: 1520 kb/s",
      "  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1080, 1380 kb/s, 30 fps, 30 tbr, 15360 tbn",
      "  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 128 kb/s"
    ]);
    expect(report.durationSec).toBeCloseTo(12.5, 2);
    expect(report.video?.resolution).toBe("1920×1080");
    expect(report.video?.fps).toBe("30 fps");
    expect(report.audio?.sampleRate).toBe("48000 Hz");
    expect(report.audio?.channels).toBe("stereo");
    expect(report.metadata.encoder).toBe("Lavf60.3.100");
  });

  it("supports raw PCM input conversion to WAV/MP3 and output to raw PCM", () => {
    expect(isRawPcmExtension("pcm")).toBe(true);
    expect(isRawPcmExtension("raw")).toBe(true);
    expect(isRawPcmExtension("mp3")).toBe(false);
    // 16000 Hz * 1 ch * 2 bytes/sample = 32000 bytes/sec => 96000 bytes = 3.0s
    expect(estimatePcmDuration(96000, 16000, 1, "s16le")).toBeCloseTo(3.0, 2);

    const mockPcm: MediaFileItem = {
      ...mockVideo,
      id: "pcm1",
      name: "gemini_tts.pcm",
      ext: "pcm",
      kind: "audio",
      hasVideo: false,
      hasAudio: true
    };

    const pcmToMp3 = buildConvertCommand(
      "input.pcm",
      mockPcm,
      { ...DEFAULT_CONVERT_OPTIONS, targetFormat: "mp3", audioBitrate: "192k" },
      { ...DEFAULT_RAW_PCM_INPUT, enabled: true, sampleFormat: "s16le", sampleRate: 24000, channels: 1 }
    );
    expect(pcmToMp3.args.slice(0, 8)).toEqual([
      "-f",
      "s16le",
      "-ar",
      "24000",
      "-ac",
      "1",
      "-i",
      "input.pcm"
    ]);
    expect(pcmToMp3.args).toContain("libmp3lame");
    expect(pcmToMp3.outputName).toBe("gemini_tts_converted.mp3");

    const wavToPcm = buildConvertCommand("input.wav", mockPcm, {
      ...DEFAULT_CONVERT_OPTIONS,
      targetFormat: "pcm",
      pcmOutputFormat: "f32le",
      audioSampleRate: "16000",
      audioChannels: "1"
    });
    expect(wavToPcm.args).toContain("f32le");
    expect(wavToPcm.args).toContain("pcm_f32le");
    expect(wavToPcm.args).toContain("16000");
    expect(wavToPcm.outputName).toBe("gemini_tts_converted.pcm");
  });
});
