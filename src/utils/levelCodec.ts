import {
  DEFAULT_LEVEL_HEIGHT,
  LevelData,
  LevelTheme,
  MAX_LEVEL_WIDTH,
  MIN_LEVEL_WIDTH,
  TileType,
} from '../types/level';

export function createBlankLevel(
  width = 80,
  name = 'My Custom Stage',
  author = 'Chef Player',
  theme: LevelTheme = 'meadow'
): LevelData {
  const safeWidth = Math.max(MIN_LEVEL_WIDTH, Math.min(MAX_LEVEL_WIDTH, width));
  const height = DEFAULT_LEVEL_HEIGHT;
  const grid: number[][] = Array.from({ length: height }, () =>
    Array(safeWidth).fill(TileType.EMPTY)
  );

  // Add default ground floor on bottom two rows
  for (let x = 0; x < safeWidth; x++) {
    grid[height - 1][x] = TileType.GROUND;
    grid[height - 2][x] = TileType.GROUND;
  }

  // Place default spawn and goal
  grid[height - 3][3] = TileType.SPAWN;
  grid[height - 3][safeWidth - 5] = TileType.GOAL;

  return {
    id: `custom-${Date.now().toString(36)}`,
    name,
    author,
    theme,
    width: safeWidth,
    height,
    timeLimit: 180,
    grid,
  };
}

export function cloneLevel(level: LevelData): LevelData {
  return {
    ...level,
    grid: level.grid.map((row) => [...row]),
  };
}

export function resizeLevelWidth(level: LevelData, newWidth: number): LevelData {
  const safeWidth = Math.max(MIN_LEVEL_WIDTH, Math.min(MAX_LEVEL_WIDTH, newWidth));
  const next = cloneLevel(level);
  const height = next.height;

  next.grid = next.grid.map((row, y) => {
    if (safeWidth <= row.length) {
      return row.slice(0, safeWidth);
    }
    const extra = Array(safeWidth - row.length).fill(
      y >= height - 2 ? TileType.GROUND : TileType.EMPTY
    );
    return [...row, ...extra];
  });

  next.width = safeWidth;

  // Ensure spawn and goal still exist inside bounds
  let hasSpawn = false;
  let hasGoal = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < safeWidth; x++) {
      if (next.grid[y][x] === TileType.SPAWN) hasSpawn = true;
      if (next.grid[y][x] === TileType.GOAL) hasGoal = true;
    }
  }
  if (!hasSpawn) {
    next.grid[height - 3][2] = TileType.SPAWN;
  }
  if (!hasGoal) {
    next.grid[height - 3][safeWidth - 4] = TileType.GOAL;
  }

  return next;
}

export function validateLevel(level: LevelData): {
  valid: boolean;
  hasSpawn: boolean;
  hasGoal: boolean;
  warnings: string[];
} {
  let hasSpawn = false;
  let hasGoal = false;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (level.grid[y][x] === TileType.SPAWN) hasSpawn = true;
      if (level.grid[y][x] === TileType.GOAL) hasGoal = true;
    }
  }
  const warnings: string[] = [];
  if (!hasSpawn) warnings.push('Place a Start spawn tile for Super Spaghettio.');
  if (!hasGoal) warnings.push('Place a Goal Flagpole so players can finish.');
  return {
    valid: hasSpawn && hasGoal,
    hasSpawn,
    hasGoal,
    warnings,
  };
}

function encodeRLE(grid: number[][]): string {
  const flat: number[] = [];
  for (const row of grid) {
    for (const cell of row) {
      flat.push(cell);
    }
  }
  const runs: string[] = [];
  let i = 0;
  while (i < flat.length) {
    const val = flat[i];
    let count = 1;
    while (i + count < flat.length && flat[i + count] === val) {
      count++;
    }
    const tileChar = val.toString(36);
    if (count > 1) {
      runs.push(`${count}${tileChar}`);
    } else {
      runs.push(tileChar);
    }
    i += count;
  }
  return runs.join('.');
}

