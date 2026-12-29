import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { Track } from '../types';

interface AlbumArtProps {
  track: Track;
  className?: string;
}

export const AlbumArt: React.FC<AlbumArtProps> = ({ track, className = 'w-16 h-16 rounded-md' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (track.artType === 'image' && track.artSrc && !imgFailed) {
    return (
      <img
        src={track.artSrc}
        alt={`${track.title} album artwork`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover shrink-0`}
      />
    );
  }

  if (track.artType === 'tokyo') {
    return (
      <div
        className={`${className} relative overflow-hidden shrink-0 bg-[#0B0917] flex items-center justify-center`}
        aria-label={`${track.title} album artwork`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="tokyoBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#091B2E" />
              <stop offset="55%" stopColor="#1B103A" />
              <stop offset="100%" stopColor="#0B0917" />
            </linearGradient>
            <linearGradient id="tokyoSun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00E5FF" />
              <stop offset="100%" stopColor="#8B2CF5" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#tokyoBg)" />
          <circle cx="50" cy="48" r="24" fill="url(#tokyoSun)" opacity="0.92" />
          <rect x="0" y="54" width="100" height="3" fill="#0B0917" />
          <rect x="0" y="60" width="100" height="3.5" fill="#0B0917" />
          <rect x="0" y="67" width="100" height="4" fill="#0B0917" />
          <path d="M0 100 L42 64 L58 64 L100 100 Z" fill="#120E26" />
          <line x1="42" y1="64" x2="12" y2="100" stroke="#00E5FF" strokeWidth="2.5" />
          <line x1="58" y1="64" x2="88" y2="100" stroke="#FF2E93" strokeWidth="2.5" />
          <line x1="50" y1="64" x2="50" y2="100" stroke="#00E5FF" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.8" />
          <rect x="14" y="34" width="8" height="22" fill="#0D0A1C" />
          <rect x="78" y="28" width="10" height="28" fill="#0D0A1C" />
          <rect x="17" y="38" width="2" height="10" fill="#00E5FF" opacity="0.8" />
          <rect x="82" y="34" width="2" height="12" fill="#FF2E93" opacity="0.8" />
        </svg>
      </div>
    );
  }

  if (track.artType === 'eclipse') {
    return (
      <div
        className={`${className} relative overflow-hidden shrink-0 bg-[#0B0917] flex items-center justify-center`}
        aria-label={`${track.title} album artwork`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <radialGradient id="eclipseGlow" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#FF2E93" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#8B2CF5" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#090714" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="eclipseRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00E5FF" />
              <stop offset="50%" stopColor="#FF2E93" />
              <stop offset="100%" stopColor="#8B2CF5" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="#090714" />
          <circle cx="50" cy="46" r="46" fill="url(#eclipseGlow)" />
          <circle cx="50" cy="46" r="24" fill="#0B0917" stroke="url(#eclipseRing)" strokeWidth="3.5" />
          <path d="M12 52 Q50 38 88 42" fill="none" stroke="#00E5FF" strokeWidth="1.6" opacity="0.8" />
          <path d="M18 68 L36 60 L50 74 L64 58 L82 68" fill="none" stroke="#EEDBFF" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="22" r="1.5" fill="#FFFFFF" opacity="0.85" />
          <circle cx="76" cy="24" r="1.2" fill="#00E5FF" opacity="0.9" />
          <circle cx="68" cy="78" r="1.4" fill="#FF2E93" opacity="0.9" />
        </svg>
      </div>
    );
  }

  if (track.artType === 'starlight') {
    return (
      <div
        className={`${className} relative overflow-hidden shrink-0 bg-[#120E24] flex items-center justify-center`}
        aria-label={`${track.title} album artwork`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="starBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261A4D" />
              <stop offset="55%" stopColor="#140F2D" />
              <stop offset="100%" stopColor="#3B2908" />
            </linearGradient>
            <linearGradient id="starPrism" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFEBA8" />
              <stop offset="55%" stopColor="#FFD166" />
              <stop offset="100%" stopColor="#00E5FF" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#starBg)" />
          <line x1="0" y1="84" x2="100" y2="22" stroke="#00E5FF" strokeWidth="2" opacity="0.6" />
          <line x1="0" y1="74" x2="100" y2="12" stroke="#FF2E93" strokeWidth="1.5" opacity="0.5" />
          <polygon points="50,18 78,70 22,70" fill="none" stroke="url(#starPrism)" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="50,31 66,62 34,62" fill="#FFD166" opacity="0.22" />
          <path d="M50 10 L52 16 L58 18 L52 20 L50 26 L48 20 L42 18 L48 16 Z" fill="#FFF3B8" />
          <circle cx="24" cy="26" r="1.8" fill="#FFEBA8" />
          <circle cx="78" cy="38" r="1.6" fill="#C7F9FF" />
          <circle cx="30" cy="82" r="1.4" fill="#FFD166" />
        </svg>
      </div>
    );
  }

  if (track.artType === 'persian') {
    return (
      <div
        className={`${className} relative overflow-hidden shrink-0 bg-[#100921] flex items-center justify-center`}
        aria-label={`${track.title} album artwork`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <radialGradient id="pmBg" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#3B1A63" />
              <stop offset="55%" stopColor="#160B2E" />
              <stop offset="100%" stopColor="#080512" />
            </radialGradient>
            <linearGradient id="pmWingL" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF2E93" />
              <stop offset="55%" stopColor="#8B2CF5" />
              <stop offset="100%" stopColor="#FFD166" />
            </linearGradient>
            <linearGradient id="pmWingR" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00E5FF" />
              <stop offset="55%" stopColor="#8B2CF5" />
              <stop offset="100%" stopColor="#FFD166" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#pmBg)" />
          <circle cx="50" cy="48" r="30" fill="#FFD166" opacity="0.14" />
          {/* Stylized glowing wings representing Par Mizane */}
          <path
            d="M48 64 C38 56, 22 46, 12 28 C26 30, 38 36, 48 48 Z"
            fill="url(#pmWingL)"
            opacity="0.92"
          />
          <path
            d="M46 68 C34 62, 20 56, 14 44 C26 44, 38 50, 46 58 Z"
            fill="#FF2E93"
            opacity="0.65"
          />
          <path
            d="M52 64 C62 56, 78 46, 88 28 C74 30, 62 36, 52 48 Z"
            fill="url(#pmWingR)"
            opacity="0.92"
          />
          <path
            d="M54 68 C66 62, 80 56, 86 44 C74 44, 62 50, 54 58 Z"
            fill="#00E5FF"
            opacity="0.65"
          />
          {/* Golden glowing heart/spark center */}
          <path
            d="M50 38 L53 45 L60 48 L53 51 L50 58 L47 51 L40 48 L47 45 Z"
            fill="#FFF3B8"
          />
          <circle cx="50" cy="48" r="3" fill="#FFD166" />
          <circle cx="24" cy="20" r="1.4" fill="#FFEBA8" opacity="0.9" />
          <circle cx="78" cy="18" r="1.5" fill="#C7F9FF" opacity="0.9" />
          <circle cx="50" cy="80" r="1.2" fill="#FF85C2" opacity="0.85" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${className} relative overflow-hidden shrink-0 bg-gradient-to-br from-primary-container via-surface-container to-secondary-container flex items-center justify-center`}
      aria-label={`${track.title} album artwork`}
    >
      <Disc3 className="w-1/2 h-1/2 text-secondary" />
    </div>
  );
};
