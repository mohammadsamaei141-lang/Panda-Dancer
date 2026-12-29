import { MusicalNoteEvent, MusicalPhrase, MusicalRole, MusicalTimbre, Track } from '../types';
import { buildParMizaneNotes, PAR_MIZANE_FIRST_BEAT_SEC } from './parMizaneChart';

export interface BarChord {
  rootOffset: number; // semitones relative to track.synthRootMidi
  chordOffsets: number[]; // semitones relative to track.synthRootMidi
}

export interface SongArrangement {
  trackId: string;
  bpm: number;
  beatSec: number;
  leadInSec: number;
  totalBars: number;
  durationSec: number;
  chordProgression: BarChord[];
  notes: MusicalNoteEvent[];
  /** Phrase lookup for accompaniment reactivity */
  getPhraseForBar: (bar: number) => MusicalPhrase;
}

function getChordProgression(trackId: string): BarChord[] {
  if (trackId === 'cyber-bamboo') {
    // A minor pentatonic / electro-koto progression: Am - F - C - G
    return [
      { rootOffset: 0, chordOffsets: [0, 3, 7, 12] },     // Am
      { rootOffset: -4, chordOffsets: [-4, 0, 3, 8] },    // Fmaj7 feel
      { rootOffset: 3, chordOffsets: [3, 7, 10, 15] },    // C
      { rootOffset: -2, chordOffsets: [-2, 2, 5, 10] },   // G
    ];
  }
  if (trackId === 'tokyo-drift') {
    // D Phrygian/minor street drift: Dm - Eb - C - Dm
    return [
      { rootOffset: 0, chordOffsets: [0, 3, 7, 10] },     // Dm7
      { rootOffset: 1, chordOffsets: [1, 5, 8, 13] },     // Eb
      { rootOffset: -2, chordOffsets: [-2, 2, 5, 10] },   // C
      { rootOffset: 0, chordOffsets: [0, 7, 10, 15] },    // Dm add
    ];
  }
  if (trackId === 'neon-eclipse') {
    // E Phrygian dark synthwave: Em - F - Dm - Em
    return [
      { rootOffset: 0, chordOffsets: [0, 3, 7, 12] },     // Em
      { rootOffset: 1, chordOffsets: [1, 5, 8, 12] },     // Fmaj
      { rootOffset: -2, chordOffsets: [-2, 1, 5, 10] },   // Dm
      { rootOffset: -5, chordOffsets: [-5, 0, 3, 7] },    // B/E tension
    ];
  }
  // starlight-rush: C major uplifting future pop: C - Am - F - G
  return [
    { rootOffset: 0, chordOffsets: [0, 4, 7, 12] },       // C
    { rootOffset: -3, chordOffsets: [-3, 0, 4, 9] },      // Am
    { rootOffset: -7, chordOffsets: [-7, -3, 0, 5] },     // F
    { rootOffset: -5, chordOffsets: [-5, -1, 2, 7] },     // G
  ];
}

function getPhrase(bar: number, totalBars: number): MusicalPhrase {
  if (bar < 2) return 'intro';
  if (bar < 5) return 'build';
  if (bar < totalBars - 6) return 'drop';
  if (bar < totalBars - 4) return 'break';
  return 'finale';
}

function pickMelodyNote(track: Track, scaleDeg: number, octaveShift: number): number {
  const scale = track.synthScale;
  const idx = ((scaleDeg % scale.length) + scale.length) % scale.length;
  return track.synthRootMidi + octaveShift * 12 + scale[idx];
}

interface PatternStep {
  beatOffset: number; // 0..3.75 inside a 4-beat bar
  lane: 0 | 1 | 2;
  role: MusicalRole;
  timbre: MusicalTimbre;
  scaleDeg?: number;
  octaveShift?: number;
  durBeats: number;
  vel: number;
  gold?: boolean;
  layerKick?: boolean;
  layerSnare?: boolean;
}

