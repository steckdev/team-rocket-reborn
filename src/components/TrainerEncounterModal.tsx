import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Shield,
  Zap,
  Heart,
  Sparkles,
  AlertTriangle,
  Flame,
  Swords,
  Coins,
  HandHeart,
  RefreshCw
} from 'lucide-react';
import ModalDialog from './ModalDialog';
import {
  ActiveTrainerPokemon,
  CapturedPokemon,
  ConscienceChoiceType,
  Disguise,
  ExecutiveId,
  Operative,
  TrainerEncounterSpawn
} from '../types';
import { getPokemonByDex, getTypeEffectiveness, TYPE_COLORS } from '../services/pokedexService';
import { ROCKET_ITEMS } from '../data/itemsData';
import { EXECUTIVES } from '../data/sagaData';
import { sounds } from '../services/soundService';
import { haptics } from '../services/hapticsService';

interface TrainerEncounterModalProps {
  spawn: TrainerEncounterSpawn;
  operative: Operative;
  disguise: Disguise;
  activeExecutiveId: ExecutiveId;
  squad: CapturedPokemon[];
  inventory: Record<string, number>;
  mottoLine1: string;
  mottoLine2: string;
  onConsumeItem: (itemId: string, qty?: number) => void;
  onCompleteEncounter: (result: {
    spawnId: string;
    outcome: ConscienceChoiceType | 'lost' | 'walked_away';
    snaggedPokemon?: ActiveTrainerPokemon;
    creditsEarned: number;
    favorDelta: number;
    humanityDelta: number;
    usedDisguiseSurprise: boolean;
    recitedMotto: boolean;
    bonusStrayJoined?: boolean;
  }) => void;
  onClose: () => void;
}

type EncounterPhase =
  | 'approach'     // Innocent Trainer greeting while you're in disguise!
  | 'reveal_drama' // Theatrical Motto Pose or Silent Shadow Ambush!
  | 'battle'       // Fast/Charged Move & Shield Trainer Battle!
  | 'dilemma'      // Emotional Post-Battle Heartstring Choice!
  | 'snagging'     // Cybernetic Snag-Ball Override Wobble Sequence!
  | 'resolution';  // Outcome summary & World Darkness / Conscience shift!

