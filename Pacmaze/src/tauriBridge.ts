import { invoke } from '@tauri-apps/api/core';

// Check if we are running in a Tauri native runtime environment
export const isTauri = typeof window !== 'undefined' && (window as any).__TAURI__ !== undefined;

/**
 * Calculates Pacman speed safely using C++ engine via Tauri, or falls back to JS calculation
 */
export async function calculatePacmanSpeed(level: number, speedActive: boolean): Promise<number> {
  if (isTauri) {
    try {
      const cppSpeed = await invoke<number>('calculate_pacman_speed_native', { level, speedActive });
      return cppSpeed;
    } catch (e) {
      console.warn('Native C++ speed calculation call failed, falling back to TS', e);
    }
  }

  // Baseline Pac-Man speed: 1.05 (cozy slower speed for 16px cells at 60 FPS)
  let baseSpeed = 1.05;
  if (level >= 2 && level <= 4) {
    baseSpeed = 1.20; // Slower paced progression
  } else if (level >= 5) {
    baseSpeed = 1.35; // Slower paced max speed
  }
  
  if (speedActive) {
    baseSpeed *= 1.25;
  }
  return baseSpeed;
}

/**
 * Calculates ghost speed safely using C++ engine via Tauri, or falls back to JS calculation
 */
export async function calculateGhostSpeed(level: number, isScared: boolean, isHouse: boolean): Promise<number> {
  if (isTauri) {
    try {
      const cppSpeed = await invoke<number>('calculate_ghost_speed_native', { level, isScared, isHouse });
      return cppSpeed;
    } catch (e) {
      console.warn('Native C++ ghost speed call failed, falling back to TS', e);
    }
  }

  if (isHouse) {
    return 0.50;
  }
  
  let baseGhostSpeed = 0.90; // Slower Level 1 speed
  if (level >= 2 && level <= 4) {
    baseGhostSpeed = 1.05; // Slower Level 2-4 speed
  } else if (level >= 5) {
    baseGhostSpeed = 1.20; // Slower Level 5+ speed
  }

  if (isScared) {
    baseGhostSpeed *= 0.50; // Slow down substantially in scared state
  }
  return baseGhostSpeed;
}

/**
 * Calculates bonus or score values safely using C++ engine via Tauri, or falls back to JS calculation
 */
export async function calculateScoreBonus(level: number, scoreType: string): Promise<number> {
  if (isTauri) {
    try {
      const score = await invoke<number>('calculate_score_bonus_native', { level, scoreType });
      return score;
    } catch (e) {
      console.warn('Native C++ scoring call failed, falling back to TS', e);
    }
  }

  if (scoreType === 'dot') return 10;
  if (scoreType === 'power_pellet') return 50;
  if (scoreType === 'ghost_multiplier') return 200;
  if (scoreType === 'level_clear') return level * 500;
  if (scoreType === 'banana') return 100;
  if (scoreType === 'coconut') return 300;
  if (scoreType === 'gem') return 500;
  if (scoreType === 'heart') return 1000;
  return 0;
}

/**
 * Retrieves the C++ engine branding title if in Tauri, or returns fallback brand
 */
export async function getEngineTitle(): Promise<string> {
  if (isTauri) {
    try {
      const title = await invoke<string>('get_jungle_title_native');
      return title;
    } catch (e) {
      // ignore
    }
  }
  return "PacMaze Jungle Escape: Powered by C++ Native Core Engine";
}
