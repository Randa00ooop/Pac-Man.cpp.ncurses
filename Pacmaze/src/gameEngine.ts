import {
  Direction,
  GameState,
  GhostType,
  GhostMode,
  GhostState,
  PacmanState,
  Particle,
  Firefly,
  BonusItem,
  FloatingScore,
  LeaderboardEntry,
  GameStats,
} from './types';
import {
  MAZE_TEMPLATE,
  MAZE_ROWS,
  MAZE_COLS,
  CELL_SIZE,
  PACMAN_START_X,
  PACMAN_START_Y,
  GHOST_START_POSITIONS,
  SCATTER_TARGETS,
  getPixelPos,
  cloneMaze,
} from './mazeData';
import { sound } from './soundManager';
import { generateBgTrees, BgTree, CANVAS_WIDTH, CANVAS_HEIGHT, MAZE_OFFSET_X, MAZE_OFFSET_Y } from './canvasDrawing';
import { calculatePacmanSpeed, calculateGhostSpeed, calculateScoreBonus } from './tauriBridge';

export class GameEngine {
  // Config & State
  public state: GameState = GameState.MENU;
  public level: number = 1;
  public score: number = 0;
  public highScore: number = 0;
  public maze: number[][] = [];
  public totalDots: number = 0;
  public dotsEaten: number = 0;
  public ghostsEaten: number = 0; // session specific
  public sessionDotsEaten: number = 0; // session specific
  public tick: number = 0;
  public frameCount: number = 0;

  // Timers
  public gameTime: number = 0; // in seconds
  private lastTimeUpdate: number = 0;
  public countdownTimer: number = 0; // for intro state

  // Global scare timer combo
  public ghostCombo: number = 0;

  // Parallax backdrop
  public bgTrees: BgTree[] = [];
  public fireflies: Firefly[] = [];

  // Entities
  public pacman!: PacmanState;
  public ghosts: GhostState[] = [];
  public bonusItem!: BonusItem;

  // Particle systems & Floating UI text elements
  public particles: Particle[] = [];
  public floatingScores: FloatingScore[] = [];

  // Keyboard controllers
  private keysPressed: { [key: string]: boolean } = {};

  // For Screen Shake Effects
  public shakeDuration: number = 0;
  public shakeIntensity: number = 0;

  // Statistics tracker (saved in localStorage)
  public stats: GameStats = {
    totalGamesPlayed: 0,
    totalDotsEaten: 0,
    totalGhostsEaten: 0,
    totalDeaths: 0,
    totalTimePlayed: 0,
  };

  // Global Chase / Scatter Cycle Timers
  private globalTimer: number = 0;
  private globalPhase: number = 0; // scatter/chase alternating phase

  constructor() {
    this.loadPersistence();
    this.bgTrees = generateBgTrees();
    this.generateFireflies();
    this.resetGame();
  }

  private loadPersistence() {
    try {
      // High score
      const hs = localStorage.getItem('junglePacman_highScore');
      if (hs) this.highScore = parseInt(hs) || 0;

      // In-game stats
      const st = localStorage.getItem('junglePacman_stats');
      if (st) {
        this.stats = { ...this.stats, ...JSON.parse(st) };
      }
    } catch (e) {
      console.error('Failed to load persistence records', e);
    }
  }

  private savePersistence() {
    try {
      localStorage.setItem('junglePacman_highScore', this.score > this.highScore ? this.score.toString() : this.highScore.toString());
      localStorage.setItem('junglePacman_stats', JSON.stringify(this.stats));
    } catch (e) {
      console.error('Failed to save persistence records', e);
    }
  }

  public saveLeaderboardEntry(name: string) {
    if (!name) name = 'EXPLORER';
    try {
      const saved = localStorage.getItem('junglePacman_leaderboard');
      let leaderboard: LeaderboardEntry[] = saved ? JSON.parse(saved) : [];
      
      const newEntry: LeaderboardEntry = {
        name: name.toUpperCase().substring(0, 10),
        score: this.score,
        level: this.level,
        date: new Date().toLocaleDateString('id-ID'),
      };

      leaderboard.push(newEntry);
      // Sort descending
      leaderboard.sort((a, b) => b.score - a.score);
      // Max 10 entries
      leaderboard = leaderboard.slice(0, 10);

      localStorage.setItem('junglePacman_leaderboard', JSON.stringify(leaderboard));
    } catch (e) {
      console.error('Failed to save leaderboard score', e);
    }
  }

