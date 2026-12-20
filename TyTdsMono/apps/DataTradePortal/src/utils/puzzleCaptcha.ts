/**
 * 标题：         puzzleCaptcha.ts
 * 功能：         滑块拼图验证码工具（生成/校验）
 * 说明：         本次改动：硬编码蓝色统一替换为门户品牌紫，浅蓝背景/边框/文字色统一替换为门户浅紫
 * 当前版本：     1.0
 * 创建人：       原作者未标注
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-15：创建：文件信息块；硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
 */
export interface PuzzleCaptchaResult {
  targetX: number;
  targetY: number;
  pieceSize: number;
  bgImage: string;
  blockImage: string;
}

const WIDTH = 310;
const HEIGHT = 155;
const PIECE_SIZE = 54;
const TOLERANCE = 10;

export const PUZZLE_WIDTH = WIDTH;
export const PUZZLE_HEIGHT = HEIGHT;
export const PUZZLE_TOLERANCE = TOLERANCE;

const createPuzzlePath = (cx: number, cy: number, size = PIECE_SIZE): Path2D => {
  const path = new Path2D();
  const half = size / 2;
  const left = cx - half + 8;
  const top = cy - half + 8;
  const right = cx + half - 13;
  const bottom = cy + half - 8;
  const radius = 6;
  const knob = 8;

  path.moveTo(left + radius, top);
  path.lineTo(cx - knob, top);
  path.bezierCurveTo(cx - knob, top - knob, cx + knob, top - knob, cx + knob, top);
  path.lineTo(right - radius, top);
  path.quadraticCurveTo(right, top, right, top + radius);
  path.lineTo(right, cy - knob);
  path.bezierCurveTo(right + knob, cy - knob, right + knob, cy + knob, right, cy + knob);
  path.lineTo(right, bottom - radius);
  path.quadraticCurveTo(right, bottom, right - radius, bottom);
  path.lineTo(left + radius, bottom);
  path.quadraticCurveTo(left, bottom, left, bottom - radius);
  path.lineTo(left, top + radius);
  path.quadraticCurveTo(left, top, left + radius, top);
  path.closePath();

  return path;
};

const drawBackgroundScene = (ctx: CanvasRenderingContext2D, seed: number) => {
  const rand = (n: number) => {
    seed = (seed * 9301 + 49297) % 233280;
    return (seed / 233280) * n;
  };

  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, '#f8f5fe');
  gradient.addColorStop(0.52, '#f5f0fd');
  gradient.addColorStop(1, '#e9dcf4');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = 'rgba(124, 50, 174, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 18; x < WIDTH; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 26, HEIGHT);
    ctx.stroke();
  }
  for (let y = 18; y < HEIGHT; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y + 18);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(124, 50, 174, 0.2)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = 34 + rand(72);
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.bezierCurveTo(62 + rand(18), y - 28, 128 + rand(30), y + 34, WIDTH + 20, y - 10);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(124, 50, 174, 0.12)';
  for (let i = 0; i < 16; i++) {
    const x = 18 + rand(WIDTH - 36);
    const y = 20 + rand(HEIGHT - 40);
    ctx.beginPath();
    ctx.arc(x, y, 2 + rand(2), 0, Math.PI * 2);
    ctx.fill();
  }

  const panelGradient = ctx.createLinearGradient(0, HEIGHT * 0.65, 0, HEIGHT);
  panelGradient.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  panelGradient.addColorStop(1, 'rgba(124, 50, 174, 0.1)');
  ctx.fillStyle = panelGradient;
  ctx.fillRect(0, HEIGHT * 0.66, WIDTH, HEIGHT * 0.34);
};

export const getBlockOffsetX = (sliderOffset: number, maxSliderOffset: number, maxBlockOffset: number): number => {
  if (maxSliderOffset <= 0) {
    return 0;
  }
  return (sliderOffset * maxBlockOffset) / maxSliderOffset;
};

export const createPuzzleCaptcha = async (): Promise<PuzzleCaptchaResult> => {
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = WIDTH;
  sourceCanvas.height = HEIGHT;
  const sourceCtx = sourceCanvas.getContext('2d');
  if (!sourceCtx) {
    throw new Error('Canvas not supported');
  }

  drawBackgroundScene(sourceCtx, Date.now() % 100000);

  const targetX = Math.floor(80 + Math.random() * (WIDTH - 160));
  const targetY = Math.floor(28 + Math.random() * (HEIGHT - PIECE_SIZE - 36));

  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = WIDTH;
  bgCanvas.height = HEIGHT;
  const bgCtx = bgCanvas.getContext('2d');
  if (!bgCtx) {
    throw new Error('Canvas not supported');
  }

  bgCtx.drawImage(sourceCanvas, 0, 0);
  bgCtx.save();
  bgCtx.globalCompositeOperation = 'destination-out';
  bgCtx.fillStyle = '#000';
  bgCtx.fill(createPuzzlePath(targetX, targetY));
  bgCtx.restore();

  bgCtx.save();
  bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  bgCtx.lineWidth = 2;
  bgCtx.stroke(createPuzzlePath(targetX, targetY));
  bgCtx.restore();

  const blockCanvas = document.createElement('canvas');
  blockCanvas.width = PIECE_SIZE;
  blockCanvas.height = PIECE_SIZE;
  const blockCtx = blockCanvas.getContext('2d');
  if (!blockCtx) {
    throw new Error('Canvas not supported');
  }

  blockCtx.save();
  blockCtx.translate(-targetX + PIECE_SIZE / 2, -targetY + PIECE_SIZE / 2);
  blockCtx.drawImage(sourceCanvas, 0, 0);
  blockCtx.restore();

  blockCtx.globalCompositeOperation = 'destination-in';
  blockCtx.fill(createPuzzlePath(PIECE_SIZE / 2, PIECE_SIZE / 2));
  blockCtx.globalCompositeOperation = 'source-over';

  blockCtx.save();
  blockCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  blockCtx.lineWidth = 2;
  blockCtx.stroke(createPuzzlePath(PIECE_SIZE / 2, PIECE_SIZE / 2));
  blockCtx.restore();

  blockCtx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  blockCtx.shadowBlur = 8;
  blockCtx.shadowOffsetX = 2;
  blockCtx.shadowOffsetY = 2;

  return {
    targetX,
    targetY,
    pieceSize: PIECE_SIZE,
    bgImage: bgCanvas.toDataURL('image/png'),
    blockImage: blockCanvas.toDataURL('image/png')
  };
};

export const verifyPuzzleOffset = (blockOffsetX: number, targetX: number, pieceSize: number, displayWidth = PUZZLE_WIDTH): boolean => {
  const scale = displayWidth / PUZZLE_WIDTH;
  const scaledPieceSize = pieceSize * scale;
  const scaledTargetX = targetX * scale;
  const blockCenterX = blockOffsetX + scaledPieceSize / 2;
  return Math.abs(blockCenterX - scaledTargetX) <= TOLERANCE * scale;
};
