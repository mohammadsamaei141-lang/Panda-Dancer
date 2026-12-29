import React, { useState } from 'react';
import { ArrowLeft, Download, Loader2, Play, Star } from 'lucide-react';
import { AlbumArt } from '../components/AlbumArt';
import { BottomNav } from '../components/BottomNav';
import { CoinBadge } from '../components/CoinBadge';
import { CopyStrings } from '../data/gameData';
import { Difficulty, Screen, Track, TrackBest } from '../types';

interface MusicSelectionScreenProps {
  tracks: Track[];
  selectedTrackId: string;
  downloadedTrackIds: string[];
  bestScores: Record<string, TrackBest>;
  coins: number;
  copy: CopyStrings;
  onBack: () => void;
  onNavigate: (screen: Screen) => void;
  onSelectTrack: (trackId: string) => void;
  onDownloadTrack: (trackId: string) => void;
  onPlayTrack: (trackId: string) => void;
}

const difficultyColorClass: Record<Difficulty, string> = {
  Easy: 'text-gold',
  Normal: 'text-secondary',
  Hard: 'text-primary',
  Expert: 'text-[#C48CFF]',
};

export const MusicSelectionScreen: React.FC<MusicSelectionScreenProps> = ({
  tracks,
  selectedTrackId,
  downloadedTrackIds,
  bestScores,
  coins,
  copy,
  onBack,
  onNavigate,
  onSelectTrack,
  onDownloadTrack,
  onPlayTrack,
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = (trackId: string) => {
    setDownloadingId(trackId);
    window.setTimeout(() => {
      onDownloadTrack(trackId);
      setDownloadingId(null);
    }, 480);
  };

  return (
    <div className="min-h-screen md:min-h-[820px] md:h-[820px] w-full bg-surface flex flex-col justify-between p-4 gap-4">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3 pt-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={copy.home}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container border border-outline-variant text-on-surface transition-transform duration-100 active:scale-95 hover:border-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <h1 className="font-display text-headline-lg-mobile text-on-surface truncate">
          {copy.selectTrack}
        </h1>

        <CoinBadge value={coins} />
      </header>

      {/* Song List */}
      <main className="flex-1 flex flex-col gap-3 overflow-y-auto pr-0.5 panel-enter">
        {tracks.map((track) => {
          const isSelected = track.id === selectedTrackId;
          const isDownloaded = downloadedTrackIds.includes(track.id);
          const isDownloading = downloadingId === track.id;
          const best = bestScores[track.id];

          return (
            <article
              key={track.id}
              onClick={() => isDownloaded && onSelectTrack(track.id)}
              className={`rounded-xl p-3 flex items-center justify-between gap-3 transition-colors duration-150 ${
                isSelected
                  ? 'bg-surface-container border-2 border-primary/70 shadow-lg shadow-primary/15'
                  : 'bg-surface-container-low border border-outline-variant hover:border-outline'
              } ${isDownloaded ? 'cursor-pointer' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <AlbumArt
                  track={track}
                  className={`w-16 h-16 rounded-md border ${
                    isSelected ? 'border-primary/40' : 'border-outline-variant'
                  }`}
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <h2 className="font-title text-title-lg text-on-surface truncate">
                    {track.title}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant truncate">
                    {track.artist}
                  </p>
                  <div className="flex items-center gap-1.5 text-label-sm whitespace-nowrap">
                    <span className={`font-label ${difficultyColorClass[track.difficulty]}`}>
                      {track.difficulty}
                    </span>
                    <span className="text-outline" aria-hidden="true">·</span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {track.bpm} BPM
                    </span>
                    {best && (
                      <>
                        <span className="text-outline" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-mono-sm text-gold tabular-nums">
                          <Star className="w-3 h-3 fill-gold text-gold" aria-hidden="true" />
                          {best.stars}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {isDownloaded ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayTrack(track.id);
                  }}
                  className={`inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-full font-label text-label-lg shrink-0 whitespace-nowrap transition-transform duration-100 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-md shadow-primary/30 hover:brightness-110'
                      : 'bg-surface-container-high border border-secondary/60 text-secondary hover:bg-secondary-container/40'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{copy.play}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(track.id);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg shrink-0 whitespace-nowrap transition-transform duration-100 active:scale-95 hover:border-secondary disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="w-4 h-4 text-secondary animate-spin" aria-hidden="true" />
                      <span>{copy.downloading}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 text-secondary" aria-hidden="true" />
                      <span>{copy.get}</span>
                    </>
                  )}
                </button>
              )}
            </article>
          );
        })}
      </main>

      <BottomNav active="songs" copy={copy} onNavigate={onNavigate} />
    </div>
  );
};
