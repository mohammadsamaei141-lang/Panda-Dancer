import { DEFAULT_SETTINGS, INITIAL_PROGRESS } from '../data/gameData';
import { PlayerProgress } from '../types';

const STORAGE_KEY = 'panda-beat-progress-v1';

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const savedDownloads =
      Array.isArray(parsed.downloadedTrackIds) && parsed.downloadedTrackIds.length > 0
        ? parsed.downloadedTrackIds
        : INITIAL_PROGRESS.downloadedTrackIds;
    const hasParMizane = savedDownloads.includes('par-mizane');
    const downloadedTrackIds = hasParMizane ? savedDownloads : ['par-mizane', ...savedDownloads];
    const selectedTrackId = hasParMizane
      ? parsed.selectedTrackId || INITIAL_PROGRESS.selectedTrackId
      : 'par-mizane';

    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : INITIAL_PROGRESS.coins,
      selectedTrackId,
      downloadedTrackIds,
      ownedItemIds: Array.isArray(parsed.ownedItemIds) && parsed.ownedItemIds.length > 0
        ? parsed.ownedItemIds
        : INITIAL_PROGRESS.ownedItemIds,
      equippedItemId: parsed.equippedItemId || INITIAL_PROGRESS.equippedItemId,
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}
