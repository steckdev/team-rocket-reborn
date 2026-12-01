import React, { useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { AnimatedPokemonSprite, SpriteSheetAnimator } from './AnimatedSprites';
import { OPERATIVES } from '../data/operativesData';
import { getPokemonByDex } from '../services/pokedexService';
import { sounds } from '../services/soundService';

interface OperativeSelectProps {
  currentOperativeId: string;
  isFirstTime: boolean;
  motionPaused?: boolean;
  onConfirmOperative: (operativeId: string) => void;
  onClose?: () => void;
}

export default function OperativeSelect({
  currentOperativeId,
  isFirstTime,
  motionPaused = false,
  onConfirmOperative,
  onClose
}: OperativeSelectProps) {
  const [selectedId, setSelectedId] = useState<string>(currentOperativeId || OPERATIVES[0].id);
  const selected = OPERATIVES.find((o) => o.id === selectedId) || OPERATIVES[0];
  const starterSpecies = getPokemonByDex(selected.starterDexNr);

  return (
    <ModalDialog
      ariaLabelledBy="operative-select-title"
      allowBackdropDismiss={!isFirstTime}
      onClose={() => {
        if (!isFirstTime && onClose) onClose();
      }}
      maxWidth="500px"
    >
      <div
        className="glass-panel"
        style={{
          padding: '18px',
          maxHeight: '90dvh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          background: 'radial-gradient(circle at 50% 15%, #2b0f26 0%, #090710 85%)'
        }}
      >
        {/* Key Art Banner */}
        <div
          style={{
            width: '100%',
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1.5px solid rgba(251, 113, 133, 0.5)',
            boxShadow: '0 10px 28px rgba(0,0,0,0.65)'
          }}
        >
          <img
            src="/home_banner.jpg"
            alt="Team Rocket Reborn — The Crimson Eclipse"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        {/* Saga Premise */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#fb7185', letterSpacing: '0.14em' }}>
            OPERATION: CRIMSON ECLIPSE
          </div>
          <h1
            id="operative-select-title"
            className="font-display title-crimson-glow"
            style={{ fontSize: '1.28rem', color: '#ffffff', marginTop: '3px' }}
          >
            TEAM ROCKET: REBORN
          </h1>
          <p style={{ fontSize: '0.79rem', color: '#cbd5e1', lineHeight: 1.45, marginTop: '6px' }}>
            For years, Team Rocket grunts were punchlines who blasted off in seconds. Tonight, armed with{' '}
            <strong style={{ color: '#fda4af' }}>Resonant Snag-Balls</strong> and outrageous disguises, you don&apos;t catch wild Pokémon you take them from Trainers on the road. Will you become{' '}
            <strong style={{ color: '#fde047' }}>Giovanni&apos;s Right Hand</strong> without losing your humanity?
          </p>
        </div>

        {/* 5 Operative Cards (2px border-width kept constant to prevent selection layout jump) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
          {OPERATIVES.map((op) => {
            const active = op.id === selectedId;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  setSelectedId(op.id);
                  sounds.playUiTap();
                }}
                className="glass-card"
                style={{
                  padding: '7px 3px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'pointer',
                  border: active ? '2px solid #fb7185' : '2px solid transparent',
                  boxShadow: active ? '0 0 16px rgba(225, 29, 72, 0.55)' : 'none',
                  color: '#f8fafc'
                }}
              >
                <SpriteSheetAnimator
                  spritePath={op.sprite}
                  alt={op.name}
                  size={48}
                  paused={!active || motionPaused}
                />
                <span
                  className="font-display"
                  style={{
                    fontSize: '0.56rem',
                    fontWeight: 800,
                    color: active ? '#fda4af' : '#94a3b8',
                    marginTop: '4px',
                    textAlign: 'center'
                  }}
                >
                  {op.codename
                    .replace('AGENT ', '')
                    .replace('ENFORCER ', '')
                    .replace('TINKER ', '')
                    .replace('CLASSIC ', '')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Operative Dossier */}
        <div className="glass-card" style={{ padding: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            <SpriteSheetAnimator
              spritePath={selected.sprite}
              alt={selected.name}
              size={76}
              paused={motionPaused}
            />
            <div>
              <div style={{ fontSize: '0.68rem', color: '#fb7185', fontWeight: 800 }}>{selected.codename}</div>
              <h2 className="font-display" style={{ fontSize: '1rem', color: '#f8fafc' }}>
                {selected.name}
              </h2>
              <div style={{ fontSize: '0.74rem', color: '#c084fc', fontWeight: 600 }}>{selected.title}</div>
            </div>
          </div>

          <p style={{ fontSize: '0.78rem', color: '#e2e8f0', lineHeight: 1.45, marginBottom: '10px' }}>{selected.bio}</p>

          {/* Issued Rocket Starter & Perk */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 11px',
              borderRadius: '12px',
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(251, 113, 133, 0.3)',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AnimatedPokemonSprite
                species={starterSpecies}
                size={46}
                paused={motionPaused}
              />
              <div>
                <div style={{ fontSize: '0.66rem', color: '#fde047', fontWeight: 800 }}>ISSUED ROCKET PARTNER</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                  &ldquo;{selected.starterNickname}&rdquo; ({starterSpecies.name})
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right', maxWidth: '175px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#34d399' }}>
                <Sparkles size={11} style={{ display: 'inline', marginRight: '3px' }} />
                {selected.perkName}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>{selected.perkDescription}</div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-rocket"
          onClick={() => {
            sounds.playRocketRevealSting();
            onConfirmOperative(selected.id);
          }}
          style={{ width: '100%', padding: '14px', fontSize: '0.92rem' }}
        >
          TAKE THE ROCKET OATH <ChevronRight size={18} />
        </button>
      </div>
    </ModalDialog>
  );
}
