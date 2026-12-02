import { DEFAULT_LEVEL_HEIGHT, LevelData, LevelTheme, TileType } from '../types/level';

function createEmptyGrid(width: number, height = DEFAULT_LEVEL_HEIGHT): number[][] {
  return Array.from({ length: height }, () => Array(width).fill(TileType.EMPTY));
}

function fillGround(grid: number[][], x1: number, x2: number, topRow = 14): void {
  const height = grid.length;
  for (let x = x1; x <= x2; x++) {
    for (let y = topRow; y < height; y++) {
      grid[y][x] = TileType.GROUND;
    }
  }
}

function addPipe(grid: number[][], x: number, topY: number, bottomY = 13): void {
  grid[topY][x] = TileType.PIPE_TOP;
  for (let y = topY + 1; y <= bottomY; y++) {
    grid[y][x] = TileType.PIPE_BODY;
  }
}

function fillRow(
  grid: number[][],
  y: number,
  x1: number,
  x2: number,
  tile: TileType
): void {
  for (let x = x1; x <= x2; x++) {
    grid[y][x] = tile;
  }
}

function buildMarinaraMeadows(): LevelData {
  const w = 96;
  const g = createEmptyGrid(w);

  // Ground segments with fun Mario-style gaps
  fillGround(g, 0, 29, 14);
  fillGround(g, 33, 52, 14);
  fillGround(g, 56, 74, 14);
  fillGround(g, 77, 95, 14);

  // Spawn
  g[13][3] = TileType.SPAWN;

  // Intro coin arc & question blocks
  g[10][11] = TileType.QUESTION_COIN;
  g[10][13] = TileType.BRICK;
  g[10][14] = TileType.QUESTION_SAUCE;
  g[10][15] = TileType.BRICK;
  g[10][16] = TileType.QUESTION_COIN;
  g[6][14] = TileType.QUESTION_COIN;
  fillRow(g, 9, 12, 15, TileType.COIN);

  // First Grumpy Meatballs
  g[13][17] = TileType.ENEMY_MEATBALL;
  g[13][21] = TileType.ENEMY_MEATBALL;

  // Basil Pipes
  addPipe(g, 20, 12);
  addPipe(g, 26, 11);
  g[10][26] = TileType.COIN;

  // Bridge over first pit (30..32)
  fillRow(g, 12, 30, 32, TileType.BRIDGE);
  fillRow(g, 10, 30, 32, TileType.COIN);

  // Mid section: Chili pepper + high brick road with Tomato Sauce!
  g[13][37] = TileType.ENEMY_MEATBALL;
  g[13][41] = TileType.ENEMY_CHILI;
  g[13][45] = TileType.ENEMY_MEATBALL;

  fillRow(g, 10, 36, 40, TileType.BRICK);
  g[10][38] = TileType.QUESTION_SAUCE;
  fillRow(g, 6, 41, 45, TileType.BRIDGE);
  fillRow(g, 5, 42, 44, TileType.COIN);

  addPipe(g, 49, 11);
  g[11][51] = TileType.ENEMY_GARLIC;

  // Bridge + Fork spike island (53..55 gap)
  fillRow(g, 11, 53, 55, TileType.BRIDGE);
  g[13][59] = TileType.SPIKE;
  g[13][60] = TileType.SPIKE;
  fillRow(g, 10, 58, 61, TileType.BRIDGE);
  g[9][59] = TileType.COIN;
  g[9][60] = TileType.COIN;

  // Sauce rampage stretch before finale!
  g[10][64] = TileType.SAUCE;
  g[13][67] = TileType.ENEMY_MEATBALL;
  g[13][69] = TileType.ENEMY_CHILI;
  g[13][71] = TileType.ENEMY_MEATBALL;
  g[11][73] = TileType.ENEMY_GARLIC;

  // Final staircase & Goal Flagpole
  for (let i = 0; i < 5; i++) {
    for (let y = 13 - i; y <= 13; y++) {
      g[y][79 + i] = TileType.GROUND;
    }
  }
  fillRow(g, 8, 80, 83, TileType.COIN);
  g[13][90] = TileType.GOAL;

  return {
    id: 'campaign-1-1',
    name: '1-1 Marinara Meadows',
    author: 'Chef Luigi',
    theme: 'meadow',
    width: w,
    height: DEFAULT_LEVEL_HEIGHT,
    timeLimit: 180,
    grid: g,
  };
}

