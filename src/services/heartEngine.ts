export type HeartRoleId = 'enforcer' | 'trickster' | 'soft_rogue';

export interface HeartRole {
  id: HeartRoleId;
  label: string;
  badge: string;
  range: string;
  /** One short line per perk, shown in HQ and on the choice screen. */
  perks: string[];
  creditMult: number;
  surgeGainMult: number;
  snagBonus: number;
  mercyStrayBonus: number;
  squadHpMult: number;
  mercyGift: string | null;
  /** Which choice feels "on-brand" for this role. */
  favoredChoice: 'snag' | 'extort' | 'mercy';
  color: string;
}

export const HEART_ROLES: Record<HeartRoleId, HeartRole> = {
  enforcer: {
    id: 'enforcer',
    label: 'Cold Enforcer',
    badge: '🌑',
    range: 'Heart 0–30',
    perks: ['+25% 💴 from Snags', '+30% Surge charge', '+5% Snag lock', 'No stray recruits'],
    creditMult: 1.25,
    surgeGainMult: 1.3,
    snagBonus: 0.05,
    mercyStrayBonus: -1,
    squadHpMult: 1.0,
    mercyGift: null,
    favoredChoice: 'snag',
    color: '#c084fc'
  },
  trickster: {
    id: 'trickster',
    label: 'Street Trickster',
    badge: '🎭',
    range: 'Heart 31–69',
    perks: ['+20% 💴 from Tolls', '+10% Disguise surprise', 'Balanced Surge'],
    creditMult: 1.2,
    surgeGainMult: 1.0,
    snagBonus: 0,
    mercyStrayBonus: 0,
    squadHpMult: 1.0,
    mercyGift: null,
    favoredChoice: 'extort',
    color: '#fbbf24'
  },
  soft_rogue: {
    id: 'soft_rogue',
    label: 'Soft-Hearted Rogue',
    badge: '🩵',
    range: 'Heart 70–100',
    perks: ['+12% squad HP', '+25% stray recruits', 'Mercy leaves a gift', 'Calm Shadow +40 CP'],
    creditMult: 1.0,
    surgeGainMult: 0.9,
    snagBonus: 0,
    mercyStrayBonus: 0.25,
    squadHpMult: 1.12,
    mercyGift: 'rocket_ramen',
    favoredChoice: 'mercy',
    color: '#38bdf8'
  }
};

export function getHeartRole(humanityScore: number): HeartRole {
  if (humanityScore <= 30) return HEART_ROLES.enforcer;
  if (humanityScore >= 70) return HEART_ROLES.soft_rogue;
  return HEART_ROLES.trickster;
}

/** Heart needed to cross into the next role, or null at the extremes. */
export function getNextHeartShift(humanityScore: number): { toward: HeartRole; delta: number } | null {
  if (humanityScore <= 30) return { toward: HEART_ROLES.trickster, delta: 31 - humanityScore };
  if (humanityScore < 70) return { toward: HEART_ROLES.soft_rogue, delta: 70 - humanityScore };
  return null;
}
