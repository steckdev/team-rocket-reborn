import React, { useState } from 'react';
import { X, Crown, Check, Lock, ScrollText, Users } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { EXECUTIVES, getRankFromFavor, ROCKET_RANKS, SAGA_CHAPTERS } from '../data/sagaData';
import { ExecutiveId, MoralLogEntry, SagaBranchChoice, SagaChapter } from '../types';
import { sounds } from '../services/soundService';
import { HEART_ROLES, getHeartRole, getNextHeartShift } from '../services/heartEngine';

interface SagaHeadquartersModalProps {
  giovanniFavor: number;
  humanityScore: number;
  worldDarknessIndex: number;
  activeExecutiveId: ExecutiveId;
  completedSagaChapters: string[];
  moralHistory: MoralLogEntry[];
  onSelectExecutive: (id: ExecutiveId) => void;
  onCompleteSagaChapter: (chapter: SagaChapter, choice: SagaBranchChoice) => void;
  onClose: () => void;
}

export default function SagaHeadquartersModal({
  giovanniFavor,
  humanityScore,
  worldDarknessIndex,
  activeExecutiveId,
  completedSagaChapters,
  moralHistory,
  onSelectExecutive,
  onCompleteSagaChapter,
  onClose
}: SagaHeadquartersModalProps) {
  const [tab, setTab] = useState<'saga' | 'executives' | 'ledger'>('saga');
  const [activeChapter, setActiveChapter] = useState<SagaChapter | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<SagaBranchChoice | null>(null);

  const rankInfo = getRankFromFavor(giovanniFavor);

  const heartRole = getHeartRole(humanityScore);
  const heartShift = getNextHeartShift(humanityScore);
  const alignmentTitle = `${heartRole.badge} ${heartRole.label}`;

  return (
    <ModalDialog ariaLabelledBy="saga-hq-title" onClose={onClose} maxWidth="520px">
      <div
        className="glass-panel"
        style={{
          padding: '18px',
          maxHeight: '90dvh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          background: 'radial-gradient(circle at 50% 10%, #2a0e24 0%, #08060d 85%)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/sprites/items/executive_crest.png" alt="Rocket Crest" style={{ width: '44px', height: '44px' }} />
            <div>
              <h1 id="saga-hq-title" className="font-display title-crimson-glow" style={{ fontSize: '1.05rem', color: '#fda4af' }}>
                VIRIDIAN SHADOW COMMAND
              </h1>
              <div style={{ fontSize: '0.73rem', color: '#fde047', fontWeight: 700 }}>
                Rank {rankInfo.rank}/7: {rankInfo.title} • {giovanniFavor} Favor
              </div>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Close Saga HQ">
            <X size={18} />
          </button>
        </div>

        {/* Reputation Banner */}
        <div className="glass-card" style={{ padding: '10px 12px', fontSize: '0.76rem' }}>
          <div style={{ fontWeight: 800, color: '#f8fafc' }}>{alignmentTitle}</div>
          <div style={{ color: '#94a3b8', marginTop: '3px' }}>
            Darkness <strong style={{ color: '#fb7185' }}>{worldDarknessIndex}%</strong> • Heart{' '}
            <strong style={{ color: '#7dd3fc' }}>{humanityScore}/100</strong>
          </div>
          <div style={{ color: '#cbd5e1', marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {heartRole.perks.map((perk) => (
              <span
                key={perk}
                style={{ fontSize: '0.66rem', padding: '2px 8px', borderRadius: '999px', background: `${heartRole.color}22`, color: heartRole.color }}
              >
                {perk}
              </span>
            ))}
          </div>
          {heartShift && (
            <div style={{ color: '#94a3b8', marginTop: '5px', fontSize: '0.68rem' }}>
              {heartShift.delta} Heart {heartShift.toward.id === 'soft_rogue' ? 'more' : 'more'} → {heartShift.toward.badge} {heartShift.toward.label}
            </div>
          )}
          <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
            {Object.values(HEART_ROLES).map((r) => (
              <span
                key={r.id}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  fontSize: '0.62rem',
                  padding: '3px 2px',
                  borderRadius: '8px',
                  border: `1px solid ${r.id === heartRole.id ? r.color : 'rgba(255,255,255,0.08)'}`,
                  color: r.id === heartRole.id ? r.color : '#64748b'
                }}
              >
                {r.badge} {r.range}
              </span>
            ))}
          </div>
        </div>

        {/* Tabs */}
        {!activeChapter && (
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: 'saga', label: 'Saga Acts (6)', icon: <Crown size={14} /> },
              { id: 'executives', label: 'Patron Perks', icon: <Users size={14} /> },
              { id: 'ledger', label: `Conscience (${moralHistory.length})`, icon: <ScrollText size={14} /> }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'saga' | 'executives' | 'ledger')}
                className={tab === t.id ? 'btn-rocket' : 'btn-secondary'}
                style={{ flex: 1, padding: '8px 8px', fontSize: '0.72rem' }}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        )}

        {/* ACTIVE INTERACTIVE SAGA CHAPTER */}
        {activeChapter ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#fb7185', fontWeight: 800 }}>
                SAGA CAMPAIGN • ACT {activeChapter.actNumber}
              </div>
              <h2 className="font-display" style={{ fontSize: '1rem', marginTop: '2px' }}>
                {activeChapter.title}
              </h2>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '3px', fontStyle: 'italic' }}>
                {activeChapter.worldDarknessDescription}
              </p>
            </div>

            {/* Dialogue Steps */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeChapter.dialogue.map((d, i) => {
                const speakerSprite = d.speaker.includes('Giovanni')
                  ? EXECUTIVES.giovanni.sprite
                  : d.speaker.includes('Petrel')
                  ? EXECUTIVES.petrel.sprite
                  : d.speaker.includes('Ariana')
                  ? EXECUTIVES.ariana.sprite
                  : d.speaker.includes('Archer')
                  ? EXECUTIVES.archer.sprite
                  : EXECUTIVES.jessie_james.sprite;
                return (
                  <div key={i} className="glass-card" style={{ padding: '10px 12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <img
                      src={speakerSprite}
                      alt={d.speaker}
                      style={{ width: '54px', height: '54px', objectFit: 'contain', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fda4af' }}>
                        {d.emoji} {d.speaker} <span style={{ color: '#94a3b8', fontWeight: 500 }}>— {d.speakerRole}</span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: '#f1f5f9', marginTop: '4px', lineHeight: 1.45 }}>{d.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Branching Choice */}
            {!selectedChoice ? (
              <div
                className="glass-card"
                style={{ padding: '12px', border: '1.5px solid rgba(251, 113, 133, 0.5)', display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#fde047' }}>
                  {activeChapter.branchChoice.prompt}
                </div>
                {activeChapter.branchChoice.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sounds.playRocketRevealSting();
                      setSelectedChoice(opt);
                    }}
                    className="btn-secondary"
                    style={{
                      textAlign: 'left',
                      justifyContent: 'flex-start',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      fontSize: '0.78rem',
                      lineHeight: 1.35
                    }}
                  >
                    {opt.alignment === 'ruthless' ? '🌑 ' : opt.alignment === 'theatrical' ? '🎭 ' : '🩵 '}
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div
                className="glass-card"
                style={{ padding: '14px', border: '1.5px solid #fbbf24', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#fde047' }}>
                  {selectedChoice.responseSpeaker} responds:
                </div>
                <p style={{ fontSize: '0.82rem', color: '#f8fafc', fontStyle: 'italic' }}>{selectedChoice.responseText}</p>
                <button
                  type="button"
                  className="btn-rocket"
                  onClick={() => {
                    onCompleteSagaChapter(activeChapter, selectedChoice);
                    setActiveChapter(null);
                    setSelectedChoice(null);
                  }}
                >
                  Claim Promotion Rewards (+{activeChapter.rewardFavor + selectedChoice.favorReward} Favor • +💴{' '}
                  {activeChapter.rewardCredits + selectedChoice.creditsReward})
                </button>
              </div>
            )}
          </div>
        ) : tab === 'saga' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Rank Ladder Summary */}
            <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '4px' }}>
              {ROCKET_RANKS.map((rk) => {
                const reached = rankInfo.rank >= rk.rank;
                return (
                  <div
                    key={rk.rank}
                    style={{
                      padding: '6px 9px',
                      borderRadius: '10px',
                      background: reached ? 'rgba(225, 29, 72, 0.22)' : 'rgba(255,255,255,0.04)',
                      border: reached ? '1px solid #fb7185' : '1px solid rgba(255,255,255,0.08)',
                      minWidth: '105px',
                      opacity: reached ? 1 : 0.55
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', fontWeight: 800 }}>
                      {rk.badgeIcon} Rank {rk.rank}
                    </div>
                    <div style={{ fontSize: '0.66rem', color: '#cbd5e1', whiteSpace: 'nowrap' }}>{rk.title}</div>
                  </div>
                );
              })}
            </div>

            {/* 6 Saga Chapters */}
            {SAGA_CHAPTERS.map((ch) => {
              const done = completedSagaChapters.includes(ch.id);
              const unlocked = rankInfo.rank >= ch.requiredRank;
              return (
                <div
                  key={ch.id}
                  className="glass-card"
                  style={{
                    padding: '12px',
                    border: done
                      ? '1px solid rgba(16, 185, 129, 0.45)'
                      : unlocked
                      ? '1.5px solid #fb7185'
                      : '1px solid rgba(255,255,255,0.08)',
                    opacity: unlocked ? 1 : 0.6
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 800 }}>{ch.title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{ch.subtitle}</div>
                    </div>
                    {done ? (
                      <span style={{ color: '#34d399', fontSize: '0.74rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={14} /> Completed
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        className="btn-rocket"
                        onClick={() => {
                          setActiveChapter(ch);
                          setSelectedChoice(null);
                        }}
                        style={{ padding: '7px 14px', fontSize: '0.74rem' }}
                      >
                        Enter Briefing
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Lock size={13} /> Rank {ch.requiredRank}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : tab === 'executives' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(Object.keys(EXECUTIVES) as ExecutiveId[]).map((execId) => {
              const ex = EXECUTIVES[execId];
              const active = activeExecutiveId === execId;
              return (
                <div
                  key={execId}
                  className="glass-card"
                  style={{
                    padding: '12px',
                    border: active ? `2px solid ${ex.accentColor}` : '1px solid rgba(255,255,255,0.1)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={ex.sprite}
                        alt={ex.name}
                        style={{ width: '58px', height: '58px', objectFit: 'contain', flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                          {ex.emoji} {ex.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: ex.accentColor, fontWeight: 700 }}>{ex.title}</div>
                      </div>
                    </div>
                    {active ? (
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#34d399' }}>✓ ACTIVE PATRON</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          sounds.playUiTap();
                          onSelectExecutive(execId);
                        }}
                        style={{ padding: '6px 12px', fontSize: '0.74rem' }}
                      >
                        Align With Patron
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: '0.75rem', color: '#cbd5e1', fontStyle: 'italic', marginTop: '6px' }}>{ex.quote}</p>
                  <div style={{ fontSize: '0.73rem', color: '#fde047', marginTop: '6px', fontWeight: 700 }}>
                    ⚡ {ex.passivePerkName}: <span style={{ color: '#e2e8f0', fontWeight: 400 }}>{ex.passivePerkDesc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {moralHistory.length === 0 ? (
              <div className="glass-card" style={{ padding: '20px', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
                No Trainer encounters logged yet. Every Pokémon you snag—or spare—is etched permanently into your Conscience Ledger.
              </div>
            ) : (
              moralHistory.map((entry) => (
                <div key={entry.id} className="glass-card" style={{ padding: '10px 12px', fontSize: '0.76rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                    <span>
                      {entry.choice === 'snag' ? '🔴 SNAGGED' : entry.choice === 'extort' ? '💴 SPARED (TOLL)' : '🩵 SECRET MERCY'} —{' '}
                      {entry.pokemonName}
                    </span>
                    {entry.wasOnlyPokemon && <span style={{ color: '#fde047' }}>Only Partner</span>}
                  </div>
                  <div style={{ color: '#cbd5e1', marginTop: '3px' }}>{entry.summary}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