/**
 * Hand-crafted musical bar patterns per track & phrase so every song has a
 * genuine evolving arrangement (intro -> build -> drop -> break -> finale)
 * where LEFT = foundation/kick/bass, RIGHT = snare/hat/melody, BOTH = chords/accents.
 */
function getBarSteps(track: Track, phrase: MusicalPhrase, barInLoop: number): PatternStep[] {
  if (track.id === 'cyber-bamboo') {
    // 132 BPM Neon Koto Electronic
    if (phrase === 'intro') {
      return [
        { beatOffset: 0, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.5, vel: 0.9 },
        { beatOffset: 1, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: barInLoop === 0 ? 0 : 2, octaveShift: 1, durBeats: 0.75, vel: 0.85 },
        { beatOffset: 2, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.5, vel: 0.88 },
        { beatOffset: 3, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: barInLoop === 0 ? 3 : 4, octaveShift: 1, durBeats: 0.75, vel: 0.85 },
      ];
    }
    if (phrase === 'build') {
      return [
        { beatOffset: 0, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.85, vel: 0.92, layerKick: true },
        { beatOffset: 1, lane: 2, role: 'snare', timbre: 'koto', scaleDeg: barInLoop % 2 === 0 ? 4 : 5, octaveShift: 1, durBeats: 0.6, vel: 0.86 },
        { beatOffset: 2, lane: 1, role: 'chord', timbre: 'koto', durBeats: 1.0, vel: 0.88, gold: barInLoop === 3 },
        { beatOffset: 2.5, lane: 2, role: 'hihat', timbre: 'koto', durBeats: 0.25, vel: 0.65 },
        { beatOffset: 3, lane: 2, role: 'snare', timbre: 'koto', scaleDeg: 2, octaveShift: 1, durBeats: 0.6, vel: 0.88 },
        { beatOffset: 3.5, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.4, vel: 0.85 },
      ];
    }
    if (phrase === 'break') {
      return [
        { beatOffset: 0, lane: 1, role: 'chord', timbre: 'pad', durBeats: 1.8, vel: 0.9, gold: true },
        { beatOffset: 1.5, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: 4, octaveShift: 1, durBeats: 0.75, vel: 0.85 },
        { beatOffset: 2.5, lane: 0, role: 'melody', timbre: 'koto', scaleDeg: 2, octaveShift: 1, durBeats: 0.75, vel: 0.84 },
        { beatOffset: 3.5, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: 5, octaveShift: 1, durBeats: 0.6, vel: 0.86 },
      ];
    }
    // drop & finale
    const degA = [0, 3, 4, 2][barInLoop];
    const degB = [2, 5, 6, 4][barInLoop];
    const steps: PatternStep[] = [
      { beatOffset: 0, lane: 1, role: 'accent', timbre: 'koto', durBeats: 1.1, vel: 0.96, gold: barInLoop === 0, layerKick: true },
      { beatOffset: 0.5, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: degA, octaveShift: 1, durBeats: 0.45, vel: 0.78 },
      { beatOffset: 1, lane: 2, role: 'snare', timbre: 'koto', scaleDeg: degB, octaveShift: 1, durBeats: 0.5, vel: 0.9 },
      { beatOffset: 1.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.5, vel: 0.86 },
      { beatOffset: 2, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.5, vel: 0.92 },
      { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'koto', scaleDeg: degB + 1, octaveShift: 1, durBeats: 0.45, vel: 0.82 },
      { beatOffset: 3, lane: 2, role: 'snare', timbre: 'koto', scaleDeg: degA + 2, octaveShift: 1, durBeats: 0.5, vel: 0.92 },
    ];
    if (phrase === 'finale' || barInLoop % 2 === 1) {
      steps.push({ beatOffset: 3.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: barInLoop === 3 ? 4 : 2, octaveShift: -1, durBeats: 0.45, vel: 0.88 });
    }
    return steps;
  }

  if (track.id === 'tokyo-drift') {
    // 118 BPM Phonk / Street Groove
    if (phrase === 'intro') {
      return [
        { beatOffset: 0, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.6, vel: 0.9 },
        { beatOffset: 1.5, lane: 2, role: 'melody', timbre: 'cowbell', scaleDeg: 0, octaveShift: 1, durBeats: 0.5, vel: 0.8 },
        { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'cowbell', scaleDeg: 3, octaveShift: 1, durBeats: 0.5, vel: 0.82 },
        { beatOffset: 3.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.5, vel: 0.88 },
      ];
    }
    if (phrase === 'build') {
      return [
        { beatOffset: 0, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.9, vel: 0.94, layerKick: true },
        { beatOffset: 1, lane: 2, role: 'snare', timbre: 'cowbell', scaleDeg: 2, octaveShift: 1, durBeats: 0.45, vel: 0.86 },
        { beatOffset: 2, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.5, vel: 0.9 },
        { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'cowbell', scaleDeg: barInLoop % 2 === 0 ? 4 : 5, octaveShift: 1, durBeats: 0.45, vel: 0.85 },
        { beatOffset: 3, lane: 1, role: 'chord', timbre: 'cowbell', durBeats: 0.85, vel: 0.9, gold: barInLoop === 3 },
      ];
    }
    if (phrase === 'break') {
      return [
        { beatOffset: 0, lane: 1, role: 'chord', timbre: 'pad', durBeats: 1.6, vel: 0.88, gold: true },
        { beatOffset: 2, lane: 2, role: 'melody', timbre: 'cowbell', scaleDeg: 3, octaveShift: 1, durBeats: 0.65, vel: 0.85 },
        { beatOffset: 3, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.85, vel: 0.9 },
      ];
    }
    // drop & finale
    const cowDeg = [3, 4, 2, 5][barInLoop];
    return [
      { beatOffset: 0, lane: 1, role: 'accent', timbre: 'cowbell', durBeats: 0.9, vel: 0.96, gold: barInLoop === 0, layerKick: true },
      { beatOffset: 1, lane: 2, role: 'snare', timbre: 'cowbell', scaleDeg: cowDeg, octaveShift: 1, durBeats: 0.4, vel: 0.9 },
      { beatOffset: 1.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.5, vel: 0.9 },
      { beatOffset: 2, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.5, vel: 0.92 },
      { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'cowbell', scaleDeg: cowDeg + 1, octaveShift: 1, durBeats: 0.4, vel: 0.82 },
      { beatOffset: 3, lane: 2, role: 'snare', timbre: 'cowbell', scaleDeg: Math.max(0, cowDeg - 1), octaveShift: 1, durBeats: 0.45, vel: 0.92 },
      { beatOffset: 3.5, lane: 2, role: 'hihat', timbre: 'cowbell', durBeats: 0.25, vel: 0.7 },
    ];
  }

  if (track.id === 'neon-eclipse') {
    // 148 BPM High-Energy Dark Synthwave
    if (phrase === 'intro') {
      return [
        { beatOffset: 0, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.45, vel: 0.92 },
        { beatOffset: 1, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: barInLoop * 2, octaveShift: 1, durBeats: 0.5, vel: 0.84 },
        { beatOffset: 2, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.55, vel: 0.9 },
        { beatOffset: 3, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: barInLoop * 2 + 2, octaveShift: 1, durBeats: 0.5, vel: 0.86 },
      ];
    }
    if (phrase === 'build') {
      return [
        { beatOffset: 0, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.45, vel: 0.94 },
        { beatOffset: 0.5, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: 1, octaveShift: 1, durBeats: 0.35, vel: 0.8 },
        { beatOffset: 1, lane: 2, role: 'snare', timbre: 'synth', durBeats: 0.4, vel: 0.9 },
        { beatOffset: 2, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: barInLoop % 2 === 0 ? 0 : 1, octaveShift: -1, durBeats: 0.55, vel: 0.92 },
        { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: 4, octaveShift: 1, durBeats: 0.35, vel: 0.82 },
        { beatOffset: 3, lane: 1, role: 'chord', timbre: 'synth', durBeats: 0.75, vel: 0.92, gold: barInLoop === 3 },
      ];
    }
    if (phrase === 'break') {
      return [
        { beatOffset: 0, lane: 1, role: 'chord', timbre: 'pad', durBeats: 1.8, vel: 0.92, gold: true },
        { beatOffset: 1, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: 3, octaveShift: 1, durBeats: 0.55, vel: 0.85 },
        { beatOffset: 2, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.9, vel: 0.92 },
        { beatOffset: 3, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: 5, octaveShift: 1, durBeats: 0.55, vel: 0.88 },
      ];
    }
    // drop & finale — fast rhythmic energy
    const arpBase = [0, 1, 2, 4][barInLoop];
    return [
      { beatOffset: 0, lane: 1, role: 'accent', timbre: 'synth', durBeats: 0.85, vel: 0.98, gold: barInLoop === 0, layerKick: true },
      { beatOffset: 0.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.38, vel: 0.86 },
      { beatOffset: 1, lane: 2, role: 'snare', timbre: 'arp', scaleDeg: arpBase + 2, octaveShift: 1, durBeats: 0.38, vel: 0.92 },
      { beatOffset: 1.5, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: arpBase + 4, octaveShift: 1, durBeats: 0.38, vel: 0.82 },
      { beatOffset: 2, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.45, vel: 0.94 },
      { beatOffset: 2.5, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: barInLoop === 3 ? 3 : 0, octaveShift: -1, durBeats: 0.38, vel: 0.88 },
      { beatOffset: 3, lane: 2, role: 'snare', timbre: 'arp', scaleDeg: arpBase + 5, octaveShift: 1, durBeats: 0.38, vel: 0.94 },
      { beatOffset: 3.5, lane: 2, role: 'melody', timbre: 'arp', scaleDeg: arpBase + 1, octaveShift: 1, durBeats: 0.38, vel: 0.82 },
    ];
  }

  // starlight-rush: 104 BPM Dreamy Future-Pop
  if (phrase === 'intro') {
    return [
      { beatOffset: 0, lane: 0, role: 'kick', timbre: 'sub', durBeats: 0.65, vel: 0.85 },
      { beatOffset: 2, lane: 2, role: 'melody', timbre: 'bell', scaleDeg: barInLoop === 0 ? 0 : 2, octaveShift: 1, durBeats: 1.1, vel: 0.88 },
    ];
  }
  if (phrase === 'build') {
    return [
      { beatOffset: 0, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 1.0, vel: 0.9, layerKick: true },
      { beatOffset: 1, lane: 2, role: 'melody', timbre: 'bell', scaleDeg: barInLoop % 2 === 0 ? 2 : 4, octaveShift: 1, durBeats: 0.85, vel: 0.86 },
      { beatOffset: 2, lane: 1, role: 'chord', timbre: 'bell', durBeats: 1.2, vel: 0.88, gold: barInLoop === 3 },
      { beatOffset: 3, lane: 2, role: 'snare', timbre: 'bell', scaleDeg: 5, octaveShift: 1, durBeats: 0.65, vel: 0.84 },
    ];
  }
  if (phrase === 'break') {
    return [
      { beatOffset: 0, lane: 1, role: 'chord', timbre: 'pad', durBeats: 2.0, vel: 0.88, gold: true },
      { beatOffset: 2.5, lane: 2, role: 'melody', timbre: 'bell', scaleDeg: 4, octaveShift: 1, durBeats: 1.0, vel: 0.86 },
    ];
  }
  const bellDeg = [0, 4, 2, 5][barInLoop];
  return [
    { beatOffset: 0, lane: 1, role: 'accent', timbre: 'bell', durBeats: 1.35, vel: 0.92, gold: barInLoop === 0, layerKick: true },
    { beatOffset: 1, lane: 2, role: 'snare', timbre: 'bell', scaleDeg: bellDeg, octaveShift: 1, durBeats: 0.75, vel: 0.86 },
    { beatOffset: 2, lane: 0, role: 'bass', timbre: 'sub', scaleDeg: 0, octaveShift: -1, durBeats: 0.9, vel: 0.9, layerKick: true },
    { beatOffset: 3, lane: 2, role: 'melody', timbre: 'bell', scaleDeg: bellDeg + 2, octaveShift: 1, durBeats: 0.8, vel: 0.86 },
  ];
}

