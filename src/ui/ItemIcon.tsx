import { useState } from 'react';
import { useL } from '../i18n';
import { imageUrl, itemRarity } from './catalog';

interface Props {
  id?: string;
  size?: number;
  /** Shown in the bottom-right corner (e.g. "C2", "R1"). */
  badge?: string;
}

/** Inventory-style icon: rarity gradient background, image from paimon.moe, initials as offline fallback. */
export function ItemIcon({ id, size = 56, badge }: Props) {
  const { nameOf } = useL();
  const [failed, setFailed] = useState<string | null>(null);
  const rarity = itemRarity(id);
  const name = nameOf(id);
  return (
    <div className={`item-icon rarity-${rarity || 0}`} style={{ width: size, height: size }} title={name}>
      {id && failed !== id ? (
        <img src={imageUrl(id)} alt={name} loading="lazy" onError={() => setFailed(id)} draggable={false} />
      ) : (
        <span className="item-icon__fallback" style={{ fontSize: size * 0.34 }}>
          {id ? initials(name) : '+'}
        </span>
      )}
      {badge && <span className="item-icon__badge">{badge}</span>}
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}
