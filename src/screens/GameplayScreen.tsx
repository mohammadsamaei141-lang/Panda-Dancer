import React, { useCallback, useState } from 'react';
import { Music, Pause, Play, RotateCcw } from 'lucide-react';
import { CoinBadge } from '../components/CoinBadge';
import { HudSnapshot, PandaStage } from '../components/PandaStage';
import { CopyStrings, formatTime } from '../data/gameData';
import { GameSettings, ShopItem, Track, TrackResult } from '../types';

interface GameplayScreenProps {
  track: Track;
  costume: ShopItem;
  settings: GameSettings;
  totalCoins: number;
  copy: CopyStrings;
  onComplete: (result: TrackResult) => void;
  onExitToSongs: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  track,
  costume,
  settings,
  totalCoins,
  copy,
  onComplete,
  onExitToSongs,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [restartKey, setRestartKey] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    combo: 0,
    coinsEarned: 0,
    elapsedSec: 0,
    durationSec: track.durationSec,
    judgment: null,
  });

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleRestart = () => {
    setHud({
      score: 0,
      combo: 0,
      coinsEarned: 0,
      elapsedSec: 0,
      durationSec: track.durationSec,
      judgment: null,
    });
    setIsPaused(false);
    setRestartKey((k) => k + 1);
  };

  const progressPct = Math.min(100, Math.max(0, (hud.elapsedSec / Math.max(1, hud.durationSec)) * 100));

  const judgmentMeta = hud.judgment
    ? hud.judgment.type === 'perfect'
      ? { label: copy.perfect, textClass: 'text-gold', borderClass: 'border-gold/70 shadow-gold/30' }
      : hud.judgment.type === 'good'
      ? { label: copy.good, textClass: 'text-secondary', borderClass: 'border-secondary/70 shadow-secondary/30' }
      : { label: copy.miss, textClass: 'text-error', borderClass: 'border-error/70 shadow-error/30' }
    : null;

  return (
    <div className="relative min-h-screen md:min-h-[820px] md:h-[820px] w-full overflow-hidden bg-background flex flex-col justify-between">
      {/* Live 3D WebGL Rhythm Stage */}
      <PandaStage
        track={track}
        costume={costume}
        settings={settings}
        isPaused={isPaused}
        restartKey={restartKey}
        onHudUpdate={handleHudUpdate}
        onComplete={onComplete}
      />

      {/* Top Gameplay HUD */}
      <header className="relative z-20 px-4 pt-4 pb-2 flex flex-col gap-3 bg-gradient-to-b from-background/90 via-background/55 to-transparent pointer-events-none">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsPaused(true)}
            aria-label={copy.gamePaused}
            className="pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container border border-outline-variant text-on-surface transition-transform duration-100 active:scale-95 hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Pause className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex flex-col items-center">
            <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
              {copy.score}
            </span>
            <span className="font-mono text-mono-lg text-on-surface tabular-nums leading-tight">
              {hud.score.toLocaleString('en-US')}
            </span>
          </div>

          <CoinBadge value={totalCoins + hud.coinsEarned} />
        </div>

        {/* Music Progress Bar & Track Info */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Music className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm text-on-surface truncate">
                {track.title} — {track.artist}
              </span>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
              {formatTime(hud.elapsedSec)} / {formatTime(hud.durationSec)}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container/80 border border-outline-variant overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary via-tertiary to-secondary transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Combo Counter */}
        <div className="flex items-center justify-center pt-0.5">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-surface-container/80 border border-primary/50 backdrop-blur-md">
            <span className="font-mono text-mono-md text-gold tabular-nums">{hud.combo}x</span>
            <span className="font-headline text-label-lg text-primary uppercase tracking-wider">
              {copy.combo}
            </span>
          </div>
        </div>
      </header>

      {/* Bottom Stage Overlay: Hit Judgment Callout + quiet control hint */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-end pb-5 pointer-events-none gap-2">
        <div className="relative w-full h-20">
          {hud.judgment && judgmentMeta && (
            <div
              key={hud.judgment.id}
              className={`absolute left-1/2 bottom-2 -translate-x-1/2 px-4 py-1 rounded-full bg-surface-container/90 border backdrop-blur-md shadow-lg feedback-pop whitespace-nowrap ${judgmentMeta.borderClass}`}
            >
              <span className={`font-display text-headline-md tracking-wide ${judgmentMeta.textClass}`}>
                {judgmentMeta.label}
              </span>
            </div>
          )}
        </div>
        <p className="font-label text-label-sm text-on-surface-variant/85 px-3 py-0.5 rounded-full bg-background/55 backdrop-blur-sm">
          {copy.tapPrompt}
        </p>
      </main>

      {/* Pause Modal Overlay */}
      {isPaused && (
        <div className="absolute inset-0 z-30 bg-background/85 backdrop-blur-md flex items-center justify-center p-6">
          <article className="w-full max-w-xs rounded-xl bg-surface-container border border-outline-variant p-6 flex flex-col gap-5 text-center panel-enter">
            <header className="flex flex-col gap-1">
              <h2 className="font-display text-headline-lg-mobile text-on-surface">
                {copy.gamePaused}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                {track.title} · {Math.round(progressPct)}% {copy.complete}
              </p>
            </header>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg shadow-lg shadow-primary/30 transition-transform duration-100 active:scale-95 hover:brightness-110"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{copy.resumeTrack}</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg transition-transform duration-100 active:scale-95 hover:border-secondary"
              >
                <RotateCcw className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>{copy.restartSong}</span>
              </button>
              <button
                type="button"
                onClick={onExitToSongs}
                className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant font-label text-label-lg hover:text-on-surface hover:border-outline"
              >
                {copy.exitToSongs}
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
