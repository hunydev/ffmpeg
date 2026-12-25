import { zipSync } from "fflate";
import type { BuiltCommand, MediaFileItem, OutputArtifact } from "../../shared/types";
import { ffmpegEngine } from "./ffmpegEngine";
import { detectMediaKind, formatCommandLine, getMimeByExt, translateFfmpegError } from "./formatters";

export interface RunInputSpec {
  vfsName: string;
  data: Uint8Array | File;
}

async function toUint8Array(data: Uint8Array | File): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return data;
  return new Uint8Array(await data.arrayBuffer());
}

/**
 * Executes an FFmpeg command cleanly inside the WASM virtual filesystem,
 * collects the single output or multiple pattern outputs (zipped via fflate),
 * and cleans up all temporary files afterwards to keep browser memory healthy.
 */
export async function executeBuiltCommand(params: {
  inputs: RunInputSpec[];
  extraTextFiles?: Array<{ vfsName: string; content: string }>;
  built: BuiltCommand;
  originalSize?: number;
  expectedDurationSec?: number;
}): Promise<OutputArtifact> {
  const { inputs, extraTextFiles = [], built, originalSize } = params;
  const startedAt = performance.now();
  const createdFiles: string[] = [];

  return ffmpegEngine.runJob(async (ffmpeg, getLogs) => {
    try {
      for (const inp of inputs) {
        const bytes = await toUint8Array(inp.data);
        await ffmpeg.writeFile(inp.vfsName, bytes);
        createdFiles.push(inp.vfsName);
      }

      for (const tf of extraTextFiles) {
        const encoded = new TextEncoder().encode(tf.content);
        await ffmpeg.writeFile(tf.vfsName, encoded);
        createdFiles.push(tf.vfsName);
      }

      const exitCode = await ffmpeg.exec(built.args);
      if (exitCode !== 0) {
        const msg = translateFfmpegError(`FFmpeg 종료 코드 ${exitCode}`, getLogs());
        throw new Error(msg);
      }

      const elapsedMs = Math.round(performance.now() - startedAt);
      const command = formatCommandLine(built.args);

      if (built.multiOutputPattern) {
        const ext = built.multiOutputPattern.split(".").pop() || "png";
        const dirEntries = await ffmpeg.listDir(".");
        const frameNames = dirEntries
          .filter((e) => !e.isDir && e.name.startsWith("frame_") && e.name.endsWith(`.${ext}`))
          .map((e) => e.name)
          .sort();

        if (frameNames.length === 0) {
          throw new Error("추출된 프레임이 없습니다. 영상 길이와 추출 간격을 확인해 주세요.");
        }

        const zipEntries: Record<string, Uint8Array> = {};
        for (const fname of frameNames) {
          const raw = await ffmpeg.readFile(fname);
          const bytes = raw instanceof Uint8Array ? raw : new TextEncoder().encode(String(raw));
          zipEntries[fname] = bytes;
          createdFiles.push(fname);
        }

        const zipped = zipSync(zipEntries, { level: 1 });
        const blob = new Blob([zipped.slice().buffer], { type: "application/zip" });
        return {
          id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: built.outputName,
          mimeType: "application/zip",
          size: blob.size,
          originalSize,
          blob,
          url: URL.createObjectURL(blob),
          kind: "other",
          command,
          elapsedMs,
          createdAt: Date.now()
        };
      }

      createdFiles.push(built.outputName);
      const rawOut = await ffmpeg.readFile(built.outputName);
      const outBytes =
        rawOut instanceof Uint8Array ? rawOut : new TextEncoder().encode(String(rawOut));

      if (outBytes.byteLength === 0) {
        throw new Error("출력 파일이 비어 있습니다. 입력 파일과 옵션을 확인해 주세요.");
      }

      const blob = new Blob([outBytes.slice().buffer], { type: built.outputMime });
      return {
        id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: built.outputName,
        mimeType: built.outputMime,
        size: blob.size,
        originalSize,
        blob,
        url: URL.createObjectURL(blob),
        kind: built.outputKind,
        command,
        elapsedMs,
        createdAt: Date.now()
      };
    } catch (err) {
      if (err instanceof Error) {
        throw new Error(translateFfmpegError(err.message, getLogs()));
      }
      throw new Error(translateFfmpegError(String(err), getLogs()));
    } finally {
      for (const fname of createdFiles) {
        await ffmpeg.deleteFile(fname).catch(() => {});
      }
    }
  });
}

