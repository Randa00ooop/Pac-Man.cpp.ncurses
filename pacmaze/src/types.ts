export enum Direction {
  NONE = 'NONE',
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT'
}

export enum GameState {
  MENU = 'MENU',
  HOW_TO_PLAY = 'HOW_TO_PLAY',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  DYING = 'DYING',
  LEVEL_CLEAR = 'LEVEL_CLEAR',
  GAME_OVER = 'GAME_OVER',
  LEADERBOARD = 'LEADERBOARD'
}

export enum GhostType {
  VIPER = 'VIPER',   // BLINKY (Red)
  MAMBA = 'MAMBA',   // PINKY (Cyan)
  JAGUAR = 'JAGUAR', // INKY (Orange with spots)
  MANTIS = 'MANTIS'  // CLYDE (Green, blends with walls)
}

export enum GhostMode {
  SCATTER = 'SCATTER',
  CHASE = 'CHASE',
  SCARED = 'SCARED',
  EATEN = 'EATEN'
}

export interface Position {
  x: number;
  y: number;
}

export interface Tile {
  row: number;
  col: number;
}

export interface PacmanState {
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  dir: Direction;
  nextDir: Direction;
  speed: number;
  mouthAngle: number;
  mouthClosing: boolean;
  lives: number;
  invincibleTime: number; // in milliseconds or remaining frames
  shieldActive: boolean;
  shieldTimer: number;
  speedActive: boolean;
  speedTimer: number;
  trail: Position[];
  lastNonNoneDir?: Direction;
}

export interface GhostState {
  type: GhostType;
  name: string;
  color: string;
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  dir: Direction;
  mode: GhostMode;
  speed: number;
  scatterTarget: Tile;
  scaredTimer: number; // frames or seconds remaining
  eatenTimer: number;
  isInHouse: boolean;
  houseTimer: number; // delay before exiting
  floatOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  isLeaf?: boolean;
}

export interface Firefly {
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  pulseOffset: number;
}

export interface BonusItem {
  type: 'CHERRY' | 'STRAWBERRY' | 'ORANGE' | 'APPLE' | 'MELON' | 'WATERMELON' | 'BANANA' | 'FLOWER' | 'BUTTERFLY' | 'CRYSTAL' | 'CROWN';
  symbol: string;
  score: number;
  gridX: number;
  gridY: number;
  timer: number;
  isActive: boolean;
  alpha: number;
  yOffset: number;
}

export interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  level: number;
  date: string;
}

export interface GameSettings {
  volume: number; // 0 to 100
  muted: boolean;
}

export interface GameStats {
  totalGamesPlayed: number;
  totalDotsEaten: number;
  totalGhostsEaten: number;
  totalDeaths: number;
  totalTimePlayed: number; // seconds
}
