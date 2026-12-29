import React from 'react';
import { Home, Library, Shirt } from 'lucide-react';
import { CopyStrings } from '../data/gameData';
import { Screen } from '../types';

interface BottomNavProps {
  active: Extract<Screen, 'home' | 'songs' | 'shop'>;
  copy: CopyStrings;
  onNavigate: (screen: Screen) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ active, copy, onNavigate }) => {
  const items: Array<{ id: Extract<Screen, 'home' | 'songs' | 'shop'>; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: copy.home, icon: <Home className="w-5 h-5" aria-hidden="true" /> },
    { id: 'songs', label: copy.songs, icon: <Library className="w-5 h-5" aria-hidden="true" /> },
    { id: 'shop', label: copy.shop, icon: <Shirt className="w-5 h-5" aria-hidden="true" /> },
  ];

  return (
    <footer className="grid grid-cols-3 gap-2 pt-3 border-t border-outline-variant shrink-0">
      {items.map((item) => {
        const isActive = active === item.id;
        const activeClass =
          item.id === 'shop'
            ? 'text-gold bg-gold-container/30'
            : 'text-primary bg-primary-container/30';
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[52px] rounded-lg transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary whitespace-nowrap ${
              isActive ? activeClass : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
            }`}
          >
            {item.icon}
            <span className="font-label text-label-sm">{item.label}</span>
          </button>
        );
      })}
    </footer>
  );
};