export function buildSongArrangement(track: Track): SongArrangement {
  if (track.id === 'par-mizane') {
    const beatSec = 60 / track.bpm;
    const notes = buildParMizaneNotes();
    const totalBars = 73;
    const getPmPhrase = (bar: number): MusicalPhrase => {
      if (bar < 9) return 'intro';
      if (bar < 23) return 'build';
      if (bar < 40) return 'drop';
      if (bar < 48) return 'break';
      if (bar < 56) return 'build';
      if (bar < 72) return 'finale';
      return 'intro';
    };
    return {
      trackId: track.id,
      bpm: track.bpm,
      beatSec,
      leadInSec: PAR_MIZANE_FIRST_BEAT_SEC,
      totalBars,
      durationSec: track.durationSec,
      chordProgression: [
        { rootOffset: 0, chordOffsets: [0, 3, 7, 12] },
        { rootOffset: -4, chordOffsets: [-4, 0, 3, 8] },
        { rootOffset: -2, chordOffsets: [-2, 2, 5, 10] },
        { rootOffset: -5, chordOffsets: [-5, 0, 3, 7] },
      ],
      notes,
      getPhraseForBar: (bar: number) => getPmPhrase(Math.max(0, bar)),
    };
  }

  const beatSec = 60 / track.bpm;
  const leadInSec = 2.0; // 1+ bar count-in so player hears tempo before first note
  const endMarginSec = 1.8;
  const chordProgression = getChordProgression(track.id);
  const playableSec = Math.max(beatSec * 8, track.durationSec - leadInSec - endMarginSec);
  const totalBars = Math.max(4, Math.floor(playableSec / (beatSec * 4)));

  const notes: MusicalNoteEvent[] = [];
  let id = 0;

  for (let bar = 0; bar < totalBars; bar++) {
    const phrase = getPhrase(bar, totalBars);
    const barInLoop = bar % chordProgression.length;
    const chord = chordProgression[barInLoop];
    const barStartBeat = bar * 4;
    const steps = getBarSteps(track, phrase, barInLoop);

    for (const step of steps) {
      const beat = barStartBeat + step.beatOffset;
      const hitTimeSec = leadInSec + beat * beatSec;
      if (hitTimeSec > track.durationSec - endMarginSec) continue;

      let midiNotes: number[] = [];
      if (step.role === 'bass') {
        midiNotes = [track.synthRootMidi - 12 + chord.rootOffset];
      } else if (step.role === 'chord' || step.role === 'accent') {
        midiNotes = chord.chordOffsets.map((off) => track.synthRootMidi + off);
      } else if (step.role === 'melody' || (step.role === 'snare' && step.scaleDeg !== undefined)) {
        const deg = step.scaleDeg ?? 0;
        const oct = step.octaveShift ?? 1;
        midiNotes = [pickMelodyNote(track, deg, oct) + (chord.rootOffset === 1 ? 1 : 0)];
      } else if (step.role === 'kick') {
        // Kick pitched subtly near root sub
        midiNotes = [track.synthRootMidi - 24];
      } else {
        midiNotes = [];
      }

      notes.push({
        id: id++,
        lane: step.lane,
        beat,
        bar,
        hitTimeSec,
        durationSec: step.durBeats * beatSec,
        gold: Boolean(step.gold),
        role: step.role,
        timbre: step.timbre,
        phrase,
        midiNotes,
        velocity: step.vel,
        layerKick: step.layerKick,
        layerSnare: step.layerSnare,
      });
    }
  }

  return {
    trackId: track.id,
    bpm: track.bpm,
    beatSec,
    leadInSec,
    totalBars,
    durationSec: track.durationSec,
    chordProgression,
    notes,
    getPhraseForBar: (bar: number) => getPhrase(Math.max(0, bar), totalBars),
  };
}
