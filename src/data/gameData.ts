import {
  PAR_MIZANE_AUDIO_URL,
  PAR_MIZANE_BPM,
  PAR_MIZANE_DURATION_SEC,
  PAR_MIZANE_FIRST_BEAT_SEC,
} from '../audio/parMizaneChart';
import { GameSettings, Language, PlayerProgress, ShopItem, Track } from '../types';

export const HERO_MASCOT_IMAGE = '/src/assets/images/panda_home_mascot_1798525078758.jpg';

export const TRACKS: Track[] = [
  {
    id: 'par-mizane',
    title: 'Par Mizane',
    artist: 'Majid Razavi',
    bpm: PAR_MIZANE_BPM,
    difficulty: 'Normal',
    durationSec: PAR_MIZANE_DURATION_SEC,
    defaultDownloaded: true,
    artType: 'persian',
    accentHex: '#FFD166',
    noteSpeed: 9.6,
    density: 0.92,
    coinRewardBase: 260,
    synthRootMidi: 63, // D#4 natural minor
    synthScale: [0, 2, 3, 5, 7, 8, 10, 12],
    audioUrl: PAR_MIZANE_AUDIO_URL,
    firstBeatSec: PAR_MIZANE_FIRST_BEAT_SEC,
  },
  {
    id: 'cyber-bamboo',
    title: 'Cyber Bamboo',
    artist: 'Neon Koto',
    bpm: 132,
    difficulty: 'Hard',
    durationSec: 46,
    defaultDownloaded: true,
    artType: 'image',
    artSrc: '/src/assets/images/album_cyber_bamboo_1798525079279.jpg',
    accentHex: '#FF2E93',
    noteSpeed: 10.5,
    density: 0.82,
    coinRewardBase: 140,
    synthRootMidi: 57, // A3 minor pentatonic
    synthScale: [0, 3, 5, 7, 10, 12, 15, 17],
  },
  {
    id: 'tokyo-drift',
    title: 'Tokyo Drift Beat',
    artist: 'DJ Bamboo',
    bpm: 118,
    difficulty: 'Normal',
    durationSec: 44,
    defaultDownloaded: true,
    artType: 'tokyo',
    accentHex: '#00E5FF',
    noteSpeed: 8.8,
    density: 0.65,
    coinRewardBase: 110,
    synthRootMidi: 50, // D3 minor
    synthScale: [0, 2, 3, 7, 8, 10, 12, 14],
  },
  {
    id: 'neon-eclipse',
    title: 'Neon Eclipse',
    artist: 'Synth Panda',
    bpm: 148,
    difficulty: 'Expert',
    durationSec: 50,
    defaultDownloaded: false,
    artType: 'eclipse',
    accentHex: '#8B2CF5',
    noteSpeed: 12.2,
    density: 0.94,
    coinRewardBase: 200,
    synthRootMidi: 52, // E3 phrygian dark synth
    synthScale: [0, 1, 5, 7, 8, 12, 13, 15],
  },
  {
    id: 'starlight-rush',
    title: 'Starlight Rush',
    artist: 'Prism Echo',
    bpm: 104,
    difficulty: 'Easy',
    durationSec: 40,
    defaultDownloaded: false,
    artType: 'starlight',
    accentHex: '#FFD166',
    noteSpeed: 7.4,
    density: 0.48,
    coinRewardBase: 90,
    synthRootMidi: 60, // C4 major pentatonic
    synthScale: [0, 2, 4, 7, 9, 12, 14, 16],
  },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'sakura-beat',
    name: 'Sakura Beat',
    subtitle: 'Neon Pink Headphones',
    category: 'headphones',
    price: 0,
    image: '/src/assets/images/shop_panda_sakura_1798525078838.jpg',
    hoodieColor: 0x25203b,
    leftGlowColor: 0xff2e93,
    rightGlowColor: 0xff85c2,
    accentHex: '#FF2E93',
  },
  {
    id: 'cyber-visor',
    name: 'Cyber Visor',
    subtitle: 'Cyan Techwear Hoodie',
    category: 'hoodies',
    price: 1200,
    image: '/src/assets/images/shop_panda_cyber_1798525079587.jpg',
    hoodieColor: 0x0d2633,
    leftGlowColor: 0x00e5ff,
    rightGlowColor: 0x00f5d4,
    accentHex: '#00E5FF',
    hasVisor: true,
  },
  {
    id: 'galaxy-echo',
    name: 'Galaxy Echo',
    subtitle: 'Holo Cat-Ear Set',
    category: 'headphones',
    price: 1800,
    image: '/src/assets/images/shop_panda_galaxy_1798525079503.jpg',
    hoodieColor: 0x331b5c,
    leftGlowColor: 0x8b2cf5,
    rightGlowColor: 0xff2e93,
    accentHex: '#8B2CF5',
    hasCatEars: true,
  },
  {
    id: 'king-gold-dj',
    name: 'King Gold DJ',
    subtitle: 'Crown & Varsity Set',
    category: 'skins',
    price: 3500,
    image: '/src/assets/images/shop_panda_gold_1798525079297.jpg',
    premium: true,
    hoodieColor: 0x1d1a14,
    leftGlowColor: 0xffd166,
    rightGlowColor: 0xffb703,
    accentHex: '#FFD166',
    hasCrown: true,
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 85,
  sfxVolume: 90,
  calibrationMs: 12,
  graphicsQuality: 'ultra',
  language: 'en',
};

