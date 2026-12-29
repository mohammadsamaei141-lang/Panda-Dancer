import React, { useState } from 'react';
import { Library, Play, Settings, Shirt } from 'lucide-react';
import { AlbumArt } from '../components/AlbumArt';
import { CoinBadge } from '../components/CoinBadge';
import { CopyStrings, HERO_MASCOT_IMAGE } from '../data/gameData';
import { Screen, Track } from '../types';

interface HomeScreenProps {
  coins: number;
  featuredTrack: Track;
  copy: CopyStrings;
  onPlay: () => void;
  onNavigate: (screen: Screen) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  coins,
  featuredTrack,
  copy,
  onPlay,
  onNavigate,
}) => {
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <div className="relative min-h-screen md:min-h-[820px] md:h-[820px] w-full overflow-hidden bg-surface flex flex-col justify-between">
      {/* Full-Bleed 3D Panda Mascot Neon Stage */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#0B0917]">
        {!heroFailed ? (
          <img
            src={HERO_MASCOT_IMAGE}
            alt="3D Panda Beat mascot wearing glowing neon headphones in a futuristic cyber stage"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="w-full h-full object-cover object-center scale-[1.18]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#170F35] via-[#2A1047] to-[#0B0917]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/30 to-background/95" />
      </div>

      {/* Top Bar: Coin Balance & Settings */}
      <header className="relative z-10 px-4 pt-6 flex items-center justify-between gap-3">
        <CoinBadge value={coins} />
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label={copy.settings}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container/90 border border-outline-variant text-on-surface backdrop-blur-sm transition-transform duration-100 active:scale-95 hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Game Title Lockup */}
      <section className="relative z-10 px-4 pt-3 text-center flex flex-col items-center gap-1.5 panel-enter">
        <span className="font-label text-label-sm text-secondary tracking-widest uppercase">
          {copy.kicker}
        </span>
        <h1 className="font-display text-display-lg-mobile font-extrabold text-on-surface tracking-tight drop-shadow-[0_4px_20px_rgba(11,9,23,0.9)]">
          PANDA BEAT
        </h1>
        <p className="font-body text-body-md text-on-surface/95 px-3 py-1 rounded-full bg-background/65 backdrop-blur-sm">
          {copy.tagline}
        </p>
      </section>

      {/* Spacer keeping Panda mascot front and center */}
      <div className="flex-1" />

      {/* Bottom Action Dock */}
      <main className="relative z-10 px-4 pb-6 flex flex-col gap-3 panel-enter">
        {/* Featured Track Selector */}
        <button
          type="button"
          onClick={() => onNavigate('songs')}
          className="w-full text-left rounded-xl bg-surface-container/85 border border-outline-variant px-4 py-3 backdrop-blur-md flex items-center justify-between gap-3 transition-colors duration-150 hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
        >
          <div className="flex items-center gap-3 min-w-0">
            <AlbumArt track={featuredTrack} className="w-11 h-11 rounded-md border border-primary/50" />
            <div className="flex flex-col min-w-0">
              <span className="font-title text-label-lg text-on-surface truncate">
                {featuredTrack.title}
              </span>
              <span className="font-body text-label-sm text-on-surface-variant truncate tabular-nums">
                {featuredTrack.artist} · {featuredTrack.bpm} BPM
              </span>
            </div>
          </div>
          <span className="font-label text-label-sm text-secondary shrink-0 whitespace-nowrap">
            {featuredTrack.difficulty}
          </span>
        </button>

        {/* Glowing PLAY NOW Button */}
        <button
          type="button"
          onClick={onPlay}
          className="inline-flex items-center justify-center gap-2 min-h-[60px] w-full px-6 py-3 rounded-full bg-primary text-on-primary font-display text-headline-md shadow-xl shadow-primary/40 transition-transform duration-100 active:scale-95 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary whitespace-nowrap"
        >
          <Play className="w-6 h-6 fill-current" aria-hidden="true" />
          <span>{copy.playNow}</span>
        </button>

        {/* Secondary Navigation: Music Selection & Panda Shop */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('songs')}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg transition-transform duration-100 active:scale-95 hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary whitespace-nowrap"
          >
            <Library className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
            <span>{copy.songs}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg transition-transform duration-100 active:scale-95 hover:border-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary whitespace-nowrap"
          >
            <Shirt className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
            <span>{copy.pandaShop}</span>
          </button>
        </div>
      </main>
    </div>
  );
};
