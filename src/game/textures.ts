import Phaser from 'phaser';
import { LevelTheme, THEME_CONFIG, TILE_SIZE, TileType } from '../types/level';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

export function drawTileToContext(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  x: number,
  y: number,
  size: number,
  theme: LevelTheme = 'meadow'
): void {
  const s = size;
  const themeCfg = THEME_CONFIG[theme];

  switch (tile) {
    case TileType.GROUND: {
      ctx.fillStyle = themeCfg.groundBody;
      ctx.fillRect(x, y, s, s);
      // Top crust/turf band
      ctx.fillStyle = themeCfg.groundTop;
      ctx.fillRect(x, y, s, Math.max(4, Math.floor(s * 0.25)));
      // Subtle crust speckles
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + s * 0.15, y + s * 0.45, s * 0.2, s * 0.14);
      ctx.fillRect(x + s * 0.62, y + s * 0.68, s * 0.22, s * 0.14);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x, y, s, 2);
      break;
    }

    case TileType.BRICK: {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#D97706';
      const pad = Math.max(1, Math.floor(s * 0.06));
      const half = Math.floor(s / 2);
      // Top row bricks
      ctx.fillRect(x + pad, y + pad, half - pad * 1.5, half - pad * 1.5);
      ctx.fillRect(x + half + pad * 0.5, y + pad, half - pad * 1.5, half - pad * 1.5);
      // Bottom row offset bricks
      ctx.fillRect(x + pad, y + half + pad * 0.5, s - pad * 2, half - pad * 1.5);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + pad, y + pad, half - pad * 2, 2);
      ctx.fillRect(x + pad, y + half + pad * 0.5, s - pad * 2, 2);
      break;
    }

    case TileType.QUESTION_COIN:
    case TileType.QUESTION_SAUCE: {
      const isSauce = tile === TileType.QUESTION_SAUCE;
      ctx.fillStyle = isSauce ? '#DC2626' : '#D97706';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = isSauce ? '#FCA5A5' : '#FDE047';
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = isSauce ? '#EF4444' : '#F59E0B';
      ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
      // Corner rivets
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x + 4, y + 4, 2, 2);
      ctx.fillRect(x + s - 6, y + 4, 2, 2);
      ctx.fillRect(x + 4, y + s - 6, 2, 2);
      ctx.fillRect(x + s - 6, y + s - 6, 2, 2);
      // Question mark
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${Math.floor(s * 0.62)}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + s / 2, y + s / 2 + 1);
      break;
    }

    case TileType.BRIDGE: {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x, y, s, Math.max(6, Math.floor(s * 0.34)));
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(x, y + 1, s, Math.max(3, Math.floor(s * 0.18)));
      // Plank seams
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x + Math.floor(s * 0.48), y, 2, Math.max(6, Math.floor(s * 0.34)));
      break;
    }

    case TileType.PIPE_TOP: {
      ctx.fillStyle = '#14532D';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(x + 5, y + 2, Math.max(3, Math.floor(s * 0.16)), s - 4);
      ctx.fillStyle = '#14532D';
      ctx.fillRect(x, y + s - 4, s, 2);
      break;
    }

    case TileType.PIPE_BODY: {
      ctx.fillStyle = '#14532D';
      ctx.fillRect(x + 2, y, s - 4, s);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(x + 4, y, s - 8, s);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(x + 6, y, Math.max(3, Math.floor(s * 0.14)), s);
      break;
    }

    case TileType.SPIKE: {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 2, y + s - 5, s - 4, 5);
      // 3 Metallic fork prongs
      const prongs = 3;
      const pw = (s - 6) / prongs;
      for (let i = 0; i < prongs; i++) {
        const px = x + 3 + i * pw;
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.moveTo(px + 1, y + s - 4);
        ctx.lineTo(px + pw / 2, y + 4);
        ctx.lineTo(px + pw - 1, y + s - 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(px + pw / 2 - 1, y + 8, 1.5, s - 14);
      }
      break;
    }

    case TileType.COIN: {
      const cx = x + s / 2;
      const cy = y + s / 2;
      const r = s * 0.32;
      ctx.fillStyle = '#CA8A04';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      // Pasta-ring hole
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case TileType.SAUCE: {
      const cx = x + s / 2;
      // Cork
      ctx.fillStyle = '#D97706';
      ctx.fillRect(cx - s * 0.11, y + s * 0.08, s * 0.22, s * 0.14);
      // Neck
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(cx - s * 0.12, y + s * 0.2, s * 0.24, s * 0.16);
      // Bottle body
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(cx - s * 0.28, y + s * 0.34, s * 0.56, s * 0.56);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(cx - s * 0.23, y + s * 0.38, s * 0.46, s * 0.48);
      // White label + tomato leaf
      ctx.fillStyle = '#FEF2F2';
      ctx.fillRect(cx - s * 0.2, y + s * 0.48, s * 0.4, s * 0.28);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(cx, y + s * 0.63, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(cx - 2, y + s * 0.5, 4, 3);
      // Glass highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(cx - s * 0.19, y + s * 0.39, 2, s * 0.42);
      break;
    }

    case TileType.ENEMY_MEATBALL: {
      const cx = x + s / 2;
      const cy = y + s * 0.52;
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.arc(cx, cy - 1, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      // Angry eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - s * 0.19, cy - s * 0.08, s * 0.14, s * 0.14);
      ctx.fillRect(cx + s * 0.05, cy - s * 0.08, s * 0.14, s * 0.14);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cx - s * 0.13, cy - s * 0.04, s * 0.07, s * 0.08);
      ctx.fillRect(cx + s * 0.09, cy - s * 0.04, s * 0.07, s * 0.08);
      // Feet
      ctx.fillStyle = '#78350F';
      ctx.fillRect(cx - s * 0.25, y + s * 0.82, s * 0.18, s * 0.14);
      ctx.fillRect(cx + s * 0.07, y + s * 0.82, s * 0.18, s * 0.14);
      break;
    }

    case TileType.ENEMY_CHILI: {
      const cx = x + s / 2;
      // Stem crown
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(cx - s * 0.18, y + s * 0.12, s * 0.36, s * 0.16);
      // Chili body
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(cx, y + s * 0.54, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      // Spikes
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx - s * 0.36, y + s * 0.44, s * 0.12, s * 0.12);
      ctx.fillRect(cx + s * 0.24, y + s * 0.44, s * 0.12, s * 0.12);
      // Eyes
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(cx - s * 0.16, y + s * 0.44, s * 0.12, s * 0.12);
      ctx.fillRect(cx + s * 0.04, y + s * 0.44, s * 0.12, s * 0.12);
      ctx.fillStyle = '#000000';
      ctx.fillRect(cx - s * 0.12, y + s * 0.47, 2, 2);
      ctx.fillRect(cx + s * 0.08, y + s * 0.47, 2, 2);
      break;
    }

    case TileType.ENEMY_GARLIC: {
      const cx = x + s / 2;
      const cy = y + s * 0.56;
      // Wings
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(x + 1, cy - s * 0.22, s * 0.24, s * 0.22);
      ctx.fillRect(x + s - s * 0.25, cy - s * 0.22, s * 0.24, s * 0.22);
      // Bulb
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(cx - 2, y + s * 0.16, 4, s * 0.16);
      // Eyes
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx - s * 0.14, cy - 2, 3, 4);
      ctx.fillRect(cx + s * 0.08, cy - 2, 3, 4);
      break;
    }

    case TileType.SPAWN: {
      drawSpaghettio(ctx, x, y, s, 'idle');
      break;
    }

    case TileType.GOAL: {
      const cx = x + s / 2;
      // Base
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - s * 0.28, y + s * 0.78, s * 0.56, s * 0.22);
      // Pole
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx - 2, y + 4, 4, s - 10);
      // Tricolor pasta flag
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(cx + 2, y + 6, s * 0.16, s * 0.34);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 2 + s * 0.16, y + 6, s * 0.16, s * 0.34);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(cx + 2 + s * 0.32, y + 6, s * 0.16, s * 0.34);
      // Golden finial
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx, y + 5, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case TileType.EMPTY:
    default:
      break;
  }
}

