import React, { useState, useEffect } from 'react';
import { PokemonSpecies } from '../types';
import {
  getAnimatedPokemonSpriteUrl,
  getSpriteSheetForAsset,
  TYPE_COLORS
} from '../services/pokedexService';

export interface FloatingCombatPopup {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  target: 'enemy' | 'player';
  isCharged?: boolean;
}

export interface SlashEffectInstance {
  id: number;
  moveType: string;
  target: 'enemy' | 'player';
  isCharged: boolean;
}

interface SpriteSheetAnimatorProps {
  spritePath: string;
  sheetPathOverride?: string;
  alt: string;
  size: number;
  frames?: 4 | 6;
  fpsDurationSec?: number;
  frameIndex?: number; // When provided, locks directly to a specific frame (e.g., 0..5 snag sequence!)
  paused?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Renders a 4-frame or 6-frame horizontal PNG sprite strip using CSS steps() background-position
 * (or falls back cleanly to <img> if a static sprite has no multi-frame sheet).
 */
export function SpriteSheetAnimator({
  spritePath,
  sheetPathOverride,
  alt,
  size,
  frames = 4,
  fpsDurationSec = 0.92,
  frameIndex,
  paused = false,
  className = '',
  style = {}
}: SpriteSheetAnimatorProps) {
  const sheetUrl = sheetPathOverride || getSpriteSheetForAsset(spritePath);

  if (!sheetUrl) {
    return (
      <img
        src={spritePath}
        alt={alt}
        className={className}
        style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', ...style }}
      />
    );
  }

  const isLockedFrame = typeof frameIndex === 'number';
  const clampedIdx = isLockedFrame ? Math.max(0, Math.min(frames - 1, frameIndex)) : 0;
  const xOffsetPx = -(clampedIdx * size);

  const animClass =
    !isLockedFrame && !paused
      ? frames === 6
        ? 'sprite-strip-play-6f'
        : 'sprite-strip-play-4f'
      : '';

  return (
    <div
      role="img"
      aria-label={alt}
      className={`sprite-strip-box ${animClass} ${className}`.trim()}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${sheetUrl})`,
        backgroundSize: `${frames * 100}% 100%`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: isLockedFrame ? `${xOffsetPx}px 0px` : '0% 0%',
        ['--strip-duration' as string]: `${fpsDurationSec}s`,
        flexShrink: 0,
        ...style
      }}
    />
  );
}

interface AnimatedPokemonSpriteProps {
  species: PokemonSpecies;
  isShiny?: boolean;
  isBack?: boolean;
  size: number;
  isShadowBoosted?: boolean;
  shadowStage?: 0 | 1 | 2 | 3;
  surgeActive?: boolean;
  combatPose?: 'idle' | 'lunge_enemy' | 'lunge_player' | 'recoil' | 'shielded' | 'snag_absorb';
  paused?: boolean;
  style?: React.CSSProperties;
}

/**
 * Renders multi-frame Gen-V animated battle sprites (front or back) with automatic
 * progressive fallback to official high-res static artwork and reduced-motion / pause support.
 */
export function AnimatedPokemonSprite({
  species,
  isShiny = false,
  isBack = false,
  size,
  isShadowBoosted = false,
  shadowStage = 0,
  surgeActive = false,
  combatPose = 'idle',
  paused = false,
  style = {}
}: AnimatedPokemonSpriteProps) {
  const effectiveShadowLevel = Math.max(shadowStage, isShadowBoosted ? 1 : 0, surgeActive ? 2 : 0);
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [fallbackStage, setFallbackStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setFallbackStage(0);
  }, [species.dexNr, isShiny, isBack]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const effectivePaused = paused || prefersReduced;

  let src = getAnimatedPokemonSpriteUrl(species, {
    isShiny,
    isBack,
    pauseMotion: effectivePaused
  });
  if (fallbackStage === 1) {
    src = isShiny ? species.shinyUrl : species.spriteUrl;
  } else if (fallbackStage === 2) {
    src = species.fallbackSpriteUrl;
  }

  const isPixelGif = src.endsWith('.gif');

  const poseClass =
    combatPose === 'lunge_enemy'
      ? 'animate-lunge-up-right'
      : combatPose === 'lunge_player'
      ? 'animate-lunge-down-left'
      : combatPose === 'recoil'
      ? 'animate-hit-recoil'
      : combatPose === 'snag_absorb'
      ? 'animate-snag-beam-absorb'
      : !effectivePaused && !isPixelGif
      ? 'animate-float'
      : '';

  return (
    <div
      style={{
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...style
      }}
    >
      {/* Ground Arena Shadow Oval */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '2px',
          width: `${Math.round(size * 0.68)}px`,
          height: `${Math.round(size * 0.18)}px`,
          borderRadius: '50%',
          background:
            effectiveShadowLevel >= 3
              ? 'radial-gradient(ellipse, rgba(225, 29, 72, 0.7) 0%, rgba(168, 85, 247, 0.52) 45%, rgba(15, 7, 28, 0) 78%)'
              : effectiveShadowLevel >= 1
              ? 'radial-gradient(ellipse, rgba(168, 85, 247, 0.58) 0%, rgba(15, 7, 28, 0) 75%)'
              : 'radial-gradient(ellipse, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0) 75%)',
          pointerEvents: 'none'
        }}
      />

      {/* Multi-Tier Shadow-Surge Flame Aura Ring */}
      {effectiveShadowLevel >= 1 && (
        <div
          aria-hidden="true"
          className={!effectivePaused ? 'animate-shadow-aura' : ''}
          style={{
            position: 'absolute',
            inset: effectiveShadowLevel >= 2 ? '0px' : '6px',
            borderRadius: '50%',
            border: effectiveShadowLevel >= 3 ? '1.5px solid rgba(251, 113, 133, 0.65)' : undefined,
            background:
              effectiveShadowLevel >= 3 || surgeActive
                ? 'radial-gradient(circle, rgba(225, 29, 72, 0.42) 0%, rgba(168, 85, 247, 0.38) 52%, transparent 76%)'
                : effectiveShadowLevel === 2
                ? 'radial-gradient(circle, rgba(168, 85, 247, 0.44) 0%, rgba(225, 29, 72, 0.22) 55%, transparent 75%)'
                : 'radial-gradient(circle, rgba(168, 85, 247, 0.34) 0%, rgba(225, 29, 72, 0.14) 55%, transparent 74%)',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Hexagonal Protect Shield Barrier Dome */}
      {combatPose === 'shielded' && (
        <div
          aria-hidden="true"
          className="animate-shield-dome"
          style={{
            position: 'absolute',
            inset: '-4px',
            borderRadius: '50%',
            border: '2.5px solid #38bdf8',
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.16) 20%, rgba(56, 189, 248, 0.42) 100%)',
            boxShadow: '0 0 20px rgba(56, 189, 248, 0.85)',
            pointerEvents: 'none',
            zIndex: 4
          }}
        />
      )}

      <img
        src={src}
        alt={species.name}
        onError={() => {
          setFallbackStage((s) => (s < 2 ? ((s + 1) as 0 | 1 | 2) : s));
        }}
        className={poseClass}
        style={{
          width: isPixelGif ? `${Math.round(size * 0.88)}px` : `${size}px`,
          height: isPixelGif ? `${Math.round(size * 0.88)}px` : `${size}px`,
          objectFit: 'contain',
          imageRendering: isPixelGif ? 'pixelated' : 'auto',
          filter:
            effectiveShadowLevel >= 1
              ? effectiveShadowLevel >= 3 || surgeActive
                ? 'drop-shadow(0 0 14px rgba(225, 29, 72, 0.95)) drop-shadow(0 0 18px rgba(168, 85, 247, 0.9))'
                : 'drop-shadow(0 0 12px rgba(168, 85, 247, 0.95)) drop-shadow(0 5px 10px rgba(0,0,0,0.75))'
              : 'drop-shadow(0 7px 14px rgba(0,0,0,0.75))',
          zIndex: 2
        }}
      />
    </div>
  );
}

interface BattleVfxOverlayProps {
  slashes: SlashEffectInstance[];
  popups: FloatingCombatPopup[];
  smokeActive?: boolean;
  shadowSurgeActive?: boolean;
}

/**
 * Compositor-only elemental slashes, charged shockwaves, Shadow Surge aura, smoke veil, and floating damage popups!
 */
export function BattleVfxOverlay({
  slashes,
  popups,
  smokeActive = false,
  shadowSurgeActive = false
}: BattleVfxOverlayProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 18
      }}
    >
      {/* Active In-Battle SHADOW SURGE Eruption Rim */}
      {shadowSurgeActive && (
        <div
          className="animate-shadow-aura"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '16px',
            boxShadow: 'inset 0 0 36px rgba(168, 85, 247, 0.58), inset 0 0 16px rgba(225, 29, 72, 0.65)',
            border: '2px solid rgba(216, 180, 254, 0.65)'
          }}
        />
      )}
      {/* Weezing Purple-Gray Blindness Veil over Enemy Corner */}
      {smokeActive && (
        <div
          className="animate-smoke-cloud"
          style={{
            position: 'absolute',
            top: '6px',
            right: '8px',
            width: '132px',
            height: '104px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(168, 85, 247, 0.48) 0%, rgba(71, 85, 105, 0.36) 55%, transparent 78%)'
          }}
        />
      )}

      {/* Elemental Slashes & Charged Shockwaves */}
      {slashes.map((sl) => {
        const color = TYPE_COLORS[sl.moveType] || '#fb7185';
        const isEnemyTarget = sl.target === 'enemy';
        return (
          <div
            key={sl.id}
            style={{
              position: 'absolute',
              top: isEnemyTarget ? '18px' : undefined,
              right: isEnemyTarget ? '20px' : undefined,
              bottom: !isEnemyTarget ? '16px' : undefined,
              left: !isEnemyTarget ? '18px' : undefined,
              width: '96px',
              height: '96px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {sl.isCharged ? (
              <div
                className="animate-charged-shockwave"
                style={{
                  width: '92px',
                  height: '92px',
                  borderRadius: '50%',
                  border: `4px solid ${color}`,
                  boxShadow: `0 0 26px ${color}, inset 0 0 18px #e11d48`
                }}
              />
            ) : (
              <div
                className="animate-elemental-slash"
                style={{
                  width: '84px',
                  height: '10px',
                  borderRadius: '999px',
                  background: `linear-gradient(90deg, transparent, #ffffff, ${color}, transparent)`,
                  boxShadow: `0 0 16px ${color}`
                }}
              />
            )}
          </div>
        );
      })}

      {/* Floating Damage & Callout Numbers */}
      {popups.map((p) => {
        const isEnemyTarget = p.target === 'enemy';
        return (
          <div
            key={p.id}
            className="animate-damage-float"
            style={{
              position: 'absolute',
              top: isEnemyTarget ? '14px' : undefined,
              right: isEnemyTarget ? '26px' : undefined,
              bottom: !isEnemyTarget ? '34px' : undefined,
              left: !isEnemyTarget ? '24px' : undefined,
              textAlign: 'center',
              fontFamily: 'var(--font-display)',
              fontWeight: 900,
              fontSize: p.isCharged ? '1.05rem' : '0.88rem',
              color: p.color,
              textShadow: '0 2px 8px rgba(0,0,0,0.95), 0 0 12px rgba(0,0,0,0.85)'
            }}
          >
            <div>{p.text}</div>
            {p.subtext && (
              <div style={{ fontSize: '0.62rem', color: '#fde047', letterSpacing: '0.04em' }}>
                {p.subtext}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