export default function TrainerEncounterModal({
  spawn,
  operative,
  disguise,
  activeExecutiveId,
  squad,
  inventory,
  mottoLine1,
  mottoLine2,
  onConsumeItem,
  onCompleteEncounter,
  onClose
}: TrainerEncounterModalProps) {
  const { archetype, party } = spawn;
  const executive = EXECUTIVES[activeExecutiveId] || EXECUTIVES.jessie_james;

  // Check if current disguise fools this Trainer's class!
  const isDisguiseEffective =
    disguise.effectiveClasses.includes(archetype.category) ||
    (activeExecutiveId === 'petrel' && archetype.tier <= 4);

  const totalSurpriseBonus = isDisguiseEffective
    ? disguise.surpriseBonus + operative.surpriseBonus + (activeExecutiveId === 'jessie_james' ? 0.15 : 0)
    : operative.surpriseBonus * 0.5;

  const [phase, setPhase] = useState<EncounterPhase>('approach');
  const [recitedMotto, setRecitedMotto] = useState<boolean>(false);
  const [revealMode, setRevealMode] = useState<'motto' | 'ambush'>('motto');

  // Battle State
  const [enemyIdx, setEnemyIdx] = useState<number>(0);
  const [enemyHp, setEnemyHp] = useState<number>(party[0].maxHp);
  const [enemyShields, setEnemyShields] = useState<number>(archetype.tier >= 4 ? 2 : archetype.tier >= 3 ? 1 : 0);
  const [enemyStunUntil, setEnemyStunUntil] = useState<number>(0);

  const [playerIdx, setPlayerIdx] = useState<number>(0);
  const playerSquadMaxHp = squad.map((p) => {
    const sp = getPokemonByDex(p.dexNr);
    return Math.round(95 + (p.cp / 18) + sp.stats.stamina * 0.42);
  });
  const [playerHps, setPlayerHps] = useState<number[]>(playerSquadMaxHp);
  const [playerEnergy, setPlayerEnergy] = useState<number>(isDisguiseEffective ? 35 : 15);
  const [playerShields, setPlayerShields] = useState<number>(2);
  const [shieldActiveNextHit, setShieldActiveNextHit] = useState<boolean>(false);
  const [ampActive, setAmpActive] = useState<boolean>(false);
  const [smokeSnagBonus, setSmokeSnagBonus] = useState<number>(0);
  const [combatLog, setCombatLog] = useState<string>('Tap ATTACK rapidly to build Charged Move energy!');
  const [enemyRecoil, setEnemyRecoil] = useState<boolean>(false);

  // Charged Move Overcharge Target Ring Minigame
  const [isOvercharging, setIsOvercharging] = useState<boolean>(false);
  const [overchargeScale, setOverchargeScale] = useState<number>(1.75);

  // Snagging State
  const [selectedBallId, setSelectedBallId] = useState<string>(
    (inventory.snag_ball_mk1 || 0) > 0
      ? 'snag_ball_mk1'
      : (inventory.snag_ball_ultra || 0) > 0
      ? 'snag_ball_ultra'
      : 'snag_ball_phantom'
  );
  const [wobbleStep, setWobbleStep] = useState<number>(0);
  const [resolutionData, setResolutionData] = useState<{
    headline: string;
    storyText: string;
    outcome: ConscienceChoiceType | 'lost' | 'walked_away';
    credits: number;
    favor: number;
    humanity: number;
    snaggedTarget?: ActiveTrainerPokemon;
    strayJoined?: boolean;
  } | null>(null);

  const activeEnemy = party[enemyIdx] || party[0];
  const targetAcePokemon = party[party.length - 1]; // Their signature Pokémon at stake in the Moral Dilemma!
  const activePlayerMon = squad[playerIdx] || squad[0];
  const activePlayerSpecies = getPokemonByDex(activePlayerMon.dexNr);
  const quickMove =
    activePlayerSpecies.quickMoves.find((m) => m.id === activePlayerMon.quickMoveId) ||
    activePlayerSpecies.quickMoves[0];
  const chargedMove =
    activePlayerSpecies.chargedMoves.find((m) => m.id === activePlayerMon.chargedMoveId) ||
    activePlayerSpecies.chargedMoves[0];

  // Enemy autonomous attack loop during Battle Phase
  useEffect(() => {
    if (phase !== 'battle') return;

    const timer = setInterval(() => {
      if (Date.now() < enemyStunUntil) {
        setCombatLog(`💨 ${activeEnemy.species.name} is blinded by Weezing Smoke!`);
        return;
      }

      const enemyMove = activeEnemy.species.quickMoves[0];
      const eff = getTypeEffectiveness(
        enemyMove?.type || 'Normal',
        activePlayerSpecies.primaryType,
        activePlayerSpecies.secondaryType
      );

      setShieldActiveNextHit((isShielding) => {
        if (isShielding) {
          setCombatLog(`🛡️ Rocket Protect Shield blocked ${activeEnemy.species.name}'s ${enemyMove?.name || 'attack'}!`);
          sounds.playUiTap();
          return false;
        }

        const rawDmg = Math.max(
          6,
          Math.round((8 + archetype.tier * 4.5) * eff.multiplier * (isDisguiseEffective && enemyIdx === 0 ? 0.82 : 1.0))
        );

        setPlayerHps((prev) => {
          const updated = [...prev];
          updated[playerIdx] = Math.max(0, updated[playerIdx] - rawDmg);

          if (updated[playerIdx] === 0) {
            const nextAlive = updated.findIndex((hp, idx) => idx !== playerIdx && hp > 0);
            if (nextAlive !== -1) {
              setPlayerIdx(nextAlive);
              setCombatLog(`💥 ${activePlayerSpecies.name} fainted! Next squad member deployed!`);
            } else {
              // All player Pokemon fainted — Team Rocket blasts off!
              setPhase('resolution');
              setResolutionData({
                headline: '💥 WE\'RE BLASTING OFF AGAIN!!',
                storyText: `${archetype.name}'s ${activeEnemy.species.name} overwhelmed your squad! You retreat behind a emergency smoke pellet—power up your Hideout roster or equip a better Disguise!`,
                outcome: 'lost',
                credits: 0,
                favor: -5,
                humanity: 0
              });
            }
          }
          return updated;
        });

        return false;
      });
    }, 1950);

    return () => clearInterval(timer);
  }, [phase, enemyIdx, playerIdx, enemyStunUntil, activeEnemy, activePlayerSpecies, archetype, isDisguiseEffective]);

  // Trigger Reveal
  const handleTriggerReveal = (mode: 'motto' | 'ambush') => {
    if ((inventory.snag_energy || 0) < 5) {
      setCombatLog('Not enough Snag Gauntlet Charge (5⚡)! Hijack a PokéStop!');
      return;
    }
    onConsumeItem('snag_energy', 5);
    setRevealMode(mode);
    setRecitedMotto(mode === 'motto');
    sounds.playRocketRevealSting();
    haptics.encounter();

    if (mode === 'motto') {
      setPlayerEnergy((e) => Math.min(100, e + 30));
    } else {
      // Silent ambush deals 18% pre-emptive strike to lead Pokemon!
      setEnemyHp((hp) => Math.max(10, Math.round(hp * 0.82)));
    }
    setPhase('reveal_drama');
  };

  const handleEnterBattle = () => {
    sounds.playPokemonCry(activeEnemy.species.cryFreq);
    setPhase('battle');
  };

  // Player Fast Attack
  const handleFastAttack = () => {
    if (phase !== 'battle') return;
    const eff = getTypeEffectiveness(quickMove.type, activeEnemy.species.primaryType, activeEnemy.species.secondaryType);
    const shadowMult = activePlayerMon.isShadowBoosted
      ? activeExecutiveId === 'archer'
        ? 1.3
        : 1.2
      : 1.0;
    const trustMult = 1 + activePlayerMon.trustLevel * 0.03;
    const ampMult = ampActive ? 1.35 : 1.0;
    const homesickPenalty = activePlayerMon.emotionalState === 'homesick' ? 0.9 : 1.0;

    const dmg = Math.max(
      5,
      Math.round(
        (quickMove.power * 1.45 + activePlayerMon.cp / 95) *
          eff.multiplier *
          operative.attackMultiplier *
          shadowMult *
          trustMult *
          ampMult *
          homesickPenalty
      )
    );

    sounds.playAttackHit(false, eff.multiplier > 1.2);
    haptics.light();
    setEnemyRecoil(true);
    setTimeout(() => setEnemyRecoil(false), 220);

    const energyGain = Math.round(quickMove.energy * (operative.id === 'rook_scrap' ? 1.35 : 1.15));
    setPlayerEnergy((prev) => Math.min(100, prev + energyGain));
    setCombatLog(
      `${activePlayerMon.nickname || activePlayerSpecies.name} used ${quickMove.name}! (-${dmg} HP)${
        eff.label ? ` • ${eff.label}` : ''
      }`
    );

    applyDamageToEnemy(dmg);
  };

  // Player Charged Move -> Opens Interactive Overcharge Ring!
  const handleChargedAttack = () => {
    if (phase !== 'battle' || playerEnergy < chargedMove.energy || isOvercharging) return;
    setPlayerEnergy((prev) => Math.max(0, prev - chargedMove.energy));
    sounds.playUiTap();
    setOverchargeScale(1.75);
    setIsOvercharging(true);
  };

  useEffect(() => {
    if (!isOvercharging) return;
    const iv = setInterval(() => {
      setOverchargeScale((prev) => {
        const next = +(prev - 0.055).toFixed(3);
        if (next <= 0.48) {
          clearInterval(iv);
          resolveOverchargeStrike(0.48);
          return 1.75;
        }
        return next;
      });
    }, 45);
    return () => clearInterval(iv);
  }, [isOvercharging]);

  const resolveOverchargeStrike = (lockedScale: number) => {
    setIsOvercharging(false);

    if (enemyShields > 0) {
      setEnemyShields((s) => s - 1);
      sounds.playUiTap();
      setCombatLog(`⚠️ ${archetype.name} panicked and burned their Protect Shield against ${chargedMove.name}!`);
      return;
    }

    const distFromBullseye = Math.abs(lockedScale - 1.0);
    const timingTier =
      distFromBullseye <= 0.16
        ? { label: '🔥 EXCELLENT SHADOW OVERCHARGE!', mult: 1.45 }
        : distFromBullseye <= 0.34
        ? { label: '⚡ GREAT OVERCHARGE!', mult: 1.25 }
        : { label: '💥 NICE STRIKE!', mult: 1.1 };

    const eff = getTypeEffectiveness(chargedMove.type, activeEnemy.species.primaryType, activeEnemy.species.secondaryType);
    const shadowMult = activePlayerMon.isShadowBoosted ? 1.25 : 1.0;
    const bossMandate = activeExecutiveId === 'giovanni' ? 1.15 : 1.0;
    const ampMult = ampActive ? 1.35 : 1.0;

    const dmg = Math.max(
      28,
      Math.round(
        (chargedMove.power * 0.92 + activePlayerMon.cp / 42) *
          timingTier.mult *
          eff.multiplier *
          operative.attackMultiplier *
          shadowMult *
          bossMandate *
          ampMult
      )
    );

    sounds.playAttackHit(true, eff.multiplier > 1.2 || timingTier.mult > 1.3);
    haptics.medium();
    setEnemyRecoil(true);
    setTimeout(() => setEnemyRecoil(false), 320);

    setCombatLog(
      `${timingTier.label} ${chargedMove.name} dealt ${dmg} DMG!${eff.label ? ` ${eff.label}` : ''}`
    );
    applyDamageToEnemy(dmg);
  };

  const applyDamageToEnemy = (dmg: number) => {
    setEnemyHp((prev) => {
      const next = Math.max(0, prev - dmg);
      if (next === 0) {
        if (enemyIdx + 1 < party.length) {
          const nextIdx = enemyIdx + 1;
          setTimeout(() => {
            setEnemyIdx(nextIdx);
            setEnemyHp(party[nextIdx].maxHp);
            sounds.playPokemonCry(party[nextIdx].species.cryFreq);
            setCombatLog(`${archetype.name} desperately sent out ${party[nextIdx].species.name}!`);
          }, 420);
        } else {
          // Trainer Defeated! Enter the Emotional Moral Dilemma Phase!
          setTimeout(() => {
            setPhase('dilemma');
          }, 500);
        }
      }
      return next;
    });
  };

  // Use Battle Gadget
  const handleUseGadget = (itemId: string) => {
    if ((inventory[itemId] || 0) <= 0) return;
    onConsumeItem(itemId, 1);
    sounds.playUiTap();

    if (itemId === 'smoke_bomb') {
      setEnemyStunUntil(Date.now() + 4500);
      setSmokeSnagBonus(0.15);
      setCombatLog('💨 Smoke Bomb deployed! Enemy blinded for 4.5s & +15% Snag lock!');
    } else if (itemId === 'shadow_amp') {
      setAmpActive(true);
      setCombatLog('💉 Overdrive Amp active! +35% Attack Power for this battle!');
    } else if (itemId === 'hyper_potion') {
      setPlayerHps((prev) => {
        const next = [...prev];
        next[playerIdx] = Math.min(
          playerSquadMaxHp[playerIdx],
          next[playerIdx] + Math.round(playerSquadMaxHp[playerIdx] * 0.65)
        );
        return next;
      });
      setCombatLog('🧪 Hyper Spray restored 65% HP!');
    }
  };

  // Compute Snag Override Chance
  const ballItem = ROCKET_ITEMS[selectedBallId] || ROCKET_ITEMS.snag_ball_mk1;
  const tierResistance = 1 - (archetype.tier - 1) * 0.11;
  const arianaBonus = activeExecutiveId === 'ariana' ? 0.22 : 0;
  const snagProbability = Math.min(
    0.98,
    Math.max(
      0.28,
      0.52 * tierResistance +
        (ballItem.snagBonus || 0) +
        operative.snagRateBonus +
        totalSurpriseBonus * 0.35 +
        smokeSnagBonus +
        arianaBonus
    )
  );

  // Moral Choice Handlers
  const handleLaunchSnag = () => {
    if ((inventory[selectedBallId] || 0) <= 0) return;
    onConsumeItem(selectedBallId, 1);
    setPhase('snagging');
    setWobbleStep(0);

    setTimeout(() => {
      sounds.playSnagLockClick(1);
      setWobbleStep(1);
    }, 600);
    setTimeout(() => {
      sounds.playSnagLockClick(2);
      setWobbleStep(2);
    }, 1250);
    setTimeout(() => {
      sounds.playSnagLockClick(3);
      setWobbleStep(3);
    }, 1900);

    setTimeout(() => {
      const success = Math.random() <= snagProbability;
      if (success) {
        const isHeartbreaking = archetype.moralWeight === 'heartbreaking';
        sounds.playSnagSuccess(isHeartbreaking);
        if (!isHeartbreaking) {
          confetti({ particleCount: 45, spread: 65, colors: ['#e11d48', '#a855f7', '#fbbf24'] });
        }
        const favorGain = Math.round(
          archetype.favorOnSnag * (activeExecutiveId === 'giovanni' ? 1.25 : 1.0)
        );
        const creditsGain = Math.round(archetype.baseCreditsReward * 0.65);

        setResolutionData({
          headline: isHeartbreaking
            ? `🌑 SNAG COMPLETE — ${targetAcePokemon.nickname || targetAcePokemon.species.name} Taken`
            : `🔴 SNAG OVERRIDE SUCCESSFUL!`,
          storyText: archetype.snagConsequenceText,
          outcome: 'snag',
          credits: creditsGain,
          favor: favorGain,
          humanity: archetype.humanityDeltaOnSnag,
          snaggedTarget: targetAcePokemon
        });
        setPhase('resolution');
      } else {
        // Broke out — if player still has Snag-Balls, return to dilemma to try again or spare!
        setCombatLog(`⚡ ${targetAcePokemon.species.name} resisted the override beam! Try a stronger Snag-Ball or Spare them!`);
        setPhase('dilemma');
      }
    }, 2450);
  };

  const handleExtortAndSpare = () => {
    sounds.playUiTap();
    const panacheMult = activeExecutiveId === 'jessie_james' ? 1.25 : 1.0;
    const meowthPayday = operative.id === 'viper_cassidy' ? 1.2 : 1.0;
    const credits = Math.round(archetype.baseCreditsReward * 1.45 * panacheMult * meowthPayday);
    const favor = Math.round(archetype.favorOnSnag * 0.48);

    setResolutionData({
      headline: '💴 PROTECTION TOLL COLLECTED — PARTNER SPARED',
      storyText: archetype.extortReactionText,
      outcome: 'extort',
      credits,
      favor,
      humanity: archetype.isOnlyPokemon ? 4 : 1
    });
    setPhase('resolution');
  };

  const handleSecretMercy = () => {
    sounds.playMercyChime();
    const strayRoll = Math.random() < (operative.id === 'rook_scrap' ? 0.35 : 0.22);
    setResolutionData({
      headline: '🩵 SECRET ROCKET MERCY — "TELL NO ONE."',
      storyText:
        archetype.mercyReactionText +
        (strayRoll
          ? ' ✨ Wait—an alley-born Pokémon watching from the shadows was so moved by your honor that it voluntarily followed you back to the Hideout!'
          : ''),
      outcome: 'mercy',
      credits: Math.round(archetype.baseCreditsReward * 0.35),
      favor: Math.round(archetype.favorOnSnag * 0.25),
      humanity: archetype.humanityDeltaOnMercy,
      strayJoined: strayRoll
    });
    setPhase('resolution');
  };

  const finishAndClose = () => {
    if (!resolutionData) {
      onClose();
      return;
    }
    onCompleteEncounter({
      spawnId: spawn.id,
      outcome: resolutionData.outcome,
      snaggedPokemon: resolutionData.snaggedTarget,
      creditsEarned: resolutionData.credits,
      favorDelta: resolutionData.favor,
      humanityDelta: resolutionData.humanity,
      usedDisguiseSurprise: isDisguiseEffective,
      recitedMotto,
      bonusStrayJoined: resolutionData.strayJoined
    });
  };

  const specificGreeting =
    archetype.disguiseSpecificGreetings?.[disguise.id] || archetype.innocentGreeting;

  return (
    <ModalDialog
      ariaLabelledBy="encounter-modal-title"
      allowBackdropDismiss={phase === 'approach'}
      onClose={() => {
        if (phase === 'approach') onClose();
      }}
      maxWidth="490px"
    >
      <div
        className="glass-panel"
        style={{
          overflow: 'hidden',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          background: 'radial-gradient(circle at 50% 12%, #261028 0%, #090710 78%)'
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(0,0,0,0.35)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: `${spawn.auraColor}25`,
                  color: spawn.auraColor,
                  border: `1px solid ${spawn.auraColor}`
                }}
              >
                {'★'.repeat(spawn.tier)} TIER {spawn.tier}
              </span>
              {archetype.isOnlyPokemon && (
                <span
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'rgba(251, 191, 36, 0.18)',
                    color: '#fde047',
                    border: '1px solid rgba(251, 191, 36, 0.45)'
                  }}
                >
                  ⚠️ ONLY POKÉMON
                </span>
              )}
            </div>
            <h1 id="encounter-modal-title" className="font-display" style={{ fontSize: '0.96rem', marginTop: '4px', color: '#f8fafc' }}>
              {archetype.name}
            </h1>
          </div>

          {phase === 'approach' && (
            <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Leave Trainer alone">
              <X size={18} />
            </button>
          )}
        </div>

        {/* Body Content */}
        <div style={{ padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* ===============================================================
              PHASE 1: INNOCENT APPROACH IN DISGUISE
              =============================================================== */}
          {phase === 'approach' && (
            <>
              {/* Side-by-Side Wearable Disguise vs Unsuspecting Trainer */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  padding: '14px',
                  borderRadius: '16px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '8px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <img
                      src={disguise.sprite}
                      alt={disguise.name}
                      style={{ width: '82px', height: '82px', objectFit: 'contain' }}
                    />
                    <div style={{ fontSize: '0.64rem', color: '#6ee7b7', fontWeight: 800 }}>YOU (IN DISGUISE)</div>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 800 }}>•••</div>
                  <div style={{ textAlign: 'center' }}>
                    <img
                      src={archetype.sprite}
                      alt={archetype.name}
                      style={{ width: '86px', height: '86px', objectFit: 'contain' }}
                    />
                    <div style={{ fontSize: '0.64rem', color: '#fde047', fontWeight: 800 }}>{archetype.trainerClass.toUpperCase()}</div>
                  </div>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#f1f5f9', fontStyle: 'italic', textAlign: 'center', lineHeight: 1.45 }}>
                  {specificGreeting}
                </p>
              </div>

              {/* Preview of Trainer's Partner */}
              <div
                className="glass-card"
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img
                    src={targetAcePokemon.species.spriteUrl}
                    onError={(e) => {
                      e.currentTarget.src = targetAcePokemon.species.fallbackSpriteUrl;
                    }}
                    alt={targetAcePokemon.species.name}
                    style={{ width: '52px', height: '52px', objectFit: 'contain' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                      {targetAcePokemon.nickname
                        ? `"${targetAcePokemon.nickname}" (${targetAcePokemon.species.name})`
                        : targetAcePokemon.species.name}{' '}
                      <span style={{ color: '#fbbf24', fontSize: '0.78rem' }}>CP {targetAcePokemon.cp}</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                      {targetAcePokemon.species.primaryType}
                      {targetAcePokemon.species.secondaryType ? ` / ${targetAcePokemon.species.secondaryType}` : ''} •{' '}
                      {targetAcePokemon.bondYearsText}
                    </div>
                  </div>
                </div>
              </div>

              {/* Current Disguise Effectiveness Banner */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: isDisguiseEffective ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.12)',
                  border: isDisguiseEffective ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(245, 158, 11, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <div style={{ fontSize: '0.78rem' }}>
                  <span style={{ marginRight: '6px' }}>{disguise.icon}</span>
                  <strong>{disguise.name}:</strong>{' '}
                  {isDisguiseEffective ? (
                    <span style={{ color: '#34d399', fontWeight: 700 }}>
                      COMPLETE FOOL! (+{Math.round(totalSurpriseBonus * 100)}% Surprise & Snag Lock!)
                    </span>
                  ) : (
                    <span style={{ color: '#fbbf24' }}>They look slightly skeptical—check Wardrobe for a better costume!</span>
                  )}
                </div>
              </div>

              {/* Action Choices */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-rocket"
                  onClick={() => handleTriggerReveal('motto')}
                  style={{ width: '100%', padding: '13px' }}
                >
                  🎭 RIP OFF DISGUISE & RECITE MOTTO! (5⚡ • +30 Energy)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleTriggerReveal('ambush')}
                  style={{ width: '100%', borderColor: 'rgba(168, 85, 247, 0.5)', color: '#e9d5ff' }}
                >
                  ⚡ Silent Shadow Ambush (5⚡ • -18% Enemy Lead HP)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onCompleteEncounter({
                      spawnId: spawn.id,
                      outcome: 'walked_away',
                      creditsEarned: 0,
                      favorDelta: 0,
                      humanityDelta: archetype.isOnlyPokemon ? 2 : 0,
                      usedDisguiseSurprise: false,
                      recitedMotto: false
                    });
                  }}
                  style={{ width: '100%', opacity: 0.82, fontSize: '0.78rem' }}
                >
                  🚶 Tip Your Disguise Hat & Walk Away Peacefully
                </button>
              </div>
            </>
          )}

          {/* ===============================================================
              PHASE 2: COMEDIC / DRAMATIC TEAM ROCKET REVEAL!
              =============================================================== */}
          {phase === 'reveal_drama' && (
            <div className="animate-smoke-reveal" style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '16px',
                  borderRadius: '18px',
                  background: 'linear-gradient(145deg, rgba(225, 29, 72, 0.28), rgba(88, 28, 135, 0.35))',
                  border: '2px solid #fb7185',
                  boxShadow: '0 0 30px rgba(225, 29, 72, 0.35)'
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#fda4af', letterSpacing: '0.12em' }}>
                  {revealMode === 'motto' ? '💨 SMOKE BOMB & SPOTLIGHT REVEAL!' : '🌑 COLD CRIMSON AMBUSH!'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', margin: '8px 0' }}>
                  <img
                    src={disguise.sprite}
                    alt="Tossed Disguise"
                    style={{ width: '58px', height: '58px', objectFit: 'contain', opacity: 0.42, transform: 'rotate(-16deg)' }}
                  />
                  <span style={{ fontSize: '1.1rem' }}>💨➔</span>
                  <img
                    src={operative.sprite}
                    alt={operative.name}
                    className="animate-float"
                    style={{ width: '108px', height: '108px', objectFit: 'contain' }}
                  />
                </div>
                {revealMode === 'motto' ? (
                  <>
                    <div className="font-cinzel" style={{ fontSize: '0.95rem', fontWeight: 800, color: '#ffffff' }}>
                      “{mottoLine1}”
                    </div>
                    <div className="font-cinzel" style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fda4af', marginTop: '4px' }}>
                      “{mottoLine2}”
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#e9d5ff', marginTop: '8px', fontStyle: 'italic' }}>
                      {disguise.comedicRevealLine}
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: '0.88rem', color: '#f8fafc', fontWeight: 700 }}>
                    You shed the {disguise.name} in dead silence—your partner strikes before {archetype.name} can reach their belt!
                  </div>
                )}
              </div>

              <div className="glass-card" style={{ padding: '12px', textAlign: 'left', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <img src={archetype.sprite} alt={archetype.name} style={{ width: '54px', height: '54px', objectFit: 'contain' }} />
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#fbbf24', fontWeight: 800 }}>
                    {isDisguiseEffective ? '😱 TOTALLY FOOLED & RATTLED!' : '⚡ TRAINER STARTLED!'}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#f1f5f9', fontStyle: 'italic' }}>
                    {isDisguiseEffective ? disguise.trainerFooledReaction : archetype.shockedRevealReaction}
                  </p>
                </div>
              </div>

              <button type="button" className="btn-rocket" onClick={handleEnterBattle} style={{ width: '100%', padding: '14px' }}>
                <Swords size={18} /> ENGAGE TRAINER BATTLE!
              </button>
            </div>
          )}

          {/* ===============================================================
              PHASE 3: REAL-TIME POKÉMON GO-STYLE ROCKET BATTLE ARENA
              =============================================================== */}
          {phase === 'battle' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Arena Stage with Elemental Clean Background */}
              <div
                style={{
                  position: 'relative',
                  borderRadius: '18px',
                  overflow: 'hidden',
                  padding: '14px',
                  border: '1.5px solid rgba(251, 113, 133, 0.45)',
                  backgroundImage: `linear-gradient(180deg, rgba(9, 7, 16, 0.55) 0%, rgba(9, 7, 16, 0.88) 100%), url(${activeEnemy.species.backgroundUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                {/* Enemy Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                        {activeEnemy.nickname || activeEnemy.species.name}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#fde047', fontWeight: 700 }}>CP {activeEnemy.cp}</span>
                      {enemyShields > 0 && (
                        <span style={{ fontSize: '0.68rem', color: '#38bdf8' }}>{'🛡️'.repeat(enemyShields)}</span>
                      )}
                    </div>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '190px',
                        height: '9px',
                        background: 'rgba(0,0,0,0.65)',
                        borderRadius: '999px',
                        overflow: 'hidden',
                        marginTop: '5px',
                        border: '1px solid rgba(255,255,255,0.18)'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(0, (enemyHp / activeEnemy.maxHp) * 100)}%`,
                          height: '100%',
                          background: enemyHp / activeEnemy.maxHp > 0.35 ? '#22c55e' : '#ef4444',
                          transition: 'width 0.18s ease'
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#cbd5e1', marginTop: '3px' }}>
                       Pokémon {enemyIdx + 1}/{party.length} • HP {enemyHp}/{activeEnemy.maxHp}
                    </div>
                  </div>

                  <img
                    src={activeEnemy.isShiny ? activeEnemy.species.shinyUrl : activeEnemy.species.spriteUrl}
                    onError={(e) => {
                      e.currentTarget.src = activeEnemy.species.fallbackSpriteUrl;
                    }}
                    alt={activeEnemy.species.name}
                    className={enemyRecoil ? 'animate-hit-recoil' : 'animate-float'}
                    style={{
                      width: '92px',
                      height: '92px',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.75))'
                    }}
                  />
                </div>

                {/* Player Row */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '10px',
                    borderTop: '1px dashed rgba(255,255,255,0.15)'
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <img
                      src={activePlayerMon.isShiny ? activePlayerSpecies.shinyUrl : activePlayerSpecies.spriteUrl}
                      onError={(e) => {
                        e.currentTarget.src = activePlayerSpecies.fallbackSpriteUrl;
                      }}
                      alt={activePlayerSpecies.name}
                      style={{
                        width: '78px',
                        height: '78px',
                        objectFit: 'contain',
                        filter: activePlayerMon.isShadowBoosted
                          ? 'drop-shadow(0 0 14px rgba(168, 85, 247, 0.95))'
                          : 'drop-shadow(0 6px 12px rgba(0,0,0,0.7))'
                      }}
                    />
                  </div>

                  <div style={{ flex: 1, marginLeft: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#fda4af' }}>
                        {activePlayerMon.nickname || activePlayerSpecies.name}{' '}
                        {activePlayerMon.isShadowBoosted && '🌑'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>CP {activePlayerMon.cp}</span>
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: '9px',
                        background: 'rgba(0,0,0,0.65)',
                        borderRadius: '999px',
                        overflow: 'hidden',
                        marginTop: '4px',
                        border: '1px solid rgba(255,255,255,0.18)'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(0, (playerHps[playerIdx] / playerSquadMaxHp[playerIdx]) * 100)}%`,
                          height: '100%',
                          background: '#38bdf8',
                          transition: 'width 0.18s ease'
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: '3px' }}>
                      HP {playerHps[playerIdx]}/{playerSquadMaxHp[playerIdx]} • {executive.passivePerkName}
                    </div>
                  </div>
                </div>

                {/* Interactive Charged Move Overcharge Target Ring Overlay */}
                {isOvercharging && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(8, 6, 15, 0.82)',
                      backdropFilter: 'blur(4px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      zIndex: 25
                    }}
                  >
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.08em' }}>
                      TAP WHEN CRIMSON RING HITS THE GOLD TARGET!
                    </div>
                    <button
                      type="button"
                      onClick={() => resolveOverchargeStrike(overchargeScale)}
                      aria-label="Lock Charged Move Overcharge"
                      style={{
                        position: 'relative',
                        width: '124px',
                        height: '124px',
                        borderRadius: '50%',
                        background: 'rgba(225, 29, 72, 0.14)',
                        border: '3px dashed #fbbf24',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#fff',
                        fontWeight: 900,
                        fontSize: '0.75rem'
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          width: '118px',
                          height: '118px',
                          borderRadius: '50%',
                          border: `4px solid ${Math.abs(overchargeScale - 1.0) <= 0.16 ? '#34d399' : '#e11d48'}`,
                          transform: `scale(${overchargeScale})`,
                          pointerEvents: 'none',
                          boxShadow: '0 0 18px rgba(225, 29, 72, 0.8)'
                        }}
                      />
                      STRIKE!
                    </button>
                  </div>
                )}
              </div>

              {/* Combat Feed */}
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: '10px',
                  background: 'rgba(0,0,0,0.45)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.76rem',
                  color: '#fde047',
                  textAlign: 'center',
                  minHeight: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {combatLog}
              </div>

              {/* Fast & Charged Attack Controls */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-rocket"
                  onClick={handleFastAttack}
                  style={{
                    padding: '14px 10px',
                    flexDirection: 'column',
                    gap: '2px',
                    borderColor: TYPE_COLORS[quickMove.type] || '#fb7185'
                  }}
                >
                  <span style={{ fontSize: '0.86rem' }}>⚡ {quickMove.name}</span>
                  <span style={{ fontSize: '0.66rem', opacity: 0.9 }}>{quickMove.type} Fast Strike (TAP!)</span>
                </button>

                <button
                  type="button"
                  className="btn-rocket"
                  disabled={playerEnergy < chargedMove.energy}
                  onClick={handleChargedAttack}
                  style={{
                    padding: '14px 10px',
                    flexDirection: 'column',
                    gap: '2px',
                    background:
                      playerEnergy >= chargedMove.energy
                        ? 'linear-gradient(135deg, #9333ea, #e11d48)'
                        : 'rgba(30, 24, 52, 0.85)',
                    borderColor: playerEnergy >= chargedMove.energy ? '#f0abfc' : 'rgba(255,255,255,0.15)'
                  }}
                >
                  <span style={{ fontSize: '0.85rem' }}>💥 {chargedMove.name}</span>
                  <span style={{ fontSize: '0.66rem' }}>
                    {playerEnergy >= chargedMove.energy
                      ? 'READY! UNLEASH!'
                      : `Charge ${playerEnergy}/${chargedMove.energy}`}
                  </span>
                </button>
              </div>

              {/* Shields, Squad Swap & Sabotage Gadgets */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={playerShields <= 0 || shieldActiveNextHit}
                  onClick={() => {
                    setPlayerShields((s) => s - 1);
                    setShieldActiveNextHit(true);
                    sounds.playUiTap();
                  }}
                  style={{ flex: 1, fontSize: '0.73rem', padding: '8px 10px' }}
                >
                  <Shield size={14} /> {shieldActiveNextHit ? 'Shield Armed!' : `Shield (${playerShields})`}
                </button>

                {squad.length > 1 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      const next = squad.findIndex((_, idx) => idx !== playerIdx && playerHps[idx] > 0);
                      if (next !== -1) {
                        setPlayerIdx(next);
                        sounds.playUiTap();
                      }
                    }}
                    style={{ fontSize: '0.73rem', padding: '8px 10px' }}
                  >
                    <RefreshCw size={14} /> Swap ({squad.filter((_, i) => playerHps[i] > 0).length})
                  </button>
                )}

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={(inventory.smoke_bomb || 0) <= 0}
                  onClick={() => handleUseGadget('smoke_bomb')}
                  style={{ fontSize: '0.73rem', padding: '8px 10px' }}
                >
                  💨 Smoke ({inventory.smoke_bomb || 0})
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={(inventory.hyper_potion || 0) <= 0}
                  onClick={() => handleUseGadget('hyper_potion')}
                  style={{ fontSize: '0.73rem', padding: '8px 10px' }}
                >
                  🧪 Heal ({inventory.hyper_potion || 0})
                </button>
              </div>
            </div>
          )}

          {/* ===============================================================
              PHASE 4: THE EMOTIONAL MORAL DILEMMA — "WILL YOU SNAG THEIR POKÉMON?"
              =============================================================== */}
          {phase === 'dilemma' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '16px',
                  background:
                    archetype.moralWeight === 'heartbreaking'
                      ? 'linear-gradient(145deg, rgba(127, 29, 29, 0.42), rgba(15, 23, 42, 0.9))'
                      : archetype.moralWeight === 'arrogant_jerk'
                      ? 'linear-gradient(145deg, rgba(88, 28, 135, 0.38), rgba(15, 23, 42, 0.9))'
                      : 'rgba(20, 16, 36, 0.9)',
                  border:
                    archetype.moralWeight === 'heartbreaking'
                      ? '1.5px solid rgba(251, 191, 36, 0.6)'
                      : '1.5px solid rgba(251, 113, 133, 0.45)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.06em' }}>
                    {archetype.isOnlyPokemon
                      ? '💔 DECISION POINT: WILL YOU TAKE THEIR ONLY POKÉMON?'
                      : archetype.moralWeight === 'arrogant_jerk'
                      ? '🔥 LIBERATION OPPORTUNITY: ARROGANT TRAINER DEFEATED'
                      : '⚖️ ROCKET VERDICT: THE TRAINER IS AT YOUR MERCY'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <img
                    src={archetype.sprite}
                    alt={archetype.name}
                    style={{ width: '68px', height: '68px', objectFit: 'contain', flexShrink: 0 }}
                  />
                  <p style={{ fontSize: '0.82rem', color: '#f8fafc', fontStyle: 'italic', lineHeight: 1.45 }}>
                    {archetype.defeatPlea}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: '10px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: 'rgba(0,0,0,0.42)',
                    fontSize: '0.75rem',
                    color: '#cbd5e1',
                    lineHeight: 1.4
                  }}
                >
                  <AlertTriangle size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '5px', color: '#fbbf24' }} />
                  {archetype.heartstringDetail}
                </div>
              </div>

              {/* Target Pokemon Card & Snag-Ball Selector */}
              <div className="glass-card" style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img
                      src={targetAcePokemon.isShiny ? targetAcePokemon.species.shinyUrl : targetAcePokemon.species.spriteUrl}
                      onError={(e) => {
                        e.currentTarget.src = targetAcePokemon.species.fallbackSpriteUrl;
                      }}
                      alt={targetAcePokemon.species.name}
                      style={{ width: '56px', height: '56px', objectFit: 'contain' }}
                    />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                        {targetAcePokemon.nickname
                          ? `"${targetAcePokemon.nickname}" (${targetAcePokemon.species.name})`
                          : targetAcePokemon.species.name}{' '}
                        {targetAcePokemon.isShiny && '✨'}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
                        CP {targetAcePokemon.cp} • Snag Lock Chance:{' '}
                        <strong style={{ color: '#fb7185' }}>{Math.round(snagProbability * 100)}%</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Choose Snag-Ball Tier */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {(['snag_ball_mk1', 'snag_ball_ultra', 'snag_ball_phantom'] as const).map((bId) => {
                    const item = ROCKET_ITEMS[bId];
                    const count = inventory[bId] || 0;
                    const selected = selectedBallId === bId;
                    return (
                      <button
                        key={bId}
                        type="button"
                        disabled={count <= 0}
                        onClick={() => setSelectedBallId(bId)}
                        style={{
                          padding: '6px',
                          borderRadius: '10px',
                          border: selected ? '1.5px solid #fb7185' : '1px solid rgba(255,255,255,0.12)',
                          background: selected ? 'rgba(225, 29, 72, 0.22)' : 'rgba(0,0,0,0.35)',
                          color: '#f8fafc',
                          fontSize: '0.68rem',
                          cursor: count > 0 ? 'pointer' : 'not-allowed',
                          opacity: count > 0 ? 1 : 0.4
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          {item.sprite ? (
                            <img src={item.sprite} alt={item.name} style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
                          ) : (
                            item.icon
                          )}
                          <span>x{count}</span>
                        </div>
                        <div style={{ fontWeight: 700, marginTop: '2px' }}>
                          {bId === 'snag_ball_mk1' ? 'Mk-I' : bId === 'snag_ball_ultra' ? 'Mk-II +25%' : 'Phantom +55%'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* THE THREE MORAL CHOICES */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-rocket"
                  disabled={(inventory[selectedBallId] || 0) <= 0}
                  onClick={handleLaunchSnag}
                  style={{ width: '100%', padding: '12px 14px', justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Flame size={17} />
                    {archetype.isOnlyPokemon
                      ? `SNAG THEIR ONLY POKÉMON (${targetAcePokemon.species.name})`
                      : `OVERRIDE & SNAG ${targetAcePokemon.species.name.toUpperCase()}`}
                  </span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.92 }}>
                    +{archetype.favorOnSnag} Favor • {archetype.humanityDeltaOnSnag >= 0 ? `+${archetype.humanityDeltaOnSnag}` : archetype.humanityDeltaOnSnag} Heart
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleExtortAndSpare}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    justifyContent: 'space-between',
                    borderColor: 'rgba(251, 191, 36, 0.45)',
                    color: '#fef08a'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Coins size={16} /> Shake Down Rocket Toll & Leave Partner
                  </span>
                  <span style={{ fontSize: '0.68rem' }}>
                    +💴 {Math.round(archetype.baseCreditsReward * 1.45)}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleSecretMercy}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    justifyContent: 'space-between',
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    color: '#bae6fd'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HandHeart size={16} /> Secret Mercy: Toss Potion & Vanish
                  </span>
                  <span style={{ fontSize: '0.68rem' }}>
                    +{archetype.humanityDeltaOnMercy} Humanity
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ===============================================================
              PHASE 5: CYBERNETIC SNAG-BALL OVERRIDE ANIMATION
              =============================================================== */}
          {phase === 'snagging' && (
            <div style={{ padding: '28px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fb7185', letterSpacing: '0.1em' }}>
                OVERRIDING TRAINER ID FREQUENCY...
              </div>
              <img
                src={
                  wobbleStep === 0
                    ? '/sprites/items/snag_vortex.png'
                    : ROCKET_ITEMS[selectedBallId]?.sprite || '/sprites/items/snag_ball.png'
                }
                alt="Snag-Ball Override"
                key={wobbleStep}
                className="animate-snag-wobble"
                style={{ width: '132px', height: '132px', objectFit: 'contain' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    style={{
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: wobbleStep >= n ? '#e11d48' : 'rgba(255,255,255,0.15)',
                      boxShadow: wobbleStep >= n ? '0 0 12px #e11d48' : 'none'
                    }}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                {wobbleStep === 0
                  ? 'Severing original PokéBall registration...'
                  : `Locking crimson containment seal (${wobbleStep}/3)...`}
              </p>
            </div>
          )}

          {/* ===============================================================
              PHASE 6: RESOLUTION & CONSCIENCE LEDGER IMPACT
              =============================================================== */}
          {phase === 'resolution' && resolutionData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(251, 113, 133, 0.4)'
                }}
              >
                <h2 className="font-display" style={{ fontSize: '0.96rem', color: '#fda4af' }}>
                  {resolutionData.headline}
                </h2>
                <p style={{ fontSize: '0.83rem', color: '#e2e8f0', marginTop: '8px', lineHeight: 1.5 }}>
                  {resolutionData.storyText}
                </p>
              </div>

              {/* Rewards & Moral Shift Pills */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div className="glass-card" style={{ padding: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>CREDITS</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fbbf24', marginTop: '2px' }}>
                    +💴 {resolutionData.credits}
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>GIOVANNI FAVOR</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fb7185', marginTop: '2px' }}>
                    {resolutionData.favor >= 0 ? `+${resolutionData.favor}` : resolutionData.favor} 👑
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>HUMANITY</div>
                  <div
                    style={{
                      fontSize: '0.95rem',
                      fontWeight: 800,
                      color: resolutionData.humanity >= 0 ? '#38bdf8' : '#c084fc',
                      marginTop: '2px'
                    }}
                  >
                    {resolutionData.humanity >= 0 ? `+${resolutionData.humanity}` : resolutionData.humanity}{' '}
                    {resolutionData.humanity >= 0 ? '🩵' : '🌑'}
                  </div>
                </div>
              </div>

              <button type="button" className="btn-rocket" onClick={finishAndClose} autoFocus style={{ width: '100%', padding: '13px' }}>
                <Sparkles size={16} /> Return to Kanto Streets
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
