import React from 'react';
import { ArrowLeft, RotateCcw, SkipForward, Star } from 'lucide-react';
import { AlbumArt } from '../components/AlbumArt';
import { CoinBadge } from '../components/CoinBadge';
import { CopyStrings } from '../data/gameData';
import { Track, TrackResult } from '../types';

interface ResultsScreenProps {
  track: Track;
  result: TrackResult;
  copy: CopyStrings;
  onBackToSongs: () => void;
  onRetry: () => void;
  onNextSong: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  track,
  result,
  copy,
  onBackToSongs,
  onRetry,
  onNextSong,
}) => {
  return (
    <div className="min-h-screen md:min-h-[820px] md:h-[820px] w-full bg-surface flex flex-col justify-between p-4 gap-4">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3 pt-2 shrink-0">
        <button
          type="button"
          onClick={onBackToSongs}
          aria-label={copy.exitToSongs}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container border border-outline-variant text-on-surface transition-transform duration-100 active:scale-95 hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <span className="font-label text-label-lg text-secondary uppercase tracking-wider">
          {copy.stageClear}
        </span>

        <CoinBadge value={result.coinsEarned} prefix="+" />
      </header>

      {/* Main Results Summary */}
      <main className="flex-1 flex flex-col items-center justify-center gap-5 panel-enter">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlbumArt
            track={track}
            className="w-20 h-20 rounded-lg border-2 border-primary/60 shadow-lg shadow-primary/25"
          />
          <h1 className="font-display text-headline-lg-mobile text-on-surface">
            {track.title}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {track.artist} · {track.difficulty}
            {result.isNewBest && (
              <>
                <span className="mx-1.5 text-outline" aria-hidden="true">·</span>
                <span className="text-gold font-semibold">{copy.newBest}</span>
              </>
            )}
          </p>

          {/* 3-Star Rating */}
          <div
            className="flex items-center justify-center gap-3 pt-1"
            aria-label={`${result.stars} out of 3 stars`}
          >
            {[1, 2, 3].map((s) => {
              const earned = s <= result.stars;
              const isCenter = s === 2;
              return (
                <Star
                  key={s}
                  className={`star-pop ${isCenter ? 'w-11 h-11' : 'w-8 h-8'} ${
                    earned
                      ? 'text-gold fill-gold drop-shadow-[0_0_12px_rgba(255,209,102,0.5)]'
                      : 'text-outline'
                  }`}
                  style={{ animationDelay: `${s * 90}ms` }}
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>

        {/* Final Score Card */}
        <article className="w-full rounded-xl bg-surface-container border border-outline-variant p-6 flex flex-col items-center gap-4">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            {copy.finalScore}
          </span>
          <span className="font-mono text-display-lg-mobile text-on-surface tabular-nums font-bold">
            {result.score.toLocaleString('en-US')}
          </span>

          <div className="w-full grid grid-cols-2 gap-3 pt-4 border-t border-outline-variant">
            <div className="flex flex-col items-center gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">
                {copy.maxCombo}
              </span>
              <span className="font-mono text-mono-md text-secondary tabular-nums">
                {result.maxCombo}x
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="font-label text-label-sm text-on-surface-variant">
                {copy.accuracy}
              </span>
              <span className="font-mono text-mono-md text-gold tabular-nums">
                {result.accuracy.toFixed(1)}%
              </span>
            </div>
          </div>
        </article>

        {/* Perfect / Good / Miss Breakdown */}
        <div className="w-full grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-surface-container-low border border-gold/40 p-3 flex flex-col items-center gap-1">
            <span className="font-label text-label-sm text-gold uppercase">
              {copy.perfect.replace(/[!¡]/g, '')}
            </span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {result.perfectCount}
            </span>
          </div>
          <div className="rounded-lg bg-surface-container-low border border-secondary/40 p-3 flex flex-col items-center gap-1">
            <span className="font-label text-label-sm text-secondary uppercase">
              {copy.good}
            </span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {result.goodCount}
            </span>
          </div>
          <div className="rounded-lg bg-surface-container-low border border-error/40 p-3 flex flex-col items-center gap-1">
            <span className="font-label text-label-sm text-error uppercase">
              {copy.miss}
            </span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {result.missCount}
            </span>
          </div>
        </div>
      </main>

      {/* Bottom Action Buttons */}
      <footer className="grid grid-cols-2 gap-3 pb-2 shrink-0">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg transition-transform duration-100 active:scale-95 hover:border-secondary whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
          <span>{copy.retry}</span>
        </button>

        <button
          type="button"
          onClick={onNextSong}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg shadow-lg shadow-primary/30 transition-transform duration-100 active:scale-95 hover:brightness-110 whitespace-nowrap"
        >
          <span>{copy.nextSong}</span>
          <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
};
