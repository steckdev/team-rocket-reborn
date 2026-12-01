import React from 'react';
import { X, Lock, Check, Play, Shirt } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { HEIST_OPERATIONS } from '../data/heistsData';
import { DISGUISES } from '../data/operativesData';
import { TRAINER_ARCHETYPES } from '../data/trainersData';
import { getRankFromFavor } from '../data/sagaData';
import { HeistOperation, HeistStage } from '../types';
import { sounds } from '../services/soundService';

interface HeistOperationsModalProps {
  giovanniFavor: number;
  equippedDisguiseId: string;
  completedHeists: string[];
  heistStageProgress: Record<string, number>; // heistId -> current stage index (0, 1, 2)
  onOpenWardrobe: () => void;
  onLaunchHeistStage: (heist: HeistOperation, stage: HeistStage, stageIdx: number) => void;
  onClose: () => void;
}

export default function HeistOperationsModal({
  giovanniFavor,
  equippedDisguiseId,
  completedHeists,
  heistStageProgress,
  onOpenWardrobe,
  onLaunchHeistStage,
  onClose
}: HeistOperationsModalProps) {
  const rankInfo = getRankFromFavor(giovanniFavor);
  const currentDisguise = DISGUISES.find((d) => d.id === equippedDisguiseId) || DISGUISES[0];

  return (
    <ModalDialog ariaLabelledBy="heist-ops-title" onClose={onClose} maxWidth="520px">
      <div
        className="glass-panel"
        style={{
          padding: '18px',
          maxHeight: '90dvh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          background: 'radial-gradient(circle at 50% 10%, #26142c 0%, #08060d 85%)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.1em' }}>
              PHASE II SYNDICATE CAMPAIGNS
            </div>
            <h1 id="heist-ops-title" className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
              SPECIAL HEIST OPERATIONS
            </h1>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Close Heist Operations">
            <X size={18} />
          </button>
        </div>

        {/* Active Costume Strip */}
        <div
          className="glass-card"
          style={{
            padding: '8px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={currentDisguise.sprite} alt={currentDisguise.name} style={{ width: '38px', height: '38px', objectFit: 'contain' }} />
            <div style={{ fontSize: '0.75rem' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.65rem' }}>ACTIVE INFILTRATION COSTUME</div>
              <strong>{currentDisguise.name}</strong>
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onClose();
              onOpenWardrobe();
            }}
            style={{ padding: '6px 12px', fontSize: '0.72rem' }}
          >
            <Shirt size={13} /> Swap Costume
          </button>
        </div>

        {/* Heist Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {HEIST_OPERATIONS.map((heist) => {
            const unlocked = rankInfo.rank >= heist.requiredRank;
            const isDone = completedHeists.includes(heist.id);
            const stageIdx = Math.min(heist.stages.length - 1, heistStageProgress[heist.id] || 0);
            const activeStage = heist.stages[stageIdx];
            const stageTrainer = TRAINER_ARCHETYPES.find((t) => t.id === activeStage.trainerArchetypeId);
            const recDisguise = DISGUISES.find((d) => d.id === activeStage.recommendedDisguiseId);
            const completedCount = isDone ? heist.stages.length : stageIdx;

            return (
              <div
                key={heist.id}
                className="glass-card"
                style={{
                  padding: '14px',
                  border: isDone
                    ? '1.5px solid rgba(16, 185, 129, 0.55)'
                    : unlocked
                    ? `1.5px solid ${heist.bannerColor}88`
                    : '1px solid rgba(255,255,255,0.08)',
                  opacity: unlocked ? 1 : 0.62,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <img
                    src={heist.bossSprite}
                    alt={heist.title}
                    style={{ width: '68px', height: '68px', objectFit: 'contain', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.67rem', fontWeight: 800, color: heist.bannerColor }}>
                      📍 {heist.locationLabel.toUpperCase()}
                    </div>
                    <h2 className="font-display" style={{ fontSize: '0.96rem', color: '#f8fafc' }}>
                      {heist.title}
                    </h2>
                    <div style={{ fontSize: '0.73rem', color: '#cbd5e1' }}>{heist.subtitle}</div>
                  </div>
                </div>

                <p style={{ fontSize: '0.76rem', color: '#cbd5e1', lineHeight: 1.42 }}>{heist.briefingText}</p>

                {/* Accessible Native <progress> Bar for 3-Stage Heist Completion */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#94a3b8', marginBottom: '4px' }}>
                    <span id={`prog-label-${heist.id}`}>
                      Heist Stages Cleared: {completedCount}/{heist.stages.length}
                    </span>
                    <span style={{ color: '#fde047', fontWeight: 700 }}>
                      Prize: {heist.completionReward.bonusPokemonLabel} + 💴 {heist.completionReward.credits}
                    </span>
                  </div>
                  <progress
                    className="rocket-progress"
                    aria-labelledby={`prog-label-${heist.id}`}
                    value={completedCount}
                    max={heist.stages.length}
                    style={{ width: '100%', height: '8px' }}
                  />
                </div>

                {/* Current Stage Callout */}
                {unlocked && !isDone && stageTrainer && (
                  <div
                    style={{
                      padding: '9px 11px',
                      borderRadius: '10px',
                      background: 'rgba(0,0,0,0.42)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={stageTrainer.sprite} alt={stageTrainer.name} style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
                      <div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fda4af' }}>{activeStage.stageTitle}</div>
                        <div style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>
                          Target: {stageTrainer.name} {recDisguise ? `• Tip: ${recDisguise.icon} ${recDisguise.name}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  {!unlocked ? (
                    <span style={{ fontSize: '0.74rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Lock size={14} /> Unlocks at Rocket Rank {heist.requiredRank}
                    </span>
                  ) : isDone ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Check size={15} /> Heist Mastered!
                      </span>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          sounds.playRocketRevealSting();
                          onLaunchHeistStage(heist, heist.stages[0], 0);
                        }}
                        style={{ padding: '6px 12px', fontSize: '0.72rem' }}
                      >
                        Replay Operation
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn-rocket"
                      onClick={() => {
                        sounds.playRocketRevealSting();
                        onLaunchHeistStage(heist, activeStage, stageIdx);
                      }}
                      style={{ width: '100%', padding: '10px 16px', fontSize: '0.8rem' }}
                    >
                      <Play size={15} /> DEPLOY TO {activeStage.stageTitle.toUpperCase()} (5⚡)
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