function buildSunsetBistro(): LevelData {
  const w = 104;
  const g = createEmptyGrid(w);

  fillGround(g, 0, 18, 14);
  fillGround(g, 22, 36, 14);
  fillGround(g, 48, 65, 14);
  fillGround(g, 79, 103, 14);

  g[13][3] = TileType.SPAWN;

  // Opening platforms
  fillRow(g, 11, 8, 13, TileType.BRICK);
  g[11][10] = TileType.QUESTION_COIN;
  g[11][11] = TileType.QUESTION_SAUCE;
  g[13][14] = TileType.ENEMY_MEATBALL;
  g[13][16] = TileType.ENEMY_CHILI;

  // Rooftop bridges over gap 19..21
  fillRow(g, 12, 19, 21, TileType.BRIDGE);
  g[10][20] = TileType.COIN;

  // Pipe valley with Flying Garlic
  addPipe(g, 24, 11);
  addPipe(g, 30, 10);
  g[9][27] = TileType.ENEMY_GARLIC;
  g[13][27] = TileType.SPIKE;
  g[13][28] = TileType.SPIKE;
  g[13][33] = TileType.ENEMY_MEATBALL;

  // Elevated sky-bridge section (37..47)
  fillRow(g, 11, 38, 41, TileType.BRIDGE);
  fillRow(g, 9, 43, 46, TileType.BRIDGE);
  fillRow(g, 8, 43, 46, TileType.COIN);
  g[8][40] = TileType.ENEMY_GARLIC;

  // Bistro plaza (48..65)
  g[10][51] = TileType.QUESTION_SAUCE;
  g[10][53] = TileType.BRICK;
  g[10][54] = TileType.QUESTION_COIN;
  g[10][55] = TileType.BRICK;
  g[13][53] = TileType.ENEMY_CHILI;
  g[13][57] = TileType.ENEMY_MEATBALL;
  g[13][60] = TileType.ENEMY_CHILI;
  g[13][63] = TileType.ENEMY_MEATBALL;
  addPipe(g, 65, 11);

  // Dual-tier crossing (66..78)
  fillRow(g, 12, 67, 71, TileType.GROUND);
  g[11][69] = TileType.SPIKE;
  fillRow(g, 8, 68, 72, TileType.BRIDGE);
  fillRow(g, 7, 69, 71, TileType.COIN);
  fillRow(g, 11, 74, 77, TileType.BRIDGE);
  g[9][75] = TileType.ENEMY_GARLIC;

  // Final sprint & stairs
  g[10][82] = TileType.SAUCE;
  g[13][84] = TileType.ENEMY_CHILI;
  g[13][86] = TileType.ENEMY_MEATBALL;
  g[13][88] = TileType.ENEMY_CHILI;

  for (let i = 0; i < 4; i++) {
    for (let y = 13 - i; y <= 13; y++) {
      g[y][91 + i] = TileType.GROUND;
    }
  }
  g[13][98] = TileType.GOAL;

  return {
    id: 'campaign-1-2',
    name: '1-2 Sunset Bistro',
    author: 'Chef Luigi',
    theme: 'bistro',
    width: w,
    height: DEFAULT_LEVEL_HEIGHT,
    timeLimit: 200,
    grid: g,
  };
}

function buildAlDenteFortress(): LevelData {
  const w = 112;
  const g = createEmptyGrid(w);

  fillGround(g, 0, 15, 14);
  fillGround(g, 20, 32, 13);
  fillGround(g, 45, 62, 14);
  fillGround(g, 76, 89, 13);
  fillGround(g, 94, 111, 14);

  // Fortress ceiling accents
  fillRow(g, 1, 0, w - 1, TileType.GROUND);

  g[13][3] = TileType.SPAWN;

  // First gauntlet
  g[10][8] = TileType.QUESTION_COIN;
  g[10][10] = TileType.QUESTION_SAUCE;
  g[13][12] = TileType.ENEMY_CHILI;
  g[13][14] = TileType.SPIKE;

  // Bridge jump
  fillRow(g, 12, 17, 19, TileType.BRIDGE);
  g[10][18] = TileType.COIN;

  // Raised fortress deck (20..32)
  g[12][23] = TileType.ENEMY_MEATBALL;
  g[12][26] = TileType.SPIKE;
  g[12][27] = TileType.SPIKE;
  fillRow(g, 9, 25, 29, TileType.BRICK);
  g[9][27] = TileType.QUESTION_COIN;
  g[12][30] = TileType.ENEMY_CHILI;

  // Sky islands (33..44)
  fillRow(g, 11, 34, 37, TileType.GROUND);
  g[9][35] = TileType.COIN;
  g[9][36] = TileType.COIN;
  g[10][39] = TileType.ENEMY_GARLIC;
  fillRow(g, 10, 41, 43, TileType.BRIDGE);

  // Great Hall (45..62)
  g[10][47] = TileType.SAUCE;
  fillRow(g, 13, 50, 51, TileType.SPIKE);
  fillRow(g, 11, 50, 54, TileType.BRIDGE);
  g[13][53] = TileType.ENEMY_CHILI;
  g[13][56] = TileType.ENEMY_MEATBALL;
  g[13][58] = TileType.ENEMY_CHILI;
  g[13][60] = TileType.ENEMY_MEATBALL;
  fillRow(g, 8, 55, 60, TileType.COIN);

  // Lava-pit pillars (63..75)
  fillGround(g, 65, 66, 12);
  g[10][65] = TileType.COIN;
  g[9][68] = TileType.ENEMY_GARLIC;
  fillGround(g, 70, 71, 11);
  g[9][70] = TileType.COIN;
  g[10][73] = TileType.ENEMY_GARLIC;

  // Upper rampart (76..89)
  g[9][79] = TileType.QUESTION_SAUCE;
  g[12][81] = TileType.ENEMY_CHILI;
  g[12][83] = TileType.ENEMY_CHILI;
  g[12][86] = TileType.ENEMY_MEATBALL;
  addPipe(g, 88, 10, 12);

  // Bridge to finale
  fillRow(g, 12, 91, 93, TileType.BRIDGE);
  g[13][97] = TileType.ENEMY_CHILI;
  g[13][100] = TileType.ENEMY_MEATBALL;
  g[13][106] = TileType.GOAL;

  return {
    id: 'campaign-1-3',
    name: '1-3 Al Dente Fortress',
    author: 'Chef Luigi',
    theme: 'fortress',
    width: w,
    height: DEFAULT_LEVEL_HEIGHT,
    timeLimit: 220,
    grid: g,
  };
}

