/**
 * Renders Korean/Emoji/Unicode text onto an offscreen canvas as a transparent PNG
 * so FFmpeg.wasm can composite crisp text overlays via the native `overlay` filter
 * without downloading huge .ttf font files into WASM memory.
 */
export async function renderTextOverlayPng(params: {
  text: string;
  subtext?: string;
  color?: string;
  background?: boolean;
  opacity?: number;
  fontSize?: number;
  maxWidth?: number;
}): Promise<Uint8Array> {
  const {
    text,
    subtext,
    color = "#ffffff",
    background = true,
    opacity = 0.9,
    fontSize = 42,
    maxWidth = 1080
  } = params;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D 컨텍스트를 생성할 수 없습니다.");
  }

  const fontFamily =
    '"Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  const mainFont = `700 ${fontSize}px ${fontFamily}`;
  const subFont = `500 ${Math.round(fontSize * 0.62)}px ${fontFamily}`;

  ctx.font = mainFont;
  const mainLines = wrapText(ctx, text.trim() || "ffmpeg.huny.dev", maxWidth - 64);
  let subLines: string[] = [];
  if (subtext && subtext.trim()) {
    ctx.font = subFont;
    subLines = wrapText(ctx, subtext.trim(), maxWidth - 64);
  }

  ctx.font = mainFont;
  let maxTextWidth = 0;
  for (const line of mainLines) {
    maxTextWidth = Math.max(maxTextWidth, ctx.measureText(line).width);
  }
  ctx.font = subFont;
  for (const line of subLines) {
    maxTextWidth = Math.max(maxTextWidth, ctx.measureText(line).width);
  }

  const padX = background ? 28 : 14;
  const padY = background ? 18 : 10;
  const mainLineHeight = Math.round(fontSize * 1.28);
  const subLineHeight = Math.round(fontSize * 0.88);
  const gap = subLines.length > 0 ? 8 : 0;

  const rawW = Math.ceil(maxTextWidth + padX * 2);
  const rawH = Math.ceil(
    mainLines.length * mainLineHeight + subLines.length * subLineHeight + gap + padY * 2
  );

  // Even dimensions keep FFmpeg filters happy
  canvas.width = rawW + (rawW % 2);
  canvas.height = rawH + (rawH % 2);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = Math.max(0.1, Math.min(1, opacity));

  if (background) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    drawRoundedRect(ctx, 0, 0, canvas.width, canvas.height, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 1, 1, canvas.width - 2, canvas.height - 2, 13);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = color;
  ctx.font = mainFont;
  let y = padY + mainLineHeight / 2;
  for (const line of mainLines) {
    ctx.fillText(line, canvas.width / 2, y);
    y += mainLineHeight;
  }

  if (subLines.length > 0) {
    y += gap - mainLineHeight / 2 + subLineHeight / 2;
    ctx.fillStyle = "rgba(226, 232, 240, 0.92)";
    ctx.font = subFont;
    for (const line of subLines) {
      ctx.fillText(line, canvas.width / 2, y);
      y += subLineHeight;
    }
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("텍스트 PNG 생성 실패"))), "image/png");
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const char of para) {
      const test = current + char;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = char;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