export function drawSpaghettio(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  pose: 'idle' | 'walk1' | 'walk2' | 'jump' | 'skid'
): void {
  const cx = x + s / 2;
  const bob = pose === 'walk1' ? -1 : pose === 'walk2' ? 1 : 0;

  // Red pasta-cape on back
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(cx - s * 0.36, y + s * 0.44 + bob, s * 0.18, s * 0.34);

  // Golden Spaghetti-O Ring Body!
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(cx, y + s * 0.54 + bob, s * 0.31, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(cx, y + s * 0.53 + bob, s * 0.27, 0, Math.PI * 2);
  ctx.fill();

  // Inner pasta-O ring shadow
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(cx, y + s * 0.56 + bob, s * 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Red Hero Cap
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(cx - s * 0.28, y + s * 0.14 + bob, s * 0.56, s * 0.22);
  // Cap brim
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(cx - s * 0.12, y + s * 0.28 + bob, s * 0.48, s * 0.09);
  // White emblem
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx - s * 0.08, y + s * 0.17 + bob, s * 0.18, s * 0.11);

  // Eyes (looking right)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx + s * 0.02, y + s * 0.4 + bob, s * 0.11, s * 0.14);
  ctx.fillRect(cx + s * 0.15, y + s * 0.4 + bob, s * 0.1, s * 0.14);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(cx + s * 0.06, y + s * 0.43 + bob, s * 0.06, s * 0.09);
  ctx.fillRect(cx + s * 0.18, y + s * 0.43 + bob, s * 0.05, s * 0.09);

  // Little Mustache
  ctx.fillStyle = '#78350F';
  ctx.fillRect(cx + s * 0.02, y + s * 0.57 + bob, s * 0.22, s * 0.07);

  // Boots
  ctx.fillStyle = '#78350F';
  if (pose === 'jump') {
    ctx.fillRect(cx - s * 0.22, y + s * 0.78, s * 0.16, s * 0.14);
    ctx.fillRect(cx + s * 0.08, y + s * 0.72, s * 0.16, s * 0.14);
  } else if (pose === 'walk1') {
    ctx.fillRect(cx - s * 0.26, y + s * 0.82, s * 0.18, s * 0.15);
    ctx.fillRect(cx + s * 0.1, y + s * 0.78, s * 0.18, s * 0.15);
  } else if (pose === 'walk2') {
    ctx.fillRect(cx - s * 0.16, y + s * 0.78, s * 0.18, s * 0.15);
    ctx.fillRect(cx + s * 0.02, y + s * 0.82, s * 0.18, s * 0.15);
  } else {
    ctx.fillRect(cx - s * 0.2, y + s * 0.82, s * 0.16, s * 0.15);
    ctx.fillRect(cx + s * 0.05, y + s * 0.82, s * 0.16, s * 0.15);
  }
}

export function registerPhaserTextures(scene: Phaser.Scene, theme: LevelTheme): void {
  const S = TILE_SIZE;

  const registerTile = (key: string, tile: TileType) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const [canvas, ctx] = makeCanvas(S, S);
    drawTileToContext(ctx, tile, 0, 0, S, theme);
    scene.textures.addCanvas(key, canvas);
  };

  registerTile('tile-ground', TileType.GROUND);
  registerTile('tile-brick', TileType.BRICK);
  registerTile('tile-q-coin', TileType.QUESTION_COIN);
  registerTile('tile-q-sauce', TileType.QUESTION_SAUCE);
  registerTile('tile-bridge', TileType.BRIDGE);
  registerTile('tile-pipe-top', TileType.PIPE_TOP);
  registerTile('tile-pipe-body', TileType.PIPE_BODY);
  registerTile('tile-spike', TileType.SPIKE);
  registerTile('tile-coin', TileType.COIN);
  registerTile('tile-sauce', TileType.SAUCE);
  registerTile('tile-meatball', TileType.ENEMY_MEATBALL);
  registerTile('tile-chili', TileType.ENEMY_CHILI);
  registerTile('tile-garlic', TileType.ENEMY_GARLIC);

  // Used empty question block
  if (scene.textures.exists('tile-q-used')) scene.textures.remove('tile-q-used');
  {
    const [canvas, ctx] = makeCanvas(S, S);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(2, 2, S - 4, S - 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(4, 4, 2, 2);
    ctx.fillRect(S - 6, 4, 2, 2);
    ctx.fillRect(4, S - 6, 2, 2);
    ctx.fillRect(S - 6, S - 6, 2, 2);
    scene.textures.addCanvas('tile-q-used', canvas);
  }

  // Tall Goal Flagpole (32 x 160 = 5 tiles tall!)
  if (scene.textures.exists('goal-flagpole')) scene.textures.remove('goal-flagpole');
  {
    const h = S * 5;
    const [canvas, ctx] = makeCanvas(S * 2, h);
    const cx = S / 2;
    // Stone base
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 12, h - 16, 24, 16);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(cx - 10, h - 14, 20, 4);
    // Pole
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(cx - 3, 12, 6, h - 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 1, 12, 2, h - 28);
    // Italian Tricolor Pennant at top
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(cx + 3, 16, 12, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx + 15, 16, 12, 22);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx + 27, 16, 12, 22);
    // Golden Colander Finial
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(cx, 10, 7, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('goal-flagpole', canvas);
  }

  // Player frames
  const poses: Array<'idle' | 'walk1' | 'walk2' | 'jump' | 'skid'> = [
    'idle',
    'walk1',
    'walk2',
    'jump',
    'skid',
  ];
  poses.forEach((pose) => {
    const key = `player-${pose}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const [canvas, ctx] = makeCanvas(S, S);
    drawSpaghettio(ctx, 0, 0, S, pose);
    scene.textures.addCanvas(key, canvas);
  });

  // Particle dot textures
  const makeParticle = (key: string, color: string, size = 8) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const [canvas, ctx] = makeCanvas(size, size);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas(key, canvas);
  };
  makeParticle('particle-sauce', '#EF4444', 8);
  makeParticle('particle-gold', '#FACC15', 7);
  makeParticle('particle-crumb', '#D97706', 8);
  makeParticle('particle-white', '#F8FAFC', 6);

  // Cloud texture
  if (scene.textures.exists('bg-cloud')) scene.textures.remove('bg-cloud');
  {
    const [canvas, ctx] = makeCanvas(96, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(26, 26, 14, 0, Math.PI * 2);
    ctx.arc(46, 18, 18, 0, Math.PI * 2);
    ctx.arc(68, 25, 14, 0, Math.PI * 2);
    ctx.fillRect(24, 24, 46, 16);
    ctx.fill();
    scene.textures.addCanvas('bg-cloud', canvas);
  }
}
