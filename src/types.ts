export type Screen = 'home' | 'songs' | 'gameplay' | 'results' | 'shop' | 'settings';

export type Difficulty = 'Easy' | 'Normal' | 'Hard' | 'Expert';

export type ShopCategory = 'all' | 'headphones' | 'hoodies' | 'skins';

export type GraphicsQuality = 'low' | 'medium' | 'ultra';

export type Language = 'en' | 'es' | 'ja' | 'ko';

export type MusicalRole = 'kick' | 'snare' | 'hihat' | 'bass' | 'melody' | 'chord' | 'accent';

export type MusicalTimbre = 'koto' | 'synth' | 'bell' | 'cowbell' | 'pad' | 'sub' | 'arp';

export type MusicalPhrase = 'intro' | 'build' | 'drop' | 'break' | 'finale';

export interface MusicalNoteEvent {
  id: number;
  lane: 0 | 1 | 2;
  beat: number;
  bar: number;
  hitTimeSec: number;
  durationSec: number;
  gold: boolean;
  role: MusicalRole;
  timbre: MusicalTimbre;
  phrase: MusicalPhrase;
  midiNotes: number[];
  velocity: number; // 0..1
  /** Optional layered hit for BOTH notes (e.g. kick + chord drop) */
  layerKick?: boolean;
  layerSnare?: boolean;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  difficulty: Difficulty;
  durationSec: number;
  defaultDownloaded: boolean;
  artType: 'image' | 'tokyo' | 'eclipse' | 'starlight' | 'persian';
  artSrc?: string;
  accentHex: string;
  noteSpeed: number;
  density: number; // 0..1 note spawn density per beat
  coinRewardBase: number;
  synthScale: number[]; // MIDI note offsets
  synthRootMidi: number;
  audioUrl?: string;
  firstBeatSec?: number;
}

export interface ShopItem {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ShopCategory, 'all'>;
  price: number;
  image: string;
  premium?: boolean;
  // Visual colors applied directly to the 3D panda in gameplay
  hoodieColor: number;
  leftGlowColor: number;
  rightGlowColor: number;
  accentHex: string;
  hasVisor?: boolean;
  hasCatEars?: boolean;
  hasCrown?: boolean;
}

export interface GameSettings {
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  calibrationMs: number; // -50..50
  graphicsQuality: GraphicsQuality;
  language: Language;
}

export interface TrackBest {
  score: number;
  stars: number;
  accuracy: number;
}

export interface PlayerProgress {
  coins: number;
  selectedTrackId: string;
  downloadedTrackIds: string[];
  ownedItemIds: string[];
  equippedItemId: string;
  bestScores: Record<string, TrackBest>;
  settings: GameSettings;
}

export interface TrackResult {
  trackId: string;
  score: number;
  maxCombo: number;
  accuracy: number;
  perfectCount: number;
  goodCount: number;
  missCount: number;
  stars: number;
  coinsEarned: number;
  isNewBest: boolean;
}
