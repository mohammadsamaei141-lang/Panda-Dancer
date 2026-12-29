import React, { useState } from 'react';
import { ArrowLeft, Check, Globe } from 'lucide-react';
import { CopyStrings } from '../data/gameData';
import { GameSettings, GraphicsQuality, Language } from '../types';

interface SettingsScreenProps {
  settings: GameSettings;
  copy: CopyStrings;
  onBack: () => void;
  onSave: (next: GameSettings) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  copy,
  onBack,
  onSave,
}) => {
  const [draft, setDraft] = useState<GameSettings>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const gfxOptions: Array<{ id: GraphicsQuality; label: string }> = [
    { id: 'low', label: copy.low },
    { id: 'medium', label: copy.medium },
    { id: 'ultra', label: copy.ultra3d },
  ];

  const handleSave = () => {
    onSave(draft);
    setSavedToast(true);
    window.setTimeout(() => {
      setSavedToast(false);
      onBack();
    }, 320);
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

        <h1 className="font-display text-headline-lg-mobile text-on-surface">
          {copy.settings}
        </h1>

        <div className="w-11 h-11" aria-hidden="true" />
      </header>

      {/* Settings Groups */}
      <main className="flex-1 flex flex-col gap-4 panel-enter">
        {/* Audio & Timing */}
        <article className="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col gap-5">
          <h2 className="font-title text-title-lg text-on-surface">
            {copy.audioAndTiming}
          </h2>

          <label className="w-full flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-on-surface">
                {copy.musicVolume}
              </span>
              <span className="font-mono text-mono-sm text-secondary tabular-nums">
                {draft.musicVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={draft.musicVolume}
              onChange={(e) => setDraft({ ...draft, musicVolume: Number(e.target.value) })}
              className="w-full h-2 rounded-full bg-surface-container-highest accent-secondary cursor-pointer"
            />
          </label>

          <label className="w-full flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-on-surface">
                {copy.soundEffects}
              </span>
              <span className="font-mono text-mono-sm text-primary tabular-nums">
                {draft.sfxVolume}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={draft.sfxVolume}
              onChange={(e) => setDraft({ ...draft, sfxVolume: Number(e.target.value) })}
              className="w-full h-2 rounded-full bg-surface-container-highest accent-primary cursor-pointer"
            />
          </label>

          <label className="w-full flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-on-surface">
                {copy.inputCalibration}
              </span>
              <span className="font-mono text-mono-sm text-gold tabular-nums">
                {draft.calibrationMs >= 0 ? `+${draft.calibrationMs}` : draft.calibrationMs} ms
              </span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              step={2}
              value={draft.calibrationMs}
              onChange={(e) => setDraft({ ...draft, calibrationMs: Number(e.target.value) })}
              className="w-full h-2 rounded-full bg-surface-container-highest accent-gold cursor-pointer"
            />
          </label>
        </article>

        {/* Graphics Quality */}
        <article className="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col gap-3">
          <h2 className="font-title text-title-lg text-on-surface">
            {copy.graphicsQuality}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {gfxOptions.map((opt) => {
              const active = draft.graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, graphicsQuality: opt.id })}
                  className={`min-h-[44px] rounded-full font-label text-label-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
                    active
                      ? 'bg-primary text-on-primary shadow-md shadow-primary/25'
                      : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </article>

        {/* Language */}
        <article className="rounded-xl bg-surface-container border border-outline-variant p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
            <span className="font-title text-title-lg text-on-surface truncate">
              {copy.language}
            </span>
          </div>
          <select
            aria-label={copy.language}
            value={draft.language}
            onChange={(e) => setDraft({ ...draft, language: e.target.value as Language })}
            className="rounded-full bg-surface-container-high border border-outline text-on-surface font-label text-label-lg px-4 py-2 focus:border-secondary focus:outline-none cursor-pointer"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="ja">日本語</option>
            <option value="ko">한국어</option>
          </select>
        </article>
      </main>

      {/* Save & Return */}
      <footer className="pb-2 shrink-0">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 min-h-[52px] w-full px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg shadow-lg shadow-primary/30 transition-transform duration-100 active:scale-95 hover:brightness-110 whitespace-nowrap"
        >
          {savedToast ? (
            <>
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{copy.saved}</span>
            </>
          ) : (
            <span>{copy.saveSettings}</span>
          )}
        </button>
      </footer>
    </div>
  );
};
