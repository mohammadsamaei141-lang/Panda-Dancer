import React from 'react';
import { CircleDollarSign } from 'lucide-react';

interface CoinBadgeProps {
  value: number;
  prefix?: string;
}

export const CoinBadge: React.FC<CoinBadgeProps> = ({ value, prefix = '' }) => {
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-container border border-gold/40 text-on-gold-container whitespace-nowrap shrink-0"
    >
      <CircleDollarSign className="w-4 h-4 text-gold shrink-0" strokeWidth={2.25} aria-hidden="true" />
      <span className="font-mono text-mono-sm text-gold tabular-nums">
        {prefix}
        {value.toLocaleString('en-US')}
      </span>
    </span>
  );
};