function decodeRLE(rle: string, width: number, height: number): number[][] {
  const tokens = rle.split('.');
  const flat: number[] = [];
  for (const token of tokens) {
    if (!token) continue;
    const tileChar = token[token.length - 1];
    const countStr = token.slice(0, -1);
    const val = parseInt(tileChar, 36);
    const count = countStr ? parseInt(countStr, 10) : 1;
    if (Number.isNaN(val) || Number.isNaN(count) || count < 1 || count > 20000) {
      throw new Error('Invalid level tile stream');
    }
    for (let c = 0; c < count; c++) {
      flat.push(val);
    }
  }
  if (flat.length !== width * height) {
    throw new Error('Level dimensions mismatch');
  }
  const grid: number[][] = [];
  for (let y = 0; y < height; y++) {
    grid.push(flat.slice(y * width, (y + 1) * width));
  }
  return grid;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLevelToShareString(level: LevelData): string {
  const payload = {
    v: 1,
    n: level.name.slice(0, 48),
    a: level.author.slice(0, 32),
    t: level.theme,
    w: level.width,
    h: level.height,
    tl: level.timeLimit,
    g: encodeRLE(level.grid),
  };
  return `SPAG1:${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeLevelFromInput(raw: string): LevelData {
  const trimmed = raw.trim();

  // Handle full URL containing #l=...
  let code = trimmed;
  const hashIdx = trimmed.indexOf('#l=');
  if (hashIdx !== -1) {
    code = decodeURIComponent(trimmed.slice(hashIdx + 3));
  } else if (trimmed.startsWith('l=')) {
    code = decodeURIComponent(trimmed.slice(2));
  }

  // Handle compact SPAG1: format
  if (code.startsWith('SPAG1:')) {
    const jsonStr = fromBase64Url(code.slice(6));
    const p = JSON.parse(jsonStr);
    const width = Number(p.w);
    const height = Number(p.h);
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < MIN_LEVEL_WIDTH ||
      width > MAX_LEVEL_WIDTH ||
      height !== DEFAULT_LEVEL_HEIGHT
    ) {
      throw new Error('Unsupported level dimensions');
    }
    const theme: LevelTheme =
      p.t === 'bistro' || p.t === 'fortress' || p.t === 'meadow' ? p.t : 'meadow';
    const grid = decodeRLE(String(p.g), width, height);
    return {
      id: `shared-${Date.now().toString(36)}`,
      name: String(p.n || 'Shared Level').slice(0, 48),
      author: String(p.a || 'Anonymous Chef').slice(0, 32),
      theme,
      width,
      height,
      timeLimit: Number(p.tl) > 30 ? Number(p.tl) : 180,
      grid,
    };
  }

  // Fallback: Raw JSON export
  const parsed = JSON.parse(trimmed);
  if (
    !parsed ||
    !Array.isArray(parsed.grid) ||
    typeof parsed.width !== 'number' ||
    typeof parsed.height !== 'number'
  ) {
    throw new Error('Unrecognized level format');
  }
  const width = Math.max(MIN_LEVEL_WIDTH, Math.min(MAX_LEVEL_WIDTH, Math.floor(parsed.width)));
  const height = DEFAULT_LEVEL_HEIGHT;
  const theme: LevelTheme =
    parsed.theme === 'bistro' || parsed.theme === 'fortress' || parsed.theme === 'meadow'
      ? parsed.theme
      : 'meadow';

  const sanitizedGrid: number[][] = [];
  for (let y = 0; y < height; y++) {
    const srcRow = Array.isArray(parsed.grid[y]) ? parsed.grid[y] : [];
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      const val = Number(srcRow[x]);
      row.push(Number.isInteger(val) && val >= 0 && val <= 15 ? val : TileType.EMPTY);
    }
    sanitizedGrid.push(row);
  }

  return {
    id: `imported-${Date.now().toString(36)}`,
    name: String(parsed.name || 'Imported Stage').slice(0, 48),
    author: String(parsed.author || 'Chef').slice(0, 32),
    theme,
    width,
    height,
    timeLimit: Number(parsed.timeLimit) > 30 ? Number(parsed.timeLimit) : 180,
    grid: sanitizedGrid,
  };
}

export function getShareUrlForLevel(level: LevelData): string {
  const code = encodeLevelToShareString(level);
  const baseUrl = window.location.href.split('#')[0];
  return `${baseUrl}#l=${encodeURIComponent(code)}`;
}

export function readLevelFromUrlHash(): LevelData | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.includes('l=')) return null;
    const match = hash.match(/l=([^&]+)/);
    if (!match) return null;
    const decoded = decodeURIComponent(match[1]);
    return decodeLevelFromInput(decoded);
  } catch {
    return null;
  }
}
