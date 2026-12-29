import React, { useState } from 'react';
import { ArrowLeft, Check, CircleDollarSign } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { CoinBadge } from '../components/CoinBadge';
import { CopyStrings } from '../data/gameData';
import { Screen, ShopCategory, ShopItem } from '../types';

interface PandaShopScreenProps {
  items: ShopItem[];
  coins: number;
  ownedItemIds: string[];
  equippedItemId: string;
  copy: CopyStrings;
  onBack: () => void;
  onNavigate: (screen: Screen) => void;
  onBuyOrEquip: (item: ShopItem) => boolean;
}

export const PandaShopScreen: React.FC<PandaShopScreenProps> = ({
  items,
  coins,
  ownedItemIds,
  equippedItemId,
  copy,
  onBack,
  onNavigate,
  onBuyOrEquip,
}) => {
  const [category, setCategory] = useState<ShopCategory>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const tabs: Array<{ id: ShopCategory; label: string }> = [
    { id: 'all', label: copy.allSets },
    { id: 'headphones', label: copy.headphones },
    { id: 'hoodies', label: copy.hoodies },
    { id: 'skins', label: copy.skins },
  ];

  const filtered = category === 'all' ? items : items.filter((item) => item.category === category);

  const handleAction = (item: ShopItem) => {
    const ok = onBuyOrEquip(item);
    if (!ok) {
      setNotice(copy.notEnoughCoins);
      window.setTimeout(() => setNotice(null), 2400);
    } else {
      setNotice(null);
    }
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
          {copy.pandaShop}
        </h1>

        <CoinBadge value={coins} />
      </header>

      {/* Category Filter Tabs */}
      <nav className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0" aria-label="Costume categories">
        {tabs.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-4 py-2 rounded-full font-label text-label-sm shrink-0 whitespace-nowrap transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {notice && (
        <div
          role="alert"
          className="rounded-lg bg-gold-container/70 border border-gold/50 px-3 py-2 text-center font-label text-label-sm text-on-gold-container shrink-0"
        >
          {notice}
        </div>
      )}

      {/* Costume Grid */}
      <main className="flex-1 grid grid-cols-2 gap-3 content-start overflow-y-auto pr-0.5 panel-enter">
        {filtered.map((item) => {
          const isOwned = ownedItemIds.includes(item.id);
          const isEquipped = equippedItemId === item.id;
          const canAfford = coins >= item.price;

          return (
            <article
              key={item.id}
              className={`rounded-xl p-3 flex flex-col justify-between gap-2.5 h-full ${
                isEquipped
                  ? 'bg-surface-container border-2 border-secondary/70 shadow-lg shadow-secondary/10'
                  : item.premium
                  ? 'bg-surface-container-low border border-gold/40'
                  : 'bg-surface-container-low border border-outline-variant'
              }`}
            >
              <div className="flex flex-col gap-2">
                {!failedImages[item.id] ? (
                  <img
                    src={item.image}
                    alt={`${item.name} costume`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                    className="w-full h-36 rounded-md object-cover object-top bg-surface-container-lowest"
                  />
                ) : (
                  <div
                    className="w-full h-36 rounded-md flex items-center justify-center bg-gradient-to-br from-surface-container to-background"
                    style={{ borderColor: item.accentHex }}
                  >
                    <span className="font-display text-title-lg" style={{ color: item.accentHex }}>
                      {item.name}
                    </span>
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-title text-label-lg text-on-surface truncate">
                    {item.name}
                  </h2>
                  <p className="font-body text-label-sm text-on-surface-variant truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              {isEquipped ? (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[40px] rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.equipped}</span>
                </button>
              ) : isOwned ? (
                <button
                  type="button"
                  onClick={() => handleAction(item)}
                  className="w-full min-h-[40px] rounded-full bg-surface-container-high border border-secondary/60 text-secondary font-label text-label-sm inline-flex items-center justify-center transition-transform duration-100 active:scale-95 hover:bg-secondary-container/40 whitespace-nowrap"
                >
                  {copy.equip}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAction(item)}
                  className={`w-full min-h-[40px] rounded-full font-label text-label-sm inline-flex items-center justify-center gap-1 transition-transform duration-100 active:scale-95 whitespace-nowrap ${
                    item.premium
                      ? canAfford
                        ? 'bg-gold text-on-gold hover:brightness-110'
                        : 'bg-gold-container/60 text-on-gold-container border border-gold/30'
                      : canAfford
                      ? 'bg-primary text-on-primary hover:brightness-110'
                      : 'bg-surface-container-high text-on-surface-variant border border-outline'
                  }`}
                >
                  <CircleDollarSign className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{item.price.toLocaleString('en-US')}</span>
                </button>
              )}
            </article>
          );
        })}
      </main>

      <BottomNav active="shop" copy={copy} onNavigate={onNavigate} />
    </div>
  );
};
