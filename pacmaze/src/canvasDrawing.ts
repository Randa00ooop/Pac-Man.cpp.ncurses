import { Direction, GhostType, GhostMode, GhostState, PacmanState, Firefly, BonusItem } from './types';
import { CELL_SIZE } from './mazeData';

export const CANVAS_WIDTH = 600;
export const CANVAS_HEIGHT = 720;
export const MAZE_OFFSET_X = (CANVAS_WIDTH - 28 * CELL_SIZE) / 2; // 76px
export const MAZE_OFFSET_Y = 110; // 110px

// Parallax tree trunks for background animation
export interface BgTree {
  x: number;
  width: number;
  speed: number;
  color: string;
}

export function generateBgTrees(): BgTree[] {
  const trees: BgTree[] = [];
  const count = 22;
  for (let i = 0; i < count; i++) {
    const width = 6 + Math.random() * 12;
    const speed = 0.1 + Math.random() * 0.25;
    // Dark jungle greens
    const greenShade = Math.floor(10 + Math.random() * 15); // [10, 24]
    const color = `rgba(5, ${greenShade}, 5, 0.45)`;
    trees.push({
      x: Math.random() * CANVAS_WIDTH,
      width,
      speed,
      color,
    });
  }
  return trees;
}

// Draw the dark background forest with parallax trees and glowing canopy
export function drawJungleBackground(
  ctx: CanvasRenderingContext2D,
  trees: BgTree[],
  tick: number
) {
  // Layer 1: Sky / deep forest ambient gradient
  const skyGrad = ctx.createRadialGradient(
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 80,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.8
  );
  skyGrad.addColorStop(0, '#041204');
  skyGrad.addColorStop(1, '#000000');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Layer 2: Draw vertical tree trunks (parallax scrolling logic)
  trees.forEach(tree => {
    // Parallax scroll: offset x gently by tick
    let curX = (tree.x - tick * tree.speed) % (CANVAS_WIDTH + 50);
    if (curX < -50) curX += CANVAS_WIDTH + 100;

    ctx.fillStyle = tree.color;
    ctx.fillRect(curX, 0, tree.width, CANVAS_HEIGHT);

    // Subtle bark textures
    ctx.strokeStyle = `rgba(5, 8, 5, 0.2)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(curX + tree.width / 3, 0);
    ctx.lineTo(curX + tree.width / 3, CANVAS_HEIGHT);
    ctx.moveTo(curX + (tree.width * 2) / 3, 0);
    ctx.lineTo(curX + (tree.width * 2) / 3, CANVAS_HEIGHT);
    ctx.stroke();
  });

  // Layer 3: Overlay canopy leaf clusters on top (opacity 0.4 - 0.7)
  ctx.fillStyle = '#0a230a';
  for (let i = 0; i < 9; i++) {
    const x = (i * CANVAS_WIDTH) / 8;
    const size = 90 + Math.sin(tick * 0.01 + i) * 15;
    ctx.globalAlpha = 0.35 + Math.sin(tick * 0.02 + i) * 0.1;
    ctx.beginPath();
    ctx.arc(x, 15, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#143814';
  for (let i = 0; i < 6; i++) {
    const x = (i * CANVAS_WIDTH) / 5 + 30;
    const size = 60 + Math.cos(tick * 0.015 + i) * 10;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(x, -5, size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Restore global alpha
  ctx.globalAlpha = 1.0;

  // Layer 4: Foreground subtle roots crawling at bottom margin
  ctx.strokeStyle = '#1a3a0a';
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  // We'll draw a couple of roots branching out
  const drawRoot = (startX: number, startY: number, length: number, angle: number) => {
    ctx.moveTo(startX, startY);
    let cx = startX;
    let cy = startY;
    for (let r = 0; r < 5; r++) {
      cx += Math.cos(angle) * (length / 5) + (Math.random() - 0.5) * 12;
      cy += Math.sin(angle) * (length / 5) + (Math.random() * 4);
      ctx.lineTo(cx, cy);
    }
  };
  drawRoot(40, CANVAS_HEIGHT - 45, 120, 0.1);
  drawRoot(180, CANVAS_HEIGHT - 40, 90, -0.05);
  drawRoot(380, CANVAS_HEIGHT - 48, 140, 0.08);
  drawRoot(500, CANVAS_HEIGHT - 42, 80, -0.1);
  ctx.stroke();
  ctx.globalAlpha = 1.0;
}

// Draw the glowing magical forest fireflies (kunang-kunang)
export function drawFireflies(ctx: CanvasRenderingContext2D, fireflies: Firefly[], tick: number) {
  fireflies.forEach(f => {
    // Wander movement sinusoidal
    const driftX = Math.sin(tick * 0.005 + f.pulseOffset) * 0.35;
    const driftY = Math.cos(tick * 0.008 + f.pulseOffset) * 0.25;
    f.x = (f.x + f.speed + driftX + CANVAS_WIDTH) % CANVAS_WIDTH;
    f.y = (f.y + driftY + CANVAS_HEIGHT) % CANVAS_HEIGHT;

    const pulse = 0.4 + Math.abs(Math.sin(tick * 0.03 + f.pulseOffset)) * 0.6;
    ctx.save();
    ctx.globalAlpha = pulse;

    // Outer glow
    const grad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size * 5);
    grad.addColorStop(0, 'rgba(235, 255, 130, 0.9)');
    grad.addColorStop(0.3, 'rgba(170, 255, 100, 0.4)');
    grad.addColorStop(1, 'rgba(0, 50, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size * 5, 0, Math.PI * 2);
    ctx.fill();

    // Central bright dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });
}

// Draw Maze Walls with tropical forest styles, and pathways beneath
export function drawMaze(
  ctx: CanvasRenderingContext2D,
  maze: number[][],
  tick: number,
  level: number
) {
  ctx.save();

  // 1. Draw Paths first so they lay neatly underneath characters/doors/walls
  for (let r = 0; r < maze.length; r++) {
    for (let c = 0; c < maze[r].length; c++) {
      const cell = maze[r][c];

      if (cell === 0 || cell === 2 || cell === 3) {
        const x = MAZE_OFFSET_X + c * CELL_SIZE;
        const y = MAZE_OFFSET_Y + r * CELL_SIZE;

        // --- JALAN TANAH (Simplified Flat Dirt Path for optimal readability) ---
        ctx.fillStyle = '#100a06'; // clear dark soil shade for excellent contrast
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        
        ctx.fillStyle = '#1c130d'; // subtle soft dirt speckle
        ctx.fillRect(x + 4, y + 4, 1.5, 1.5);
        ctx.fillRect(x + 10, y + 10, 1.5, 1.5);
      }
    }
  }

  // 2. Draw Walls and Doors
  // // maze rendering
  for (let r = 0; r < maze.length; r++) {
    for (let c = 0; c < maze[r].length; c++) {
      const cell = maze[r][c];

      if (cell === 1) {
        const x = MAZE_OFFSET_X + c * CELL_SIZE;
        const y = MAZE_OFFSET_Y + r * CELL_SIZE;
        const cx = x + CELL_SIZE / 2;
        const cy = y + CELL_SIZE / 2;

        // Base dark jungle block
        ctx.fillStyle = '#061606'; 
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

        // Solid central wood trunk (Coklat Kayu)
        ctx.fillStyle = '#593214'; // rich brown bark
        ctx.fillRect(cx - 2, y + 1.5, 4, CELL_SIZE - 3);

        // Moss spots on trunk (Hijau Terang)
        ctx.fillStyle = '#1e5e1b';
        ctx.fillRect(cx - 2, y + 4, 1, 3);

        // Overlapping rich leaf canopies (Hijau Tua with light-green highlights)
        ctx.fillStyle = '#0a2e0a'; // very deep lush green
        ctx.beginPath();
        ctx.arc(cx - 2.5, cy - 1, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 2.5, cy - 1, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#114a11'; // mid green
        ctx.beginPath();
        ctx.arc(cx, cy - 3.2, 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#39a435'; // bright green crown canopy highlight (Hijau Terang)
        ctx.beginPath();
        ctx.arc(cx, cy - 4.2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ghost lair door/house drawing
      if (cell === 4) {
        const x = MAZE_OFFSET_X + c * CELL_SIZE;
        const y = MAZE_OFFSET_Y + r * CELL_SIZE;

        // Glowing mossy energy bar for ghost cell threshold
        ctx.fillStyle = 'rgba(26, 74, 26, 0.4)';
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

        ctx.strokeStyle = '#00f7ff'; // runic cyan gate bar
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y + CELL_SIZE / 2);
        ctx.lineTo(x + CELL_SIZE, y + CELL_SIZE / 2);
        ctx.stroke();
      }
    }
  }

  // Draw special labels or outer highlights
  // "LAIR" label on top of Ghost House (around Row 11, Col 12-15)
  ctx.fillStyle = '#47d147';
  ctx.font = 'bold 8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAIR', MAZE_OFFSET_X + 14 * CELL_SIZE, MAZE_OFFSET_Y + 11.8 * CELL_SIZE);

  // Side wrap tunnels shadow / portal effect
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  // Left Tunnel
  ctx.fillRect(MAZE_OFFSET_X - 12, MAZE_OFFSET_Y + 14 * CELL_SIZE - 3, 12, CELL_SIZE + 6);
  // Right Tunnel
  ctx.fillRect(MAZE_OFFSET_X + 28 * CELL_SIZE, MAZE_OFFSET_Y + 14 * CELL_SIZE - 3, 12, CELL_SIZE + 6);

  // --- HIASAN AKAR POHON MENJALAR DI PINGGIR BOARD (HIGH FIDELITY GNARLED BONSAI FRAME) ---
  const left = MAZE_OFFSET_X;
  const right = MAZE_OFFSET_X + 28 * CELL_SIZE;
  const top = MAZE_OFFSET_Y;
  const bottom = MAZE_OFFSET_Y + 31 * CELL_SIZE;

  // Render organic gnarled roots (with shading, main gnarled bark, and wrapping vine helix strands)
  const drawGnarledRootSegment = (
    points: { x: number; y: number }[],
    baseThickness: boolean, // true = thick main, false = medium/thin branch
    baseColor = '#593414',
    highlightColor = '#a87851',
    shadowColor = '#241203'
  ) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Draw broad shadow backdrop
    ctx.strokeStyle = shadowColor;
    ctx.lineWidth = baseThickness ? 18 : 8;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // 2. Draw master bark wood
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = baseThickness ? 13 : 5;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // 3. Highlight wood ridges for tactile gnarled bark texture
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = baseThickness ? 2.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x + (i % 2 === 0 ? 1 : -1), points[i].y);
    }
    ctx.stroke();

    // 4. Intertwined wrapping vine helix strands winding around the root
    ctx.strokeStyle = '#2d1a0a';
    ctx.lineWidth = baseThickness ? 2.5 : 1.0;
    ctx.beginPath();
    let first = true;
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      let nx = 0, ny = 0;
      if (i < points.length - 1) {
        const next = points[i + 1];
        const dx = next.x - pt.x;
        const dy = next.y - pt.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        nx = -dy / len;
        ny = dx / len;
      }
      const windScale = Math.sin(i * 1.1 + tick * 0.04) * (baseThickness ? 5.5 : 2.5);
      const wx = pt.x + nx * windScale;
      const wy = pt.y + ny * windScale;
      if (first) {
        ctx.moveTo(wx, wy);
        first = false;
      } else {
        ctx.lineTo(wx, wy);
      }
    }
    ctx.stroke();

    ctx.restore();
  };

  // Define Left gnarled ancient trunk points (Straight line)
  const leftTrunkPoints: { x: number; y: number }[] = [];
  for (let y = top - 15; y <= bottom + 15; y += 14) {
    leftTrunkPoints.push({
      x: left - 15,
      y: y
    });
  }

  // Left wrapping auxiliary vine (Straight line)
  const leftWrapPoints: { x: number; y: number }[] = [];
  for (let y = top - 15; y <= bottom + 15; y += 18) {
    leftWrapPoints.push({
      x: left - 15,
      y: y
    });
  }

  // Define Right gnarled trunk points (Straight line, symmetrical & balanced)
  const rightTrunkPoints: { x: number; y: number }[] = [];
  for (let y = top - 15; y <= bottom + 15; y += 14) {
    if (Math.abs(y - (top + 14 * CELL_SIZE)) > 26) {
      rightTrunkPoints.push({
        x: right + 15,
        y: y
      });
    }
  }

  // Right wrapping auxiliary vine (Straight line)
  const rightWrapPoints: { x: number; y: number }[] = [];
  for (let y = top - 15; y <= bottom + 15; y += 18) {
    if (Math.abs(y - (top + 14 * CELL_SIZE)) > 26) {
      rightWrapPoints.push({
        x: right + 15,
        y: y
      });
    }
  }

  // Define Bottom sprawling root points (Straight line)
  const bottomRootPoints1: { x: number; y: number }[] = [];
  for (let x = left - 15; x <= right + 15; x += 22) {
    bottomRootPoints1.push({
      x: x,
      y: bottom + 15
    });
  }

  // Define Bottom sprawling root points layer 2 (Straight line)
  const bottomRootPoints2: { x: number; y: number }[] = [];
  for (let x = left - 15; x <= right + 15; x += 18) {
    bottomRootPoints2.push({
      x: x,
      y: bottom + 15
    });
  }

  // Define Top canopy branching points (Straight line)
  const topCanopyPoints1: { x: number; y: number }[] = [];
  for (let x = left - 15; x <= right + 15; x += 20) {
    topCanopyPoints1.push({
      x: x,
      y: top - 15
    });
  }

  // Define Top canopy wrapping branch (Straight line)
  const topWrapPoints: { x: number; y: number }[] = [];
  for (let x = left - 15; x <= right + 15; x += 24) {
    topWrapPoints.push({
      x: x,
      y: top - 15
    });
  }

  // Draw the full interconnected thick, balanced woody structures on all 4 sides! (Left, Right, Top, Bottom)
  drawGnarledRootSegment(leftTrunkPoints, true); // Left thick main Trunk
  drawGnarledRootSegment(leftWrapPoints, false); // Left overlapping vine
  
  if (rightTrunkPoints.length > 0) {
    drawGnarledRootSegment(rightTrunkPoints, true); // Right thick main Trunk (Balanced weight!)
  }
  if (rightWrapPoints.length > 0) {
    drawGnarledRootSegment(rightWrapPoints, false); // Right overlapping vine (Balanced weight!)
  }

  drawGnarledRootSegment(topCanopyPoints1, true); // Top thick main Canopy (Balanced weight!)
  drawGnarledRootSegment(topWrapPoints, false); // Top overlapping vine (Balanced weight!)

  drawGnarledRootSegment(bottomRootPoints1, true); // Bottom gnarled baseline roots
  drawGnarledRootSegment(bottomRootPoints2, false); // Bottom sprawling tendrils layering over

  // Draw delicate hanging wood twigs from the top canopy
  const drawHangingTwig = (sx: number, sy: number, length: number) => {
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - 4, sy + length * 0.4, sx + 5, sy + length * 0.75, sx - 2, sy + length);
    ctx.stroke();
  };

  // Symmetrically distributed hanging twigs along top canopy
  drawHangingTwig(left + 60, top - 11, 24);
  drawHangingTwig(left + 160, top - 12, 19);
  drawHangingTwig(right - 160, top - 12, 19);
  drawHangingTwig(right - 60, top - 11, 24);

  // --- HIGH FIDELITY SWAYING IVY LEAF GARLANDS ---
  // Beautiful three-pointed pointed vector ivy leaves (very elegant & rich)
  const drawHighFidelityLeaf = (
    lx: number,
    ly: number,
    angle: number,
    isDark: boolean,
    scale = 1.0
  ) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.scale(scale * 0.48, scale * 0.48); // Scale down to make them compact and elegant

    // Ivy leaf shape: elegant three-pointed lobed heart shape
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-7, -4, -11, -12, -4, -15);
    ctx.bezierCurveTo(-2, -17, 0, -14, 0, -22); // pointed center tip
    ctx.bezierCurveTo(0, -14, 2, -17, 4, -15);
    ctx.bezierCurveTo(11, -12, 7, -4, 0, 0);
    ctx.closePath();

    ctx.fillStyle = isDark ? '#0f4d0c' : '#52cc25'; // gorgeous light & dark forest pairings
    ctx.fill();

    ctx.strokeStyle = isDark ? '#062604' : '#1b7004';
    ctx.lineWidth = 1.2; // Slightly wider stroke so it stays clear when scaled down
    ctx.stroke();

    // High fidelity veins
    ctx.beginPath();
    ctx.strokeStyle = isDark ? '#1a6b18' : '#aefca2';
    ctx.lineWidth = 1.0;
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -19); // Central spine vein

    ctx.moveTo(0, -6);
    ctx.lineTo(-4, -11); // Side veins
    ctx.moveTo(0, -6);
    ctx.lineTo(4, -11);
    ctx.stroke();

    ctx.restore();
  };

  // Render beautiful leaves swaying gently in the jungle wind - naturally spaced and wrapped
  const leafWindSway = Math.sin(tick * 0.024) * 0.16;

  // 1. Top canopy leaves - spaced out naturally, no heavy clustering (perfectly straight layout)
  for (let x = left + 16; x < right - 16; x += 44) {
    const leafY = top - 15;
    // Alternate leaf growing direction naturally along the root line
    const growDirection = (x % 3 === 0) ? (leafWindSway + Math.PI - 0.4) : (leafWindSway + Math.PI + 0.4);
    const isDark = (x % 2 === 0);
    // Draw single, elegantly placed leaf along the vine node
    drawHighFidelityLeaf(x, leafY, growDirection, isDark, 0.95);
    
    // Occasionally draw a tiny secondary bud climbing the root
    if (x % 3 === 0) {
      drawHighFidelityLeaf(x + 10, leafY, -leafWindSway + Math.PI, !isDark, 0.6);
    }
  }

  // 2. Left gnarled main trunk leaves - sparse and clinging closely
  leftTrunkPoints.forEach((pt, idx) => {
    // Spacer: only every 5th segment gets a leaf pair/single leaf
    if (idx % 5 === 2) {
      const isDark = idx % 2 === 0;
      // Sprout wrapping around the left outer curve
      drawHighFidelityLeaf(pt.x - 3, pt.y, leafWindSway + Math.PI / 2 + 0.2, isDark, 1.0);
    } else if (idx % 5 === 0) {
      const isDark = idx % 2 !== 0;
      // Sprout creeping slightly inner
      drawHighFidelityLeaf(pt.x + 3, pt.y, -leafWindSway - Math.PI / 2 - 0.2, isDark, 0.82);
    }
  });

  // 3. Sprawling bottom soil root leaves - clean and organic (perfectly straight layout)
  for (let x = left + 16; x < right - 16; x += 48) {
    const leafY = bottom + 15;
    const isDark = (x % 3 === 0);
    const growDirection = (x % 2 === 0) ? (leafWindSway - 0.3) : (leafWindSway + 0.3);
    drawHighFidelityLeaf(x, leafY, growDirection, isDark, 0.95);
    
    // Small companion bud
    if (x % 5 === 0) {
      drawHighFidelityLeaf(x + 12, leafY, -leafWindSway + 0.5, !isDark, 0.65);
    }
  }

  // 4. Right gnarled main trunk leaves - sparse and clinging closely (symmetrical to Left!)
  rightTrunkPoints.forEach((pt, idx) => {
    // Spacer: only every 5th segment gets a leaf pair/single leaf
    if (idx % 5 === 2) {
      const isDark = idx % 2 === 0;
      // Sprout wrapping around the right outer curve
      drawHighFidelityLeaf(pt.x + 3, pt.y, leafWindSway - Math.PI / 2 - 0.2, isDark, 1.0);
    } else if (idx % 5 === 0) {
      const isDark = idx % 2 !== 0;
      // Sprout creeping slightly inner
      drawHighFidelityLeaf(pt.x - 3, pt.y, -leafWindSway + Math.PI / 2 + 0.2, isDark, 0.82);
    }
  });

  // 5. Swaying leaves hanging on the twigs (scythed perfectly to match the image)
  // Twig 1 hanging leaves
  drawHighFidelityLeaf(left + 60 - 1, top - 11 + 24, leafWindSway + 0.1, false, 0.9);
  drawHighFidelityLeaf(left + 60 + 1, top - 11 + 18, -leafWindSway - 0.3, true, 0.7);

  // Twig 2 hanging leaves
  drawHighFidelityLeaf(left + 160 - 1, top - 12 + 19, leafWindSway + 0.25, true, 0.9);

  // Twig 3 hanging leaves
  drawHighFidelityLeaf(right - 100 - 1, top - 12 + 28, leafWindSway, false, 0.95);
  drawHighFidelityLeaf(right - 100 + 2, top - 12 + 22, -leafWindSway + 0.4, true, 0.75);

  ctx.restore();
}

// Draw the misty/water effects floating in standard places on layout
export function drawMist(ctx: CanvasRenderingContext2D, tick: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const points = [
    { x: 3 * CELL_SIZE, y: 5 * CELL_SIZE },
    { x: 23 * CELL_SIZE, y: 5 * CELL_SIZE },
    { x: 13 * CELL_SIZE, y: 15 * CELL_SIZE },
    { x: 4 * CELL_SIZE, y: 25 * CELL_SIZE },
    { x: 24 * CELL_SIZE, y: 25 * CELL_SIZE }
  ];

  points.forEach((p, idx) => {
    const rx = MAZE_OFFSET_X + p.x + Math.sin(tick * 0.01 + idx) * 16;
    const ry = MAZE_OFFSET_Y + p.y + Math.cos(tick * 0.008 + idx * 2) * 12;
    const rad = 25 + Math.sin(tick * 0.015 + idx) * 5;

    const mistGrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
    mistGrad.addColorStop(0, 'rgba(80, 150, 80, 0.06)');
    mistGrad.addColorStop(0.5, 'rgba(40, 90, 40, 0.03)');
    mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

// Draw Glowing Dots & pulsing Golden Power Pellets with small leaves
export function drawDotsAndPellets(ctx: CanvasRenderingContext2D, maze: number[][], tick: number) {
  ctx.save();

  // Floating heartbeat pulsations for Power Pellet
  const pulseScale = 1.0 + Math.sin(tick * 0.15) * 0.18; // Oscillates scale gently
  const pelletRad = 6.2 * pulseScale;

  for (let r = 0; r < maze.length; r++) {
    for (let c = 0; c < maze[r].length; c++) {
      const cell = maze[r][c];

      if (cell === 2) {
        // Regular Dot (replaced by colorful forest fruits!)
        const x = MAZE_OFFSET_X + c * CELL_SIZE + CELL_SIZE / 2;
        const y = MAZE_OFFSET_Y + r * CELL_SIZE + CELL_SIZE / 2;

        const fruitType = (r + c) % 5;
        ctx.save();
        ctx.translate(x, y);

        if (fruitType === 0) {
          // Cherry: Two small red circles with green stems
          ctx.beginPath();
          ctx.fillStyle = '#ff2b3d';
          ctx.arc(-2.2, 1.2, 2.3, 0, Math.PI * 2);
          ctx.arc(1.8, 1.8, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#556b2f';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-2.2, -0.5);
          ctx.quadraticCurveTo(0, -3, 2, -4);
          ctx.moveTo(1.8, -0.5);
          ctx.quadraticCurveTo(0, -3, 2, -4);
          ctx.stroke();
        } else if (fruitType === 1) {
          // Grape: A small cluster of purple circles
          ctx.fillStyle = '#8b2ee6';
          ctx.beginPath();
          ctx.arc(0, -1.8, 1.6, 0, Math.PI * 2);
          ctx.arc(-1.6, 0.4, 1.6, 0, Math.PI * 2);
          ctx.arc(1.6, 0.4, 1.6, 0, Math.PI * 2);
          ctx.arc(0, 1.8, 1.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#228b22';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(0, -1.8);
          ctx.lineTo(0, -4.2);
          ctx.stroke();
        } else if (fruitType === 2) {
          // Apple: A cute red sphere with a brown stem and green leaf
          ctx.fillStyle = '#ff1a1a';
          ctx.beginPath();
          ctx.arc(-1.2, 0, 2.4, 0, Math.PI * 2);
          ctx.arc(1.2, 0, 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#8b4513';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(0, -1.5);
          ctx.lineTo(1, -4);
          ctx.stroke();
          
          ctx.fillStyle = '#228b22';
          ctx.beginPath();
          ctx.ellipse(1, -3.2, 1.6, 0.8, -Math.PI/4, 0, Math.PI*2);
          ctx.fill();
        } else if (fruitType === 3) {
          // Banana: Curved yellow shape
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-0.8, -0.8, 3.8, 0.2, Math.PI / 1.5);
          ctx.stroke();

          // Greenish stem
          ctx.fillStyle = '#556b2f';
          ctx.fillRect(-2.8, -3, 1.4, 1.4);
        } else {
          // Golden Mango: vibrant orange sphere
          ctx.fillStyle = '#ffa500';
          ctx.beginPath();
          ctx.arc(0, 0, 2.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#228b22';
          ctx.beginPath();
          ctx.ellipse(1.5, -2.6, 1.4, 0.7, Math.PI/4, 0, Math.PI*2);
          ctx.fill();
        }

        ctx.restore();
      } else if (cell === 3) {
        // Power Pellet (Replaced by pulsing glowing tiki/ancient totem)
        const x = MAZE_OFFSET_X + c * CELL_SIZE + CELL_SIZE / 2;
        const y = MAZE_OFFSET_Y + r * CELL_SIZE + CELL_SIZE / 2;

        ctx.save();
        ctx.translate(x, y);

        // Apply a glowing pulse shadow representing ancestral power
        ctx.shadowColor = '#00ffd2';
        ctx.shadowBlur = 9 + Math.sin(tick * 0.15) * 4;

        // Draw a stone tiki cylinder face
        ctx.fillStyle = '#3a4e3c'; // mossy stone gray-green
        ctx.strokeStyle = '#00f7ff'; // glowing cyan runic markings
        ctx.lineWidth = 1;
        
        ctx.beginPath();
        // Rounded rectangle body
        ctx.roundRect(-4.5, -7.5, 9, 15, 2.5);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0; // Disable shadows for inner slots

        // Carve runic eyes
        ctx.fillStyle = '#00f7ff'; // glowing cyan
        ctx.beginPath();
        ctx.moveTo(-2.8, -4); ctx.lineTo(-0.8, -4); ctx.lineTo(-1.8, -2); ctx.closePath();
        ctx.moveTo(2.8, -4); ctx.lineTo(0.8, -4); ctx.lineTo(1.8, -2); ctx.closePath();
        ctx.fill();

        // Carve jagged runic teeth/mouth
        ctx.strokeStyle = '#00f7ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-2.8, 2);
        ctx.lineTo(-1.4, 4);
        ctx.lineTo(0, 2);
        ctx.lineTo(1.4, 4);
        ctx.lineTo(2.8, 2);
        ctx.stroke();

        ctx.restore();
      }
    }
  }

  ctx.restore();
}

// Draw Jungle Explorer Human (Pacman)
export function drawPacman(ctx: CanvasRenderingContext2D, p: PacmanState) {
  ctx.save();

  // If Speed is active, draw beautiful visual trail ghosts
  if (p.speedActive) {
    p.trail.forEach((pos, idx) => {
      ctx.save();
      ctx.globalAlpha = 0.05 * (idx + 1);
      ctx.fillStyle = '#00ffd2'; // mystical cyan trail
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  const px = p.x;
  const py = p.y;
  ctx.translate(px, py);

  // Rotation and flip horizontal alignment according to direction
  let rotAngle = 0;
  let flipX = 1;
  const drawDir = p.dir === Direction.NONE ? (p.lastNonNoneDir || Direction.RIGHT) : p.dir;

  switch (drawDir) {
    case Direction.UP: rotAngle = 270; break;
    case Direction.DOWN: rotAngle = 90; break;
    case Direction.LEFT: 
      flipX = -1; 
      rotAngle = 0; 
      break;
    case Direction.RIGHT: rotAngle = 0; break;
  }
  ctx.scale(flipX, 1);
  ctx.rotate((rotAngle * Math.PI) / 180);

  // If idle/stopped (p.dir === NONE), apply comfortable breathing scale animation
  if (p.dir === Direction.NONE) {
    const breathe = 1.0 + Math.sin(p.mouthAngle * 6) * 0.04;
    ctx.scale(breathe, breathe);
  }

  // Draw Flashlight flashlight beam projecting ahead (rotating with player)
  ctx.fillStyle = 'rgba(255, 235, 120, 0.15)';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(26, -9);
  ctx.lineTo(26, 13);
  ctx.closePath();
  ctx.fill();

  // Draw Feet (Swinging/Walking action when moving)
  if (p.dir !== Direction.NONE) {
    const pulseFoot = Math.sin(p.mouthAngle * 10) * 4;
    ctx.fillStyle = '#2d1a0d'; // brown boots
    // Left boot
    ctx.fillRect(-3, 5, 2, 3.5 + pulseFoot);
    // Right boot
    ctx.fillRect(1, 5, 2, 3.5 - pulseFoot);
  } else {
    // Both feet resting
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(-3, 5, 2, 3);
    ctx.fillRect(1, 5, 2, 3);
  }

  // Draw Backpack (clamped to his back! Left side since he faces right)
  ctx.fillStyle = '#4a2503'; // leather backpack
  ctx.strokeStyle = '#231101';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-9.5, -4, 4.5, 8.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Body / Face: Skin tone (#ffdbac)
  ctx.fillStyle = '#ffe0bd';
  ctx.strokeStyle = '#2d1601';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0.5, 0.5, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brown short hair on the head front
  ctx.fillStyle = '#4a3219';
  ctx.beginPath();
  ctx.arc(-1.5, -2, 4.5, Math.PI, Math.PI * 1.5);
  ctx.lineTo(1, -5.5);
  ctx.quadraticCurveTo(-1.5, -3, -4, 0);
  ctx.fill();

  // Wide adventurous explorer eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(3, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c2d00'; // brown pupils
  ctx.beginPath();
  ctx.arc(3.5, -2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Shiny flashlight device in hand
  ctx.fillStyle = '#555555';
  ctx.fillRect(3.2, 2.2, 3.2, 1.8);
  ctx.fillStyle = '#ffd700'; // brass bezel
  ctx.fillRect(6.2, 1.8, 1, 2.6);

  // Red explorer scarf around collar
  ctx.fillStyle = '#cc0022';
  ctx.beginPath();
  ctx.moveTo(-4, 3);
  ctx.lineTo(2, 4);
  ctx.lineTo(-1, 6.5);
  ctx.closePath();
  ctx.fill();

  // Safari Explorer hat (Brown high dome + circular protective brim)
  ctx.fillStyle = '#8b5a2b'; // dark tan felt
  ctx.strokeStyle = '#5c3a1a';
  ctx.lineWidth = 1.2;
  
  // Brim
  ctx.beginPath();
  ctx.ellipse(-0.5, -5, 10.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crown dome of the hat
  ctx.fillStyle = '#a0522d';
  ctx.beginPath();
  ctx.arc(-0.5, -6, 6.2, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Forest-green tracking hatband
  ctx.fillStyle = '#228b22';
  ctx.fillRect(-6.2, -7.5, 11.4, 1.8);

  ctx.restore();

  // If Shield visual is active, draw rotating protection barrier
  if (p.shieldActive) {
    p.shieldTimer--; // decreases
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((p.shieldTimer * 3 * Math.PI) / 180); // rotating aura

    // Glowing protective orbital circle
    ctx.strokeStyle = 'rgba(0, 255, 210, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();

    // Fill bubble effect
    ctx.fillStyle = 'rgba(0, 255, 210, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// Draw the Ghosts with Jungle themes
export function drawGhost(ctx: CanvasRenderingContext2D, g: GhostState, tick: number) {
  ctx.save();

  // Sinusoidal floating wave position (±2px)
  const floatY = Math.sin(tick * 0.12 + g.floatOffset) * 2.2;
  const gx = g.x;
  const gy = g.y + floatY;

  ctx.translate(gx, gy);

  // Decide coloring based on state modes
  let mainColor = g.color;
  let pupilColor = g.color;

  const isScared = g.mode === GhostMode.SCARED;
  const isEaten = g.mode === GhostMode.EATEN;

  if (isScared) {
    const flashThreshold = 140; // 2.3 seconds
    if (g.scaredTimer < flashThreshold && Math.floor(g.scaredTimer / 12) % 2 === 0) {
      // Flash between white/blue
      mainColor = '#ffffff';
      pupilColor = '#e60000';
    } else {
      mainColor = '#1d3557'; // frightened royal mist blue
      pupilColor = '#ffbb00';
    }
  }

  // If digested / eaten mode, only render flying eyeballs
  if (isEaten) {
    ctx.fillStyle = '#ffffff';
    // Backing white spheres of eyes
    ctx.beginPath();
    ctx.arc(-4, -2, 4.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Look index according to movement direction
    let lookX = 0;
    let lookY = 0;
    switch (g.dir) {
      case Direction.UP: lookY = -2; break;
      case Direction.DOWN: lookY = 2; break;
      case Direction.LEFT: lookX = -2; break;
      case Direction.RIGHT: lookX = 2; break;
    }

    ctx.fillStyle = '#00ffcc'; // Glowing spectral eyes
    ctx.beginPath();
    ctx.arc(-4 + lookX, -2 + lookY, 1.8, 0, Math.PI * 2);
    ctx.arc(4 + lookX, -2 + lookY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // Base predator color overrides for Jungle animals
  if (!isScared) {
    if (g.type === GhostType.VIPER) {
      // VIPER -> TIGER: Striking Orange/Red
      mainColor = '#ff6f00';
    } else if (g.type === GhostType.MAMBA) {
      // MAMBA -> VENOMOUS SNAKE: Deep teal cyan
      mainColor = '#14b8a6';
    } else if (g.type === GhostType.JAGUAR) {
      // JAGUAR -> GORILLA: Silverback Charcoal Gray
      mainColor = '#414144';
    } else if (g.type === GhostType.MANTIS) {
      // MANTIS -> CROCODILE: Mossy Camo Green
      mainColor = '#2b5c2a';
    }
  }

  // Draw Base shape (dome head + wavy skirt)
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.arc(0, -1, 8.2, Math.PI, 0, false);
  ctx.lineTo(8.2, 7.5);

  // Sinusoidal waves for bottom movement
  const waveOffset = Math.sin(tick * 0.15 + g.floatOffset) * 1.8;
  ctx.lineTo(8.2, 7.5 + waveOffset);
  for (let i = 0; i < 3; i++) {
    const step = 16.4 / 3;
    const wx = 8.2 - step * i - step / 2;
    const wy = 7.5 - (i % 2 === 0 ? 2 : -1.5) + waveOffset;
    ctx.quadraticCurveTo(wx, wy, 8.2 - step * (i + 1), 7.5 + waveOffset);
  }
  ctx.lineTo(-8.2, -1);
  ctx.closePath();
  ctx.fill();

  // Theme-specific predator artwork overrides
  if (!isScared) {
    if (g.type === GhostType.VIPER) {
      // --- TIGER OVERLAY DETAILS ---
      // 1. Cat/Tiger Ears
      ctx.fillStyle = '#ff6f00';
      ctx.beginPath();
      ctx.moveTo(-7.5, -4); ctx.lineTo(-10.5, -11); ctx.lineTo(-3, -7.5);
      ctx.moveTo(7.5, -4); ctx.lineTo(10.5, -11); ctx.lineTo(3, -7.5);
      ctx.fill();
      // Inner pink ear
      ctx.fillStyle = '#ffb3ba';
      ctx.beginPath();
      ctx.moveTo(-6.8, -4.5); ctx.lineTo(-9, -9.5); ctx.lineTo(-3.8, -6.8);
      ctx.moveTo(6.8, -4.5); ctx.lineTo(9, -9.5); ctx.lineTo(3.8, -6.8);
      ctx.fill();

      // 2. Black Tiger Stripes
      ctx.fillStyle = '#000000';
      // Side stripes left
      ctx.fillRect(-8.2, -2, 3, 1.2);
      ctx.fillRect(-8.2, 2, 4, 1.2);
      // Side stripes right
      ctx.fillRect(5.2, -2, 3, 1.2);
      ctx.fillRect(4.2, 2, 4, 1.2);
      // Forehead stripe
      ctx.fillRect(-1.5, -9, 3, 2);
    } else if (g.type === GhostType.MAMBA) {
      // --- ULAR/SNAKE OVERLAY DETAILS ---
      // Snake scales pattern on belly
      ctx.fillStyle = '#ccff33';
      ctx.beginPath();
      ctx.arc(0, 3, 3.5, 0, Math.PI, false);
      ctx.fill();

      // Snake scale crosshatches
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-3, 3); ctx.lineTo(3, 3);
      ctx.moveTo(0, 0); ctx.lineTo(0, 6);
      ctx.stroke();

      // Tiny red tongue flicking out if tick is even
      if (Math.floor(tick / 24) % 2 === 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 7.5);
        ctx.lineTo(0, 11);
        ctx.moveTo(0, 11);
        ctx.lineTo(-2, 13);
        ctx.moveTo(0, 11);
        ctx.lineTo(2, 13);
        ctx.stroke();
      }
    } else if (g.type === GhostType.JAGUAR) {
      // --- GORILA/GORILLA OVERLAY DETAILS ---
      // Silverback large muscle circles on shoulders
      ctx.fillStyle = '#2d2d30';
      ctx.beginPath();
      ctx.arc(-9.5, 0, 3.2, 0, Math.PI*2);
      ctx.arc(9.5, 0, 3.2, 0, Math.PI*2);
      ctx.fill();

      // Lighter grey muscular chest armor
      ctx.fillStyle = '#a0a0a5';
      ctx.beginPath();
      ctx.roundRect(-4.5, 1.5, 9, 5.5, 1.5);
      ctx.fill();

      // Angry unibrow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-5.5, -5.5);
      ctx.lineTo(0, -3.5);
      ctx.lineTo(5.5, -5.5);
      ctx.stroke();
    } else if (g.type === GhostType.MANTIS) {
      // --- BUAYA/CROCODILE OVERLAY DETAILS ---
      // Back jagged camouflage ridges on bottom-left and bottom-right edges
      ctx.fillStyle = '#153315';
      ctx.beginPath();
      ctx.moveTo(-8.2, -3); ctx.lineTo(-10.5, -1); ctx.lineTo(-8.2, 1);
      ctx.moveTo(-8.2, 2); ctx.lineTo(-10.5, 4); ctx.lineTo(-8.2, 6);
      ctx.moveTo(8.2, -3); ctx.lineTo(10.5, -1); ctx.lineTo(8.2, 1);
      ctx.moveTo(8.2, 2); ctx.lineTo(10.5, 4); ctx.lineTo(8.2, 6);
      ctx.fill();

      // Small alligator snout / teeth at mouth center
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      // Triangle white teeth pointing down
      ctx.moveTo(-3, 6); ctx.lineTo(-2.2, 8.2); ctx.lineTo(-1.4, 6);
      ctx.moveTo(1.4, 6); ctx.lineTo(2.2, 8.2); ctx.lineTo(3, 6);
      ctx.fill();
    }
  }

  // Draw Eyes & Pupils
  if (isScared) {
    // Worried scared expression eyes > <
    ctx.strokeStyle = pupilColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    // left eye >
    ctx.moveTo(-5, -3); ctx.lineTo(-2, -1); ctx.lineTo(-5, 1);
    // right eye <
    ctx.moveTo(5, -3); ctx.lineTo(2, -1); ctx.lineTo(5, 1);
    ctx.stroke();

    // Wavy crying mouth
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-2, 3);
    ctx.lineTo(0, 4);
    ctx.lineTo(2, 3);
    ctx.lineTo(4, 4);
    ctx.stroke();
  } else {
    // Normal Eyes looking towards moving direction
    let lookX = 0;
    let lookY = 0;
    switch (g.dir) {
      case Direction.UP: lookY = -1.8; break;
      case Direction.DOWN: lookY = 1.8; break;
      case Direction.LEFT: lookX = -1.8; break;
      case Direction.RIGHT: lookX = 1.8; break;
    }

    // Classic cute animal eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3.5, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(3.5, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Pupil color matching theme (tigers green/yellow, snake yellow-green, crocodile reptile brown)
    let pClr = '#000000';
    if (g.type === GhostType.VIPER) pClr = '#adff2f';      // tiger green-yellow pupil
    else if (g.type === GhostType.MAMBA) pClr = '#ff3344';  // snake crimson pupil
    else if (g.type === GhostType.JAGUAR) pClr = '#544a42'; // gorilla brown pupil
    else if (g.type === GhostType.MANTIS) pClr = '#ffc800'; // reptile gold pupil

    ctx.fillStyle = pClr;
    ctx.beginPath();
    ctx.arc(-3.5 + lookX, -2 + lookY, 1.8, 0, Math.PI * 2);
    ctx.arc(3.5 + lookX, -2 + lookY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Slit pupils for snake and croc
    if (g.type === GhostType.MAMBA || g.type === GhostType.MANTIS) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-3.5 + lookX, -3.2 + lookY); ctx.lineTo(-3.5 + lookX, -0.8 + lookY);
      ctx.moveTo(3.5 + lookX, -3.2 + lookY); ctx.lineTo(3.5 + lookX, -0.8 + lookY);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// Draw Power-Up items (Banana, Flower, Butterfly, Crystal, Crown) utilizing curves/vectors
export function drawBonusItem(ctx: CanvasRenderingContext2D, item: BonusItem, tick: number) {
  if (!item.isActive) return;

  const bx = MAZE_OFFSET_X + item.gridX * CELL_SIZE + CELL_SIZE / 2;
  // Dynamic bouncing/hovering Y animation
  const animationY = Math.sin(tick * 0.08) * 3;
  const by = MAZE_OFFSET_Y + item.gridY * CELL_SIZE + CELL_SIZE / 2 + animationY;

  ctx.save();
  ctx.globalAlpha = item.alpha;

  // Outer ambient pulsing glow
  const bonusGlow = ctx.createRadialGradient(bx, by, 1, bx, by, 12);
  bonusGlow.addColorStop(0, 'rgba(255, 230, 0, 0.4)');
  bonusGlow.addColorStop(1, 'rgba(255, 230, 0, 0)');
  ctx.fillStyle = bonusGlow;
  ctx.beginPath();
  ctx.arc(bx, by, 12, 0, Math.PI * 2);
  ctx.fill();

  // Draw actual vector icon
  if (item.type === 'CHERRY') {
    // Cherry 1
    ctx.fillStyle = '#ff1a1a';
    ctx.beginPath();
    ctx.arc(bx - 4, by + 3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Cherry 2
    ctx.beginPath();
    ctx.arc(bx + 4, by + 1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Stems (curves)
    ctx.strokeStyle = '#2b5c2a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 3);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx - 1, by - 6);
    ctx.moveTo(bx + 4, by + 1);
    ctx.quadraticCurveTo(bx + 2, by - 4, bx - 1, by - 6);
    // Join stem upward
    ctx.lineTo(bx + 1, by - 10);
    ctx.stroke();
    // Leaf
    ctx.fillStyle = '#2b5c2a';
    ctx.beginPath();
    ctx.ellipse(bx + 3, by - 8, 3.5, 1.8, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'STRAWBERRY') {
    // Strawberry body (heart-outwards shape)
    ctx.fillStyle = '#ff2b56';
    ctx.beginPath();
    ctx.moveTo(bx, by - 6);
    ctx.bezierCurveTo(bx - 6, by - 6, bx - 7, by + 1, bx, by + 7);
    ctx.bezierCurveTo(bx + 7, by + 1, bx + 6, by - 6, bx, by - 6);
    ctx.closePath();
    ctx.fill();
    
    // Green cap stem
    ctx.fillStyle = '#2b5c2a';
    ctx.beginPath();
    ctx.moveTo(bx, by - 5);
    ctx.lineTo(bx - 4, by - 6);
    ctx.lineTo(bx - 2, by - 3);
    ctx.lineTo(bx, by - 7);
    ctx.lineTo(bx + 2, by - 3);
    ctx.lineTo(bx + 4, by - 6);
    ctx.closePath();
    ctx.fill();

    // Seeds (white dots)
    ctx.fillStyle = '#ffe100';
    ctx.fillRect(bx - 2, by - 1, 1, 1);
    ctx.fillRect(bx + 2, by - 1, 1, 1);
    ctx.fillRect(bx, by + 2, 1, 1);
    ctx.fillRect(bx - 1, by + 4, 1, 1);
    ctx.fillRect(bx + 1, by + 4, 1, 1);
  } else if (item.type === 'ORANGE') {
    // Orange circle
    ctx.fillStyle = '#ff8800';
    ctx.beginPath();
    ctx.arc(bx, by + 1, 7, 0, Math.PI * 2);
    ctx.fill();
    // Orange stem/leaf
    ctx.strokeStyle = '#295229';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx, by - 6);
    ctx.lineTo(bx + 2, by - 9);
    ctx.stroke();
    ctx.fillStyle = '#2b5c2a';
    ctx.beginPath();
    ctx.ellipse(bx + 3, by - 9, 3, 1.5, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'APPLE') {
    // Apple cheeks
    ctx.fillStyle = '#ff1a1a';
    ctx.beginPath();
    ctx.arc(bx - 3.2, by, 6.0, 0, Math.PI * 2);
    ctx.arc(bx + 3.2, by, 6.0, 0, Math.PI * 2);
    ctx.fill();
    
    // Stem
    ctx.strokeStyle = '#5c3d2e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, by - 3);
    ctx.quadraticCurveTo(bx + 2, by - 7, bx + 3, by - 9);
    ctx.stroke();

    // Leaf
    ctx.fillStyle = '#2b5c2a';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by - 5, 2.8, 1.4, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'MELON') {
    // Light greenish ball
    ctx.fillStyle = '#b6f054';
    ctx.beginPath();
    ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    ctx.fill();
    // Grid/web paths
    ctx.strokeStyle = '#6cb01a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx - 3, by, 5, -0.6, 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + 3, by, 5, Math.PI - 0.6, Math.PI + 0.6);
    ctx.stroke();
    // Stem
    ctx.strokeStyle = '#2b5c2a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, by - 7.5);
    ctx.quadraticCurveTo(bx + 3, by - 11, bx + 1, by - 12);
    ctx.stroke();
  } else if (item.type === 'WATERMELON') {
    // Watermelon curved wedge slice
    ctx.fillStyle = '#1c6d1c';
    ctx.beginPath();
    ctx.arc(bx, by - 2, 8.5, 0, Math.PI);
    ctx.fill();
    // outline ring
    ctx.fillStyle = '#e1fbe1';
    ctx.beginPath();
    ctx.arc(bx, by - 2, 7.2, 0, Math.PI);
    ctx.fill();
    // Red core
    ctx.fillStyle = '#ff2b2b';
    ctx.beginPath();
    ctx.arc(bx, by - 2, 6.0, 0, Math.PI);
    ctx.fill();
    // closing horizontal bar
    ctx.fillStyle = '#ff2b2b';
    ctx.fillRect(bx - 6.5, by - 2, 13, 2);
    
    // seed spots
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx - 3, by + 1, 1, 1);
    ctx.fillRect(bx + 3, by + 1, 1, 1);
    ctx.fillRect(bx, by + 3, 1, 1);
  } else if (item.type === 'BANANA') {
    // Yellow banana curve representation
    ctx.strokeStyle = '#ffdd00';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(bx - 3, by - 2, 7, 0.1, Math.PI / 1.6);
    ctx.stroke();

    // Stem
    ctx.strokeStyle = '#4c2f10';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by - 6);
    ctx.lineTo(bx - 4, by - 12);
    ctx.stroke();
  } else if (item.type === 'FLOWER') {
    // 5 Petals and a central Pistil
    ctx.fillStyle = '#ff3366';
    for (let i = 0; i < 5; i++) {
      const angle = (i * 2 * Math.PI) / 5;
      const px = bx + Math.cos(angle) * 5.2;
      const py = by + Math.sin(angle) * 5.2;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Center pollen
    ctx.fillStyle = '#ffdd00';
    ctx.beginPath();
    ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'BUTTERFLY') {
    // Two purple wing loops
    ctx.fillStyle = '#b300ff';
    ctx.beginPath();
    // left wings
    ctx.ellipse(bx - 4.5, by - 2, 5, 3.5, Math.PI / 4, 0, Math.PI * 2);
    ctx.ellipse(bx - 3.5, by + 4, 3.5, 2.2, -Math.PI / 4, 0, Math.PI * 2);
    // right wings
    ctx.ellipse(bx + 4.5, by - 2, 5, 3.5, -Math.PI / 4, 0, Math.PI * 2);
    ctx.ellipse(bx + 3.5, by + 4, 3.5, 2.2, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // body
    ctx.fillStyle = '#221100';
    ctx.beginPath();
    ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
    ctx.fillRect(bx - 0.7, by - 6, 1.4, 11);
    ctx.fill();
  } else if (item.type === 'CRYSTAL') {
    // High-contrast translucent sparkling blue diamond
    ctx.fillStyle = '#00f2ff';
    ctx.beginPath();
    ctx.moveTo(bx, by - 8.5);
    ctx.lineTo(bx + 6.2, by);
    ctx.lineTo(bx, by + 8.5);
    ctx.lineTo(bx - 6.2, by);
    ctx.closePath();
    ctx.fill();

    // Inner refraction accent
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx, by - 8.5);
    ctx.lineTo(bx + 2.5, by);
    ctx.lineTo(bx, by + 4);
    ctx.closePath();
    ctx.fill();
  } else if (item.type === 'CROWN') {
    // Gold spiked crown
    ctx.fillStyle = '#ffd700';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx - 7, by + 6);
    ctx.lineTo(bx + 7, by + 6);
    ctx.lineTo(bx + 5, by - 3);
    ctx.lineTo(bx + 2, by + 1);
    ctx.lineTo(bx, by - 7);
    ctx.lineTo(bx - 2, by + 1);
    ctx.lineTo(bx - 5, by - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mini gemstones inside
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(bx, by + 2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Retro-aesthetic scanline overlays and vignettes to simulate darkness/TV scanlines
export function drawScreenOverlayEffects(ctx: CanvasRenderingContext2D) {
  // Vignette overlay
  const darkVignette = ctx.createRadialGradient(
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.18,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.7
  );
  darkVignette.addColorStop(0, 'rgba(0,0,0,0)');
  darkVignette.addColorStop(1, 'rgba(0,10,0,0.52)'); // Jungle darkness border

  ctx.fillStyle = darkVignette;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle Scanline overlays (horizontal lines every 3px)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  for (let y = 0; y < CANVAS_HEIGHT; y += 3.5) {
    ctx.fillRect(0, y, CANVAS_WIDTH, 1.2);
  }
}
