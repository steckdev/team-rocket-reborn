import React, { useState } from 'react';
import { X, Check, Lock, Sparkles, Edit3 } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { DISGUISES } from '../data/operativesData';
import { getRankFromFavor } from '../data/sagaData';
import { sounds } from '../services/soundService';

interface DisguiseWardrobeModalProps {
  equippedDisguiseId: string;
  unlockedDisguiseIds: string[];
  credits: number;
  giovanniFavor: number;
  mottoLine1: string;
  mottoLine2: string;
  onEquipDisguise: (id: string) => void;
  onUnlockDisguise: (id: string, cost: number) => void;
  onSaveMotto: (line1: string, line2: string) => void;
  onClose: () => void;
}

const CLASS_LABELS: Record<string, string> = {
  innocent_kid: '👦 Kids & Rookies',
  elder_citizen: '👴 Elders',
  casual_traveler: '🚶 Travelers',
  route_hobbyist: '🥾 Hikers & Nerds',
  wealthy_snob: '🤵 Rich Snobs',
  ace_contender: '⚔️ Ace Trainers',
  league_authority: '🚓 League & SWAT'
};

export default function DisguiseWardrobeModal({
  equippedDisguiseId,
  unlockedDisguiseIds,
  credits,
  giovanniFavor,
  mottoLine1,
  mottoLine2,
  onEquipDisguise,
  onUnlockDisguise,
  onSaveMotto,
  onClose
}: DisguiseWardrobeModalProps) {
  const rankInfo = getRankFromFavor(giovanniFavor);
  const [line1, setLine1] = useState(mottoLine1);
  const [line2, setLine2] = useState(mottoLine2);
  const [mottoSaved, setMottoSaved] = useState(false);

  const handleSaveMotto = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playRocketRevealSting();
    onSaveMotto(line1.trim() || mottoLine1, line2.trim() || mottoLine2);
    setMottoSaved(true);
    setTimeout(() => setMottoSaved(false), 1800);
  };

  return (
    <ModalDialog ariaLabelledBy="wardrobe-title" onClose={onClose} maxWidth="500px">
      <div
        className="glass-panel"
        style={{
          padding: '18px',
          maxHeight: '88dvh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/sprites/items/disguise_kit.png"
              alt="Disguise Kit"
              style={{ width: '42px', height: '42px', objectFit: 'contain' }}
            />
            <div>
              <h1 id="wardrobe-title" className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
                DISGUISE TRUNK & MOTTO
              </h1>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                Rank {rankInfo.rank} ({rankInfo.title}) • <strong style={{ color: '#fbbf24' }}>💴 {credits} Credits</strong>
              </div>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Close Wardrobe">
            <X size={18} />
          </button>
        </div>

        {/* Custom Theatrical Motto Builder */}
        <form
          onSubmit={handleSaveMotto}
          className="glass-card"
          style={{
            padding: '12px',
            border: '1px solid rgba(192, 132, 252, 0.4)',
            background: 'linear-gradient(145deg, rgba(46, 16, 101, 0.38), rgba(15, 11, 29, 0.85))'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#e9d5ff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Edit3 size={14} /> YOUR SIGNATURE ROCKET REVEAL MOTTO
            </span>
            <span style={{ fontSize: '0.68rem', color: '#c084fc' }}>Recited when ripping off disguises!</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <input
              type="text"
              value={line1}
              maxLength={65}
              onChange={(e) => setLine1(e.target.value)}
              placeholder="Opening dramatic line..."
              aria-label="Motto Line 1"
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(9, 7, 16, 0.85)',
                color: '#f8fafc',
                fontSize: '0.8rem'
              }}
            />
            <input
              type="text"
              value={line2}
              maxLength={65}
              onChange={(e) => setLine2(e.target.value)}
              placeholder="Closing punchline..."
              aria-label="Motto Line 2"
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(9, 7, 16, 0.85)',
                color: '#f8fafc',
                fontSize: '0.8rem'
              }}
            />
            <button type="submit" className="btn-secondary" style={{ alignSelf: 'flex-end', padding: '6px 14px', fontSize: '0.75rem' }}>
              <Sparkles size={13} /> {mottoSaved ? 'Motto Saved!' : 'Save Dramatic Motto'}
            </button>
          </div>
        </form>

        {/* Disguise List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {DISGUISES.map((d) => {
            const isUnlocked = unlockedDisguiseIds.includes(d.id);
            const isEquipped = equippedDisguiseId === d.id;
            const rankLocked = rankInfo.rank < d.unlockRank;
            const canAfford = credits >= d.costCredits;

            return (
              <div
                key={d.id}
                className="glass-card"
                style={{
                  padding: '12px',
                  border: isEquipped
                    ? '2px solid #fb7185'
                    : isUnlocked
                    ? '1px solid rgba(255,255,255,0.14)'
                    : '1px solid rgba(255,255,255,0.06)',
                  opacity: rankLocked ? 0.65 : 1
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div
                      style={{
                        width: '62px',
                        height: '62px',
                        borderRadius: '14px',
                        background: 'rgba(225, 29, 72, 0.14)',
                        border: '1px solid rgba(251, 113, 133, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        padding: '4px'
                      }}
                    >
                      <img
                        src={d.sprite}
                        alt={d.name}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#f8fafc' }}>
                        {d.icon} {d.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#fda4af', fontStyle: 'italic' }}>{d.tagline}</div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: 'rgba(16, 185, 129, 0.18)',
                      color: '#34d399',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    +{Math.round(d.surpriseBonus * 100)}% Ambush
                  </span>
                </div>

                <p style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: '8px', lineHeight: 1.4 }}>{d.description}</p>

                {/* Target Classes */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
                  <span style={{ fontSize: '0.68rem', color: '#94a3b8', alignSelf: 'center' }}>Fools:</span>
                  {d.effectiveClasses.map((cls) => (
                    <span
                      key={cls}
                      style={{
                        fontSize: '0.67rem',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: 'rgba(255,255,255,0.07)',
                        color: '#e2e8f0'
                      }}
                    >
                      {CLASS_LABELS[cls] || cls}
                    </span>
                  ))}
                </div>

                <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'flex-end' }}>
                  {isEquipped ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: '#fb7185'
                      }}
                    >
                      <Check size={15} /> CURRENTLY WEARING
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      className="btn-rocket"
                      style={{ padding: '7px 16px', fontSize: '0.76rem' }}
                      onClick={() => {
                        sounds.playUiTap();
                        onEquipDisguise(d.id);
                      }}
                    >
                      Put On Disguise
                    </button>
                  ) : rankLocked ? (
                    <span style={{ fontSize: '0.73rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Lock size={13} /> Requires Rocket Rank {d.unlockRank}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={!canAfford}
                      onClick={() => {
                        sounds.playRocketRevealSting();
                        onUnlockDisguise(d.id, d.costCredits);
                      }}
                      style={{ padding: '7px 14px', fontSize: '0.76rem' }}
                    >
                      Tailor Costume (💴 {d.costCredits})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ModalDialog>
  );
}