function buildSauceSpeedway(): LevelData {
  const w = 88;
  const g = createEmptyGrid(w);
  fillGround(g, 0, w - 1, 14);

  g[13][2] = TileType.SPAWN;
  g[13][7] = TileType.SAUCE;

  // Long line of enemies to smash with Tomato Sauce!
  for (let x = 12; x <= 38; x += 3) {
    g[13][x] = x % 2 === 0 ? TileType.ENEMY_MEATBALL : TileType.ENEMY_CHILI;
    g[11][x] = TileType.COIN;
  }

  // Second sauce station
  addPipe(g, 42, 11);
  g[10][42] = TileType.SAUCE;

  for (let x = 46; x <= 74; x += 3) {
    g[13][x] = x % 4 === 0 ? TileType.ENEMY_CHILI : TileType.ENEMY_MEATBALL;
    if (x % 6 === 0) {
      g[10][x] = TileType.ENEMY_GARLIC;
    }
  }

  g[13][82] = TileType.GOAL;

  return {
    id: 'featured-sauce-speedway',
    name: 'Sauce Speedway',
    author: 'Nonna Pasta',
    theme: 'meadow',
    width: w,
    height: DEFAULT_LEVEL_HEIGHT,
    timeLimit: 120,
    grid: g,
  };
}

function buildGarlicSkyway(): LevelData {
  const w = 82;
  const g = createEmptyGrid(w);
  fillGround(g, 0, 9, 14);
  fillGround(g, 70, 81, 14);

  g[13][3] = TileType.SPAWN;
  g[10][6] = TileType.QUESTION_SAUCE;

  const islands = [
    { x1: 12, x2: 17, y: 12 },
    { x1: 20, x2: 26, y: 10 },
    { x1: 29, x2: 34, y: 8 },
    { x1: 37, x2: 43, y: 11 },
    { x1: 46, x2: 52, y: 9 },
    { x1: 55, x2: 61, y: 11 },
    { x1: 64, x2: 68, y: 12 },
  ];

  islands.forEach((isl, idx) => {
    fillRow(g, isl.y, isl.x1, isl.x2, TileType.BRIDGE);
    fillRow(g, isl.y - 2, isl.x1 + 1, isl.x2 - 1, TileType.COIN);
    if (idx % 2 === 1) {
      g[isl.y - 3][Math.floor((isl.x1 + isl.x2) / 2)] = TileType.ENEMY_GARLIC;
    }
    if (idx === 3) {
      g[isl.y - 1][isl.x1 + 2] = TileType.SAUCE;
    }
  });

  g[13][77] = TileType.GOAL;

  return {
    id: 'featured-garlic-skyway',
    name: 'Garlic Skyway',
    author: 'Rigatoni Kid',
    theme: 'bistro',
    width: w,
    height: DEFAULT_LEVEL_HEIGHT,
    timeLimit: 160,
    grid: g,
  };
}

export const CAMPAIGN_LEVELS: LevelData[] = [
  buildMarinaraMeadows(),
  buildSunsetBistro(),
  buildAlDenteFortress(),
];

export const FEATURED_COMMUNITY_LEVELS: LevelData[] = [
  buildSauceSpeedway(),
  buildGarlicSkyway(),
];
