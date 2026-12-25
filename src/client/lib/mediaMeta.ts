import type { MediaFileItem, PcmSampleFormat } from "../../shared/types";
import { detectMediaKind, getFileExtension, isRawPcmExtension } from "./formatters";

export async function createMediaFileItem(file: File): Promise<MediaFileItem> {
  const ext = getFileExtension(file.name);
  const kind = detectMediaKind(file);
  const objectUrl = URL.createObjectURL(file);

  const item: MediaFileItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    file,
    name: file.name,
    size: file.size,
    type: file.type,
    ext,
    kind,
    objectUrl,
    hasVideo: kind === "video" || kind === "image",
    hasAudio: kind === "audio" ? true : undefined
  };

  try {
    if (kind === "video" && ext !== "gif") {
      const meta = await readVideoMetadata(objectUrl);
      item.duration = meta.duration;
      item.width = meta.width;
      item.height = meta.height;
      item.hasAudio = meta.hasAudio;
    } else if (kind === "audio" && !isRawPcmExtension(ext)) {
      const meta = await readAudioMetadata(objectUrl);
      item.duration = meta.duration;
      item.hasAudio = true;
      item.hasVideo = false;
    } else if (kind === "audio" && isRawPcmExtension(ext)) {
      item.hasAudio = true;
      item.hasVideo = false;
    } else if (kind === "image" || ext === "gif") {
      const meta = await readImageMetadata(objectUrl);
      item.width = meta.width;
      item.height = meta.height;
      item.hasAudio = false;
    }
  } catch {
    // Non-natively playable formats (e.g. MKV, AVI, FLV, FLAC in some browsers)
    // still work great inside FFmpeg.wasm even if HTML5 <video> can't read metadata.
  }

  return item;
}

function readVideoMetadata(
  url: string
): Promise<{ duration?: number; width?: number; height?: number; hasAudio?: boolean }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("timeout"));
    }, 4500);

    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeAttribute("src");
      video.load();
    };

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : undefined;
      const width = video.videoWidth || undefined;
      const height = video.videoHeight || undefined;
      // Detect audio presence when browser exposes it
      const vAny = video as HTMLVideoElement & {
        mozHasAudio?: boolean;
        webkitAudioDecodedByteCount?: number;
        audioTracks?: { length: number };
      };
      let hasAudio: boolean | undefined;
      if (typeof vAny.mozHasAudio === "boolean") {
        hasAudio = vAny.mozHasAudio;
      } else if (vAny.audioTracks && typeof vAny.audioTracks.length === "number") {
        hasAudio = vAny.audioTracks.length > 0;
      }
      cleanup();
      resolve({ duration, width, height, hasAudio });
    };

    video.onerror = () => {
      cleanup();
      reject(new Error("video metadata error"));
    };

    video.src = url;
  });
}

function readAudioMetadata(url: string): Promise<{ duration?: number }> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("timeout"));
    }, 4500);

    const cleanup = () => {
      window.clearTimeout(timeout);
      audio.removeAttribute("src");
      audio.load();
    };

    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : undefined;
      cleanup();
      resolve({ duration });
    };

    audio.onerror = () => {
      cleanup();
      reject(new Error("audio metadata error"));
    };

    audio.src = url;
  });
}

function readImageMetadata(url: string): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timeout = window.setTimeout(() => reject(new Error("timeout")), 4500);
    img.onload = () => {
      window.clearTimeout(timeout);
      resolve({ width: img.naturalWidth || undefined, height: img.naturalHeight || undefined });
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error("image metadata error"));
    };
    img.src = url;
  });
}

/**
 * Generates a crisp synthetic 4-second WAV audio file in pure TypeScript (zero dependencies)
 * so users can test audio tools instantly even without uploading their own file.
 */
export function createSampleWavFile(): File {
  const sampleRate = 44100;
  const duration = 5;
  const numSamples = sampleRate * duration;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  // Pleasant arpeggio chord progression (C4 - E4 - G4 - B4 - C5)
  const notes = [261.63, 329.63, 392.0, 493.88, 523.25];
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.min(notes.length - 1, Math.floor(t));
    const localT = t - noteIdx;
    const env = Math.min(1, localT * 12) * Math.exp(-localT * 1.4);
    const freq = notes[noteIdx];
    const pad =
      Math.sin(2 * Math.PI * 130.81 * t) * 0.14 +
      Math.sin(2 * Math.PI * 196.0 * t) * 0.1;
    const lead =
      (Math.sin(2 * Math.PI * freq * t) * 0.35 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.12) *
      env;
    const sampleL = Math.max(-1, Math.min(1, pad + lead * 0.95));
    const sampleR = Math.max(-1, Math.min(1, pad + lead * 0.85));
    view.setInt16(offset, Math.round(sampleL * 32767), true);
    view.setInt16(offset + 2, Math.round(sampleR * 32767), true);
    offset += 4;
  }

  return new File([buffer], "sample_chime_5s.wav", { type: "audio/wav" });
}

/**
 * Wraps raw PCM bytes (s16le, f32le, u8) in an in-memory 44-byte RIFF/WAVE header
 * so the user can immediately audition raw PCM files inside HTML5 <audio> and verify
 * sample rate / channel count before running FFmpeg!
 */
export async function buildPcmPreviewWavBlobUrl(
  file: File,
  sampleFormat: PcmSampleFormat,
  sampleRate: number,
  channels: 1 | 2
): Promise<string | null> {
  if (!["s16le", "f32le", "u8"].includes(sampleFormat)) {
    return null;
  }
  const pcmBytes = new Uint8Array(await file.arrayBuffer());
  const audioFormatCode = sampleFormat === "f32le" ? 3 : 1; // 3 = IEEE float, 1 = PCM
  const bitsPerSample = sampleFormat === "f32le" ? 32 : sampleFormat === "u8" ? 8 : 16;
  const blockAlign = (channels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBytes.byteLength - (pcmBytes.byteLength % blockAlign);

  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, audioFormatCode, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const blob = new Blob([header, pcmBytes.subarray(0, dataSize)], { type: "audio/wav" });
  return URL.createObjectURL(blob);
}
