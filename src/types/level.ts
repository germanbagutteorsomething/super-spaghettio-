export enum TileType {
  EMPTY = 0,
  GROUND = 1,
  BRICK = 2,
  QUESTION_COIN = 3,
  QUESTION_SAUCE = 4,
  PIPE_TOP = 5,
  PIPE_BODY = 6,
  BRIDGE = 7,
  SPIKE = 8,
  COIN = 9,
  SAUCE = 10,
  ENEMY_MEATBALL = 11,
  ENEMY_CHILI = 12,
  ENEMY_GARLIC = 13,
  SPAWN = 14,
  GOAL = 15,
}

export type LevelTheme = 'meadow' | 'bistro' | 'fortress';

export interface LevelData {
  id: string;
  name: string;
  author: string;
  theme: LevelTheme;
  width: number;
  height: number;
  timeLimit: number;
  grid: number[][];
}

export type GamePlayState = 'READY' | 'PLAYING' | 'PAUSED' | 'CLEARED' | 'GAME_OVER';

export interface GameHudState {
  score: number;
  coins: number;
  lives: number;
  timeLeft: number;
  sauceRemaining: number;
  sauceDuration: number;
  gameState: GamePlayState;
  stompCombo: number;
  endReason?: string;
}

export interface TileMeta {
  type: TileType;
  label: string;
  shortLabel: string;
  category: 'terrain' | 'items' | 'enemies' | 'special';
  description: string;
  color: string;
}

export const TILE_SIZE = 32;
export const DEFAULT_LEVEL_HEIGHT = 16;
export const DEFAULT_LEVEL_WIDTH = 90;
export const MIN_LEVEL_WIDTH = 40;
export const MAX_LEVEL_WIDTH = 160;

export const TILE_CATALOG: TileMeta[] = [
  {
    type: TileType.GROUND,
    label: 'Pasta Crust Ground',
    shortLabel: 'Ground',
    category: 'terrain',
    description: 'Solid floor and wall block.',
    color: '#D97706',
  },
  {
    type: TileType.BRICK,
    label: 'Ravioli Brick',
    shortLabel: 'Brick',
    category: 'terrain',
    description: 'Breakable when bumped from below.',
    color: '#B45309',
  },
  {
    type: TileType.QUESTION_COIN,
    label: 'Coin Pot Block',
    shortLabel: '? Coin',
    category: 'terrain',
    description: 'Bump from below to pop a Parmesan Coin.',
    color: '#F59E0B',
  },
  {
    type: TileType.QUESTION_SAUCE,
    label: 'Sauce Pot Block',
    shortLabel: '? Sauce',
    category: 'terrain',
    description: 'Bump from below to spawn Tomato Sauce!',
    color: '#E12D39',
  },
  {
    type: TileType.BRIDGE,
    label: 'Pasta Board Bridge',
    shortLabel: 'Bridge',
    category: 'terrain',
    description: 'One-way platform you can jump up through.',
    color: '#FBBF24',
  },
  {
    type: TileType.PIPE_TOP,
    label: 'Basil Pipe Top',
    shortLabel: 'Pipe Top',
    category: 'terrain',
    description: 'Top rim of a green basil pipe obstacle.',
    color: '#16A34A',
  },
  {
    type: TileType.PIPE_BODY,
    label: 'Basil Pipe Stem',
    shortLabel: 'Pipe Stem',
    category: 'terrain',
    description: 'Vertical stem for basil pipes.',
    color: '#15803D',
  },
  {
    type: TileType.COIN,
    label: 'Parmesan Coin',
    shortLabel: 'Coin',
    category: 'items',
    description: 'Collect for +100 points.',
    color: '#FACC15',
  },
  {
    type: TileType.SAUCE,
    label: 'Tomato Sauce Bottle',
    shortLabel: 'Tomato Sauce',
    category: 'items',
    description: 'Grants 10s of fiery Tomato Sauce invincibility!',
    color: '#DC2626',
  },
  {
    type: TileType.ENEMY_MEATBALL,
    label: 'Grumpy Meatball',
    shortLabel: 'Meatball',
    category: 'enemies',
    description: 'Patrols platforms. Stomp from above to defeat.',
    color: '#78350F',
  },
  {
    type: TileType.ENEMY_CHILI,
    label: 'Spiky Chili Pepper',
    shortLabel: 'Chili',
    category: 'enemies',
    description: 'Fast and spiky! Only Tomato Sauce can defeat it.',
    color: '#EF4444',
  },
  {
    type: TileType.ENEMY_GARLIC,
    label: 'Flying Garlic',
    shortLabel: 'Garlic',
    category: 'enemies',
    description: 'Hovers in mid-air. Stomp from above or smash with Sauce.',
    color: '#E2E8F0',
  },
  {
    type: TileType.SPIKE,
    label: 'Fork Spikes',
    shortLabel: 'Forks',
    category: 'enemies',
    description: 'Sharp hazard — watch your step!',
    color: '#94A3B8',
  },
  {
    type: TileType.SPAWN,
    label: 'Spaghettio Spawn',
    shortLabel: 'Start',
    category: 'special',
    description: 'Starting spot for Super Spaghettio (1 per level).',
    color: '#FBBF24',
  },
  {
    type: TileType.GOAL,
    label: 'Colander Flagpole',
    shortLabel: 'Goal Flag',
    category: 'special',
    description: 'Touch the flagpole to clear the stage!',
    color: '#10B981',
  },
  {
    type: TileType.EMPTY,
    label: 'Eraser',
    shortLabel: 'Erase',
    category: 'special',
    description: 'Clears tiles back to open sky.',
    color: '#475569',
  },
];

export const THEME_CONFIG: Record<
  LevelTheme,
  {
    label: string;
    skyTop: string;
    skyBottom: string;
    hillColor: string;
    hillHighlight: string;
    groundTop: string;
    groundBody: string;
  }
> = {
  meadow: {
    label: 'Marinara Meadows',
    skyTop: '#38BDF8',
    skyBottom: '#BAE6FD',
    hillColor: '#22C55E',
    hillHighlight: '#4ADE80',
    groundTop: '#16A34A',
    groundBody: '#B45309',
  },
  bistro: {
    label: 'Sunset Bistro',
    skyTop: '#7C2D12',
    skyBottom: '#FB923C',
    hillColor: '#9A3412',
    hillHighlight: '#C2410C',
    groundTop: '#EA580C',
    groundBody: '#78350F',
  },
  fortress: {
    label: 'Al Dente Fortress',
    skyTop: '#0F172A',
    skyBottom: '#334155',
    hillColor: '#1E293B',
    hillHighlight: '#475569',
    groundTop: '#64748B',
    groundBody: '#334155',
  },
};