export const INITIAL_PROGRESS: PlayerProgress = {
  coins: 2450,
  selectedTrackId: 'par-mizane',
  downloadedTrackIds: ['par-mizane', 'cyber-bamboo', 'tokyo-drift'],
  ownedItemIds: ['sakura-beat'],
  equippedItemId: 'sakura-beat',
  bestScores: {},
  settings: DEFAULT_SETTINGS,
};

export interface CopyStrings {
  kicker: string;
  tagline: string;
  playNow: string;
  songs: string;
  pandaShop: string;
  shop: string;
  home: string;
  selectTrack: string;
  play: string;
  get: string;
  downloading: string;
  score: string;
  combo: string;
  perfect: string;
  good: string;
  miss: string;
  gamePaused: string;
  complete: string;
  resumeTrack: string;
  restartSong: string;
  exitToSongs: string;
  stageClear: string;
  finalScore: string;
  maxCombo: string;
  accuracy: string;
  retry: string;
  nextSong: string;
  newBest: string;
  allSets: string;
  headphones: string;
  hoodies: string;
  skins: string;
  equipped: string;
  equip: string;
  notEnoughCoins: string;
  settings: string;
  audioAndTiming: string;
  musicVolume: string;
  soundEffects: string;
  inputCalibration: string;
  graphicsQuality: string;
  low: string;
  medium: string;
  ultra3d: string;
  language: string;
  saveSettings: string;
  saved: string;
  tapPrompt: string;
  best: string;
}

