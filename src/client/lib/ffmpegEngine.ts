import { FFmpeg } from "@ffmpeg/ffmpeg";
import type { EngineMode, EngineState, MediaProbeReport, ProbeStreamInfo } from "../../shared/types";
import { formatBytes } from "./formatters";

const CORE_VERSION = "0.12.10";
const CACHE_NAME = `ffmpeg-huny-core-${CORE_VERSION}`;

const CDN_BASES = [
  "https://cdn.jsdelivr.net/npm",
  "https://unpkg.com"
];

export type EngineListener = (state: EngineState) => void;
export type LogListener = (line: string) => void;
export type ProgressListener = (ratio: number, timeSec?: number) => void;

async function fetchWithProgressAndCache(
  urls: string[],
  mimeType: string,
  label: string,
  onProgress: (loaded: number, total: number, fromCache: boolean) => void
): Promise<{ blobUrl: string; fromCache: boolean }> {
  let cache: Cache | null = null;
  try {
    if (typeof caches !== "undefined") {
      cache = await caches.open(CACHE_NAME);
    }
  } catch {
    cache = null;
  }

  // Check browser cache first
  if (cache) {
    for (const url of urls) {
      try {
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          const buf = await hit.arrayBuffer();
          onProgress(buf.byteLength, buf.byteLength, true);
          const blob = new Blob([buf], { type: mimeType });
          return { blobUrl: URL.createObjectURL(blob), fromCache: true };
        }
      } catch {
        // Ignore cache read failures
      }
    }
  }

  let lastError: unknown = null;
  for (const url of urls) {
    try {
      const response = await fetch(url, { mode: "cors" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} (${label})`);
      }

      const contentLengthHeader = response.headers.get("Content-Length");
      const total = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

      if (!response.body) {
        const buf = await response.arrayBuffer();
        if (cache) {
          cache
            .put(url, new Response(buf.slice(0), { headers: { "Content-Type": mimeType } }))
            .catch(() => {});
        }
        onProgress(buf.byteLength, buf.byteLength, false);
        return { blobUrl: URL.createObjectURL(new Blob([buf], { type: mimeType })), fromCache: false };
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          onProgress(received, total || received, false);
        }
      }

      const combined = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }

      if (cache) {
        cache
          .put(url, new Response(combined.slice(0), { headers: { "Content-Type": mimeType } }))
          .catch(() => {});
      }

      return {
        blobUrl: URL.createObjectURL(new Blob([combined], { type: mimeType })),
        fromCache: false
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`${label} 다운로드에 실패했습니다.`);
}

export function parseProbeLogs(filename: string, size: number, logs: string[]): MediaProbeReport {
  const rawOutput = logs.join("\n");
  let container = "알 수 없음";
  let durationSec: number | null = null;
  let durationText: string | null = null;
  let bitrateKbps: number | null = null;
  const streams: ProbeStreamInfo[] = [];
  const metadata: Record<string, string> = {};

  let inMetadata = false;

  for (const line of logs) {
    const inputMatch = line.match(/Input #\d+,\s*([^,]+(?:,[^,]+)*?),\s*from/i);
    if (inputMatch) {
      container = inputMatch[1].trim();
    }

    const durMatch = line.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}\.\d+)/i);
    if (durMatch) {
      const h = parseInt(durMatch[1], 10);
      const m = parseInt(durMatch[2], 10);
      const s = parseFloat(durMatch[3]);
      durationSec = h * 3600 + m * 60 + s;
      durationText = `${durMatch[1]}:${durMatch[2]}:${durMatch[3]}`;
    }

    const brMatch = line.match(/bitrate:\s*(\d+)\s*kb\/s/i);
    if (brMatch) {
      bitrateKbps = parseInt(brMatch[1], 10);
    }

    if (/^\s*Metadata:\s*$/i.test(line)) {
      inMetadata = true;
      continue;
    }
    if (inMetadata) {
      if (/^\s{4,}([A-Za-z0-9_.\- ]+?)\s*:\s*(.+)$/.test(line)) {
        const m = line.match(/^\s{4,}([A-Za-z0-9_.\- ]+?)\s*:\s*(.+)$/);
        if (m) {
          const key = m[1].trim();
          const val = m[2].trim();
          if (!metadata[key]) metadata[key] = val;
        }
      } else if (line.trim() !== "") {
        inMetadata = false;
      }
    }

    const streamMatch = line.match(
      /Stream\s+#(\d+:\d+)(?:\[[^\]]+\])?(?:\([^)]+\))?:\s*(Video|Audio|Subtitle|Data):\s*(.+)$/i
    );
    if (streamMatch) {
      const streamType = streamMatch[2].toLowerCase() as ProbeStreamInfo["type"];
      const rest = streamMatch[3].trim();
      const codec = rest.split(/[\s,]+/)[0] || rest;
      streams.push({
        index: streamMatch[1],
        type: streamType,
        codec,
        details: rest
      });
    }
  }

  const videoStream = streams.find((s) => s.type === "video");
  const audioStream = streams.find((s) => s.type === "audio");

  let video: MediaProbeReport["video"];
  if (videoStream) {
    const resMatch = videoStream.details.match(/(\d{2,5})x(\d{2,5})/);
    const fpsMatch = videoStream.details.match(/(\d+(?:\.\d+)?)\s*(?:fps|tbr)/i);
    const pixMatch = videoStream.details.match(/\b(yuv\w+|rgb\w+|rgba|bgra|gray\w*|pal8)\b/i);
    const vbrMatch = videoStream.details.match(/(\d+\s*kb\/s)/i);
    video = {
      codec: videoStream.codec,
      resolution: resMatch ? `${resMatch[1]}×${resMatch[2]}` : "알 수 없음",
      width: resMatch ? parseInt(resMatch[1], 10) : null,
      height: resMatch ? parseInt(resMatch[2], 10) : null,
      fps: fpsMatch ? `${fpsMatch[1]} fps` : null,
      pixelFormat: pixMatch ? pixMatch[1] : null,
      bitrate: vbrMatch ? vbrMatch[1] : null
    };
  }

  let audio: MediaProbeReport["audio"];
  if (audioStream) {
    const srMatch = audioStream.details.match(/(\d+)\s*Hz/i);
    const chMatch = audioStream.details.match(/\b(mono|stereo|5\.1(?:\(side\))?|7\.1|\d+\s*channels?)\b/i);
    const abrMatch = audioStream.details.match(/(\d+\s*kb\/s)/i);
    audio = {
      codec: audioStream.codec,
      sampleRate: srMatch ? `${srMatch[1]} Hz` : null,
      channels: chMatch ? chMatch[1] : null,
      bitrate: abrMatch ? abrMatch[1] : null
    };
  }

  return {
    filename,
    size,
    container,
    durationSec,
    durationText,
    bitrateKbps,
    video,
    audio,
    streams,
    metadata,
    rawOutput
  };
}

class FFmpegEngineManager {
  private ffmpeg: FFmpeg | null = null;
  private loadPromise: Promise<FFmpeg> | null = null;
  private engineListeners = new Set<EngineListener>();
  private logListeners = new Set<LogListener>();
  private progressListeners = new Set<ProgressListener>();
  private currentRunLogs: string[] = [];
  private activeBlobUrls: string[] = [];
  private state: EngineState;

  constructor() {
    const isolated =
      typeof window !== "undefined" &&
      Boolean(window.crossOriginIsolated) &&
      typeof SharedArrayBuffer !== "undefined";

    this.state = {
      status: "idle",
      mode: isolated ? "mt" : "st",
      preferredMode: "auto",
      crossOriginIsolated: isolated,
      loadProgress: 0,
      loadMessage: "대기 중 (작업 시작 시 자동 로드)",
      cached: false,
      error: null
    };
  }

  getState(): EngineState {
    return { ...this.state };
  }

  subscribe(listener: EngineListener): () => void {
    this.engineListeners.add(listener);
    listener(this.getState());
    return () => this.engineListeners.delete(listener);
  }

  onLog(listener: LogListener): () => void {
    this.logListeners.add(listener);
    return () => this.logListeners.delete(listener);
  }

  onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  private emitState(partial: Partial<EngineState>) {
    this.state = { ...this.state, ...partial };
    const snap = this.getState();
    for (const l of this.engineListeners) l(snap);
  }

  private resolveTargetMode(pref: EngineMode): "mt" | "st" {
    if (pref === "st") return "st";
    if (pref === "mt") return this.state.crossOriginIsolated ? "mt" : "st";
    return this.state.crossOriginIsolated ? "mt" : "st";
  }

  async setPreferredMode(mode: EngineMode): Promise<void> {
    const nextResolved = this.resolveTargetMode(mode);
    const needsReload = this.ffmpeg !== null && nextResolved !== this.state.mode;
    this.emitState({ preferredMode: mode, mode: nextResolved });
    if (needsReload) {
      this.reset();
      await this.ensureLoaded();
    }
  }

  async ensureLoaded(): Promise<FFmpeg> {
    if (this.ffmpeg && this.state.status !== "error" && this.state.status !== "idle") {
      return this.ffmpeg;
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    const targetMode = this.resolveTargetMode(this.state.preferredMode);
    this.emitState({
      status: "loading",
      mode: targetMode,
      loadProgress: 0.02,
      loadMessage:
        targetMode === "mt"
          ? "FFmpeg.wasm 멀티스레드 엔진 준비 중..."
          : "FFmpeg.wasm 싱글스레드 엔진 준비 중...",
      error: null
    });

    this.loadPromise = this.loadCore(targetMode).catch(async (err) => {
      // If multi-thread fails for any reason, transparently fall back to single-thread
      if (targetMode === "mt") {
        this.emitState({
          mode: "st",
          loadProgress: 0.05,
          loadMessage: "싱글스레드 호환 엔진으로 자동 전환 중..."
        });
        return this.loadCore("st");
      }
      throw err;
    });

    try {
      const instance = await this.loadPromise;
      return instance;
    } catch (err) {
      const message = err instanceof Error ? err.message : "FFmpeg 엔진 로드 실패";
      this.emitState({
        status: "error",
        error: message,
        loadMessage: message
      });
      this.loadPromise = null;
      throw err;
    }
  }

  private async loadCore(mode: "mt" | "st"): Promise<FFmpeg> {
    this.cleanupBlobUrls();

    const pkg = mode === "mt" ? `@ffmpeg/core-mt@${CORE_VERSION}` : `@ffmpeg/core@${CORE_VERSION}`;
    const jsUrls = CDN_BASES.map((base) => `${base}/${pkg}/dist/esm/ffmpeg-core.js`);
    const wasmUrls = CDN_BASES.map((base) => `${base}/${pkg}/dist/esm/ffmpeg-core.wasm`);
    const workerUrls = CDN_BASES.map((base) => `${base}/${pkg}/dist/esm/ffmpeg-core.worker.js`);

    const jsRes = await fetchWithProgressAndCache(
      jsUrls,
      "text/javascript",
      "ffmpeg-core.js",
      () => {
        this.emitState({
          loadProgress: 0.08,
          loadMessage: "코어 스크립트 불러오는 중..."
        });
      }
    );
    this.activeBlobUrls.push(jsRes.blobUrl);

    const wasmRes = await fetchWithProgressAndCache(
      wasmUrls,
      "application/wasm",
      "ffmpeg-core.wasm",
      (loaded, total, fromCache) => {
        const ratio = total > 0 ? Math.min(1, loaded / total) : 0.5;
        this.emitState({
          loadProgress: 0.1 + ratio * 0.8,
          cached: fromCache,
          loadMessage: fromCache
            ? "브라우저 캐시에서 WASM 엔진 즉시 로드 중..."
            : `WASM 코어 다운로드 중 (${formatBytes(loaded)} / ${formatBytes(total || 32_000_000)})`
        });
      }
    );
    this.activeBlobUrls.push(wasmRes.blobUrl);

    let workerURL: string | undefined;
    if (mode === "mt") {
      const workerRes = await fetchWithProgressAndCache(
        workerUrls,
        "text/javascript",
        "ffmpeg-core.worker.js",
        () => {
          this.emitState({
            loadProgress: 0.93,
            loadMessage: "멀티스레드 워커 초기화 중..."
          });
        }
      );
      workerURL = workerRes.blobUrl;
      this.activeBlobUrls.push(workerRes.blobUrl);
    }

    const ffmpeg = new FFmpeg();
    ffmpeg.on("log", ({ message }) => {
      if (!message) return;
      this.currentRunLogs.push(message);
      if (this.currentRunLogs.length > 500) {
        this.currentRunLogs.shift();
      }
      for (const listener of this.logListeners) {
        listener(message);
      }

      // Extract time=HH:MM:SS.xx for accurate progress fallback
      const timeMatch = message.match(/time=(\d{2}):(\d{2}):(\d{2}\.\d+)/);
      if (timeMatch) {
        const sec =
          parseInt(timeMatch[1], 10) * 3600 +
          parseInt(timeMatch[2], 10) * 60 +
          parseFloat(timeMatch[3]);
        for (const listener of this.progressListeners) {
          listener(-1, sec);
        }
      }
    });

    ffmpeg.on("progress", ({ progress, time }) => {
      const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
      const timeSec = Number.isFinite(time) && time > 0 ? time / 1_000_000 : undefined;
      for (const listener of this.progressListeners) {
        listener(clamped, timeSec);
      }
    });

    this.emitState({
      loadProgress: 0.96,
      loadMessage: "WebAssembly 런타임 초기화 중..."
    });

    await ffmpeg.load({
      coreURL: jsRes.blobUrl,
      wasmURL: wasmRes.blobUrl,
      ...(workerURL ? { workerURL } : {})
    });

    this.ffmpeg = ffmpeg;
    this.emitState({
      status: "ready",
      mode,
      loadProgress: 1,
      cached: wasmRes.fromCache,
      loadMessage:
        mode === "mt"
          ? "엔진 준비 완료 (멀티스레드 고속 모드)"
          : "엔진 준비 완료 (싱글스레드 호환 모드)",
      error: null
    });

    return ffmpeg;
  }

  private cleanupBlobUrls() {
    for (const url of this.activeBlobUrls) {
      URL.revokeObjectURL(url);
    }
    this.activeBlobUrls = [];
  }

  reset() {
    if (this.ffmpeg) {
      try {
        this.ffmpeg.terminate();
      } catch {
        // Ignore terminate error
      }
      this.ffmpeg = null;
    }
    this.loadPromise = null;
    this.emitState({
      status: "idle",
      loadProgress: 0,
      loadMessage: "엔진이 초기화되었습니다. 다음 작업 시 자동으로 다시 로드됩니다.",
      error: null
    });
  }

  async runJob<T>(fn: (ffmpeg: FFmpeg, getLogs: () => string[]) => Promise<T>): Promise<T> {
    const ffmpeg = await this.ensureLoaded();
    this.currentRunLogs = [];
    this.emitState({ status: "running", error: null });
    try {
      const result = await fn(ffmpeg, () => [...this.currentRunLogs]);
      if (this.ffmpeg === ffmpeg) {
        this.emitState({ status: "ready" });
      }
      return result;
    } catch (err) {
      if (this.ffmpeg === ffmpeg) {
        this.emitState({ status: "ready" });
      }
      throw err;
    }
  }

  async probeFile(file: File): Promise<MediaProbeReport> {
    return this.runJob(async (ffmpeg, getLogs) => {
      const safeName = `probe_input_${Date.now()}.${file.name.split(".").pop() || "bin"}`;
      const data = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(safeName, data);
      try {
        // ffmpeg -i <file> prints stream & metadata info and exits with code 1 (no output specified)
        await ffmpeg.exec(["-hide_banner", "-i", safeName]);
      } catch {
        // Expected non-zero exit when only inspecting
      } finally {
        await ffmpeg.deleteFile(safeName).catch(() => {});
      }
      return parseProbeLogs(file.name, file.size, getLogs());
    });
  }
}

export const ffmpegEngine = new FFmpegEngineManager();
