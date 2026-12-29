import { SongArrangement } from './musicalTimeline';
import { MusicalNoteEvent, MusicalPhrase, Track } from '../types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Beat-synchronized Web Audio API song & hit feedback engine.
 *
 * The FULL song (kick, snare, hi-hat, bassline, chords, and melody) plays
 * continuously from the exact same `SongArrangement` timeline that places
 * every incoming note on the 3D track. Player taps trigger crisp, key-matched
 * hit feedback chimes that blend harmoniously with the playing song.
 */
export class RhythmAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;

  private musicVolume = 0.85;
  private sfxVolume = 0.9;
  private lastStepPlayed = -1;
  private nextEventIndex = 0;
  private currentBpm = 132;

  private bufferCache = new Map<string, AudioBuffer>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeLoadToken = 0;
  private audioStartCtxTime = -1;
  private isAudioPlaying = false;
  private isMp3Mode = false;

  public setVolumes(musicPercent: number, sfxPercent: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicPercent / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPercent / 100));
    if (this.ctx && this.musicGain && this.sfxGain) {
      const musicScale = this.isMp3Mode ? 0.92 : 0.72;
      const sfxScale = this.isMp3Mode ? 0.24 : 0.38;
      this.musicGain.gain.setTargetAtTime(this.musicVolume * musicScale, this.ctx.currentTime, 0.03);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume * sfxScale, this.ctx.currentTime, 0.02);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4.2;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.92;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.72;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume * 0.38;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.2;
      const convolver = this.ctx.createConvolver();
      this.reverbBuffer = this.buildImpulseBuffer(this.ctx, 1.25, 2.8);
      convolver.buffer = this.reverbBuffer;

      this.delaySend = this.ctx.createGain();
      this.delaySend.gain.value = 0.12;
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = Math.min(0.85, (60 / this.currentBpm) * 0.75);
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2400;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.22;

      this.delaySend.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.compressor);

      this.reverbSend.connect(convolver);
      convolver.connect(this.compressor);

      this.musicGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public getCurrentTime(): number {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  }

  public isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public resetTrackClock(bpm: number, mp3Mode = false): void {
    this.stopAudioFile();
    this.lastStepPlayed = -1;
    this.nextEventIndex = 0;
    this.currentBpm = bpm;
    this.isMp3Mode = mp3Mode;
    if (this.delayNode && this.ctx) {
      const dottedEighth = Math.min(0.85, (60 / bpm) * 0.75);
      this.delayNode.delayTime.setTargetAtTime(dottedEighth, this.ctx.currentTime, 0.05);
    }
    this.setVolumes(this.musicVolume * 100, this.sfxVolume * 100);
  }

  public async startAudioFile(url: string, shouldPlay: () => boolean): Promise<boolean> {
    this.unlock();
    if (!this.ctx || !this.musicGain) return false;
    this.stopAudioFile();
    const token = ++this.activeLoadToken;
    this.isMp3Mode = true;
    this.setVolumes(this.musicVolume * 100, this.sfxVolume * 100);

    try {
      let buffer = this.bufferCache.get(url);
      if (!buffer) {
        const res = await fetch(url);
        if (!res.ok) return false;
        const raw = await res.arrayBuffer();
        if (token !== this.activeLoadToken || !this.ctx) return false;
        buffer = await this.ctx.decodeAudioData(raw);
        this.bufferCache.set(url, buffer);
      }

      if (token !== this.activeLoadToken || !this.ctx || !this.musicGain || !shouldPlay()) {
        return false;
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume().catch(() => {});
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.musicGain);
      const startAt = this.ctx.currentTime + 0.05;
      source.start(startAt);
      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
          this.isAudioPlaying = false;
        }
      };

      this.activeSource = source;
      this.audioStartCtxTime = startAt;
      this.isAudioPlaying = true;
      return true;
    } catch {
      return false;
    }
  }

  public getAudioElapsedSec(): number | null {
    if (!this.ctx || !this.isAudioPlaying || this.audioStartCtxTime < 0) return null;
    return Math.max(0, this.ctx.currentTime - this.audioStartCtxTime);
  }

  public stopAudioFile(): void {
    this.activeLoadToken += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        this.activeSource.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.activeSource = null;
    }
    this.audioStartCtxTime = -1;
    this.isAudioPlaying = false;
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Drives the FULL synchronized song directly from `SongArrangement`:
   *  - Backing groove (steady hats, warm chord pad, subtle pulse during intro count-in)
   *  - Every composed note event (`arrangement.notes`) scheduled EXACTLY when it
   *    reaches the hit bar so the incoming notes and song rhythm match 1-to-1!
   */
  public tickSong(track: Track, arrangement: SongArrangement, songTimeSec: number): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (songTimeSec < 0) return;

    const now = this.ctx.currentTime;
    const eighthSec = arrangement.beatSec / 2;
    const step = Math.floor(songTimeSec / eighthSec);

    // 1. Backing groove & chord bed (synced strictly to BPM and bar chord progression)
    if (step >= 0 && step > this.lastStepPlayed) {
      this.lastStepPlayed = step;
      const stepInBar = step % 8;
      const bar = Math.floor(step / 8);
      const chord = arrangement.chordProgression[bar % arrangement.chordProgression.length];
      const phrase: MusicalPhrase = arrangement.getPhraseForBar(bar);
      const isCountIn = songTimeSec < arrangement.leadInSec;

      if (isCountIn) {
        // Gentle count-in pulse before the first incoming note arrives
        if (stepInBar % 2 === 0) {
          const isDownbeat = stepInBar === 0;
          this.playOsc(now, isDownbeat ? 780 : 520, isDownbeat ? 520 : 380, 0.055, 'sine', isDownbeat ? 0.18 : 0.1, this.musicGain);
        }
      } else {
        // Steady hi-hat pocket keeps the groove moving seamlessly
        if (stepInBar % 2 === 1) {
          this.playHiHat(now, phrase === 'drop' || phrase === 'finale' ? 0.16 : 0.1, phrase === 'drop', this.musicGain);
        } else if (phrase === 'drop' || phrase === 'finale') {
          this.playHiHat(now, 0.075, false, this.musicGain);
        }

        // Warm chord pad on every bar start matching the song's harmony
        if (stepInBar === 0) {
          const padDur = arrangement.beatSec * 3.9;
          const padVol = phrase === 'break' ? 0.16 : phrase === 'drop' || phrase === 'finale' ? 0.13 : 0.095;
          const rootFreq = midiToFreq(track.synthRootMidi - 12 + chord.rootOffset);
          const fifthFreq = midiToFreq(track.synthRootMidi - 5 + chord.rootOffset);
          this.playWarmPad(now, rootFreq, padDur, padVol, this.musicGain);
          this.playWarmPad(now, fifthFreq, padDur, padVol * 0.55, this.musicGain);
        }

        // Light backing kick on 1 & 3 in drop/finale if no note already triggers it
        if ((phrase === 'drop' || phrase === 'finale') && stepInBar === 4) {
          this.playKick(now, 0.48, false, this.musicGain);
        }
      }
    }

    // 2. Schedule every musical event in the timeline RIGHT at its exact song time!
    // Uses slight lookahead so notes fire cleanly on the beat with zero drift.
    const lookaheadSec = 0.035;
    while (this.nextEventIndex < arrangement.notes.length) {
      const ev = arrangement.notes[this.nextEventIndex];
      if (ev.hitTimeSec > songTimeSec + lookaheadSec) break;
      const offset = Math.max(0, ev.hitTimeSec - songTimeSec);
      this.playArrangementEvent(ev, now + offset);
      this.nextEventIndex++;
    }
  }

  /**
   * Subtle, harmonious hit feedback sound when the player hits a note cleanly.
   * Blends smoothly with the playing song in the song's exact key!
   */
  public playHitFeedback(note: MusicalNoteEvent, quality: 'perfect' | 'good'): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    const baseMidi = note.midiNotes.length > 0 ? note.midiNotes[note.midiNotes.length - 1] + 12 : 76;
    const freq = midiToFreq(Math.min(96, Math.max(64, baseMidi)));

    if (quality === 'perfect') {
      this.playOsc(now, freq, freq * 1.002, 0.12, 'triangle', note.gold ? 0.34 : 0.24, this.sfxGain);
      if (note.gold) {
        this.playOsc(now + 0.025, freq * 1.5, freq * 1.5, 0.16, 'sine', 0.22, this.sfxGain);
      }
    } else {
      this.playOsc(now, freq * 0.75, freq * 0.75, 0.08, 'sine', 0.16, this.sfxGain);
    }
  }

  public playMissFeedback(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playOsc(now, 150, 88, 0.08, 'triangle', 0.14, this.sfxGain);
  }

  public playUiTap(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    this.playOsc(this.ctx.currentTime, 580, 740, 0.055, 'sine', 0.16, this.sfxGain);
  }

  public playUiConfirm(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playOsc(now, 523.25, 659.25, 0.09, 'triangle', 0.22, this.sfxGain);
    this.playOsc(now + 0.05, 659.25, 783.99, 0.12, 'sine', 0.2, this.sfxGain);
  }

  public playUiSoftError(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    this.playOsc(this.ctx.currentTime, 220, 165, 0.11, 'sine', 0.16, this.sfxGain);
  }

  public playStageClear(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const start = this.ctx!.currentTime + idx * 0.085;
      this.playOsc(start, f, f, 0.34, 'triangle', 0.26, this.sfxGain!);
      if (this.reverbSend) this.playOsc(start, f, f, 0.34, 'sine', 0.14, this.reverbSend);
    });
  }

  // --- Full Song Instrument Voices ---

  private playArrangementEvent(ev: MusicalNoteEvent, time: number): void {
    if (!this.musicGain) return;
    const v = ev.velocity;

    if (ev.layerKick) {
      this.playKick(time, v * 0.9, true, this.musicGain);
    }
    if (ev.layerSnare) {
      this.playSnare(time, v * 0.85, this.musicGain);
    }

    switch (ev.role) {
      case 'kick':
        this.playKick(time, v, true, this.musicGain);
        break;
      case 'snare':
        this.playSnare(time, v * 0.88, this.musicGain);
        if (ev.midiNotes.length > 0) {
          this.playMelodicVoice(time, ev, midiToFreq(ev.midiNotes[0]), v * 0.65, this.musicGain, false);
        }
        break;
      case 'hihat':
        this.playHiHat(time, v * 0.45, true, this.musicGain);
        if (ev.midiNotes.length > 0) {
          this.playMelodicVoice(time, ev, midiToFreq(ev.midiNotes[0]), v * 0.4, this.musicGain, false);
        }
        break;
      case 'bass':
        if (ev.midiNotes.length > 0) {
          this.playBass(time, midiToFreq(ev.midiNotes[0]), Math.max(0.18, ev.durationSec), v, this.musicGain);
        } else {
          this.playKick(time, v, true, this.musicGain);
        }
        break;
      case 'melody': {
        const freq = midiToFreq(ev.midiNotes[0] ?? 69);
        this.playMelodicVoice(time, ev, freq, v * 0.85, this.musicGain, true);
        break;
      }
      case 'chord':
        this.playChord(time, ev, v * 0.72, this.musicGain, true);
        break;
      case 'accent':
        this.playChord(time, ev, v * 0.86, this.musicGain, true);
        if (ev.gold && ev.midiNotes.length > 0) {
          const topFreq = midiToFreq(ev.midiNotes[ev.midiNotes.length - 1] + 12);
          this.playOsc(time + 0.015, topFreq, topFreq, Math.min(0.55, ev.durationSec), 'sine', v * 0.25, this.musicGain);
        }
        break;
    }
  }

  private playKick(time: number, vol: number, crisp: boolean, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(crisp ? 160 : 138, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(Math.min(0.9, vol * 0.78), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.23);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.25);

    if (crisp) {
      this.playOsc(time, 300, 92, 0.032, 'triangle', vol * 0.24, dest);
    }
  }

  private playSnare(time: number, vol: number, dest: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2300;
    filter.Q.value = 0.85;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    if (this.reverbSend) gain.connect(this.reverbSend);
    src.start(time);
    src.stop(time + 0.16);

    this.playOsc(time, 215, 118, 0.08, 'triangle', vol * 0.26, dest);
  }

  private playHiHat(time: number, vol: number, crisp: boolean, dest: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = crisp ? 7600 : 6200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.34, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (crisp ? 0.075 : 0.045));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.085);
  }

  private playBass(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const sub = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);
    harm.type = 'sawtooth';
    harm.frequency.setValueAtTime(freq, time);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.36;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);
    filter.Q.value = 2.0;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol * 0.48, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.62, dur));

    sub.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    sub.start(time);
    harm.start(time);
    const stopAt = time + Math.min(0.65, dur + 0.03);
    sub.stop(stopAt);
    harm.stop(stopAt);
  }

  private playMelodicVoice(
    time: number,
    ev: MusicalNoteEvent,
    freq: number,
    vol: number,
    dest: AudioNode,
    addEcho: boolean,
  ): void {
    if (!this.ctx) return;
    const dur = Math.max(0.14, Math.min(0.75, ev.durationSec));
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    if (ev.timbre === 'koto') {
      osc.type = 'triangle';
      overtone.type = 'sawtooth';
      overtone.frequency.setValueAtTime(freq * 2, time);
      overGain.gain.value = 0.18;
      filter.frequency.setValueAtTime(3400, time);
      filter.frequency.exponentialRampToValueAtTime(620, time + dur);
    } else if (ev.timbre === 'cowbell') {
      osc.type = 'square';
      overtone.type = 'square';
      overtone.frequency.setValueAtTime(freq * 1.498, time);
      overGain.gain.value = 0.34;
      filter.frequency.setValueAtTime(2400, time);
      filter.frequency.exponentialRampToValueAtTime(750, time + dur);
    } else if (ev.timbre === 'arp' || ev.timbre === 'synth') {
      osc.type = 'sawtooth';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 1.006, time);
      overGain.gain.value = 0.42;
      filter.frequency.setValueAtTime(3200, time);
      filter.frequency.exponentialRampToValueAtTime(520, time + dur);
    } else {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.0, time);
      overGain.gain.value = 0.24;
      filter.frequency.setValueAtTime(3600, time);
      filter.frequency.exponentialRampToValueAtTime(950, time + dur);
    }

    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.Q.value = ev.timbre === 'cowbell' ? 3.0 : 1.4;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol * 0.38, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    if (this.reverbSend) gain.connect(this.reverbSend);
    if (addEcho && this.delaySend) gain.connect(this.delaySend);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.03);
    overtone.stop(time + dur + 0.03);
  }

  private playChord(
    time: number,
    ev: MusicalNoteEvent,
    vol: number,
    dest: AudioNode,
    addEcho: boolean,
  ): void {
    if (!this.ctx) return;
    const notes = ev.midiNotes.length > 0 ? ev.midiNotes : [60, 64, 67];
    const dur = Math.max(0.28, Math.min(1.2, ev.durationSec));
    const perVoiceVol = (vol * 0.42) / Math.sqrt(notes.length);

    notes.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const start = time + idx * 0.01;
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();

      osc.type = ev.timbre === 'synth' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(560, start + dur);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(perVoiceVol, start + (ev.timbre === 'pad' ? 0.045 : 0.01));
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      if (this.reverbSend) gain.connect(this.reverbSend);
      if (addEcho && idx === notes.length - 1 && this.delaySend) gain.connect(this.delaySend);

      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  private playWarmPad(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.22);
    gain.gain.setValueAtTime(vol * 0.85, time + Math.max(0.25, dur - 0.3));
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playOsc(
    start: number,
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + dur);
    }
    gain.gain.setValueAtTime(Math.max(0.001, vol), start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * 0.25), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private buildImpulseBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  public dispose(): void {
    this.stopAudioFile();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const rhythmAudio = new RhythmAudioEngine();