  private generateFireflies() {
    this.fireflies = [];
    for (let i = 0; i < 20; i++) {
      this.fireflies.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        angle: Math.random() * Math.PI * 2,
        speed: 0.15 + Math.random() * 0.25,
        size: 1.0 + Math.random() * 1.5,
        pulseOffset: Math.random() * 100,
      });
    }
  }

  public resetGame() {
    this.score = 0;
    this.level = 1;
    this.ghostsEaten = 0;
    this.sessionDotsEaten = 0;
    this.maze = cloneMaze();
    this.countDotsInMaze();
    this.globalTimer = 0;
    this.globalPhase = 0;
    this.gameTime = 0;
    this.lastTimeUpdate = Date.now();

    this.initEntities(true);
    this.particles = [];
    this.floatingScores = [];
    this.bonusItem = {
      type: 'CHERRY',
      symbol: '🍒',
      score: 100,
      gridX: 13,
      gridY: 17, // center area below cage
      timer: 0,
      isActive: false,
      alpha: 0,
      yOffset: 0,
    };
  }

  private countDotsInMaze() {
    this.totalDots = 0;
    this.dotsEaten = 0;
    for (let r = 0; r < MAZE_ROWS; r++) {
      for (let c = 0; c < MAZE_COLS; c++) {
        if (this.maze[r][c] === 2 || this.maze[r][c] === 3) {
          this.totalDots++;
        }
      }
    }
  }

  private initEntities(resetLives: boolean = false) {
    // Setup Pacman
    const prevLives = this.pacman ? this.pacman.lives : 3;
    this.pacman = {
      x: MAZE_OFFSET_X + PACMAN_START_X * CELL_SIZE + CELL_SIZE / 2,
      y: MAZE_OFFSET_Y + PACMAN_START_Y * CELL_SIZE + CELL_SIZE / 2,
      gridX: PACMAN_START_X,
      gridY: PACMAN_START_Y,
      dir: Direction.NONE,
      nextDir: Direction.NONE,
      speed: 1.05, // classic starting speed (slower)
      mouthAngle: 0.2,
      mouthClosing: false,
      lives: resetLives ? 3 : prevLives,
      invincibleTime: 0,
      shieldActive: false,
      shieldTimer: 0,
      speedActive: false,
      speedTimer: 0,
      trail: [],
      lastNonNoneDir: Direction.RIGHT,
    };

    // Calculate level-appropriate speeds (slower)
    let baseGhostSpeed = 0.90;
    if (this.level >= 2 && this.level <= 4) baseGhostSpeed = 1.05;
    else if (this.level >= 5) baseGhostSpeed = 1.20;

    // Reset loop speeds
    sound.stopLoops();

    // 4 Ghosts Initialization (As JUNGLE forest predators)
    this.ghosts = [
      {
        type: GhostType.VIPER,
        name: 'HARIMAU (TIGER)',
        color: '#ff6f00', // Crimson orange body
        x: MAZE_OFFSET_X + GHOST_START_POSITIONS.VIPER.c * CELL_SIZE + CELL_SIZE / 2,
        y: MAZE_OFFSET_Y + GHOST_START_POSITIONS.VIPER.r * CELL_SIZE + CELL_SIZE / 2,
        gridX: GHOST_START_POSITIONS.VIPER.c,
        gridY: GHOST_START_POSITIONS.VIPER.r,
        dir: Direction.UP,
        mode: GhostMode.SCATTER,
        speed: baseGhostSpeed,
        scatterTarget: SCATTER_TARGETS.VIPER,
        scaredTimer: 0,
        eatenTimer: 0,
        isInHouse: false,
        houseTimer: 0,
        floatOffset: 0,
      },
      {
        type: GhostType.MAMBA,
        name: 'ULAR (SNAKE)',
        color: '#14b8a6', // Venomous cyan/teal snake
        x: MAZE_OFFSET_X + GHOST_START_POSITIONS.MAMBA.c * CELL_SIZE + CELL_SIZE / 2,
        y: MAZE_OFFSET_Y + GHOST_START_POSITIONS.MAMBA.r * CELL_SIZE + CELL_SIZE / 2,
        gridX: GHOST_START_POSITIONS.MAMBA.c,
        gridY: GHOST_START_POSITIONS.MAMBA.r,
        dir: Direction.UP,
        mode: GhostMode.SCATTER,
        speed: baseGhostSpeed,
        scatterTarget: SCATTER_TARGETS.MAMBA,
        scaredTimer: 0,
        eatenTimer: 0,
        isInHouse: true,
        houseTimer: 180, // Release queue delay (3 seconds at 60fps)
        floatOffset: 20,
      },
      {
        type: GhostType.JAGUAR,
        name: 'GORILA (GORILLA)',
        color: '#414144', // Silverback gorilla muscular grey
        x: MAZE_OFFSET_X + GHOST_START_POSITIONS.JAGUAR.c * CELL_SIZE + CELL_SIZE / 2,
        y: MAZE_OFFSET_Y + GHOST_START_POSITIONS.JAGUAR.r * CELL_SIZE + CELL_SIZE / 2,
        gridX: GHOST_START_POSITIONS.JAGUAR.c,
        gridY: GHOST_START_POSITIONS.JAGUAR.r,
        dir: Direction.UP,
        mode: GhostMode.SCATTER,
        speed: baseGhostSpeed,
        scatterTarget: SCATTER_TARGETS.JAGUAR,
        scaredTimer: 0,
        eatenTimer: 0,
        isInHouse: true,
        houseTimer: 360, // 6 seconds release delay
        floatOffset: 40,
      },
      {
        type: GhostType.MANTIS,
        name: 'BUAYA (CROC)',
        color: '#2b5c2a', // Camouflage alligator green
        x: MAZE_OFFSET_X + GHOST_START_POSITIONS.MANTIS.c * CELL_SIZE + CELL_SIZE / 2,
        y: MAZE_OFFSET_Y + GHOST_START_POSITIONS.MANTIS.r * CELL_SIZE + CELL_SIZE / 2,
        gridX: GHOST_START_POSITIONS.MANTIS.c,
        gridY: GHOST_START_POSITIONS.MANTIS.r,
        dir: Direction.UP,
        mode: GhostMode.SCATTER,
        speed: baseGhostSpeed,
        scatterTarget: SCATTER_TARGETS.MANTIS,
        scaredTimer: 0,
        eatenTimer: 0,
        isInHouse: true,
        houseTimer: 540, // 9 seconds release delay
        floatOffset: 60,
      },
    ];

    this.refreshSpeedsFromNative();
  }

  public async refreshSpeedsFromNative() {
    try {
      const pSpeed = await calculatePacmanSpeed(this.level, this.pacman?.speedActive || false);
      if (this.pacman) {
        this.pacman.speed = pSpeed;
      }

      if (this.ghosts) {
        for (const g of this.ghosts) {
          const gSpeed = await calculateGhostSpeed(this.level, g.mode === GhostMode.SCARED, g.isInHouse);
          g.speed = gSpeed;
        }
      }
    } catch (e) {
      // Ignored gracefully in sandbox
    }
  }

  // Handle Level Transitions
  private nextLevel() {
    this.level++;
    this.maze = cloneMaze();
    this.countDotsInMaze();
    this.globalTimer = 0;
    this.globalPhase = 0;
    
    // Reward level clear bonus points
    const bonus = this.level * 500;
    this.score += bonus;
    this.addFloatingScore(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, `+${bonus} LEVEL CLEAR`, '#ffd700');

    this.initEntities();
    this.particles = [];
    this.floatingScores = [];
    if (this.bonusItem) this.bonusItem.isActive = false;

    // Trigger beautiful level clear particle animation & Sound effect
    sound.playLevelClear();
    this.spawnFireworks();
    
    this.state = GameState.LEVEL_CLEAR;
    this.countdownTimer = 150; // 2.5 seconds loop block
  }

  // Handle Pacman capture and death
  private handlePacmanDeath() {
    this.pacman.lives--;
    this.stats.totalDeaths++;
    this.shakeDuration = 40;
    this.shakeIntensity = 6.0;

    // Spawn green triangles/leaf particles representing frog bursting
    this.spawnLeafDeathParticles(this.pacman.x, this.pacman.y);

    sound.playDeath();

    if (this.pacman.lives <= 0) {
      this.state = GameState.GAME_OVER;
      this.stats.totalGamesPlayed++;
      this.savePersistence();
    } else {
      this.state = GameState.DYING;
      this.countdownTimer = 100; // brief dying delay
    }
  }

  // Trigger brief invincible power-up when respawning
  public respawn() {
    this.initEntities();
    this.pacman.invincibleTime = 120; // 2 seconds flash
    this.state = GameState.PLAYING;
    sound.startNormalSirenLoop();
  }

  // Spawns multiple particles representing beautiful leaf bursts
  private spawnLeafDeathParticles(x: number, y: number) {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 / 18) * i + (Math.random() - 0.5) * 0.5;
      const speed = 1.5 + Math.random() * 2.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.0, // slight upward bounce
        color: '#7cfc00', // lime green
        size: 3.5 + Math.random() * 4.5,
        alpha: 1.0,
        life: 45 + Math.floor(Math.random() * 20),
        maxLife: 65,
        isLeaf: true,
      });
    }
  }

  // Dots eaten splash effects
  private spawnPelletEatenParticles(x: number, y: number, color: string) {
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 1.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 1.2 + Math.random() * 1.5,
        alpha: 1.0,
        life: 15 + Math.floor(Math.random() * 10),
        maxLife: 25,
      });
    }
  }

  // Ghosts eaten fireworks
  private spawnGhostEatenParticles(x: number, y: number, color: string) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 / 12) * i;
      const speed = 1.2 + Math.random() * 2.0;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 2.2 + Math.random() * 2.5,
        alpha: 1.0,
        life: 30 + Math.floor(Math.random() * 10),
        maxLife: 40,
      });
    }
  }

  private spawnFireworks() {
    for (let c = 0; c < 5; c++) {
      setTimeout(() => {
        if (this.state !== GameState.LEVEL_CLEAR) return;
        const rx = CANVAS_WIDTH / 4 + Math.random() * CANVAS_WIDTH / 2;
        const ry = CANVAS_HEIGHT / 4 + Math.random() * CANVAS_HEIGHT / 3;
        const colors = ['#7cfc00', '#ffd700', '#ff3366', '#00ffd2', '#b300ff'];
        const rColor = colors[Math.floor(Math.random() * colors.length)];

        for (let i = 0; i < 20; i++) {
          const angle = (Math.PI * 2 / 20) * i;
          const speed = 1.5 + Math.random() * 2.5;
          this.particles.push({
            x: rx,
            y: ry,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: rColor,
            size: 2.5 + Math.random() * 3,
            alpha: 1.0,
            life: 40 + Math.floor(Math.random() * 15),
            maxLife: 55,
          });
        }
      }, c * 350);
    }
  }

  public addFloatingScore(x: number, y: number, text: string, color: string = '#ffd700') {
    this.floatingScores.push({
      x,
      y,
      text,
      color,
      life: 40,
      maxLife: 40,
    });
  }

  // --- CORE GAME SIMULATOR LOOP (60fps scale) ---

  public update() {
    this.tick++;
    this.frameCount++;

    // Increment time played (lazy check)
    // // game timer system
    if (this.state === GameState.PLAYING) {
      const now = Date.now();
      if (now - this.lastTimeUpdate >= 1000) {
        this.gameTime++;
        this.stats.totalTimePlayed++;
        this.lastTimeUpdate = now;
      }
    } else {
      this.lastTimeUpdate = Date.now();
    }

    // Handle background tree scrolls & fireflies
    this.bgTrees.forEach(tree => {
      // scroll
    });

    // Handle screen shake decrements
    if (this.shakeDuration > 0) {
      this.shakeDuration--;
    } else {
      this.shakeIntensity = 0;
    }

    // Filter dead elements
    this.particles = this.particles.filter(p => p.life > 0);
    this.floatingScores = this.floatingScores.filter(f => f.life > 0);

    // Update floating elements
    this.floatingScores.forEach(f => {
      f.y -= 0.6; // slide upwards
      f.life--;
    });

    // Update particle mechanics (friction + gravity friction)
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.isLeaf) {
        p.vy += 0.08; // gravity drop
        p.vx *= 0.98; // leaf fluttering friction
      }
      p.alpha = Math.max(0, p.life / p.maxLife);
      p.life--;
    });

    switch (this.state) {
      case GameState.MENU:
        this.updateMenuLogic();
        break;
      case GameState.LEVEL_CLEAR:
        this.countdownTimer--;
        if (this.countdownTimer <= 0) {
          this.state = GameState.PLAYING;
          this.initEntities();
          sound.startNormalSirenLoop();
        }
        break;
      case GameState.DYING:
        this.countdownTimer--;
        if (this.countdownTimer <= 0) {
          this.respawn();
        }
        break;
      case GameState.PAUSED:
        // frozen
        break;
      case GameState.PLAYING:
        this.updatePlayingLogic();
        break;
      case GameState.GAME_OVER:
        break;
    }
  }

  private updateMenuLogic() {
    // Demo PACMAN walking along screen bottom
    const pDemoY = CANVAS_HEIGHT - 60;
    // Just simple visual updates
  }

  private updatePlayingLogic() {
    // Handle Global Chase vs Scatter mode timers (Alternator)
    if (this.isAnyGhostScared()) {
      // pause timer incrementing scatter/chase while frightened mode is active
    } else {
      this.globalTimer++;
      this.updateGlobalGhostModes();
    }

    // 1. Move Pacman
    this.movePacman();

    // 2. Move Ghosts
    this.moveGhosts();

    // 3. Handle Interactive Bonus Items Spawns
    this.updateBonusItem();

    // 4. Character Collisions
    this.checkCollisions();
  }

  // Rotate between scatter (explore corners) and chase modes
  private updateGlobalGhostModes() {
    // Fase 1: Scatter 7 dt (420f) -> Chase 20 dt (1200f)
    // Fase 2: Scatter 7 dt (420f) -> Chase 20 dt (1200f)
    // Fase 3: Scatter 5 dt (300f) -> Chase 20 dt (1200f)
    // Fase 4: Scatter 5 dt (300f) -> Chase tak terbatas

    const curPhaseLimits = [
      420,  // Phase 0: Scatter
      1200, // Phase 1: Chase
      420,  // Phase 2: Scatter
      1200, // Phase 3: Chase
      300,  // Phase 4: Scatter
      1200, // Phase 5: Chase
      300,  // Phase 6: Scatter
      9999999, // Phase 7: Chase inf
    ];

    if (this.globalPhase < curPhaseLimits.length) {
      if (this.globalTimer >= curPhaseLimits[this.globalPhase]) {
        this.globalTimer = 0;
        this.globalPhase++;
        const nextModeIsChase = this.globalPhase % 2 === 1;

        // Apply to all non-scared and non-eaten ghosts
        this.ghosts.forEach(g => {
          if (g.mode !== GhostMode.SCARED && g.mode !== GhostMode.EATEN) {
            g.mode = nextModeIsChase ? GhostMode.CHASE : GhostMode.SCATTER;
          }
        });
      }
    }
  }

  private isAnyGhostScared(): boolean {
    return this.ghosts.some(g => g.mode === GhostMode.SCARED);
  }

  // --- ENTITY MOVEMENTS EXPLAINED (SMOOTH ROTATION) ---

  private movePacman() {
    // // player movement
    const p = this.pacman;
    if (p.dir !== Direction.NONE) {
      p.lastNonNoneDir = p.dir;
    }

    // Mouth animation speed oscillating
    if (p.mouthClosing) {
      p.mouthAngle -= 0.024;
      if (p.mouthAngle <= 0.03) p.mouthClosing = false;
    } else {
      p.mouthAngle += 0.024;
      if (p.mouthAngle >= 0.35) p.mouthClosing = true;
    }

    // Speed modifiers
    let currentSpeed = p.speed;
    if (p.speedActive) {
      if (--p.speedTimer <= 0) {
        p.speedActive = false;
        this.refreshSpeedsFromNative();
      }

      // Add trail history
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 3) p.trail.shift();
    } else {
      p.trail = [];
    }

    if (p.invincibleTime > 0) {
      p.invincibleTime--;
    }

    // Support instant 180° turns at any coordinate, without stalling on dead centers!
    const isOpposite = (d1: Direction, d2: Direction) => {
      return (d1 === Direction.LEFT && d2 === Direction.RIGHT) ||
             (d1 === Direction.RIGHT && d2 === Direction.LEFT) ||
             (d1 === Direction.UP && d2 === Direction.DOWN) ||
             (d1 === Direction.DOWN && d2 === Direction.UP);
    };

    if (p.nextDir !== Direction.NONE && (p.dir === Direction.NONE || isOpposite(p.dir, p.nextDir))) {
      if (p.dir !== Direction.NONE) {
        // Since step-registers are forward-cloned during grid changes, inverting direction requires rolling back grid tile
        p.gridX = p.gridX - (p.dir === Direction.RIGHT ? 1 : p.dir === Direction.LEFT ? -1 : 0);
        p.gridY = p.gridY - (p.dir === Direction.DOWN ? 1 : p.dir === Direction.UP ? -1 : 0);
      }
      p.dir = p.nextDir;
      p.nextDir = Direction.NONE;
    }

    // We calculate destination tile centers
    // Since pixel position is continuous, when Pacman reaches a grid intersection point, we execute the turn!
    // Grid alignment: check if pixel is aligned with cell center
    const curCellCenterX = MAZE_OFFSET_X + p.gridX * CELL_SIZE + CELL_SIZE / 2;
    const curCellCenterY = MAZE_OFFSET_Y + p.gridY * CELL_SIZE + CELL_SIZE / 2;

    // Check distance to current cell center
    const dx = p.x - curCellCenterX;
    const dy = p.y - curCellCenterY;
    const distSq = dx * dx + dy * dy;

    // If extremely close to current tile center, we are officially aligned with intersections
    if (distSq < currentSpeed * currentSpeed) {
      // Snapping perfectly to center
      p.x = curCellCenterX;
      p.y = curCellCenterY;

      // Determine next path with Input Buffering
      if (p.nextDir !== Direction.NONE) {
        const nextTile = this.getAdjacentTile(p.gridX, p.gridY, p.nextDir);
        if (this.isWalkablePacman(nextTile.col, nextTile.row)) {
          p.dir = p.nextDir;
          p.nextDir = Direction.NONE;
        }
      }

      // Check boundary wall in current direction
      const destTile = this.getAdjacentTile(p.gridX, p.gridY, p.dir);
      if (!this.isWalkablePacman(destTile.col, destTile.row)) {
        // Wall ahead! Halt movement speed
        p.dir = Direction.NONE;
      } else {
        // Move coordinates to next grid cell
        p.gridX = destTile.col;
        p.gridY = destTile.row;
      }
    }

    // Translate coordinates continuously based on Direction
    if (p.dir !== Direction.NONE) {
      switch (p.dir) {
        case Direction.UP:
          p.y -= currentSpeed;
          break;
        case Direction.DOWN:
          p.y += currentSpeed;
          break;
        case Direction.LEFT:
          p.x -= currentSpeed;
          break;
        case Direction.RIGHT:
          p.x += currentSpeed;
          break;
      }

      // Spawning beautiful swirling forest leaves behind the explorer as trail step particles!
      if (this.tick % 6 === 0) {
        let leafVal = (p.gridX + p.gridY) % 2;
        let bx = p.dir === Direction.RIGHT ? -6 : p.dir === Direction.LEFT ? 6 : 0;
        let by = p.dir === Direction.DOWN ? -6 : p.dir === Direction.UP ? 6 : 0;

        this.particles.push({
          x: p.x + bx + (Math.random() - 0.5) * 3,
          y: p.y + by + 3,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -0.3 - Math.random() * 0.5,
          color: leafVal === 0 ? '#1b4d22' : '#7cfc00', // mixture of deep moss and lawns green
          size: 1.8 + Math.random() * 2,
          alpha: 0.85,
          life: 16,
          maxLife: 16,
          isLeaf: true
        });
      }
    }

    // Handle tunnel wrap teleportation
    this.handleTunnelPort(p);

    // Consume Pellet/Dot
    this.consumePellet(p.gridX, p.gridY);
  }

  private handleTunnelPort(entity: { x: number; y: number; gridX: number; gridY: number; dir: Direction }) {
    const leftLimit = MAZE_OFFSET_X + 0 * CELL_SIZE;
    const rightLimit = MAZE_OFFSET_X + 27 * CELL_SIZE;

    if (entity.dir === Direction.LEFT && entity.x < leftLimit + 2) {
      entity.x = rightLimit + CELL_SIZE / 2;
      entity.gridX = 27;
    } else if (entity.dir === Direction.RIGHT && entity.x > rightLimit + CELL_SIZE - 2) {
      entity.x = leftLimit + CELL_SIZE / 2;
      entity.gridX = 0;
    }
  }

  private isWalkablePacman(col: number, row: number): boolean {
    if (row < 0 || row >= MAZE_ROWS || col < 0 || col >= MAZE_COLS) return false;
    const cellValue = this.maze[row][col];
    // Cannot cross walls or Ghost door (value 4)
    return cellValue === 0 || cellValue === 2 || cellValue === 3 || cellValue === 5;
  }

  private getAdjacentTile(col: number, row: number, dir: Direction): { col: number; row: number } {
    const res = { col, row };
    switch (dir) {
      case Direction.UP: res.row--; break;
      case Direction.DOWN: res.row++; break;
      case Direction.LEFT: res.col--; break;
      case Direction.RIGHT: res.col++; break;
    }
    return res;
  }

  private consumePellet(col: number, row: number) {
    if (row < 0 || row >= MAZE_ROWS || col < 0 || col >= MAZE_COLS) return;
    const cell = this.maze[row][col];

    if (cell === 2) {
      // Eat Dot
      this.maze[row][col] = 0;
      this.dotsEaten++;
      this.sessionDotsEaten++;
      this.stats.totalDotsEaten++;
      this.score += 10;
      sound.playEatDot();

      // Spawn subtle eating dots particles
      const px = MAZE_OFFSET_X + col * CELL_SIZE + CELL_SIZE / 2;
      const py = MAZE_OFFSET_Y + row * CELL_SIZE + CELL_SIZE / 2;
      this.spawnPelletEatenParticles(px, py, '#90ee90');

      // Check level clear conditions of total dots ingested
      if (this.dotsEaten >= this.totalDots) {
        this.nextLevel();
      }

      // Spawn bonus rewards on scored checks (1000, 3000, 7000 etc)
      this.checkBonusTriggers();
    } else if (cell === 3) {
      // Eat Power Pellet (Ancient Totem)
      this.maze[row][col] = 0;
      this.dotsEaten++;
      this.sessionDotsEaten++;
      this.stats.totalDotsEaten++;
      this.score += 50;
      sound.playEatPowerPellet();

      // Trigger frog speed & shield visual effects during hunt!
      this.pacman.shieldActive = true;
      this.pacman.shieldTimer = 600; // 10 seconds of active protection visuals
      this.pacman.speedActive = true;
      this.pacman.speedTimer = 600;

      // Spawn particles
      const px = MAZE_OFFSET_X + col * CELL_SIZE + CELL_SIZE / 2;
      const py = MAZE_OFFSET_Y + row * CELL_SIZE + CELL_SIZE / 2;
      this.spawnPelletEatenParticles(px, py, '#00ffd2'); // glowing teal embers

      // Active screen vibrating tremors!
      this.shakeDuration = 25;
      this.shakeIntensity = 6;

      // Spectacular floating warning indicators
      this.addFloatingScore(px, py - 14, 'SPIRIT MODE!', '#00ffd2');
      this.addFloatingScore(px, py - 28, 'JUNGLE POWER!', '#adff2f');
      const textAlert = Math.random() > 0.5 ? 'ROAR!' : 'RUN!';
      this.addFloatingScore(px, py - 42, textAlert, '#ef4444');

      // Play corresponding synthesized audios
      sound.playSpiritMode();
      setTimeout(() => {
        if (textAlert === 'ROAR!') {
          sound.playRoar();
        } else {
          sound.playRun();
        }
      }, 480);

      // Scare ghosts timers (Standard 10s at Level 1, decreasing on levels)
      let scareDuration = 600; // default 10s (600 frames)
      if (this.level >= 3 && this.level <= 4) scareDuration = 420; // 7s
      else if (this.level >= 5 && this.level <= 6) scareDuration = 300; // 5s
      else if (this.level >= 7 && this.level <= 9) scareDuration = 180; // 3s
      else if (this.level >= 10) scareDuration = 60; // 1s max difficulty!

      this.ghostCombo = 0; // reset combo multiplier
      
      this.ghosts.forEach(g => {
        if (g.mode !== GhostMode.EATEN) {
          g.mode = GhostMode.SCARED;
          g.scaredTimer = scareDuration;
        }
      });

      this.refreshSpeedsFromNative();

      sound.startPowerPelletLoop();

      if (this.dotsEaten >= this.totalDots) {
        this.nextLevel();
      }
      this.checkBonusTriggers();
    }
  }

  private checkBonusTriggers() {
    // Spawn if we hit 30% or 70% of total dots eaten, or exactly 70 or 170 dots.
    const dotTrigger1 = 70;
    const dotTrigger2 = 170;
    const pctTrigger1 = Math.floor(this.totalDots * 0.3);
    const pctTrigger2 = Math.floor(this.totalDots * 0.7);

    const isTriggered = (this.dotsEaten === dotTrigger1 ||
                         this.dotsEaten === dotTrigger2 ||
                         (pctTrigger1 > 0 && this.dotsEaten === pctTrigger1) ||
                         (pctTrigger2 > 0 && this.dotsEaten === pctTrigger2));

    if (isTriggered && !this.bonusItem.isActive) {
      let type: 'CHERRY' | 'STRAWBERRY' | 'ORANGE' | 'APPLE' | 'MELON' | 'WATERMELON' = 'CHERRY';
      let symbol = '🍒';
      let score = 100;

      if (this.level === 1) {
        type = 'CHERRY';
        symbol = '🍒';
        score = 100;
      } else if (this.level === 2) {
        type = 'STRAWBERRY';
        symbol = '🍓';
        score = 300;
      } else if (this.level === 3) {
        type = 'ORANGE';
        symbol = '🍊';
        score = 500;
      } else if (this.level === 4) {
        type = 'APPLE';
        symbol = '🍎';
        score = 700;
      } else if (this.level === 5) {
        type = 'MELON';
        symbol = '🍈';
        score = 1000;
      } else {
        type = 'WATERMELON';
        symbol = '🍉';
        score = 2000;
      }

      this.bonusItem.type = type;
      this.bonusItem.symbol = symbol;
      this.bonusItem.score = score;
      this.bonusItem.gridX = 13;
      this.bonusItem.gridY = 17; // center area of board
      this.bonusItem.isActive = true;
      this.bonusItem.timer = 600; // stays on map for 10 seconds (600 frames)
      this.bonusItem.alpha = 0; // fade in animation

      sound.playBonusSpawn();
    }
  }

  private updateBonusItem() {
    const b = this.bonusItem;
    if (!b.isActive) return;

    // Fade in
    if (b.alpha < 1.0) {
      b.alpha += 0.05;
    }

    b.timer--;
    if (b.timer <= 0) {
      b.alpha -= 0.05;
      if (b.alpha <= 0) {
        b.isActive = false;
      }
    }
  }

  // --- GHOST MOVEMENT PATHFINDING & DECISION ENGINE ---

  private moveGhosts() {
    let playBlinkSound = false;
    this.ghosts.forEach(g => {
      // 1. Check house release timings for queue queueing
      if (g.isInHouse) {
        g.houseTimer--;
        // float vertically in cage
        const centerCageY = MAZE_OFFSET_Y + GHOST_START_POSITIONS.MANTIS.r * CELL_SIZE + CELL_SIZE / 2;
        g.y = centerCageY + Math.sin(this.tick * 0.07 + g.floatOffset) * 4;
        
        if (g.houseTimer <= 0) {
          g.isInHouse = false;
          g.gridX = 13;
          g.gridY = 11; // respawn outer cage ready to chase
          g.x = MAZE_OFFSET_X + g.gridX * CELL_SIZE + CELL_SIZE / 2;
          g.y = MAZE_OFFSET_Y + g.gridY * CELL_SIZE + CELL_SIZE / 2;
          g.dir = Direction.LEFT;
        }
        return;
      }

      // 2. Handle Scared Timer reductions
      if (g.mode === GhostMode.SCARED) {
        g.scaredTimer--;
        if (g.scaredTimer < 140 && g.scaredTimer > 0 && g.scaredTimer % 12 === 0) {
          playBlinkSound = true;
        }
        if (g.scaredTimer <= 0) {
          g.mode = (this.globalPhase % 2 === 1) ? GhostMode.CHASE : GhostMode.SCATTER;
          // Look for remaining scared loops configurations
          if (!this.isAnyGhostScared()) {
            sound.startNormalSirenLoop();
          }
        }
      }

      // 3. Handle Eaten eye animations speedups
      let currentSpeed = g.speed;
      if (g.mode === GhostMode.SCARED) {
        currentSpeed *= 0.55; // slow down scared ghost by 45%
      } else if (g.mode === GhostMode.EATEN) {
        currentSpeed = 4.0; // flies exceptionally fast back to Lair
      }

      // 4. Smooth coordinate steps snapping points
      const destCellX = MAZE_OFFSET_X + g.gridX * CELL_SIZE + CELL_SIZE / 2;
      const destCellY = MAZE_OFFSET_Y + g.gridY * CELL_SIZE + CELL_SIZE / 2;
      const dx = g.x - destCellX;
      const dy = g.y - destCellY;
      const distSq = dx * dx + dy * dy;

      if (distSq < currentSpeed * currentSpeed) {
        // snaps to grid point
        g.x = destCellX;
        g.y = destCellY;

        // If returned to Ghost house during digested eaten mode, rebuild
        if (g.mode === GhostMode.EATEN && g.gridX === 13 && g.gridY === 11) {
          g.mode = GhostMode.SCATTER; // default recover
          g.isInHouse = true;
          g.houseTimer = 120; // stay caged briefly
          
          // Re-align its grid position and pixels inside the house correctly
          if (g.type === GhostType.MAMBA) {
            g.gridX = 11; g.gridY = 14;
          } else if (g.type === GhostType.JAGUAR) {
            g.gridX = 16; g.gridY = 14;
          } else if (g.type === GhostType.MANTIS) {
            g.gridX = 13; g.gridY = 14;
          } else {
            g.gridX = 13; g.gridY = 11;
            g.isInHouse = false;
          }
          
          g.x = MAZE_OFFSET_X + g.gridX * CELL_SIZE + CELL_SIZE / 2;
          g.y = MAZE_OFFSET_Y + g.gridY * CELL_SIZE + CELL_SIZE / 2;

          if (!this.isAnyGhostScared()) {
            sound.startNormalSirenLoop();
          }
          return;
        }

        // Pathfinder calculations: Select optimal adjacent walkable lane
        const optimalNextDir = this.calculateGhostNextMove(g);
        if (optimalNextDir !== Direction.NONE) {
          g.dir = optimalNextDir;
        }

        const nextTile = this.getAdjacentTile(g.gridX, g.gridY, g.dir);
        // Move coordinates
        g.gridX = nextTile.col;
        g.gridY = nextTile.row;
      }

      // Slide ghost
      if (g.dir !== Direction.NONE) {
        switch (g.dir) {
          case Direction.UP: g.y -= currentSpeed; break;
          case Direction.DOWN: g.y += currentSpeed; break;
          case Direction.LEFT: g.x -= currentSpeed; break;
          case Direction.RIGHT: g.x += currentSpeed; break;
        }
      }

      // Wrap tunnel porting
      this.handleTunnelPort(g);
    });

    if (playBlinkSound) {
      sound.playBlinkWarning();
    }
  }

  // Classic Decision Algorithm: Greedy best-first choice avoiding immediate turnaround
  private calculateGhostNextMove(g: GhostState): Direction {
    const target = this.getGhostTargetTile(g);

    // Filter valid adjoining sides
    const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    const oppositeDir = this.getOppositeDirection(g.dir);

    let bestDir = Direction.NONE;
    let minDistance = Infinity;

    directions.forEach(d => {
      // Disallow reversing directions instantly
      if (d === oppositeDir) return;

      const testTile = this.getAdjacentTile(g.gridX, g.gridY, d);
      
      // Check walkable boundaries
      if (g.mode === GhostMode.EATEN) {
        // Eaten mode allows clipping doors (value 4) to fly back to lair
        if (!this.isValidGhostTile(testTile.col, testTile.row, true)) return;
      } else {
        if (!this.isValidGhostTile(testTile.col, testTile.row, false)) return;
      }

      // Compute distances
      const tx = testTile.col;
      const ty = testTile.row;
      const dcol = tx - target.col;
      const drow = ty - target.row;
      const distSq = dcol * dcol + drow * drow; // Euclidean square comparison

      if (distSq < minDistance) {
        minDistance = distSq;
        bestDir = d;
      }
    });

    // If no forward path is possible (i.e., hit a dead end), allow backing up
    if (bestDir === Direction.NONE) {
      bestDir = oppositeDir;
    }

    return bestDir;
  }

  private isValidGhostTile(col: number, row: number, allowLair: boolean): boolean {
    if (row < 0 || row >= MAZE_ROWS || col < 0 || col >= MAZE_COLS) return false;
    const cellValue = this.maze[row][col];
    if (cellValue === 1) return false; // Wall
    if (cellValue === 4 && !allowLair) return false; // Lair gate blocking active ghosts
    return true;
  }

  private getOppositeDirection(dir: Direction): Direction {
    switch (dir) {
      case Direction.UP: return Direction.DOWN;
      case Direction.DOWN: return Direction.UP;
      case Direction.LEFT: return Direction.RIGHT;
      case Direction.RIGHT: return Direction.LEFT;
      default: return Direction.NONE;
    }
  }

  // --- CORE GHOST CHASE TARGET PATHFINDING ALGORITHMS ---

  private getGhostTargetTile(g: GhostState): { row: number; col: number } {
    if (g.mode === GhostMode.EATEN) {
      // Eaten ghosts always target the ghost house entry door
      return { row: 11, col: 13 };
    }

    if (g.mode === GhostMode.SCARED) {
      // Scared ghosts wander towards random coordinates away from Pacman
      return {
        row: Math.abs(MAZE_ROWS - 1 - this.pacman.gridY),
        col: Math.abs(MAZE_COLS - 1 - this.pacman.gridX)
      };
    }

    if (g.mode === GhostMode.SCATTER) {
      return g.scatterTarget;
    }

    // CHASE BEHAVIORS (Standard Pacman emulation)
    const p = this.pacman;

    switch (g.type) {
      case GhostType.VIPER:
        // Blinky: direct pursue Pacman
        return { row: p.gridY, col: p.gridX };

      case GhostType.MAMBA:
        // Pinky: 4 tiles ahead of Pacman
        return this.getTileAhead(p.gridX, p.gridY, p.dir, 4);

      case GhostType.JAGUAR: {
        // Inky: Vector calculation from Viper
        const viper = this.ghosts.find(g => g.type === GhostType.VIPER)!;
        const offsetPt = this.getTileAhead(p.gridX, p.gridY, p.dir, 2);
        
        const vecX = offsetPt.col - viper.gridX;
        const vecY = offsetPt.row - viper.gridY;

        return {
          row: viper.gridY + vecY * 2,
          col: viper.gridX + vecX * 2
        };
      }

      case GhostType.MANTIS: {
        // Clyde: pursues if distance is > 8 tiles, otherwise runs to bottom-left corner
        const dx = g.gridX - p.gridX;
        const dy = g.gridY - p.gridY;
        const distSq = dx * dx + dy * dy;

        if (distSq > 64) { // 8 tiles (squared)
          return { row: p.gridY, col: p.gridX };
        } else {
          return g.scatterTarget; // Bottom left corner
        }
      }

      default:
        return { row: p.gridY, col: p.gridX };
    }
  }

  private getTileAhead(col: number, row: number, dir: Direction, amt: number): { col: number; row: number } {
    const res = { col, row };
    switch (dir) {
      case Direction.UP:
        res.row -= amt;
        // Pacman original Inky vector overflow bug replica to maintain high fidelity:
        // UP also offsets 4 units left originally! (optional, we'll keep it pure)
        break;
      case Direction.DOWN: res.row += amt; break;
      case Direction.LEFT: res.col -= amt; break;
      case Direction.RIGHT: res.col += amt; break;
    }
    return res;
  }

  // --- COLLISION VERIFIER ---

  private checkCollisions() {
    // // collision detection
    const p = this.pacman;

    // A. Bonus Item checks (Pacman collision with Fruit)
    if (this.bonusItem.isActive) {
      const bDistCol = Math.abs(p.gridX - this.bonusItem.gridX);
      const bDistRow = Math.abs(p.gridY - this.bonusItem.gridY);
      
      if (bDistCol < 0.9 && bDistRow < 0.9) {
        this.bonusItem.isActive = false;
        this.score += this.bonusItem.score;
        this.addFloatingScore(p.x, p.y - 12, `+${this.bonusItem.score} ${this.bonusItem.type}`, '#ffe100');
        sound.playBonusEat();
      }
    }

    // B. Ghost Collisions checks
    this.ghosts.forEach(g => {
      if (g.isInHouse) return;

      // Distance checking
      const px = p.x;
      const py = p.y;
      const gx = g.x;
      const gy = g.y;

      const dist = Math.sqrt((px - gx) * (px - gx) + (py - gy) * (py - gy));

      // Standard collision radius is half character width (~8px)
      if (dist < 10) {
        if (g.mode === GhostMode.SCARED) {
          // Pacman eats Ghost!
          g.mode = GhostMode.EATEN;
          g.scaredTimer = 0;
          
          this.ghostCombo++;
          this.ghostsEaten++;
          this.stats.totalGhostsEaten++;

          // Combo rewards values: 200 -> 400 -> 800 -> 1600
          const pointsEarned = 200 * Math.pow(2, Math.min(3, this.ghostCombo - 1));
          this.score += pointsEarned;

          // Check for Extra Life thresholds (10000 points)
          this.checkExtraLifeReward();

          this.addFloatingScore(g.x, g.y, `+${pointsEarned}`, '#00ffd2');
          sound.playEatGhost();

          // Spawn fireworks bubbles
          this.spawnGhostEatenParticles(g.x, g.y, g.color);
        } else if (g.mode !== GhostMode.EATEN) {
          // Ghost eats Pacman! Check brief immunity frame first
          if (p.invincibleTime <= 0) {
            this.handlePacmanDeath();
          }
        }
      }
    });

    this.checkExtraLifeReward();
  }

  private checkExtraLifeReward() {
    // Award 1 extra life at 10,000 points
    if (this.score >= 10000 && this.score - 10000 < 50) {
      if (this.pacman.lives < 5) {
        this.pacman.lives++;
        this.addFloatingScore(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40, 'EXTRA LIFE!', '#7cfc00');
        sound.playExtraLife();
      }
    }
  }

  // Key controller handlers
  public setKeys(keys: { [key: string]: boolean }) {
    this.keysPressed = keys;
  }
}
