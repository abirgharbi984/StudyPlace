import { Component, signal, OnDestroy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

type Mode = 'pomodoro' | 'shortbreak' | 'longbreak';
type Ambient = 'none' | 'rain' | 'library' | 'lofi' | 'fireplace';

@Component({
  selector: 'app-focus',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './focus.component.html',
  styleUrls: ['./focus.component.css']
})
export class FocusComponent implements OnDestroy {

  modes: { id: Mode; label: string; secs: number }[] = [
    { id: 'pomodoro',   label: 'Pomodoro',      secs: 25 * 60 },
    { id: 'shortbreak', label: 'Pause courte',   secs:  5 * 60 },
    { id: 'longbreak',  label: 'Pause longue',   secs: 15 * 60 },
  ];

  ambients: { id: Ambient; label: string; icon: string }[] = [
    { id: 'none',      label: 'Silence',       icon: '🔇' },
    { id: 'rain',      label: 'Pluie',         icon: '🌧️' },
    { id: 'library',   label: 'Bibliothèque',  icon: '📚' },
    { id: 'lofi',      label: 'Lo-fi',         icon: '🎵' },
    { id: 'fireplace', label: 'Feu de cheminée', icon: '🔥' },
  ];

  activeMode     = signal<Mode>('pomodoro');
  activeAmbient  = signal<Ambient>('none');
  running        = signal(false);
  secs           = signal(25 * 60);
  completedPomodoros = signal(0);

  private interval: any;
  private audioCtx: AudioContext | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  minutes  = computed(() => Math.floor(this.secs() / 60));
  seconds  = computed(() => this.secs() % 60);
  pad = (n: number) => String(n).padStart(2, '0');

  modeProgress = computed(() => {
    const total = this.modes.find(m => m.id === this.activeMode())!.secs;
    return ((total - this.secs()) / total) * 100;
  });

  // SVG ring circumference = 2 * PI * r = 2 * PI * 96 ≈ 603
  ringOffset = computed(() => {
    const circ = 603;
    return circ - (circ * this.modeProgress() / 100);
  });

  setMode(mode: Mode) {
    this.stop();
    this.activeMode.set(mode);
    this.secs.set(this.modes.find(m => m.id === mode)!.secs);
  }

  toggle() {
    if (this.running()) {
      this.stop();
    } else {
      this.running.set(true);
      this.interval = setInterval(() => {
        if (this.secs() > 0) {
          this.secs.update(s => s - 1);
        } else {
          this.stop();
          if (this.activeMode() === 'pomodoro') {
            this.completedPomodoros.update(n => n + 1);
          }
          this.playDone();
        }
      }, 1000);
    }
  }

  stop() {
    this.running.set(false);
    clearInterval(this.interval);
  }

  reset() {
    this.stop();
    this.secs.set(this.modes.find(m => m.id === this.activeMode())!.secs);
  }

  setAmbient(ambient: Ambient) {
    this.stopAmbient();
    this.activeAmbient.set(ambient);
    if (ambient !== 'none') {
      this.startAmbient(ambient);
    }
  }

  private getAudioCtx(): AudioContext {
    if (!this.audioCtx) {
      this.audioCtx = new AudioContext();
    }
    return this.audioCtx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: Ambient): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const duration   = 4; // secondes de boucle
    const buffer     = ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data       = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      // bruit blanc de base
      data[i] = (Math.random() * 2 - 1);
    }
    return buffer;
  }

  private startAmbient(type: Ambient) {
    try {
      const ctx  = this.getAudioCtx();
      const gain = ctx.createGain();
      this.gainNode = gain;

      const buf = this.createNoiseBuffer(ctx, type);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop   = true;

      // Filtre passe-bas pour différencier les sons
      const filter = ctx.createBiquadFilter();
      if (type === 'rain') {
        filter.type            = 'highpass';
        filter.frequency.value = 800;
        gain.gain.value        = 0.15;
      } else if (type === 'library') {
        filter.type            = 'lowpass';
        filter.frequency.value = 400;
        gain.gain.value        = 0.04;
      } else if (type === 'lofi') {
        filter.type            = 'bandpass';
        filter.frequency.value = 600;
        filter.Q.value         = 0.5;
        gain.gain.value        = 0.08;
      } else if (type === 'fireplace') {
        filter.type            = 'lowpass';
        filter.frequency.value = 300;
        gain.gain.value        = 0.08;
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.ambientSource = src;
    } catch (e) {
      console.warn('Audio non supporté', e);
    }
  }

  private stopAmbient() {
    try {
      if (this.gainNode) {
        this.gainNode.gain.setTargetAtTime(0, this.audioCtx!.currentTime, 0.3);
      }
      setTimeout(() => {
        try { this.ambientSource?.stop(); } catch {}
        this.ambientSource = null;
        this.gainNode      = null;
      }, 400);
    } catch {}
  }

  private playDone() {
    try {
      const ctx  = this.getAudioCtx();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch {}
  }

  pomodoroRange = [1,2,3,4,5,6,7,8];

  ngOnDestroy() {
    clearInterval(this.interval);
    this.stopAmbient();
    try { this.audioCtx?.close(); } catch {}
  }
}