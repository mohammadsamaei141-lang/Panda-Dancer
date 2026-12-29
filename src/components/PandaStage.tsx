import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildSongArrangement } from '../audio/musicalTimeline';
import { rhythmAudio } from '../audio/rhythmAudio';
import { GameSettings, MusicalNoteEvent, ShopItem, Track, TrackResult } from '../types';

export interface HudSnapshot {
  score: number;
  combo: number;
  coinsEarned: number;
  elapsedSec: number;
  durationSec: number;
  judgment: {
    id: number;
    type: 'perfect' | 'good' | 'miss';
  } | null;
}

interface PandaStageProps {
  track: Track;
  costume: ShopItem;
  settings: GameSettings;
  isPaused: boolean;
  restartKey: number;
  onHudUpdate: (hud: HudSnapshot) => void;
  onComplete: (result: TrackResult) => void;
}

interface ChartNote extends MusicalNoteEvent {
  state: 'pending' | 'hit' | 'missed';
  impactTimer: number;
  missFade: number;
  z: number;
}

interface ExplosionState {
  lane: number;
  z: number;
  life: number;
  isPerfect: boolean;
  color: string;
  accentColor: string;
  ringCount: number;
}

interface BurstParticle {
  lane: number;
  zBase: number;
  xOffset: number;
  yOffset: number;
  zOffset: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  isFragment: boolean;
  life: number;
  decay: number;
  color: string;
}

const HIT_Z = 0.8;
const SPAWN_Z = -24;

function createRadialGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.12)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createTrailTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 128);
  return new THREE.CanvasTexture(c);
}

