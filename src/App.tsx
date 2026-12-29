import { useCallback, useEffect, useMemo, useState } from 'react';
import { rhythmAudio } from './audio/rhythmAudio';
import { COPY, SHOP_ITEMS, TRACKS } from './data/gameData';
import { GameplayScreen } from './screens/GameplayScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MusicSelectionScreen } from './screens/MusicSelectionScreen';
import { PandaShopScreen } from './screens/PandaShopScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { loadProgress, saveProgress } from './storage/persistence';
import { GameSettings, PlayerProgress, Screen, ShopItem, TrackResult } from './types';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>('home');
  const [lastResult, setLastResult] = useState<TrackResult | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string>(progress.selectedTrackId);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    rhythmAudio.setVolumes(progress.settings.musicVolume, progress.settings.sfxVolume);
  }, [progress.settings.musicVolume, progress.settings.sfxVolume]);

  const copy = useMemo(() => COPY[progress.settings.language] || COPY.en, [progress.settings.language]);

  const selectedTrack = useMemo(
    () => TRACKS.find((t) => t.id === progress.selectedTrackId) || TRACKS[0],
    [progress.selectedTrackId],
  );

  const activeTrack = useMemo(
    () => TRACKS.find((t) => t.id === activeTrackId) || selectedTrack,
    [activeTrackId, selectedTrack],
  );

  const equippedCostume = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === progress.equippedItemId) || SHOP_ITEMS[0],
    [progress.equippedItemId],
  );

  const navigate = useCallback((next: Screen) => {
    rhythmAudio.playUiTap();
    setScreen(next);
  }, []);

  const handleSelectTrack = useCallback((trackId: string) => {
    rhythmAudio.playUiTap();
    setProgress((prev) => ({ ...prev, selectedTrackId: trackId }));
    setActiveTrackId(trackId);
  }, []);

  const handleDownloadTrack = useCallback((trackId: string) => {
    rhythmAudio.playUiConfirm();
    setProgress((prev) => {
      if (prev.downloadedTrackIds.includes(trackId)) return prev;
      return {
        ...prev,
        downloadedTrackIds: [...prev.downloadedTrackIds, trackId],
        selectedTrackId: trackId,
      };
    });
    setActiveTrackId(trackId);
  }, []);

  const handlePlayTrack = useCallback((trackId: string) => {
    rhythmAudio.unlock();
    rhythmAudio.playUiTap();
    setProgress((prev) => ({ ...prev, selectedTrackId: trackId }));
    setActiveTrackId(trackId);
    setScreen('gameplay');
  }, []);

  const handlePlayFeatured = useCallback(() => {
    rhythmAudio.unlock();
    rhythmAudio.playUiTap();
    setActiveTrackId(selectedTrack.id);
    setScreen('gameplay');
  }, [selectedTrack.id]);

  const handleCompleteTrack = useCallback((result: TrackResult) => {
    const existing = progress.bestScores[result.trackId];
    const isNewBest = !existing || result.score > existing.score;
    setProgress((prev) => {
      const prevBest = prev.bestScores[result.trackId];
      const nextBest = {
        score: prevBest ? Math.max(prevBest.score, result.score) : result.score,
        stars: prevBest ? Math.max(prevBest.stars, result.stars) : result.stars,
        accuracy: prevBest ? Math.max(prevBest.accuracy, result.accuracy) : result.accuracy,
      };
      return {
        ...prev,
        coins: prev.coins + result.coinsEarned,
        bestScores: {
          ...prev.bestScores,
          [result.trackId]: nextBest,
        },
      };
    });
    setLastResult({ ...result, isNewBest });
    setScreen('results');
  }, [progress.bestScores]);

  const handleNextSong = useCallback(() => {
    rhythmAudio.playUiTap();
    const downloadedTracks = TRACKS.filter((t) => progress.downloadedTrackIds.includes(t.id));
    if (downloadedTracks.length > 1) {
      const idx = downloadedTracks.findIndex((t) => t.id === activeTrack.id);
      const nextTrack = downloadedTracks[(idx + 1) % downloadedTracks.length];
      setActiveTrackId(nextTrack.id);
      setProgress((prev) => ({ ...prev, selectedTrackId: nextTrack.id }));
      setScreen('gameplay');
    } else {
      setScreen('songs');
    }
  }, [activeTrack.id, progress.downloadedTrackIds]);

  const handleBuyOrEquip = useCallback((item: ShopItem): boolean => {
    if (progress.ownedItemIds.includes(item.id)) {
      rhythmAudio.playUiTap();
      setProgress((prev) => ({ ...prev, equippedItemId: item.id }));
      return true;
    }
    if (progress.coins < item.price) {
      rhythmAudio.playUiSoftError();
      return false;
    }
    rhythmAudio.playUiConfirm();
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      ownedItemIds: [...prev.ownedItemIds, item.id],
      equippedItemId: item.id,
    }));
    return true;
  }, [progress.coins, progress.ownedItemIds]);

  const handleSaveSettings = useCallback((next: GameSettings) => {
    rhythmAudio.playUiTap();
    setProgress((prev) => ({ ...prev, settings: next }));
  }, []);

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center relative overflow-x-hidden">
      {/* Subtle atmospheric concert glow framing the portrait arcade cabinet on desktop */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,46,147,0.16),transparent_48%),radial-gradient(circle_at_72%_75%,rgba(0,229,255,0.14),transparent_46%),radial-gradient(circle_at_50%_50%,rgba(139,44,245,0.1),transparent_60%)]"
      />

      <div className="relative z-10 w-full max-w-md mx-auto md:my-6 md:rounded-[28px] md:border md:border-outline-variant/80 md:shadow-[0_24px_80px_rgba(0,0,0,0.75)] md:overflow-hidden bg-surface">
        {screen === 'home' && (
          <HomeScreen
            coins={progress.coins}
            featuredTrack={selectedTrack}
            copy={copy}
            onPlay={handlePlayFeatured}
            onNavigate={navigate}
          />
        )}

        {screen === 'songs' && (
          <MusicSelectionScreen
            tracks={TRACKS}
            selectedTrackId={progress.selectedTrackId}
            downloadedTrackIds={progress.downloadedTrackIds}
            bestScores={progress.bestScores}
            coins={progress.coins}
            copy={copy}
            onBack={() => navigate('home')}
            onNavigate={navigate}
            onSelectTrack={handleSelectTrack}
            onDownloadTrack={handleDownloadTrack}
            onPlayTrack={handlePlayTrack}
          />
        )}

        {screen === 'gameplay' && (
          <GameplayScreen
            track={activeTrack}
            costume={equippedCostume}
            settings={progress.settings}
            totalCoins={progress.coins}
            copy={copy}
            onComplete={handleCompleteTrack}
            onExitToSongs={() => navigate('songs')}
          />
        )}

        {screen === 'results' && lastResult && (
          <ResultsScreen
            track={activeTrack}
            result={lastResult}
            copy={copy}
            onBackToSongs={() => navigate('songs')}
            onRetry={() => {
              rhythmAudio.playUiTap();
              setScreen('gameplay');
            }}
            onNextSong={handleNextSong}
          />
        )}

        {screen === 'shop' && (
          <PandaShopScreen
            items={SHOP_ITEMS}
            coins={progress.coins}
            ownedItemIds={progress.ownedItemIds}
            equippedItemId={progress.equippedItemId}
            copy={copy}
            onBack={() => navigate('home')}
            onNavigate={navigate}
            onBuyOrEquip={handleBuyOrEquip}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={progress.settings}
            copy={copy}
            onBack={() => navigate('home')}
            onSave={handleSaveSettings}
          />
        )}
      </div>
    </div>
  );
}