/**
 * Runs a user-authored custom FFmpeg CLI command against the uploaded files.
 */
export async function executeCustomCli(params: {
  files: MediaFileItem[];
  args: string[];
  outputFileName: string;
}): Promise<OutputArtifact> {
  const { files, args, outputFileName } = params;
  const startedAt = performance.now();
  const createdFiles: string[] = [];

  return ffmpegEngine.runJob(async (ffmpeg, getLogs) => {
    try {
      for (const item of files) {
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        await ffmpeg.writeFile(item.name, bytes);
        createdFiles.push(item.name);
      }

      const exitCode = await ffmpeg.exec(args);
      if (exitCode !== 0) {
        throw new Error(translateFfmpegError(`FFmpeg 종료 코드 ${exitCode}`, getLogs()));
      }

      const targetName = outputFileName.trim() || args[args.length - 1];
      createdFiles.push(targetName);
      const rawOut = await ffmpeg.readFile(targetName);
      const outBytes =
        rawOut instanceof Uint8Array ? rawOut : new TextEncoder().encode(String(rawOut));
      const ext = targetName.split(".").pop()?.toLowerCase() || "";
      const mimeType = getMimeByExt(ext);
      const blob = new Blob([outBytes.slice().buffer], { type: mimeType });

      return {
        id: `cli_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: targetName,
        mimeType,
        size: blob.size,
        originalSize: files[0]?.size,
        blob,
        url: URL.createObjectURL(blob),
        kind: detectMediaKind({ name: targetName, type: mimeType }),
        command: formatCommandLine(args),
        elapsedMs: Math.round(performance.now() - startedAt),
        createdAt: Date.now()
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(translateFfmpegError(msg, getLogs()));
    } finally {
      for (const fname of createdFiles) {
        await ffmpeg.deleteFile(fname).catch(() => {});
      }
    }
  });
}

/**
 * Generates a real 4-second 640x360 H.264 + AAC test video right inside FFmpeg.wasm
 * so visitors without a sample video on hand can try every studio feature immediately!
 */
export async function generateSampleVideoViaFfmpeg(): Promise<File> {
  const outName = "sample_studio_demo.mp4";
  return ffmpegEngine.runJob(async (ffmpeg, getLogs) => {
    try {
      const args = [
        "-f",
        "lavfi",
        "-i",
        "testsrc2=size=640x360:rate=30:duration=4",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:sample_rate=44100:duration=4",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "24",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        "-y",
        outName
      ];
      const code = await ffmpeg.exec(args);
      if (code !== 0) {
        throw new Error(translateFfmpegError(`샘플 생성 실패 (코드 ${code})`, getLogs()));
      }
      const raw = await ffmpeg.readFile(outName);
      const bytes = raw instanceof Uint8Array ? raw : new TextEncoder().encode(String(raw));
      return new File([bytes.slice().buffer], outName, { type: "video/mp4" });
    } finally {
      await ffmpeg.deleteFile(outName).catch(() => {});
    }
  });
}

/**
 * Packs multiple OutputArtifacts into a single downloadable ZIP file.
 */
export function downloadArtifactsAsZip(artifacts: OutputArtifact[], zipName = "ffmpeg_batch_results.zip") {
  Promise.all(
    artifacts.map(async (art) => ({
      name: art.name,
      bytes: new Uint8Array(await art.blob.arrayBuffer())
    }))
  ).then((entries) => {
    const files: Record<string, Uint8Array> = {};
    for (const entry of entries) {
      let key = entry.name;
      let counter = 1;
      while (files[key]) {
        const dot = entry.name.lastIndexOf(".");
        key =
          dot > 0
            ? `${entry.name.slice(0, dot)}_${counter}${entry.name.slice(dot)}`
            : `${entry.name}_${counter}`;
        counter++;
      }
      files[key] = entry.bytes;
    }
    const zipped = zipSync(files, { level: 0 });
    const blob = new Blob([zipped.slice().buffer], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = zipName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
}
