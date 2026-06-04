import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './gameEngine';
import { GameState, Direction, LeaderboardEntry } from './types';
import { sound } from './soundManager';
import {
  drawJungleBackground,
  drawFireflies,
  drawMaze,
  drawMist,
  drawDotsAndPellets,
  drawPacman,
  drawGhost,
  drawBonusItem,
  drawScreenOverlayEffects,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  MAZE_OFFSET_X,
  MAZE_OFFSET_Y
} from './canvasDrawing';
import { CELL_SIZE } from './mazeData';
// @ts-expect-error - Vite handles PNG imports correctly as strings/urls at build-time
import templeBg from './assets/images/dark_temple_bk_1779708790298.png';

// Subcomponents
import Dpad from './components/Dpad';
import Leaderboard from './components/Leaderboard';
import HowToPlay from './components/HowToPlay';

// Lucide Icons
import {
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  BookOpen,
  Trophy,
  Pause,
  Heart,
  ChevronRight,
  Leaf,
  Award,
  Clock,
  Skull,
  Compass
} from 'lucide-react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());
  const keysPressedRef = useRef<{ [key: string]: boolean }>({});

  // React-synced stats to prevent layout reflows and separate UI overlay rendering
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [lives, setLives] = useState<number>(3);
  const [volume, setVolume] = useState<number>(80);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playerName, setPlayerName] = useState<string>('');
  const [leaderboardSaved, setLeaderboardSaved] = useState<boolean>(false);

  // Stats tracking for Game Over
  const [gameOverStats, setGameOverStats] = useState({
    dots: 0,
    ghosts: 0,
    time: '00:00',
    lvl: 1
  });

  // Touch device detection
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  // Initialize and check touch availability
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    setHighScore(engineRef.current.highScore);
    setIsMuted(sound.isMuted());
    setVolume(sound.getVolume());

    // Keyboard event listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      const eCode = e.code;
      const eKey = e.key.toLowerCase();
      keysPressedRef.current[eCode] = true;

      const engine = engineRef.current;

      // Directions mapping
      if (engine.state === GameState.PLAYING) {
        if (eCode === 'ArrowUp' || eCode === 'KeyW' || eKey === 'w' || eKey === 'arrowup') {
          e.preventDefault();
          engine.pacman.nextDir = Direction.UP;
        } else if (eCode === 'ArrowDown' || eCode === 'KeyS' || eKey === 's' || eKey === 'arrowdown') {
          e.preventDefault();
          engine.pacman.nextDir = Direction.DOWN;
        } else if (eCode === 'ArrowLeft' || eCode === 'KeyA' || eKey === 'a' || eKey === 'arrowleft') {
          e.preventDefault();
          engine.pacman.nextDir = Direction.LEFT;
        } else if (eCode === 'ArrowRight' || eCode === 'KeyD' || eKey === 'd' || eKey === 'arrowright') {
          e.preventDefault();
          engine.pacman.nextDir = Direction.RIGHT;
        }
      }

      // Action Keys toggles
      if (eCode === 'KeyP' || eKey === 'p') {
        e.preventDefault();
        togglePause();
      } else if (eCode === 'KeyM' || eKey === 'm') {
        e.preventDefault();
        handleMuteToggle();
      } else if (eCode === 'KeyR' || eKey === 'r') {
        e.preventDefault();
        handleRestart();
      } else if (eCode === 'Space' || eKey === ' ' || eKey === 'enter') {
        e.preventDefault();
        if (engine.state === GameState.MENU) {
          handlePlayGame();
        } else if (engine.state === GameState.LEVEL_CLEAR) {
          engine.countdownTimer = 0; // skip level clear animation
        }
      } else if (eKey === 'escape') {
        e.preventDefault();
        if (engine.state === GameState.HOW_TO_PLAY || engine.state === GameState.LEADERBOARD) {
          handleMenuExit();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Butter-Smooth Game Loops (RequestAnimationFrame pipeline)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    // Cache sync logs to heavily optimize React updates
    let cacheState = engineRef.current.state;
    let cacheScore = -1;
    let cacheHighScore = -1;
    let cacheLevel = -1;
    let cacheLives = -1;

    let lastTime = Date.now();
    const frameDuration = 1000 / 60; // Locked 60 FPS (~16.67ms per frame)
    let accumulator = 0;

    const gameLoop = () => {
      const currentTime = Date.now();
      
      let elapsed = currentTime - lastTime;
      if (elapsed < 0) elapsed = 0;
      if (elapsed > 1000) {
        elapsed = frameDuration; // Prevent giant jumps/freeze spikes when tab is backgrounded
      }
      lastTime = currentTime;

      accumulator += elapsed;

      const engine = engineRef.current;

      // Step physics and updates strictly at 60 FPS rate
      while (accumulator >= frameDuration) {
        engine.update();
        accumulator -= frameDuration;
      }

      // Render the current scene
      renderScene(ctx, engine);

      // React sync check blocks (highly responsive but low rendering overhead)
      if (engine.state !== cacheState) {
        setGameState(engine.state);
        cacheState = engine.state;

        // Reset details if Game Over state is triggered
        if (engine.state === GameState.GAME_OVER) {
          const m = Math.floor(engine.gameTime / 60);
          const s = engine.gameTime % 60;
          const fmtTime = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

          setGameOverStats({
            dots: engine.sessionDotsEaten,
            ghosts: engine.ghostsEaten,
            time: fmtTime,
            lvl: engine.level
          });
          setLeaderboardSaved(false);
          setPlayerName('');
        }
      }

      if (engine.score !== cacheScore) {
        setScore(engine.score);
        cacheScore = engine.score;
      }

      if (engine.highScore !== cacheHighScore) {
        setHighScore(engine.highScore);
        cacheHighScore = engine.highScore;
      }

      if (engine.level !== cacheLevel) {
        setLevel(engine.level);
        cacheLevel = engine.level;
      }

      if (engine.pacman.lives !== cacheLives) {
        setLives(engine.pacman.lives);
        cacheLives = engine.pacman.lives;
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, []);

  // Main canvas renderer callback combining layers of backdrops, paths, particles and overlay
  const renderScene = (ctx: CanvasRenderingContext2D, engine: GameEngine) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Dynamic screen shake offset translates
    ctx.save();
    if (engine.shakeDuration > 0) {
      const rx = (Math.random() - 0.5) * engine.shakeIntensity;
      const ry = (Math.random() - 0.5) * engine.shakeIntensity;
      ctx.translate(rx, ry);
    }

    // Layer 1: Parallax deep forest nighttime background
    drawJungleBackground(ctx, engine.bgTrees, engine.tick);

    // Layer 2: Glowing fireflies (kunang-kunang)
    drawFireflies(ctx, engine.fireflies, engine.tick);

    // Layer 3: Misty jungle vapors কম্পোজিশন
    drawMist(ctx, engine.tick);

    // Only render game elements (maze, food, players) if NOT in the main menu
    if (engine.state !== GameState.MENU) {
      // Layer 4: Maze corridors
      drawMaze(ctx, engine.maze, engine.tick, engine.level);

      // Layer 5: Ingestible glowing items (dots and Golden pulsing seeds)
      drawDotsAndPellets(ctx, engine.maze, engine.tick);

      // Layer 6: Dynamic visual bonus levels fruits
      drawBonusItem(ctx, engine.bonusItem, engine.tick);

      // Layer 7: Glowing particles
      engine.particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.isLeaf) {
          // Draw triangular leaf shapes
          ctx.beginPath();
          const size = p.size;
          ctx.moveTo(p.x, p.y - size / 1.5);
          ctx.lineTo(p.x + size / 2, p.y + size / 2);
          ctx.lineTo(p.x - size / 2, p.y + size / 2);
          ctx.closePath();
          ctx.fill();
        } else {
          // Round embers
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Layer 8: Pacman explorer frog characters
      if (engine.state !== GameState.DYING) {
        drawPacman(ctx, engine.pacman);
      }

      // Layer 9: Jungle Ghosts
      engine.ghosts.forEach(g => {
        drawGhost(ctx, g, engine.tick);
      });

      // Layer 10: Score floating markers
      engine.floatingScores.forEach(f => {
        ctx.save();
        ctx.globalAlpha = f.life / f.maxLife;
        ctx.fillStyle = f.color;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        
        // text pop shadows
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;

        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      });

      // Layer 11: HUD top elements
      drawHUDTexts(ctx, engine);
    }

    ctx.restore();

    // Layer 12: Vignette screen darkness & CRT scanlines simulation
    drawScreenOverlayEffects(ctx);
  };

  // Draw HUD Top bar details onto Canvas directly to keep pixel precision centered
  const drawHUDTexts = (ctx: CanvasRenderingContext2D, engine: GameEngine) => {
    ctx.save();

    // Top Header background panel
    ctx.fillStyle = 'rgba(0, 10, 0, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 70);
    ctx.strokeStyle = '#163e16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.lineTo(CANVAS_WIDTH, 70);
    ctx.stroke();

    // Game Brand Title (left side)
    ctx.fillStyle = '#7cfc00';
    ctx.font = 'bold 16px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌿 JUNGLE PAC-MAN', 25, 41);

    // High score indicator (rigth side)
    ctx.fillStyle = '#ffdd00';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`HI-SCORE`, CANVAS_WIDTH - 25, 29);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(engine.highScore.toLocaleString().padStart(6, '0'), CANVAS_WIDTH - 25, 49);

    // Bottom Footer panel boundaries
    const botHUDY = CANVAS_HEIGHT - 60;
    ctx.fillStyle = 'rgba(0, 10, 0, 0.72)';
    ctx.fillRect(0, botHUDY, CANVAS_WIDTH, 60);
    ctx.beginPath();
    ctx.moveTo(0, botHUDY);
    ctx.lineTo(CANVAS_WIDTH, botHUDY);
    ctx.stroke();

    // Draw active Power Up Bar progress under top header
    if (engine.pacman.shieldActive && engine.pacman.shieldTimer > 0) {
      const barWidth = 120;
      const barHeight = 8;
      const barX = 25;
      const barY = 51;

      // Container
      ctx.fillStyle = '#0a1a0a';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      // Value percentage
      const ratio = engine.pacman.shieldTimer / 600;
      ctx.fillStyle = '#7cfc00';
      ctx.fillRect(barX, barY, barWidth * ratio, barHeight);

      // Icon details
      ctx.fillStyle = '#7cfc00';
      ctx.font = '8px "JetBrains Mono", monospace';
      ctx.fillText(`🛡 SHIELD ${(engine.pacman.shieldTimer / 60).toFixed(1)}s`, barX + barWidth + 8, barY + 7);
    }

    ctx.restore();
  };

  // --- BUTTON CLICKS ACTIONS ---

  const handlePlayGame = () => {
    // Initiate audio on click loop fallback for Chrome/Safari blocks
    sound.startNormalSirenLoop();
    window.focus();

    const engine = engineRef.current;
    engine.resetGame();
    engine.state = GameState.PLAYING;
    setGameState(GameState.PLAYING);
  };

  const togglePause = () => {
    const engine = engineRef.current;
    if (engine.state === GameState.PLAYING) {
      engine.state = GameState.PAUSED;
      sound.stopLoops();
    } else if (engine.state === GameState.PAUSED) {
      engine.state = GameState.PLAYING;
      sound.startNormalSirenLoop();
    }
    setGameState(engine.state);
  };

  const handleMuteToggle = () => {
    const isNowMuted = sound.toggleMute();
    setIsMuted(isNowMuted);
  };

  const handleRestart = () => {
    window.focus();
    const engine = engineRef.current;
    engine.resetGame();
    engine.state = GameState.PLAYING;
    setGameState(GameState.PLAYING);
    sound.startNormalSirenLoop();
  };

  const handleMenuExit = () => {
    window.focus();
    const engine = engineRef.current;
    engine.state = GameState.MENU;
    setGameState(GameState.MENU);
    sound.stopLoops();
  };

  const handleDirectionPress = (dir: Direction) => {
    window.focus();
    const engine = engineRef.current;
    if (engine.state === GameState.PLAYING) {
      engine.pacman.nextDir = dir;
    }
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (leaderboardSaved || !playerName.trim()) return;

    engineRef.current.saveLeaderboardEntry(playerName);
    setLeaderboardSaved(true);
  };

  return (
    <div id="main-view-wrapper" onClick={() => window.focus()} className="min-h-screen bg-[#1f3b2c] text-white flex flex-col items-center justify-center p-3 select-none outline-none" tabIndex={0}>
      
      {/* Outer Card frame Container */}
      <div id="game-frame" className="relative flex flex-col items-center w-full max-w-[620px] bg-[#041004] border-2 border-green-950/80 rounded-none p-4 shadow-[0_0_50px_rgba(0,35,0,0.6)]">
        
        {/* React State indicators Header */}
        <div className="w-full flex justify-between items-center px-2 mb-3 text-xs font-mono select-none">
          <div className="flex gap-4 items-center">
            <span className="flex items-center gap-1.5 bg-[#0a230a] text-green-300 px-2.5 py-1 rounded-lg border border-green-900/40">
              <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
              <span className="text-white font-bold">{lives} NYAWA</span>
            </span>

            <span className="flex items-center gap-1 bg-green-950/40 text-green-400 px-2.5 py-1 rounded-lg">
              SKOR: <span className="text-yellow-400 font-bold ml-1">{score.toLocaleString()}</span>
            </span>
          </div>

          <div className="flex gap-3 items-center">
            {/* Audio controllers */}
            <button
              onClick={handleMuteToggle}
              className="p-1.5 bg-green-950/40 text-green-400 border border-green-900/30 rounded-lg hover:bg-green-800 hover:text-white transition cursor-pointer"
              title="Toggle Mute (M)"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {gameState === GameState.PLAYING && (
              <button
                onClick={togglePause}
                className="flex items-center gap-1 bg-[#0a230a] text-green-300 px-2.5 py-1 rounded-lg border border-green-900/40 hover:bg-green-800 transition cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" /> PAUSE
              </button>
            )}

            <span className="font-bold text-yellow-500 bg-[#162516] px-2.5 py-1 rounded-lg">
              LEVEL {level.toString().padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Dynamic HTML5 Canvas Frame with viewport responsiveness */}
        <div id="canvas-wrapper" className="relative overflow-hidden rounded-none border-2 border-[#133513] bg-[#040804] w-full max-w-[600px] aspect-[5/6] select-none">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full block cursor-crosshair"
          />

          {/* INTERACTIVE OVERLAYS DEPENDING ON STATE */}

          {/* 1. MAIN MENU SCREEN Overlay */}
          {gameState === GameState.MENU && (
            <div 
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-20 select-none overflow-hidden temple-menu-bg"
            >
              {/* Drifting HTML5 Cinematic Atmospheric Fog Layers */}
              {/* Layer Kabut HTML 1 */}
              <div 
                className="absolute inset-0 pointer-events-none z-0 mix-blend-screen scale-125 animate-fog-1 opacity-60 filter blur-2xl animate-pulse"
                style={{
                  background: 'radial-gradient(circle at 30% 40%, rgba(120, 240, 120, 0.35) 0%, rgba(60, 120, 60, 0.15) 45%, transparent 70%)'
                }}
              />
              {/* Layer Kabut HTML 2 */}
              <div 
                className="absolute inset-0 pointer-events-none z-0 mix-blend-screen scale-150 animate-fog-2 opacity-50 filter blur-[32px]"
                style={{
                  background: 'radial-gradient(circle at 70% 60%, rgba(100, 220, 100, 0.30) 0%, rgba(50, 110, 50, 0.10) 50%, transparent 80%)'
                }}
              />
              {/* Layer Kabut HTML 3 (menyatu dari bawah) */}
              <div 
                className="absolute bottom-0 left-0 right-0 h-1/2 pointer-events-none z-10 mix-blend-screen opacity-55 filter blur-3xl"
                style={{
                  background: 'linear-gradient(to top, rgba(60, 160, 60, 0.40) 0%, transparent 100%)'
                }}
              />

              {/* Menu Content Wrapper - Relative z-10 ensures it is crisp and clickable over the fog */}
              <div className="relative z-20 flex flex-col items-center justify-center">
                <span className="text-[#f4d35e] bg-green-950/45 border border-[#2d5a27] font-mono text-[9px] px-3 py-1 rounded-full uppercase tracking-widest mb-3.5 antialiased shadow-sm animate-pulse">
                  PETUALANGAN RIMBA LIAR KUNO
                </span>

                {/* Highly polished visual layout of the brand title with symmetrical flanking leaf decorations */}
                <div className="relative flex items-center justify-center w-full max-w-lg mx-auto py-1.5 mb-5 select-none gap-4 md:gap-6">
                  {/* Symmetrical Left Leaf Branch, pointing beautifully towards the text */}
                  <div className="w-12 h-12 md:w-14 md:h-14 flex-shrink-0 transform -rotate-[20deg] drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)] animate-pulse">
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                      {/* Main Branch Stem */}
                      <path d="M25,85 C40,65 50,45 75,15" stroke="#bef264" strokeWidth="6" strokeLinecap="round" fill="none" />
                      {/* Leaf 1: Terminal */}
                      <path d="M75,15 C80,5 92,12 85,25 C75,32 70,22 75,15 Z" fill="#bef264" stroke="#166534" strokeWidth="1.5" />
                      <path d="M75,15 Q80,20 85,25" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 2: Right Top */}
                      <path d="M62,32 C75,25 82,35 73,45 C65,48 58,40 62,32 Z" fill="#a3e635" stroke="#166534" strokeWidth="1.5" />
                      <path d="M62,32 Q68,38 73,45" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 3: Left Top */}
                      <path d="M54,42 C40,35 34,45 42,55 C50,58 55,50 54,42 Z" fill="#bef264" stroke="#166534" strokeWidth="1.5" />
                      <path d="M54,42 Q48,48 42,55" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 4: Right Bottom */}
                      <path d="M46,54 C58,48 65,58 56,68 C48,70 42,62 46,54 Z" fill="#84cc16" stroke="#166534" strokeWidth="1.5" />
                      <path d="M46,54 Q51,61 56,68" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 5: Left Bottom */}
                      <path d="M38,64 C24,57 18,67 26,77 C34,80 39,72 38,64 Z" fill="#a3e635" stroke="#166534" strokeWidth="1.5" />
                      <path d="M38,64 Q32,70 26,77" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    </svg>
                  </div>

                  {/* Centered Title Words Wrapper */}
                  <div className="flex flex-col items-center justify-center text-center">
                    <span className="text-4xl md:text-5xl lg:text-6xl font-black tracking-widest text-[#f4d35e] text-transparent bg-clip-text bg-gradient-to-b from-[#fff299] via-[#f4d35e] to-[#bf8e04] drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] pr-1 font-serif select-none">
                      PACMAZE
                    </span>
                    <span className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-wider text-[#f4d35e] text-transparent bg-clip-text bg-gradient-to-b from-[#fff299] via-[#f4d35e] to-[#bf8e04] drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] font-serif mt-1.5 select-none uppercase">
                      JUNGLE ESCAPE
                    </span>
                  </div>

                  {/* Symmetrical Right Leaf Branch (Symmetrically flipped scale-x-[-1]) */}
                  <div className="w-12 h-12 md:w-14 md:h-14 flex-shrink-0 transform scale-x-[-1] -rotate-[20deg] drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)] animate-pulse" style={{ animationDelay: '0.4s' }}>
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                      {/* Main Branch Stem */}
                      <path d="M25,85 C40,65 50,45 75,15" stroke="#bef264" strokeWidth="6" strokeLinecap="round" fill="none" />
                      {/* Leaf 1: Terminal */}
                      <path d="M75,15 C80,5 92,12 85,25 C75,32 70,22 75,15 Z" fill="#bef264" stroke="#166534" strokeWidth="1.5" />
                      <path d="M75,15 Q80,20 85,25" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 2: Right Top */}
                      <path d="M62,32 C75,25 82,35 73,45 C65,48 58,40 62,32 Z" fill="#a3e635" stroke="#166534" strokeWidth="1.5" />
                      <path d="M62,32 Q68,38 73,45" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 3: Left Top */}
                      <path d="M54,42 C40,35 34,45 42,55 C50,58 55,50 54,42 Z" fill="#bef264" stroke="#166534" strokeWidth="1.5" />
                      <path d="M54,42 Q48,48 42,55" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 4: Right Bottom */}
                      <path d="M46,54 C58,48 65,58 56,68 C48,70 42,62 46,54 Z" fill="#84cc16" stroke="#166534" strokeWidth="1.5" />
                      <path d="M46,54 Q51,61 56,68" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* Leaf 5: Left Bottom */}
                      <path d="M38,64 C24,57 18,67 26,77 C34,80 39,72 38,64 Z" fill="#a3e635" stroke="#166534" strokeWidth="1.5" />
                      <path d="M38,64 Q32,70 26,77" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    </svg>
                  </div>
                </div>

                <p 
                  className="text-sm text-green-300/90 italic font-bold max-w-sm mt-1 mb-6 select-none tracking-[0.06em] leading-relaxed"
                  style={{ fontFamily: '"Spectral", "Georgia", serif' }}
                >
                  "Find the hidden treasure and escape the ancient jungle maze."
                </p>

                <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                  {/* Play Button */}
                  <button
                    onClick={handlePlayGame}
                    className="flex items-center justify-center gap-2 w-full py-3.5 bg-[#2d5a27] text-[#f4d35e] text-base font-black tracking-wider rounded-xl hover:bg-[#3d7a35] hover:text-white shadow-[0_4px_16px_rgba(10,35,10,0.9)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer select-none border border-green-800/40"
                  >
                    <Play className="w-5 h-5 fill-current" /> START GAME <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Sub-buttons info and dashboard */}
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setGameState(GameState.HOW_TO_PLAY)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#2d5a27] border border-green-800/30 text-[#f4d35e] rounded-lg hover:bg-[#3d7a35] hover:text-white font-bold text-xs hover:scale-105 active:scale-95 shadow-[0_4px_10px_rgba(10,35,10,0.7)] transition-all duration-300 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Cara Main
                    </button>

                    <button
                      onClick={() => setGameState(GameState.LEADERBOARD)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#2d5a27] border border-green-800/30 text-[#f4d35e] rounded-lg hover:bg-[#3d7a35] hover:text-white font-bold text-xs hover:scale-105 active:scale-95 shadow-[0_4px_10px_rgba(10,35,10,0.7)] transition-all duration-300 cursor-pointer"
                    >
                      <Trophy className="w-3.5 h-3.5" /> Leaderboard
                    </button>
                  </div>
                </div>

                {/* High score footer */}
                <div className="mt-8 text-[10px] text-green-400 font-mono tracking-wider">
                  HI-SCORE SEPANJANG MASA: <span className="text-yellow-400 font-bold font-mono">{highScore.toLocaleString()}</span>
                </div>

                {/* Group credit */}
                <div className="mt-3 text-[10px] text-zinc-400 font-serif tracking-widest uppercase">
                  Created by Kelompok Pause Kom C
                </div>
              </div>
            </div>
          )}

          {/* 2. HOW TO PLAY SCREEN Overlay */}
          {gameState === GameState.HOW_TO_PLAY && (
            <div className="absolute inset-0 bg-[#000000]/90 flex flex-col items-center justify-center p-6 z-20 overflow-y-auto">
              <HowToPlay onBack={handleMenuExit} />
            </div>
          )}

          {/* 3. LEADERBOARD SCREEN Overlay */}
          {gameState === GameState.LEADERBOARD && (
            <div className="absolute inset-0 bg-[#000000]/90 flex flex-col items-center justify-center p-6 z-20 overflow-y-auto">
              <Leaderboard onBack={handleMenuExit} />
            </div>
          )}

          {/* 4. PAUSE SCREEN Overlay */}
          {gameState === GameState.PAUSED && (
            <div className="absolute inset-0 bg-[#000000]/80 flex flex-col items-center justify-center p-6 text-center z-20 font-sans">
              <Pause className="w-12 h-12 text-green-400 animate-pulse mb-3" />
              <h2 className="text-2xl font-black font-serif tracking-wide text-green-300">
                PERMAINAN DITINGGALKAN
              </h2>
              <p className="text-xs text-green-200/50 max-w-xs mt-1 mb-8">
                Hutan rimba sedang tertidur sementara waktu.
              </p>

              <div className="flex flex-col gap-2 w-full max-w-[200px]">
                <button
                  onClick={togglePause}
                  className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-green-950 font-bold rounded-xl transition cursor-pointer"
                >
                  LANJUTKAN
                </button>
                <button
                  onClick={handleRestart}
                  className="w-full py-2.5 bg-green-950 hover:bg-green-900 text-green-300 border border-green-900/40 font-bold rounded-xl transition cursor-pointer"
                >
                  START ULANG
                </button>
                <button
                  onClick={handleMenuExit}
                  className="w-full py-2 bg-transparent text-green-500 hover:text-green-300 text-xs mt-4 underline transition cursor-pointer"
                >
                  Ke Menu Utama
                </button>
              </div>
            </div>
          )}

          {/* 5. LEVEL OVER/LEVEL CLEAR SCREEN Overlay */}
          {gameState === GameState.LEVEL_CLEAR && (
            <div className="absolute inset-0 bg-green-950/25 flex flex-col items-center justify-center p-6 text-center z-20">
              <Trophy className="w-12 h-12 text-yellow-400 animate-bounce mb-4" />
              <span className="text-[10px] text-yellow-400 font-bold font-mono uppercase tracking-widest mb-1.5">
                Kemenangan Sari Hutan!
              </span>
              <h1 className="text-4xl font-extrabold text-green-300 drop-shadow-[0_0_15px_rgba(0,255,100,0.5)]">
                LEVEL SELESAI!
              </h1>
              <p className="text-xs text-white/80 max-w-xs mt-2 font-mono">
                Menuju tantangan rimba berikutnya...
              </p>
            </div>
          )}

          {/* 6. GAME OVER SCREEN Overlay */}
          {gameState === GameState.GAME_OVER && (
            <div className="absolute inset-0 bg-[#1a0505]/92 flex flex-col items-center justify-center p-6 z-25 overflow-y-auto">
              
              <div className="flex flex-col items-center text-center max-w-sm w-full">
                <Skull className="w-12 h-12 text-red-500 animate-bounce mb-3" />
                <h1 className="text-3xl font-black font-serif text-red-500 tracking-wider">
                  PETUALANGAN BERAKHIR
                </h1>
                <p className="text-xs text-red-300/60 mt-1 mb-6">
                  Sang penjelajah tersesat selamanya di dalam rimba liar...
                </p>

                {/* Score and Stats block */}
                <div className="w-full bg-[#050000] border border-red-950/60 rounded-xl p-3 mb-6 flex flex-col gap-2.5 font-mono text-xs text-red-200">
                  <div className="flex justify-between border-b border-red-950/40 pb-1.5">
                    <span>SKOR AKHIR:</span>
                    <span className="text-yellow-400 font-bold">{score.toLocaleString()}</span>
                  </div>
                  {score >= highScore && score > 0 && (
                    <div className="text-center font-bold text-yellow-500 blinking-text mb-1">
                      🏆 NEW HIGH SCORE! 🏆
                    </div>
                  )}
                  <div className="flex justify-between text-[11px] text-red-300/80">
                    <span className="flex items-center gap-1"><Award className="w-3.5 h-3.5" /> LEVEL:</span>
                    <span>LVL {gameOverStats.lvl}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-red-300/80">
                    <span className="flex items-center gap-1"><Leaf className="w-3.5 h-3.5" /> BUAH DIDAPAT:</span>
                    <span>{gameOverStats.dots}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-red-300/80">
                    <span className="flex items-center gap-1"><Compass className="w-3.5 h-3.5" /> PREDATOR DIKALAHKAN:</span>
                    <span>{gameOverStats.ghosts}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-red-300/80">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> WAKTU JELAJAH:</span>
                    <span>{gameOverStats.time}</span>
                  </div>
                </div>

                {/* Leaderboard Submit Form */}
                <form onSubmit={handleSaveScore} className="w-full flex flex-col gap-2 mb-6">
                  <label className="text-left text-[11px] text-green-400 font-bold mb-1 block">
                    {leaderboardSaved ? '✓ SKOR TERSIMPANKAN!' : 'MASUKKAN NAMA LEADERBOARD (Maks 10):'}
                  </label>
                  {!leaderboardSaved ? (
                     <div className="flex gap-2">
                      <input
                        type="text"
                        value={playerName}
                        maxLength={10}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="NAMA ANDA"
                        className="flex-1 px-3 py-2 bg-red-950/20 border border-red-900/40 text-green-300 font-mono rounded-lg focus:outline-none focus:border-green-400 uppercase text-xs"
                      />
                      <button
                        type="submit"
                        disabled={!playerName.trim()}
                        className="px-4 py-2 bg-green-700 hover:bg-green-600 disabled:opacity-50 text-green-950 font-bold rounded-lg transition text-xs cursor-pointer"
                      >
                        SIMPAN
                      </button>
                    </div>
                  ) : (
                    <div className="p-2 bg-green-950/25 border border-green-900/45 rounded-lg text-xs text-green-300 text-center font-bold">
                      Skor Anda telah ditambahkan ke Leaderboard!
                    </div>
                  )}
                </form>

                <div className="flex gap-2 w-full">
                  <button
                    onClick={handleRestart}
                    className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-green-600 hover:bg-green-500 text-green-950 font-bold rounded-xl transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> RESTART (R)
                  </button>
                  <button
                    onClick={handleMenuExit}
                    className="flex-1 py-3 bg-[#110202] text-xs font-bold text-red-400 border border-red-900/30 rounded-xl hover:bg-[#220404] transition cursor-pointer"
                  >
                    MENU UTAMA
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Dynamic Responsiveness Controls Virtual Dpad for Touch Devices */}
        {(isTouchDevice || gameState === GameState.PLAYING) && (
          <div className="w-full flex flex-col items-center mt-3 border-t border-green-950/20 pt-3">
            <span className="text-[10px] text-green-600/60 font-mono block mb-2">
              KONTROL SENTUH LAYAR
            </span>
            <Dpad onPress={handleDirectionPress} />
          </div>
        )}

      </div>

    </div>
  );
}
