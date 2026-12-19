window.StefanGame = window.StefanGame || {};

(function (SG) {
  'use strict';

  /**
   * Proceduralny silnik dźwiękowy 8-bit oparty na Web Audio API.
   * Zero plików zewnętrznych – wszystkie efekty generowane są w czasie rzeczywistym.
   */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastPushTime = 0;
    }

    /** Odblokowanie AudioContext po pierwszej interakcji użytkownika */
    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        this.ctx = null;
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    /** Prosty oscylator z płynnym przejściem częstotliwości i kopertą głośności */
    tone(opts) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      var t = this.ctx.currentTime + (opts.delay || 0);
      var dur = opts.dur || 0.1;
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();

      osc.type = opts.type || 'square';
      osc.frequency.setValueAtTime(opts.freq, t);
      if (opts.endFreq && opts.endFreq !== opts.freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), t + dur);
      }

      var vol = opts.vol == null ? 0.08 : opts.vol;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    /** Krótki szum biały (pył, skrzynia, uderzenie klocka) */
    noise(opts) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      var t = this.ctx.currentTime + (opts.delay || 0);
      var dur = opts.dur || 0.09;
      var bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      var buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      var source = this.ctx.createBufferSource();
      source.buffer = buffer;

      var filter = this.ctx.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.frequency.setValueAtTime(opts.cutoff || 900, t);

      var gain = this.ctx.createGain();
      var vol = opts.vol == null ? 0.07 : opts.vol;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(t);
    }

    playJump() {
      this.tone({ type: 'square', freq: 210, endFreq: 490, dur: 0.11, vol: 0.065 });
      this.tone({ type: 'triangle', freq: 320, endFreq: 640, dur: 0.08, vol: 0.035, delay: 0.02 });
    }

    playLand() {
      this.tone({ type: 'triangle', freq: 130, endFreq: 62, dur: 0.07, vol: 0.065 });
      this.noise({ dur: 0.045, cutoff: 550, vol: 0.03 });
    }

    playCane() {
      this.tone({ type: 'square', freq: 587, dur: 0.07, vol: 0.065 });
      this.tone({ type: 'square', freq: 784, dur: 0.08, vol: 0.065, delay: 0.055 });
      this.tone({ type: 'triangle', freq: 1175, dur: 0.14, vol: 0.06, delay: 0.11 });
    }

    playLever() {
      this.tone({ type: 'sawtooth', freq: 180, endFreq: 310, dur: 0.06, vol: 0.055 });
      this.tone({ type: 'square', freq: 440, endFreq: 520, dur: 0.08, vol: 0.055, delay: 0.055 });
    }

    playButton(pressed) {
      if (pressed) {
        this.tone({ type: 'square', freq: 340, endFreq: 520, dur: 0.06, vol: 0.055 });
      } else {
        this.tone({ type: 'square', freq: 290, endFreq: 210, dur: 0.055, vol: 0.045 });
      }
    }

    playPush() {
      var now = performance.now();
      if (now - this.lastPushTime < 145) return;
      this.lastPushTime = now;
      this.noise({ dur: 0.065, filterType: 'bandpass', cutoff: 340, vol: 0.04 });
      this.tone({ type: 'triangle', freq: 92, endFreq: 72, dur: 0.06, vol: 0.03 });
    }

    playWarn() {
      this.tone({ type: 'square', freq: 680, endFreq: 620, dur: 0.05, vol: 0.028 });
    }

    playHazardHit(type) {
      if (type === 'gear') {
        this.tone({ type: 'sawtooth', freq: 520, endFreq: 190, dur: 0.12, vol: 0.045 });
        this.noise({ dur: 0.09, filterType: 'bandpass', cutoff: 1400, vol: 0.04 });
      } else if (type === 'gift') {
        this.noise({ dur: 0.11, filterType: 'highpass', cutoff: 900, vol: 0.045 });
        this.tone({ type: 'triangle', freq: 220, endFreq: 110, dur: 0.09, vol: 0.045 });
      } else {
        this.tone({ type: 'triangle', freq: 140, endFreq: 48, dur: 0.13, vol: 0.075 });
        this.noise({ dur: 0.1, cutoff: 420, vol: 0.055 });
      }
    }

    playHurt() {
      this.tone({ type: 'sawtooth', freq: 240, endFreq: 78, dur: 0.22, vol: 0.09 });
      this.tone({ type: 'square', freq: 180, endFreq: 95, dur: 0.18, vol: 0.06, delay: 0.03 });
      this.noise({ dur: 0.12, cutoff: 700, vol: 0.05 });
    }

    playDoorOpen() {
      var notes = [330, 392, 494, 659];
      for (var i = 0; i < notes.length; i++) {
        this.tone({ type: 'square', freq: notes[i], dur: 0.11, vol: 0.06, delay: i * 0.065 });
      }
    }

    playGameOver() {
      var notes = [330, 294, 247, 196];
      for (var i = 0; i < notes.length; i++) {
        this.tone({ type: 'sawtooth', freq: notes[i], dur: 0.18, vol: 0.06, delay: i * 0.12 });
      }
    }

    playVictory() {
      // Świąteczna fanfara 8-bitowa
      var melody = [
        { f: 523, d: 0.11, t: 0.00 },
        { f: 659, d: 0.11, t: 0.11 },
        { f: 784, d: 0.12, t: 0.22 },
        { f: 1047, d: 0.28, t: 0.34 },
        { f: 880, d: 0.12, t: 0.62 },
        { f: 1047, d: 0.42, t: 0.74 }
      ];
      for (var i = 0; i < melody.length; i++) {
        this.tone({
          type: 'square',
          freq: melody[i].f,
          dur: melody[i].d,
          vol: 0.065,
          delay: melody[i].t
        });
        this.tone({
          type: 'triangle',
          freq: melody[i].f / 2,
          dur: melody[i].d,
          vol: 0.045,
          delay: melody[i].t
        });
      }
    }
  }

  SG.audio = new SoundEngine();
})(window.StefanGame);
