import React from 'react';
import { getRelationColorConfig } from '../utils/relationHelpers';

interface NpcRelationBadgeProps {
  level: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const NpcRelationBadge: React.FC<NpcRelationBadgeProps> = ({
  level,
  showLabel = false,
  size = 'md',
}) => {
  const cfg = getRelationColorConfig(level);
  const sizeCls =
    size === 'sm'
      ? 'w-5 h-5 text-[10px]'
      : size === 'lg'
      ? 'w-8 h-8 text-sm'
      : 'w-6 h-6 text-xs';

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={`rounded-full flex items-center justify-center font-mono font-bold border transition-transform shrink-0 ${sizeCls} ${cfg.bg} ${cfg.text} ${cfg.border} ${cfg.glow}`}
        title={`Relasi ${cfg.label}`}
      >
        {level}
      </div>
      {showLabel && (
        <span className={`font-medium ${size === 'sm' ? 'text-[11px]' : 'text-xs'} ${cfg.text}`}>
          {cfg.label}
        </span>
      )}
    </div>
  );
};