function createTileGradientTexture(c1: string, c2: string, c3: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size / 2;
  const r = Math.min(radius, h * 0.45);
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

function createRoundedSquareOutlineShape(outerSize: number, outerR: number, innerSize: number, innerR: number): THREE.Shape {
  const outer = createRoundedSquareShape(outerSize, outerR);
  const hole = new THREE.Path();
  const ih = innerSize / 2;
  const ir = Math.min(innerR, ih * 0.45);
  hole.moveTo(-ih + ir, -ih);
  hole.lineTo(-ih, -ih + ir);
  hole.lineTo(-ih, ih - ir);
  hole.quadraticCurveTo(-ih, ih, -ih + ir, ih);
  hole.lineTo(ih - ir, ih);
  hole.quadraticCurveTo(ih, ih, ih, ih - ir);
  hole.lineTo(ih, -ih + ir);
  hole.quadraticCurveTo(ih, -ih, ih - ir, -ih);
  hole.lineTo(-ih + ir, -ih);
  outer.holes.push(hole);
  return outer;
}

export const PandaStage: React.FC<PandaStageProps> = ({
  track,
  costume,
  settings,
  isPaused,
  restartKey,
  onHudUpdate,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(isPaused);
  const settingsRef = useRef(settings);
  const onHudRef = useRef(onHudUpdate);
  const onCompleteRef = useRef(onComplete);

  pausedRef.current = isPaused;
  settingsRef.current = settings;
  onHudRef.current = onHudUpdate;
  onCompleteRef.current = onComplete;

  // Pause / resume audio engine cleanly alongside gameplay pause modal
  useEffect(() => {
    if (isPaused) {
      rhythmAudio.suspend();
    } else {
      rhythmAudio.resume();
    }
  }, [isPaused]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const isMp3Track = Boolean(track.audioUrl);
    rhythmAudio.unlock();
    rhythmAudio.setVolumes(settingsRef.current.musicVolume, settingsRef.current.sfxVolume);
    rhythmAudio.resetTrackClock(track.bpm, isMp3Track);

    // Build structured musical timeline with harmonious instrument roles per track
    const arrangement = buildSongArrangement(track);
    const chart: ChartNote[] = arrangement.notes.map((ev) => ({
      ...ev,
      state: 'pending',
      impactTimer: 0,
      missFade: 0,
      z: SPAWN_Z,
    }));

    const laneX = [-1.8, 0, 1.8];
    const laneColorsHex = [0xff2e93, 0x8b2cf5, 0x00e5ff];
    const laneHexStr = ['#FF2E93', '#8B2CF5', '#00E5FF'];

    // Master song clock anchored to AudioContext.currentTime (and exact MP3 start time when using audioUrl)
    let songTime = 0;
    let lastAudioClock = rhythmAudio.getCurrentTime();
    let audioClockWasRunning = rhythmAudio.isRunning();
    let prevPaused = pausedRef.current;
    let mp3Started = false;
    let mp3Failed = false;
    let mp3LoadingDone = !isMp3Track;
    const firstBeatOffset = track.firstBeatSec ?? 0;

    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let perfectCount = 0;
    let goodCount = 0;
    let missCount = 0;
    let coinsEarned = 0;
    let judgmentSeq = 0;
    let currentJudgment: HudSnapshot['judgment'] = null;
    let finished = false;
    let lastHudEmit = 0;

    let leftHipTarget = 0;
    let rightHipTarget = 0;
    let leftHipCurrent = 0;
    let rightHipCurrent = 0;
    let leftHipTimer = 0;
    let rightHipTimer = 0;

    // Reactive stage light pulses driven EXCLUSIVELY by player-performed sounds
    let stagePulseLeft = 0;
    let stagePulseRight = 0;
    let stagePulseKick = 0;

    const hitFlashes = [0, 0, 0];
    const explosions: ExplosionState[] = [];
    const particles: BurstParticle[] = [];

    const emitHud = (force = false) => {
      const now = performance.now();
      if (!force && now - lastHudEmit < 75) return;
      lastHudEmit = now;
      onHudRef.current({
        score,
        combo,
        coinsEarned,
        elapsedSec: Math.min(songTime, track.durationSec),
        durationSec: track.durationSec,
        judgment: currentJudgment,
      });
    };

    const setJudgment = (type: 'perfect' | 'good' | 'miss') => {
      judgmentSeq++;
      currentJudgment = { id: judgmentSeq, type };
      emitHud(true);
    };

    const triggerPandaHip = (side: 'left' | 'right' | 'both') => {
      if (pausedRef.current) return;
      if (side === 'left' || side === 'both') {
        leftHipTarget = 1;
        leftHipTimer = 14;
        stagePulseLeft = 1.0;
      }
      if (side === 'right' || side === 'both') {
        rightHipTarget = 1;
        rightHipTimer = 14;
        stagePulseRight = 1.0;
      }
    };

    const spawnExplosion = (note: ChartNote, accuracy: 'perfect' | 'good') => {
      const palettes = [
        ['#FF2E93', '#8B2CF5', '#FF85C2'],
        ['#8B2CF5', '#FF2E93', '#00E5FF'],
        ['#00E5FF', '#00F5D4', '#8B2CF5'],
      ];
      const palette = note.gold ? ['#FFD166', '#FFF3B8', '#00E5FF'] : palettes[note.lane];
      const isPerfect = accuracy === 'perfect';
      const isBig = note.role === 'accent' || note.role === 'chord' || note.gold;
      hitFlashes[note.lane] = isPerfect ? 1.0 : 0.6;
      if (note.role === 'kick' || note.layerKick) {
        stagePulseKick = isPerfect ? 1.0 : 0.65;
      }

      explosions.push({
        lane: note.lane,
        z: note.z,
        life: 1.0,
        isPerfect: isPerfect || isBig,
        color: palette[0],
        accentColor: palette[1],
        ringCount: isBig || isPerfect ? 3 : 2,
      });

      const gfx = settingsRef.current.graphicsQuality;
      const baseCount = gfx === 'low' ? 6 : gfx === 'medium' ? 14 : 22;
      const count = isPerfect ? (isBig ? baseCount + 6 : baseCount) : Math.ceil(baseCount * 0.55);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
        const speed = (isPerfect ? 0.065 : 0.04) + Math.random() * (isPerfect ? 0.11 : 0.06);
        particles.push({
          lane: note.lane,
          zBase: note.z,
          xOffset: Math.cos(angle) * 0.18,
          yOffset: 0.08 + Math.random() * 0.15,
          zOffset: Math.sin(angle) * 0.14,
          vx: Math.cos(angle) * speed,
          vy: 0.035 + Math.random() * (isPerfect ? 0.11 : 0.065),
          vz: Math.sin(angle) * speed * 0.75,
          size: (isPerfect ? 0.07 : 0.045) + Math.random() * (isPerfect ? 0.075 : 0.04),
          isFragment: i % 4 === 0,
          life: 1.0,
          decay: isPerfect ? 0.032 : 0.046,
          color: i % 5 === 0 ? '#FFFFFF' : palette[i % palette.length],
        });
      }
    };

    const registerNoteHit = (note: ChartNote) => {
      if (note.state !== 'pending') return;
      const calOffsetSec = settingsRef.current.calibrationMs / 1000;
      const timingError = Math.abs(songTime - calOffsetSec - note.hitTimeSec);
      const side = note.lane === 0 ? 'left' : note.lane === 2 ? 'right' : 'both';

      // Crisp, responsive interactive timing windows
      if (timingError <= 0.36) {
        const isPerfect = timingError <= 0.16 || (note.gold && timingError <= 0.22);
        const quality: 'perfect' | 'good' = isPerfect ? 'perfect' : 'good';

        note.state = 'hit';
        note.impactTimer = 1.0;

        // 1. Play crisp key-matched hit feedback blended with the playing song
        rhythmAudio.playHitFeedback(note, quality);
        // 2. Move panda hips matched to LEFT / RIGHT / BOTH
        triggerPandaHip(side);
        // 3. Fire neon explosion synced with the hit
        spawnExplosion(note, quality);

        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
        const comboBonus = Math.min(200, Math.floor(combo / 5) * 20);

        if (isPerfect) {
          perfectCount += 1;
          score += (note.gold ? 500 : 350) + comboBonus;
          coinsEarned += note.gold ? 8 : 3;
          setJudgment('perfect');
        } else {
          goodCount += 1;
          score += (note.gold ? 260 : 180) + Math.floor(comboBonus * 0.5);
          coinsEarned += note.gold ? 4 : 1;
          setJudgment('good');
        }
      } else {
        note.state = 'missed';
        note.missFade = 1.0;
        missCount += 1;
        combo = 0;
        rhythmAudio.playMissFeedback();
        setJudgment('miss');
      }
    };

    const registerMissedNote = (note: ChartNote) => {
      if (note.state !== 'pending') return;
      note.state = 'missed';
      note.missFade = 1.0;
      missCount += 1;
      combo = 0;
      setJudgment('miss');
    };

    const hitLaneByKey = (targetLane: 0 | 1 | 2) => {
      if (pausedRef.current || finished) return;
      const calOffsetSec = settingsRef.current.calibrationMs / 1000;
      let bestNote: ChartNote | null = null;
      let bestErr = 999;

      for (let i = 0; i < chart.length; i++) {
        const n = chart[i];
        if (n.state !== 'pending' || n.lane !== targetLane) continue;
        const err = Math.abs(songTime - calOffsetSec - n.hitTimeSec);
        if (err < bestErr) {
          bestErr = err;
          bestNote = n;
        }
      }

      if (bestNote && bestErr <= 0.44) {
        registerNoteHit(bestNote);
      } else {
        triggerPandaHip(targetLane === 0 ? 'left' : targetLane === 2 ? 'right' : 'both');
        rhythmAudio.playMissFeedback();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || finished) return;
      if (e.repeat) return;
      rhythmAudio.unlock();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        hitLaneByKey(0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        hitLaneByKey(2);
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        hitLaneByKey(1);
      }
    };

    let activeTapDetector: ((clientX: number, clientY: number) => void) | null = null;
    const onPointerDown = (e: PointerEvent) => {
      rhythmAudio.unlock();
      if (pausedRef.current || finished) return;
      if (activeTapDetector) activeTapDetector(e.clientX, e.clientY);
    };

    window.addEventListener('keydown', onKeyDown);
    container.addEventListener('pointerdown', onPointerDown);

    const advanceSongClock = (frameDt: number) => {
      const nowPaused = pausedRef.current;
      if (nowPaused) {
        prevPaused = true;
        return 0;
      }
      if (prevPaused) {
        // Re-anchor smoothly when resuming from pause so zero time jumps
        prevPaused = false;
        lastAudioClock = rhythmAudio.getCurrentTime();
        audioClockWasRunning = rhythmAudio.isRunning();
      }

      if (isMp3Track && !mp3Failed) {
        if (!mp3LoadingDone) return 0;
        const elapsed = rhythmAudio.getAudioElapsedSec();
        if (elapsed !== null) {
          const dt = Math.max(0, elapsed - songTime);
          songTime = elapsed;
          return dt;
        }
        // Only tick past the end once the MP3 buffer finishes naturally
        if (mp3Started && songTime > 1) {
          songTime += frameDt;
          return frameDt;
        }
        return 0;
      }

      const audioRunning = rhythmAudio.isRunning();
      const audioNow = rhythmAudio.getCurrentTime();
      let dt = frameDt;

      if (audioRunning && audioClockWasRunning) {
        const audioDt = audioNow - lastAudioClock;
        if (audioDt >= 0 && audioDt < 0.2) {
          dt = audioDt;
        }
      }
      lastAudioClock = audioNow;
      audioClockWasRunning = audioRunning;

      songTime += dt;
      return dt;
    };

    const finishTrack = () => {
      if (finished) return;
      finished = true;
      const totalJudged = Math.max(1, perfectCount + goodCount + missCount);
      const accuracy = Math.min(100, ((perfectCount + goodCount * 0.6) / totalJudged) * 100);
      const stars = accuracy >= 88 ? 3 : accuracy >= 64 ? 2 : 1;
      const finalCoins = track.coinRewardBase + coinsEarned + stars * 25;
      rhythmAudio.playStageClear();
      onCompleteRef.current({
        trackId: track.id,
        score,
        maxCombo,
        accuracy,
        perfectCount,
        goodCount,
        missCount,
        stars,
        coinsEarned: finalCoins,
        isNewBest: false,
      });
    };

    let rafId = 0;
    let disposed = false;
    let cleanupRenderer: (() => void) | null = null;
    let useWebGL = false;

    if (isMp3Track && track.audioUrl) {
      rhythmAudio.startAudioFile(track.audioUrl, () => !disposed && !finished).then((ok) => {
        if (disposed) return;
        mp3LoadingDone = true;
        mp3Started = ok;
        mp3Failed = !ok;
      });
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: settingsRef.current.graphicsQuality !== 'low',
        alpha: true,
      });
      const getMaxDpr = () =>
        settingsRef.current.graphicsQuality === 'low' ? 1 : settingsRef.current.graphicsQuality === 'medium' ? 1.5 : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getMaxDpr()));

      const initialW = container.clientWidth || 390;
      const initialH = container.clientHeight || 844;
      renderer.setSize(initialW, initialH, false);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x0b0917, 0.032);

      const camera = new THREE.PerspectiveCamera(58, initialW / initialH, 0.1, 100);
      camera.position.set(0, 4.6, 7.2);
      camera.lookAt(0, 0.2, -5.5);

      // Lighting (pink & cyan react directly to player's performed sounds!)
      scene.add(new THREE.AmbientLight(0x8b2cf5, 0.85));
      const pinkLight = new THREE.PointLight(0xff2e93, 2.5, 26);
      pinkLight.position.set(-4, 5, 2);
      scene.add(pinkLight);
      const cyanLight = new THREE.PointLight(0x00e5ff, 2.5, 26);
      cyanLight.position.set(4, 5, 2);
      scene.add(cyanLight);
      const rimLight = new THREE.DirectionalLight(0xffffff, 1.15);
      rimLight.position.set(0, 8, 6);
      scene.add(rimLight);

      // 3-Lane Futuristic Track
      const trackGeo = new THREE.PlaneGeometry(5.6, 28, 6, 16);
      const trackMat = new THREE.MeshStandardMaterial({
        color: 0x16112b,
        roughness: 0.24,
        metalness: 0.65,
      });
      const trackMesh = new THREE.Mesh(trackGeo, trackMat);
      trackMesh.rotation.x = -Math.PI / 2;
      trackMesh.position.set(0, -0.55, -7);
      scene.add(trackMesh);

      // Scrolling Beat Bars along track synced strictly to song BPM
      const beatBarGeo = new THREE.BoxGeometry(5.45, 0.015, 0.06);
      const beatBarMat = new THREE.MeshBasicMaterial({ color: 0x322b52, transparent: true, opacity: 0.72 });
      const beatBars: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const bar = new THREE.Mesh(beatBarGeo, beatBarMat);
        bar.position.set(0, -0.535, -20 + i * 3.4);
        scene.add(bar);
        beatBars.push(bar);
      }

      // Glowing Lane Rails
      const railColors = [0xff2e93, 0x8b2cf5, 0x8b2cf5, 0x00e5ff];
      const railX = [-2.7, -0.9, 0.9, 2.7];
      const railGeo = new THREE.BoxGeometry(0.08, 0.08, 28);
      const rails: THREE.Mesh[] = [];
      railX.forEach((rx, idx) => {
        const rail = new THREE.Mesh(railGeo, new THREE.MeshBasicMaterial({ color: railColors[idx] }));
        rail.position.set(rx, -0.51, -7);
        scene.add(rail);
        rails.push(rail);
      });

      // Gold Hit Zone Bar (subtly swells when player performs a kick!)
      const hitBarMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      const hitBar = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.065, 0.3), hitBarMat);
      hitBar.position.set(0, -0.5, HIT_Z);
      scene.add(hitBar);

      // 3D Panda Character wearing equipped Panda Shop costume
      const panda = new THREE.Group();
      panda.position.set(0, 3.82, 1.05);
      panda.scale.set(0.47, 0.47, 0.47);

      const blackFurMat = new THREE.MeshStandardMaterial({ color: 0x1b1926, roughness: 0.55 });
      const whiteFurMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ff, roughness: 0.45 });
      const hoodieMat = new THREE.MeshStandardMaterial({ color: costume.hoodieColor, roughness: 0.45, metalness: 0.2 });
      const leftGlowMat = new THREE.MeshBasicMaterial({ color: costume.leftGlowColor });
      const rightGlowMat = new THREE.MeshBasicMaterial({ color: costume.rightGlowColor });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 24), hoodieMat);
      torso.scale.set(1.05, 1.1, 0.85);
      torso.position.set(0, 0.3, 0);
      panda.add(torso);

      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 20), hoodieMat);
      hood.scale.set(1.1, 0.75, 0.75);
      hood.position.set(0, 0.72, 0.22);
      panda.add(hood);

      const leftHipGroup = new THREE.Group();
      leftHipGroup.position.set(-0.34, -0.22, 0);
      const leftHipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), whiteFurMat);
      leftHipMesh.scale.set(1.05, 0.95, 0.95);
      leftHipGroup.add(leftHipMesh);
      const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.45, 16), blackFurMat);
      leftLeg.position.set(-0.04, -0.34, 0);
      leftHipGroup.add(leftLeg);
      const leftGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 12, 24), leftGlowMat);
      leftGlowRing.rotation.x = Math.PI / 2;
      leftHipGroup.add(leftGlowRing);
      panda.add(leftHipGroup);

      const rightHipGroup = new THREE.Group();
      rightHipGroup.position.set(0.34, -0.22, 0);
      const rightHipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), whiteFurMat);
      rightHipMesh.scale.set(1.05, 0.95, 0.95);
      rightHipGroup.add(rightHipMesh);
      const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.45, 16), blackFurMat);
      rightLeg.position.set(0.04, -0.34, 0);
      rightHipGroup.add(rightLeg);
      const rightGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 12, 24), rightGlowMat);
      rightGlowRing.rotation.x = Math.PI / 2;
      rightHipGroup.add(rightGlowRing);
      panda.add(rightHipGroup);

      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), whiteFurMat);
      tail.position.set(0, -0.18, 0.48);
      panda.add(tail);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 28, 28), whiteFurMat);
      head.scale.set(1.12, 0.98, 1.0);
      head.position.set(0, 1.18, 0);
      panda.add(head);

      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), blackFurMat);
      earL.position.set(-0.46, 1.62, 0.02);
      panda.add(earL);
      const earR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), blackFurMat);
      earR.position.set(0.46, 1.62, 0.02);
      panda.add(earR);

      // Headphones
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 12, 32, Math.PI), blackFurMat);
      band.position.set(0, 1.24, 0);
      panda.add(band);
      const cupGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20);
      const cupL = new THREE.Mesh(cupGeo, blackFurMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.64, 1.18, 0);
      panda.add(cupL);
      const cupLGlow = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 10, 24), leftGlowMat);
      cupLGlow.rotation.y = Math.PI / 2;
      cupLGlow.position.set(-0.72, 1.18, 0);
      panda.add(cupLGlow);
      const cupR = new THREE.Mesh(cupGeo, blackFurMat);
      cupR.rotation.z = Math.PI / 2;
      cupR.position.set(0.64, 1.18, 0);
      panda.add(cupR);
      const cupRGlow = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 10, 24), rightGlowMat);
      cupRGlow.rotation.y = Math.PI / 2;
      cupRGlow.position.set(0.72, 1.18, 0);
      panda.add(cupRGlow);

      if (costume.hasCatEars) {
        const coneGeo = new THREE.ConeGeometry(0.16, 0.34, 4);
        const catL = new THREE.Mesh(coneGeo, leftGlowMat);
        catL.position.set(-0.4, 1.88, 0.02);
        catL.rotation.z = 0.28;
        panda.add(catL);
        const catR = new THREE.Mesh(coneGeo, rightGlowMat);
        catR.position.set(0.4, 1.88, 0.02);
        catR.rotation.z = -0.28;
        panda.add(catR);
      }
      if (costume.hasCrown) {
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0xffd166,
          metalness: 0.8,
          roughness: 0.2,
          emissive: 0x5c3d00,
          emissiveIntensity: 0.45,
        });
        const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.2, 6), crownMat);
        crownBase.position.set(0, 1.84, 0.02);
        panda.add(crownBase);
        for (let i = 0; i < 5; i++) {
          const ang = (Math.PI * 2 * i) / 5;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), crownMat);
          spike.position.set(Math.cos(ang) * 0.24, 2.0, Math.sin(ang) * 0.24 + 0.02);
          panda.add(spike);
        }
      }
      if (costume.hasVisor) {
        const visor = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 10, 24, Math.PI * 1.15), leftGlowMat);
        visor.rotation.x = Math.PI / 2;
        visor.rotation.z = -0.25;
        visor.position.set(0, 1.24, 0.04);
        panda.add(visor);
      }

      scene.add(panda);

      // Shared note textures & geometries (faithful square rounded-corner neon design)
      const glowTex = createRadialGlowTexture();
      const trailTex = createTrailTexture();
      const tileTextures = [
        createTileGradientTexture('#FF5CB3', '#FF2E93', '#8B2CF5'),
        createTileGradientTexture('#B26EFF', '#8B2CF5', '#FF2E93'),
        createTileGradientTexture('#5CF2FF', '#00E5FF', '#00F5D4'),
      ];
      const goldTileTexture = createTileGradientTexture('#FFF5C0', '#FFD166', '#00E5FF');

      const squareShape = createRoundedSquareShape(1.12, 0.2);
      const tileCoreGeo = new THREE.ExtrudeGeometry(squareShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        curveSegments: 10,
      });
      tileCoreGeo.rotateX(-Math.PI / 2);
      tileCoreGeo.center();

      const rimShape = createRoundedSquareShape(1.22, 0.23);
      const tileRimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: 0.06,
        bevelEnabled: false,
        curveSegments: 10,
      });
      tileRimGeo.rotateX(-Math.PI / 2);
      tileRimGeo.center();

      const topBorderShape = createRoundedSquareOutlineShape(1.14, 0.2, 1.0, 0.16);
      const topBorderGeo = new THREE.ShapeGeometry(topBorderShape, 10);
      topBorderGeo.rotateX(-Math.PI / 2);

      interface TileSlot {
        group: THREE.Group;
        noteIndex: number;
        coreMat: THREE.MeshStandardMaterial;
        rimMat: THREE.MeshBasicMaterial;
        auraMat: THREE.MeshBasicMaterial;
        trailMat: THREE.MeshBasicMaterial;
        arrowL: THREE.Mesh;
        arrowR: THREE.Mesh;
        dualBars: THREE.Group;
      }

      const POOL_SIZE = 28;
      const tilePool: TileSlot[] = [];

      const arrowLeftShape = new THREE.Shape();
      arrowLeftShape.moveTo(-0.17, 0);
      arrowLeftShape.lineTo(0.11, 0.13);
      arrowLeftShape.lineTo(0.05, 0);
      arrowLeftShape.lineTo(0.11, -0.13);
      arrowLeftShape.closePath();
      const arrowLeftGeo = new THREE.ShapeGeometry(arrowLeftShape);
      arrowLeftGeo.rotateX(-Math.PI / 2);

      const arrowRightShape = new THREE.Shape();
      arrowRightShape.moveTo(0.17, 0);
      arrowRightShape.lineTo(-0.11, 0.13);
      arrowRightShape.lineTo(-0.05, 0);
      arrowRightShape.lineTo(-0.11, -0.13);
      arrowRightShape.closePath();
      const arrowRightGeo = new THREE.ShapeGeometry(arrowRightShape);
      arrowRightGeo.rotateX(-Math.PI / 2);

      const dualBarGeo = new THREE.PlaneGeometry(0.11, 0.3);
      const whiteGlyphMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });

      for (let i = 0; i < POOL_SIZE; i++) {
        const g = new THREE.Group();
        const auraMat = new THREE.MeshBasicMaterial({
          map: glowTex,
          color: 0xff2e93,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const aura = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), auraMat);
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = -0.1;
        g.add(aura);

        const trailMat = new THREE.MeshBasicMaterial({
          map: trailTex,
          color: 0xff2e93,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const trail = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.4), trailMat);
        trail.rotation.x = -Math.PI / 2;
        trail.position.set(0, -0.05, -1.65);
        g.add(trail);

        const rimMat = new THREE.MeshBasicMaterial({ color: 0xff2e93, transparent: true, opacity: 0.9 });
        const rim = new THREE.Mesh(tileRimGeo, rimMat);
        rim.position.y = -0.03;
        g.add(rim);

        const coreMat = new THREE.MeshStandardMaterial({
          map: tileTextures[0],
          color: 0xffffff,
          emissive: 0xff2e93,
          emissiveIntensity: 0.46,
          roughness: 0.08,
          metalness: 0.24,
        });
        const core = new THREE.Mesh(tileCoreGeo, coreMat);
        core.position.y = 0.01;
        g.add(core);

        const topBorder = new THREE.Mesh(
          topBorderGeo,
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
        );
        topBorder.position.y = 0.096;
        g.add(topBorder);

        const gloss = new THREE.Mesh(
          new THREE.PlaneGeometry(0.86, 0.32),
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: 0xffffff,
            transparent: true,
            opacity: 0.38,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        gloss.rotation.x = -Math.PI / 2;
        gloss.position.set(-0.04, 0.098, -0.22);
        g.add(gloss);

        const arrowL = new THREE.Mesh(arrowLeftGeo, whiteGlyphMat);
        arrowL.position.set(0, 0.105, 0.04);
        g.add(arrowL);

        const arrowR = new THREE.Mesh(arrowRightGeo, whiteGlyphMat);
        arrowR.position.set(0, 0.105, 0.04);
        g.add(arrowR);

        const dualBars = new THREE.Group();
        const bL = new THREE.Mesh(dualBarGeo, whiteGlyphMat);
        bL.rotation.x = -Math.PI / 2;
        bL.position.set(-0.14, 0.105, 0.04);
        const bR = new THREE.Mesh(dualBarGeo, whiteGlyphMat);
        bR.rotation.x = -Math.PI / 2;
        bR.position.set(0.14, 0.105, 0.04);
        dualBars.add(bL, bR);
        g.add(dualBars);

        g.visible = false;
        g.userData = { slotIndex: i };
        scene.add(g);

        tilePool.push({
          group: g,
          noteIndex: -1,
          coreMat,
          rimMat,
          auraMat,
          trailMat,
          arrowL,
          arrowR,
          dualBars,
        });
      }

      const hitFlashPads = laneX.map((lx, idx) => {
        const mat = new THREE.MeshBasicMaterial({
          map: glowTex,
          color: laneColorsHex[idx],
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), mat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(lx, -0.46, HIT_Z);
        scene.add(pad);
        return mat;
      });

      const ringPool: Array<{
        group: THREE.Group;
        shock: THREE.Mesh;
        shockMat: THREE.MeshBasicMaterial;
        rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>;
      }> = [];
      for (let e = 0; e < 6; e++) {
        const eg = new THREE.Group();
        const shockMat = new THREE.MeshBasicMaterial({
          map: glowTex,
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const shock = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), shockMat);
        shock.rotation.x = -Math.PI / 2;
        eg.add(shock);
        const rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
        for (let r = 0; r < 3; r++) {
          const rMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 32), rMat);
          rMesh.rotation.x = -Math.PI / 2;
          eg.add(rMesh);
          rings.push({ mesh: rMesh, mat: rMat });
        }
        eg.visible = false;
        scene.add(eg);
        ringPool.push({ group: eg, shock, shockMat, rings });
      }

      const burstGeo = new THREE.SphereGeometry(1, 7, 7);
      const burstMeshes: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>[] = [];
      const MAX_BURST = 96;
      for (let i = 0; i < MAX_BURST; i++) {
        const m = new THREE.Mesh(
          burstGeo,
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
          }),
        );
        m.visible = false;
        scene.add(m);
        burstMeshes.push(m);
      }

      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const projVec = new THREE.Vector3();

      activeTapDetector = (clientX: number, clientY: number) => {
        const rect = canvas.getBoundingClientRect();
        const localX = clientX - rect.left;
        const localY = clientY - rect.top;
        pointerNdc.x = (localX / rect.width) * 2 - 1;
        pointerNdc.y = -(localY / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointerNdc, camera);
        const visibleGroups = tilePool.filter((s) => s.group.visible && s.noteIndex >= 0).map((s) => s.group);
        const hits = raycaster.intersectObjects(visibleGroups, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && obj.userData.slotIndex === undefined) obj = obj.parent;
          if (obj) {
            const slot = tilePool[obj.userData.slotIndex as number];
            const note = chart[slot.noteIndex];
            if (note && note.state === 'pending') {
              registerNoteHit(note);
              return;
            }
          }
        }

        let bestNote: ChartNote | null = null;
        let bestScreenDist = 9999;
        for (let i = 0; i < tilePool.length; i++) {
          const slot = tilePool[i];
          if (!slot.group.visible || slot.noteIndex < 0) continue;
          const note = chart[slot.noteIndex];
          if (!note || note.state !== 'pending') continue;
          projVec.copy(slot.group.position);
          projVec.project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * rect.width;
          const sy = (-projVec.y * 0.5 + 0.5) * rect.height;
          const dx = Math.abs(localX - sx);
          const dy = Math.abs(localY - sy);
          if (dx <= 76 && dy <= 68) {
            const d = Math.hypot(dx, dy);
            if (d < bestScreenDist) {
              bestScreenDist = d;
              bestNote = note;
            }
          }
        }

        if (bestNote) {
          registerNoteHit(bestNote);
        } else {
          const fracX = localX / rect.width;
          const lane: 0 | 1 | 2 = fracX < 0.34 ? 0 : fracX > 0.66 ? 2 : 1;
          hitLaneByKey(lane);
        }
      };

      const resize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getMaxDpr()));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);

      useWebGL = true;
      let lastTime = performance.now();

      const animate = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        const frameDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const dt = advanceSongClock(frameDt);
        const dtScale = (pausedRef.current ? frameDt : Math.max(0.001, dt)) * 60;

        if (!pausedRef.current && !finished) {
          // For synthetic tracks, play the full beat-synchronized arrangement.
          // For real MP3 tracks, the decoded MP3 plays sample-accurately via AudioBufferSourceNode.
          if (!isMp3Track || mp3Failed) {
            rhythmAudio.tickSong(track, arrangement, songTime);
          }

          // Beat bars scroll in exact lock with the song's true beat phase & BPM
          const beatPhase = Math.max(0, songTime - firstBeatOffset) / arrangement.beatSec;
          const beatProgress = beatPhase % 1;
          beatBars.forEach((b, idx) => {
            b.position.z = -20 + ((idx + beatProgress) % 8) * 3.4;
          });

          // Panda subtle beat-groove nod
          const bob = Math.sin(beatPhase * Math.PI * 2);
          head.position.y = 1.18 + Math.abs(bob) * 0.045;
          panda.position.y = 3.82 + bob * 0.025;

          // Update note z-positions & detect silently missed notes
          for (let i = 0; i < chart.length; i++) {
            const n = chart[i];
            n.z = HIT_Z - (n.hitTimeSec - songTime) * track.noteSpeed;
            if (n.state === 'pending' && n.z > HIT_Z + 2.8) {
              registerMissedNote(n);
            } else if (n.state === 'hit' && n.impactTimer > 0) {
              n.impactTimer = Math.max(0, n.impactTimer - 0.095 * dtScale);
            } else if (n.state === 'missed' && n.missFade > 0) {
              n.missFade = Math.max(0, n.missFade - 0.045 * dtScale);
            }
          }

          emitHud(false);
          if (songTime >= track.durationSec) {
            finishTrack();
          }
        }

        // Reactive lights & headphone glow pulsing EXCLUSIVELY to player's tapped music!
        stagePulseLeft = Math.max(0, stagePulseLeft - 0.075 * dtScale);
        stagePulseRight = Math.max(0, stagePulseRight - 0.075 * dtScale);
        stagePulseKick = Math.max(0, stagePulseKick - 0.085 * dtScale);

        pinkLight.intensity = 2.1 + stagePulseLeft * 2.2 + stagePulseKick * 0.8;
        cyanLight.intensity = 2.1 + stagePulseRight * 2.2 + stagePulseKick * 0.8;
        hitBar.scale.set(1, 1 + stagePulseKick * 1.4, 1 + stagePulseKick * 0.45);
        cupLGlow.scale.setScalar(1 + stagePulseLeft * 0.24);
        cupRGlow.scale.setScalar(1 + stagePulseRight * 0.24);
        rails[0].scale.set(1 + stagePulseLeft * 0.7, 1 + stagePulseLeft * 0.7, 1);
        rails[3].scale.set(1 + stagePulseRight * 0.7, 1 + stagePulseRight * 0.7, 1);

        // Assign active notes into reusable tilePool
        const activeNotes: number[] = [];
        for (let i = 0; i < chart.length && activeNotes.length < POOL_SIZE; i++) {
          const n = chart[i];
          if (n.z >= SPAWN_Z && n.z <= HIT_Z + 3.2) {
            if (
              n.state === 'pending' ||
              (n.state === 'hit' && n.impactTimer > 0) ||
              (n.state === 'missed' && n.missFade > 0)
            ) {
              activeNotes.push(i);
            }
          }
        }

        for (let s = 0; s < POOL_SIZE; s++) {
          const slot = tilePool[s];
          if (s < activeNotes.length) {
            const ni = activeNotes[s];
            const n = chart[ni];
            slot.noteIndex = ni;
            slot.group.visible = true;

            const baseColor = n.gold ? 0xffd166 : laneColorsHex[n.lane];
            const laneColor = laneColorsHex[n.lane];
            slot.coreMat.map = n.gold ? goldTileTexture : tileTextures[n.lane];
            slot.rimMat.color.setHex(n.gold ? 0xfff3c4 : laneColor);
            slot.auraMat.color.setHex(baseColor);
            slot.trailMat.color.setHex(baseColor);
            slot.arrowL.visible = n.lane === 0;
            slot.arrowR.visible = n.lane === 2;
            slot.dualBars.visible = n.lane === 1;

            const hoverY = -0.3 + Math.sin(songTime * 5 + ni) * 0.025;
            slot.group.position.set(laneX[n.lane], hoverY, n.z);

            if (n.state === 'hit') {
              if (n.impactTimer > 0.55) {
                const comp = 0.72 + (1 - n.impactTimer) * 0.25;
                slot.group.scale.set(comp, 0.52, comp);
                slot.coreMat.emissive.setHex(0xffffff);
                slot.coreMat.emissiveIntensity = 1.4;
                slot.auraMat.opacity = 0.95;
              } else {
                const dissolve = Math.max(0.01, n.impactTimer / 0.55);
                slot.group.scale.setScalar(dissolve);
                slot.auraMat.opacity = dissolve * 0.6;
                slot.trailMat.opacity = dissolve * 0.25;
              }
            } else if (n.state === 'missed') {
              slot.group.scale.setScalar(0.88);
              slot.coreMat.emissive.setHex(0xef4444);
              slot.coreMat.emissiveIntensity = 0.45 * n.missFade;
              slot.auraMat.opacity = 0.1 * n.missFade;
              slot.trailMat.opacity = 0.08 * n.missFade;
            } else {
              const inWindow = Math.abs(n.z - HIT_Z) < 2.2;
              const isChord = n.role === 'chord' || n.role === 'accent';
              slot.group.scale.setScalar(inWindow ? (isChord ? 1.09 : 1.04) : isChord ? 1.04 : 1.0);
              slot.coreMat.emissive.setHex(baseColor);
              slot.coreMat.emissiveIntensity = n.gold ? 0.62 : inWindow ? 0.58 : 0.42;
              slot.auraMat.opacity = inWindow ? 0.72 : 0.44;
              slot.trailMat.opacity = 0.34;
            }
          } else {
            slot.noteIndex = -1;
            slot.group.visible = false;
          }
        }

        // Hit-zone lane flashes
        for (let l = 0; l < 3; l++) {
          if (hitFlashes[l] > 0) {
            hitFlashes[l] = Math.max(0, hitFlashes[l] - 0.065 * dtScale);
            hitFlashPads[l].opacity = hitFlashes[l] * 0.65;
          }
        }

        // Shockwave rings
        for (let e = explosions.length - 1; e >= 0; e--) {
          explosions[e].life -= (explosions[e].isPerfect ? 0.036 : 0.05) * dtScale;
          if (explosions[e].life <= 0) explosions.splice(e, 1);
        }
        for (let pIdx = 0; pIdx < ringPool.length; pIdx++) {
          const item = ringPool[pIdx];
          if (pIdx < explosions.length) {
            const ex = explosions[pIdx];
            const prog = 1 - ex.life;
            item.group.visible = true;
            item.group.position.set(laneX[ex.lane], -0.26, ex.z);
            item.shockMat.color.set(ex.color);
            item.shockMat.opacity = ex.life * (ex.isPerfect ? 0.85 : 0.45);
            item.shock.scale.setScalar(0.75 + prog * (ex.isPerfect ? 2.1 : 1.35));
            for (let r = 0; r < 3; r++) {
              const rObj = item.rings[r];
              if (r < ex.ringCount) {
                const delay = r * 0.14;
                const rProg = Math.max(0, prog - delay) / (1 - delay);
                const rAlpha = Math.max(0, 1 - rProg);
                rObj.mesh.visible = rProg > 0 && rAlpha > 0.02;
                rObj.mat.color.set(r === 0 ? '#FFFFFF' : r === 1 ? ex.color : ex.accentColor);
                rObj.mat.opacity = rAlpha * (ex.isPerfect ? 0.92 : 0.6);
                rObj.mesh.scale.setScalar(0.6 + rProg * (ex.isPerfect ? 2.6 : 1.65));
              } else {
                rObj.mesh.visible = false;
              }
            }
          } else {
            item.group.visible = false;
          }
        }

        // Burst particles
        for (let p = particles.length - 1; p >= 0; p--) {
          const pt = particles[p];
          pt.xOffset += pt.vx * dtScale;
          pt.yOffset += pt.vy * dtScale;
          pt.zOffset += pt.vz * dtScale;
          pt.vy -= 0.0038 * dtScale;
          pt.life -= pt.decay * dtScale;
          if (pt.life <= 0) particles.splice(p, 1);
        }
        for (let m = 0; m < MAX_BURST; m++) {
          const mesh = burstMeshes[m];
          if (m < particles.length) {
            const pt = particles[m];
            mesh.visible = true;
            mesh.position.set(laneX[pt.lane] + pt.xOffset, -0.28 + pt.yOffset, pt.zBase + pt.zOffset);
            mesh.scale.setScalar(pt.size * Math.max(0.15, pt.life));
            mesh.material.color.set(pt.color);
            mesh.material.opacity = pt.life;
          } else {
            mesh.visible = false;
          }
        }

        // Panda hip reactions (matched exclusively to player taps)
        if (leftHipTimer > 0) leftHipTimer--;
        else leftHipTarget = 0;
        if (rightHipTimer > 0) rightHipTimer--;
        else rightHipTarget = 0;
        leftHipCurrent += (leftHipTarget - leftHipCurrent) * 0.28;
        rightHipCurrent += (rightHipTarget - rightHipCurrent) * 0.28;
        leftHipGroup.position.x = -0.34 - leftHipCurrent * 0.28;
        leftHipGroup.position.y = -0.22 + leftHipCurrent * 0.18;
        leftHipGroup.rotation.z = leftHipCurrent * 0.35;
        rightHipGroup.position.x = 0.34 + rightHipCurrent * 0.28;
        rightHipGroup.position.y = -0.22 + rightHipCurrent * 0.18;
        rightHipGroup.rotation.z = -rightHipCurrent * 0.35;

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);
      cleanupRenderer = () => {
        resizeObserver.disconnect();
        glowTex.dispose();
        trailTex.dispose();
        tileTextures.forEach((t) => t.dispose());
        goldTileTexture.dispose();
        renderer.dispose();
      };
    } catch {
      useWebGL = false;
    }

    // Seamless 3D-Projected Canvas 2D Fallback if WebGL unavailable
    if (!useWebGL) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const resize2D = () => {
          canvas.width = container.clientWidth || 390;
          canvas.height = container.clientHeight || 844;
        };
        resize2D();
        window.addEventListener('resize', resize2D);

        activeTapDetector = (clientX: number, clientY: number) => {
          const rect = canvas.getBoundingClientRect();
          const fracX = (clientX - rect.left) / (rect.width || 1);
          const lane: 0 | 1 | 2 = fracX < 0.34 ? 0 : fracX > 0.66 ? 2 : 1;
          hitLaneByKey(lane);
        };

        let lastTime = performance.now();
        const render2D = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(render2D);
          const frameDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;
          const dt = advanceSongClock(frameDt);

          if (!pausedRef.current && !finished) {
            if (!isMp3Track || mp3Failed) {
              rhythmAudio.tickSong(track, arrangement, songTime);
            }
            for (let i = 0; i < chart.length; i++) {
              const n = chart[i];
              n.z = HIT_Z - (n.hitTimeSec - songTime) * track.noteSpeed;
              if (n.state === 'pending' && n.z > HIT_Z + 2.8) registerMissedNote(n);
              else if (n.state === 'hit' && n.impactTimer > 0) n.impactTimer = Math.max(0, n.impactTimer - dt * 5);
            }
            emitHud(false);
            if (songTime >= track.durationSec) finishTrack();
          }

          const w = canvas.width;
          const h = canvas.height;
          const vpX = w * 0.5;
          const vpY = h * 0.39;
          const bottomY = h * 0.92;
          const trackTopHalf = w * 0.12;
          const trackBotHalf = w * 0.45;

          const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
          bgGrad.addColorStop(0, '#0B0917');
          bgGrad.addColorStop(0.45, '#191036');
          bgGrad.addColorStop(1, '#090714');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          ctx.beginPath();
          ctx.moveTo(vpX - trackTopHalf, vpY);
          ctx.lineTo(vpX + trackTopHalf, vpY);
          ctx.lineTo(vpX + trackBotHalf, bottomY);
          ctx.lineTo(vpX - trackBotHalf, bottomY);
          ctx.closePath();
          ctx.fillStyle = '#141029';
          ctx.fill();

          const rails = ['#FF2E93', '#8B2CF5', '#8B2CF5', '#00E5FF'];
          for (let r = 0; r < 4; r++) {
            const frac = (r - 1.5) / 1.5;
            ctx.beginPath();
            ctx.moveTo(vpX + frac * trackTopHalf, vpY);
            ctx.lineTo(vpX + frac * trackBotHalf, bottomY);
            ctx.strokeStyle = rails[r];
            ctx.lineWidth = r === 0 || r === 3 ? 3 : 2;
            ctx.stroke();
          }

          const hitY = h * 0.72;
          const hitT = (hitY - vpY) / (bottomY - vpY);
          const hitHalf = trackTopHalf + (trackBotHalf - trackTopHalf) * hitT;
          ctx.strokeStyle = '#FFD166';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(vpX - hitHalf, hitY);
          ctx.lineTo(vpX + hitHalf, hitY);
          ctx.stroke();

          for (let i = 0; i < chart.length; i++) {
            const n = chart[i];
            if (n.z < SPAWN_Z || n.z > HIT_Z + 3 || (n.state === 'hit' && n.impactTimer <= 0)) continue;
            const p = Math.max(0, Math.min(1.15, (n.z - SPAWN_Z) / (HIT_Z - SPAWN_Z + 2)));
            const easeP = Math.pow(p, 1.7);
            const py = vpY + easeP * (bottomY - vpY);
            const halfW = trackTopHalf + (trackBotHalf - trackTopHalf) * easeP;
            const cx = vpX + (n.lane - 1) * (halfW * 0.64);
            const tw = halfW * 0.44;
            const th = tw * 0.68;
            ctx.fillStyle = n.gold ? '#FFD166' : laneHexStr[n.lane];
            ctx.globalAlpha = n.state === 'hit' ? n.impactTimer : n.state === 'missed' ? 0.25 : 1;
            ctx.beginPath();
            ctx.roundRect(cx - tw / 2, py - th / 2, tw, th, 8);
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          const px = vpX;
          const py = h * 0.305;
          ctx.fillStyle = '#' + costume.hoodieColor.toString(16).padStart(6, '0');
          ctx.beginPath();
          ctx.ellipse(px, py + 4, 24, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F7F5FF';
          ctx.beginPath();
          ctx.arc(px, py - 24, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#' + costume.leftGlowColor.toString(16).padStart(6, '0');
          ctx.fillRect(px - 28, py - 32, 7, 16);
          ctx.fillStyle = '#' + costume.rightGlowColor.toString(16).padStart(6, '0');
          ctx.fillRect(px + 21, py - 32, 7, 16);
        };
        rafId = requestAnimationFrame(render2D);
        cleanupRenderer = () => window.removeEventListener('resize', resize2D);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      rhythmAudio.stopAudioFile();
      rhythmAudio.resume();
      if (cleanupRenderer) cleanupRenderer();
    };
  }, [track, costume, restartKey]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 pointer-events-auto touch-none select-none cursor-pointer"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