export const COPY: Record<Language, CopyStrings> = {
  en: {
    kicker: '3D Rhythm Arcade',
    tagline: 'Hit the neon groove. Move to the beat.',
    playNow: 'PLAY NOW',
    songs: 'Songs',
    pandaShop: 'Panda Shop',
    shop: 'Shop',
    home: 'Home',
    selectTrack: 'Select Track',
    play: 'Play',
    get: 'Get',
    downloading: 'Saving',
    score: 'Score',
    combo: 'Combo',
    perfect: 'PERFECT!',
    good: 'GOOD',
    miss: 'MISS',
    gamePaused: 'Game Paused',
    complete: 'Complete',
    resumeTrack: 'Resume Track',
    restartSong: 'Restart Song',
    exitToSongs: 'Exit to Songs',
    stageClear: 'Stage Clear!',
    finalScore: 'Final Score',
    maxCombo: 'Max Combo',
    accuracy: 'Accuracy',
    retry: 'Retry',
    nextSong: 'Next Song',
    newBest: 'New Best',
    allSets: 'All Sets',
    headphones: 'Headphones',
    hoodies: 'Hoodies',
    skins: 'Skins',
    equipped: 'Equipped',
    equip: 'Equip',
    notEnoughCoins: 'Need more coins — clear tracks to earn!',
    settings: 'Settings',
    audioAndTiming: 'Audio & Timing',
    musicVolume: 'Music Volume',
    soundEffects: 'Sound Effects',
    inputCalibration: 'Input Calibration',
    graphicsQuality: 'Graphics Quality',
    low: 'Low',
    medium: 'Medium',
    ultra3d: 'Ultra 3D',
    language: 'Language',
    saveSettings: 'Save Settings',
    saved: 'Saved',
    tapPrompt: 'Tap notes on the beat · A · W · D',
    best: 'Best',
  },
  es: {
    kicker: 'Arcade Ritmo 3D',
    tagline: 'Sigue el ritmo neón. Muévete al compás.',
    playNow: 'JUGAR AHORA',
    songs: 'Canciones',
    pandaShop: 'Tienda Panda',
    shop: 'Tienda',
    home: 'Inicio',
    selectTrack: 'Elegir Pista',
    play: 'Jugar',
    get: 'Bajar',
    downloading: 'Guardando',
    score: 'Puntos',
    combo: 'Combo',
    perfect: '¡PERFECTO!',
    good: 'BIEN',
    miss: 'FALLO',
    gamePaused: 'Juego en Pausa',
    complete: 'Completado',
    resumeTrack: 'Continuar',
    restartSong: 'Reiniciar',
    exitToSongs: 'Salir a Pistas',
    stageClear: '¡Pista Superada!',
    finalScore: 'Puntuación Final',
    maxCombo: 'Combo Máx',
    accuracy: 'Precisión',
    retry: 'Reintentar',
    nextSong: 'Siguiente',
    newBest: 'Nuevo Récord',
    allSets: 'Todo',
    headphones: 'Auriculares',
    hoodies: 'Sudaderas',
    skins: 'Skins',
    equipped: 'Equipado',
    equip: 'Equipar',
    notEnoughCoins: '¡Faltan monedas! Juega para ganar más.',
    settings: 'Ajustes',
    audioAndTiming: 'Audio y Sincronía',
    musicVolume: 'Volumen Música',
    soundEffects: 'Efectos de Sonido',
    inputCalibration: 'Calibración',
    graphicsQuality: 'Calidad Gráfica',
    low: 'Baja',
    medium: 'Media',
    ultra3d: 'Ultra 3D',
    language: 'Idioma',
    saveSettings: 'Guardar Ajustes',
    saved: 'Guardado',
    tapPrompt: 'Toca al ritmo · A · W · D',
    best: 'Mejor',
  },
  ja: {
    kicker: '3D リズムアーケード',
    tagline: 'ネオンのビートを刻め。音に乗れ。',
    playNow: '今すぐプレイ',
    songs: '楽曲',
    pandaShop: 'パンダショップ',
    shop: 'ショップ',
    home: 'ホーム',
    selectTrack: '楽曲選択',
    play: 'プレイ',
    get: '取得',
    downloading: '保存中',
    score: 'スコア',
    combo: 'コンボ',
    perfect: 'PERFECT!',
    good: 'GOOD',
    miss: 'MISS',
    gamePaused: '一時停止',
    complete: '完了',
    resumeTrack: '再開する',
    restartSong: 'やり直す',
    exitToSongs: '楽曲一覧へ',
    stageClear: 'ステージクリア!',
    finalScore: '最終スコア',
    maxCombo: '最大コンボ',
    accuracy: '精度',
    retry: 'リトライ',
    nextSong: '次の曲へ',
    newBest: 'ベスト更新',
    allSets: 'すべて',
    headphones: 'ヘッドホン',
    hoodies: 'パーカー',
    skins: 'スキン',
    equipped: '装備中',
    equip: '装備する',
    notEnoughCoins: 'コインが不足しています',
    settings: '設定',
    audioAndTiming: 'オーディオ・判定',
    musicVolume: 'BGM音量',
    soundEffects: '効果音',
    inputCalibration: 'タイミング調整',
    graphicsQuality: 'グラフィック品質',
    low: '低',
    medium: '中',
    ultra3d: 'Ultra 3D',
    language: '言語',
    saveSettings: '設定を保存',
    saved: '保存済み',
    tapPrompt: 'リズムに合わせてタップ · A · W · D',
    best: 'ベスト',
  },
  ko: {
    kicker: '3D 리듬 아케이드',
    tagline: '네온 그루브에 맞춰 비트를 두드리세요.',
    playNow: '지금 플레이',
    songs: '곡 선택',
    pandaShop: '판다 상점',
    shop: '상점',
    home: '홈',
    selectTrack: '트랙 선택',
    play: '플레이',
    get: '받기',
    downloading: '저장 중',
    score: '점수',
    combo: '콤보',
    perfect: 'PERFECT!',
    good: 'GOOD',
    miss: 'MISS',
    gamePaused: '일시정지',
    complete: '완료',
    resumeTrack: '계속하기',
    restartSong: '다시 시작',
    exitToSongs: '곡 목록으로',
    stageClear: '스테이지 클리어!',
    finalScore: '최종 점수',
    maxCombo: '최대 콤보',
    accuracy: '정확도',
    retry: '재도전',
    nextSong: '다음 곡',
    newBest: '최고 기록',
    allSets: '전체',
    headphones: '헤드폰',
    hoodies: '후디',
    skins: '스킨',
    equipped: '장착 중',
    equip: '장착',
    notEnoughCoins: '코인이 부족합니다',
    settings: '설정',
    audioAndTiming: '오디오 및 타이밍',
    musicVolume: '음악 볼륨',
    soundEffects: '효과음',
    inputCalibration: '입력 보정',
    graphicsQuality: '그래픽 품질',
    low: '낮음',
    medium: '보통',
    ultra3d: 'Ultra 3D',
    language: '언어',
    saveSettings: '설정 저장',
    saved: '저장됨',
    tapPrompt: '리듬에 맞춰 터치 · A · W · D',
    best: '최고',
  },
};

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
