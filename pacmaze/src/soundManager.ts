import { GameSettings } from './types';

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume: number = 80; // 0 - 100
  private muted: boolean = false;
  private dotAlternate: boolean = false;
  
  // Loops
  private sirenInterval: any = null;
  private powerPelletInterval: any = null;
  private sirenOscillator: OscillatorNode | null = null;
  private sirenGainNode: GainNode | null = null;

  constructor() {
    this.loadSettings();
  }

  private initCtx() {
    if (this.ctx) return;
    try {
      // Create audio context on interaction
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.updateMasterVolume();
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.error('Web Audio API is not supported in this browser', e);
    }
  }

  private loadSettings() {
    try {
      const saved = localStorage.getItem('junglePacman_settings');
      if (saved) {
        const parsed: GameSettings = JSON.parse(saved);
        this.volume = parsed.volume !== undefined ? parsed.volume : 80;
        this.muted = parsed.muted !== undefined ? parsed.muted : false;
      }
    } catch (e) {
      console.error('Failed to load sound settings', e);
    }
  }

  private saveSettings() {
    try {
      const settings: GameSettings = {
        volume: this.volume,
        muted: this.muted
      };
      localStorage.setItem('junglePacman_settings', JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save sound settings', e);
    }
  }

  private updateMasterVolume() {
    if (this.masterGain && this.ctx) {
      const vol = this.muted ? 0 : (this.volume / 100);
      this.masterGain.gain.setValueAtTime(vol * 0.95, this.ctx.currentTime); // LOUDER: increased master multiplier from 0.4 to 0.95 to prevent low volume
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.saveSettings();
    this.updateMasterVolume();
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(100, vol));
    this.saveSettings();
    this.updateMasterVolume();
  }

  private playOscillator(
    freq: number | number[],
    type: OscillatorType,
    durationMs: number,
    gainValue: number,
    glissandoTo?: number
  ) {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.muted) return;

    // Resume context if suspended
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const durationSec = durationMs / 1000;
    const now = this.ctx.currentTime;

    const freqs = Array.isArray(freq) ? freq : [freq];
    
    freqs.forEach(f => {
      if (!this.ctx || !this.masterGain) return;
      
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(f, now);

      if (glissandoTo) {
        osc.frequency.exponentialRampToValueAtTime(glissandoTo, now + durationSec);
      }

      // Attack / Decay envelope
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(gainValue, now + Math.min(0.01, durationSec * 0.1));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + durationSec);
    });
  }

  // --- Sound Effects ---

  // Makan dot: OscillatorNode type square, frekuensi bergantian 220Hz dan 260Hz, durasi 50ms, gain ditingkatkan dari 0.08 ke 0.35
  public playEatDot() {
    const freq = this.dotAlternate ? 260 : 220;
    this.dotAlternate = !this.dotAlternate;
    this.playOscillator(freq, 'square', 50, 0.35);
  }

  // Makan power pellet: Chord tiga nada (330Hz + 440Hz + 550Hz) secara bersamaan, durasi 300ms, gain ditingkatkan dari 0.1 ke 0.45
  public playEatPowerPellet() {
    this.playOscillator([330, 440, 550], 'sine', 300, 0.45);
  }

  // Makan hantu (scared): Glissando naik dari 200Hz ke 600Hz, durasi 200ms, type sine, gain ditingkatkan dari 0.18 ke 0.55
  public playEatGhost() {
    this.playOscillator(200, 'sine', 200, 0.55, 600);
  }

  // Pac-Man mati: Sequens nada turun: 440→330→220→165→110Hz, setiap nada 100ms, total 500ms, type sawtooth, gain ditingkatkan dari 0.12 ke 0.45
  public playDeath() {
    this.stopLoops();
    const notes = [440, 330, 220, 165, 110];
    notes.forEach((note, idx) => {
      setTimeout(() => {
        this.playOscillator(note, 'sawtooth', 100, 0.45);
      }, idx * 100);
    });
  }

  // Extra life: Jingle pendek: C5→E5→G5→C6, setiap nada 100ms, gain ditingkatkan dari 0.15 ke 0.55
  public playExtraLife() {
    const notes = [523.25, 659.25, 784.00, 1046.50];
    notes.forEach((note, idx) => {
      setTimeout(() => {
        this.playOscillator(note, 'sine', 150, 0.55);
      }, idx * 100);
    });
  }

  // Level clear: Arpeggio naik C→E→G→C→E→G→C selama 1 detik, gain ditingkatkan dari 0.12 ke 0.45
  public playLevelClear() {
    this.stopLoops();
    const notes = [
      261.63, 329.63, 392.00,
      523.25, 659.25, 784.00,
      1046.50
    ];
    notes.forEach((note, idx) => {
      setTimeout(() => {
        this.playOscillator(note, 'sine', 180, 0.45);
      }, idx * 120);
    });
  }

  // Bonus item muncul: Pop pendek 800Hz 50ms, gain ditingkatkan dari 0.08 ke 0.35
  public playBonusSpawn() {
    this.playOscillator(800, 'sine', 50, 0.35);
  }

  // Bonus item dimakan: Dua nada naik 600Hz→900Hz, 100ms masing-masing, gain ditingkatkan dari 0.1 ke 0.4
  public playBonusEat() {
    this.playOscillator(600, 'sine', 100, 0.4);
    setTimeout(() => {
      this.playOscillator(900, 'sine', 120, 0.4);
    }, 100);
  }

  // Alarm blink saat scared mode hampir habis (frightened alert buzzer), gain ditingkatkan dari 0.1 ke 0.45
  public playBlinkWarning() {
    this.playOscillator(660, 'triangle', 80, 0.45, 440);
  }

  // Raungan predator liar rimba ganas (ROAR! - heavy sliding low snarl), gain ditingkatkan dari 0.25 ke 0.85
  public playRoar() {
    this.playOscillator(140, 'sawtooth', 450, 0.85, 30);
    setTimeout(() => {
      this.playOscillator(95, 'triangle', 350, 0.65, 25);
    }, 60);
  }

  // Suara lonceng alarm bahaya (RUN! - high pitch double warnings), gain ditingkatkan dari 0.12 ke 0.45
  public playRun() {
    this.playOscillator(880, 'sine', 140, 0.45, 1150);
    setTimeout(() => {
      this.playOscillator(880, 'sine', 140, 0.45, 1150);
    }, 110);
  }

  // Melodi magis totem kuno (SPIRIT MODE! - beautiful ascending runic chord), gain ditingkatkan dari 0.08 ke 0.4
  public playSpiritMode() {
    const sequence = [220, 277.18, 329.63, 440, 554.37, 659.25, 880];
    sequence.forEach((freq, idx) => {
      setTimeout(() => {
        this.playOscillator(freq, 'sine', 180, 0.4, freq * 1.4);
      }, idx * 60);
    });
  }

  // Power pellet aktif (loop): Nada rendah berdenyut 120Hz dengan LFO 4Hz pada gain, gain ditingkatkan dari 0.05/0.12 ke 0.15/0.35
  public startPowerPelletLoop() {
    this.stopLoops();
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.muted) return;

    let isHigh = false;
    this.powerPelletInterval = setInterval(() => {
      const vol = isHigh ? 0.35 : 0.15;
      this.playOscillator(120, 'sine', 150, vol);
      isHigh = !isHigh;
    }, 250); // 4Hz pulse -> approx 250ms interval
  }

  // Siren hantu normal (loop): Dua nada bergantian 280Hz dan 300Hz setiap 200ms, gain ditingkatkan dari 0.04 ke 0.2
  public startNormalSirenLoop() {
    this.stopLoops();
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.muted) return;

    let isHigh = false;
    this.sirenInterval = setInterval(() => {
      const freq = isHigh ? 300 : 280;
      this.playOscillator(freq, 'triangle', 180, 0.18);
      isHigh = !isHigh;
    }, 200);
  }

  public stopLoops() {
    if (this.sirenInterval) {
      clearInterval(this.sirenInterval);
      this.sirenInterval = null;
    }
    if (this.powerPelletInterval) {
      clearInterval(this.powerPelletInterval);
      this.powerPelletInterval = null;
    }
  }
}

export const sound = new SoundManager();
