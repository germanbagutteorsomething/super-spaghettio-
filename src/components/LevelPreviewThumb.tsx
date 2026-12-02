import { useEffect, useRef } from 'react';
import { drawTileToContext } from '../game/textures';
import { LevelData, THEME_CONFIG, TileType } from '../types/level';

interface LevelPreviewThumbProps {
  level: LevelData;
  className?: string;
}

export function LevelPreviewThumb({ level, className = '' }: LevelPreviewThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewCols = Math.min(36, level.width);
    const tilePx = 8;
    const w = previewCols * tilePx;
    const h = level.height * tilePx;
    canvas.width = w;
    canvas.height = h;

    const themeCfg = THEME_CONFIG[level.theme];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, themeCfg.skyTop);
    grad.addColorStop(1, themeCfg.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < previewCols; x++) {
        const tile = level.grid[y][x] as TileType;
        if (tile !== TileType.EMPTY) {
          drawTileToContext(ctx, tile, x * tilePx, y * tilePx, tilePx, level.theme);
        }
      }
    }
  }, [level]);

  return (
    <canvas
      ref={canvasRef}
      className={`pixel-canvas block w-full h-full object-cover ${className}`}
      aria-label={`Preview of ${level.name}`}
    />
  );
}
