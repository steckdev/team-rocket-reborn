import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Shield,
  Sparkles,
  Flame,
  Swords,
  Coins,
  HandHeart,
  RefreshCw
} from 'lucide-react';
import ModalDialog from './ModalDialog';
import {
  AnimatedPokemonSprite,
  BattleVfxOverlay,
  FloatingCombatPopup,
  SlashEffectInstance,
  SpriteSheetAnimator
} from './AnimatedSprites';
import {
  ActiveTrainerPokemon,
  CapturedPokemon,
  ConscienceChoiceType,
  Disguise,
  ExecutiveId,
  Operative,
  TrainerEncounterSpawn
} from '../types';
import {
  getPokemonByDex,
  getSnagSequenceSheet,
  getTypeEffectiveness,
  TYPE_COLORS
} from '../services/pokedexService';
import { ROCKET_ITEMS } from '../data/itemsData';
import { EXECUTIVES } from '../data/sagaData';
import { getShadowMeta } from '../services/shadowSurgeEngine';
import { getHeartRole } from '../services/heartEngine';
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
  humanityScore?: number;
  motionPaused?: boolean;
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
    usedShadowSurge?: boolean;
    infuseShadowOnSnag?: boolean;
    mercyGift?: string | null;
  }) => void;
  onClose: () => void;
}

type EncounterPhase =
  | 'approach'     // Innocent Trainer greeting while you're in disguise!
  | 'reveal_drama' // Theatrical Motto Pose or Silent Shadow Ambush!
  | 'battle'       // Fast/Charged Move & Shield Trainer Battle!
  | 'dilemma'      // Emotional Post-Battle Heartstring Choice!
  | 'snagging'     // Snag-Ball lock sequence!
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
  humanityScore = 55,
  motionPaused = false,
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
    ? disguise.surpriseBonus + operative.surpriseBonus + (activeExecutiveId === 'jessie_james' ? 0.15 : 0) + (humanityScore > 30 && humanityScore < 70 ? 0.1 : 0)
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
  const heartRole = getHeartRole(humanityScore);
  const playerSquadMaxHp = squad.map((p) => {
    const sp = getPokemonByDex(p.dexNr);
    return Math.round((95 + p.cp / 18 + sp.stats.stamina * 0.42) * heartRole.squadHpMult);
  });
  const [playerHps, setPlayerHps] = useState<number[]>(playerSquadMaxHp);
  const [playerEnergy, setPlayerEnergy] = useState<number>(isDisguiseEffective ? 35 : 15);
  const [playerShields, setPlayerShields] = useState<number>(2);
  const [shieldActiveNextHit, setShieldActiveNextHit] = useState<boolean>(false);
  const [ampActive, setAmpActive] = useState<boolean>(false);
  const [smokeSnagBonus, setSmokeSnagBonus] = useState<number>(0);
  const leadShadowMeta = getShadowMeta(squad[0]);
  const [shadowSurgeGauge, setShadowSurgeGauge] = useState<number>(leadShadowMeta.startSurgeBonus);
  const [surgeActiveUntil, setSurgeActiveUntil] = useState<number>(0);
  const [triggeredSurgeInBattle, setTriggeredSurgeInBattle] = useState<boolean>(false);
  const [infuseShadowOnSnag, setInfuseShadowOnSnag] = useState<boolean>(false);
  const [combatLog, setCombatLog] = useState<string>('Tap Strike to charge Moves & Shadow Surge!');
  const [enemyPose, setEnemyPose] = useState<'idle' | 'lunge_player' | 'recoil'>('idle');
  const [playerPose, setPlayerPose] = useState<'idle' | 'lunge_enemy' | 'recoil' | 'shielded'>('idle');
  const [slashes, setSlashes] = useState<SlashEffectInstance[]>([]);
  const [popups, setPopups] = useState<FloatingCombatPopup[]>([]);
  const [snagFrameIdx, setSnagFrameIdx] = useState<number>(0);
  const [battleOver, setBattleOver] = useState<boolean>(false);
  const [choiceLocked, setChoiceLocked] = useState<boolean>(false);

  // Brief lock whenever the choice dialog opens so hurried battle taps can't pick an option.
  useEffect(() => {
    if (phase !== 'dilemma') return;
    setChoiceLocked(true);
    const t = setTimeout(() => setChoiceLocked(false), 1400);
    return () => clearTimeout(t);
  }, [phase]);

  const spawnCombatVfx = (opts: {
    target: 'enemy' | 'player';
    moveType: string;
    isCharged: boolean;
    text: string;
    subtext?: string;
    color: string;
  }) => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setSlashes((prev) => [...prev.slice(-3), { id, moveType: opts.moveType, target: opts.target, isCharged: opts.isCharged }]);
    setPopups((prev) => [
      ...prev.slice(-3),
      {
        id,
        text: opts.text,
        subtext: opts.subtext,
        color: opts.color,
        target: opts.target,
        isCharged: opts.isCharged
      }
    ]);
    setTimeout(() => {
      setSlashes((prev) => prev.filter((s) => s.id !== id));
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 680);
  };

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
    mercyGift?: string | null;
  } | null>(null);

  const activeEnemy = party[enemyIdx] || party[0];
  const targetAcePokemon = party[party.length - 1];
  const activePlayerMon = squad[playerIdx] || squad[0];
  const activePlayerShadow = getShadowMeta(activePlayerMon);
  const isSurgeActive = Date.now() < surgeActiveUntil;
  const activePlayerSpecies = getPokemonByDex(activePlayerMon.dexNr);
  const quickMove =
    activePlayerSpecies.quickMoves.find((m) => m.id === activePlayerMon.quickMoveId) ||
    activePlayerSpecies.quickMoves[0];
  const chargedMove =
    activePlayerSpecies.chargedMoves.find((m) => m.id === activePlayerMon.chargedMoveId) ||
    activePlayerSpecies.chargedMoves[0];

  // Enemy autonomous attack loop during Battle Phase
  useEffect(() => {
    if (phase !== 'battle' || battleOver) return;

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
          setEnemyPose('lunge_player');
          setPlayerPose('shielded');
          spawnCombatVfx({
            target: 'player',
            moveType: 'Water',
            isCharged: false,
            text: '🛡️ BLOCKED!',
            color: '#38bdf8'
          });
          setTimeout(() => {
            setEnemyPose('idle');
            setPlayerPose('idle');
          }, 340);
          return false;
        }

        const rawDmg = Math.max(
          6,
          Math.round((8 + archetype.tier * 4.5) * eff.multiplier * (isDisguiseEffective && enemyIdx === 0 ? 0.82 : 1.0))
        );

        setEnemyPose('lunge_player');
        setPlayerPose('recoil');
        spawnCombatVfx({
          target: 'player',
          moveType: enemyMove?.type || 'Normal',
          isCharged: false,
          text: `-${rawDmg}`,
          subtext: eff.label || undefined,
          color: '#fb7185'
        });
        setTimeout(() => {
          setEnemyPose('idle');
          setPlayerPose('idle');
        }, 300);

        setPlayerHps((prev) => {
          const updated = [...prev];
          updated[playerIdx] = Math.max(0, updated[playerIdx] - rawDmg);
          setShadowSurgeGauge((g) => Math.min(100, g + 12));

          if (updated[playerIdx] === 0) {
            const nextAlive = updated.findIndex((hp, idx) => idx !== playerIdx && hp > 0);
            if (nextAlive !== -1) {
              setPlayerIdx(nextAlive);
              setCombatLog(`💥 ${activePlayerSpecies.name} down! Next partner out!`);
            } else {
              setPhase('resolution');
              setResolutionData({
                headline: '💥 BLASTING OFF AGAIN!',
                storyText: `${archetype.name} overwhelmed your squad. Train up or swap disguises!`,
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
  }, [phase, battleOver, enemyIdx, playerIdx, enemyStunUntil, activeEnemy, activePlayerSpecies, archetype, isDisguiseEffective]);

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

  // Trigger Shadow Surge Eruption (6s of +40% Shadow DMG, 2x Energy, Shield Pierce & +15% Snag Lock!)
  const handleUnleashShadowSurge = (spendShard: boolean = false) => {
    if (spendShard) {
      if ((inventory.shadow_shards || 0) <= 0) return;
      onConsumeItem('shadow_shards', 1);
    } else if (shadowSurgeGauge < 100) {
      return;
    }
    setShadowSurgeGauge(0);
    setSurgeActiveUntil(Date.now() + 6500);
    setTriggeredSurgeInBattle(true);
    sounds.playRocketRevealSting();
    haptics.encounter();
    spawnCombatVfx({
      target: 'player',
      moveType: 'Ghost',
      isCharged: true,
      text: '🌑 SHADOW SURGE!',
      subtext: '+40% ATK • SHIELD PIERCE',
      color: '#e9d5ff'
    });
    setCombatLog('🌑 SHADOW SURGE ERUPTED! +40% ATK, 2x Energy & Shield Pierce!');
  };

  // Player Fast Attack
  const handleFastAttack = () => {
    if (phase !== 'battle' || battleOver) return;

    const eff = getTypeEffectiveness(quickMove.type, activeEnemy.species.primaryType, activeEnemy.species.secondaryType);
    const archerBonus = activePlayerShadow.stage > 0 && activeExecutiveId === 'archer' ? 1.12 : 1.0;
    const surgeMult = isSurgeActive ? 1.4 : 1.0;
    const shadowMult = activePlayerShadow.atkMult * archerBonus * surgeMult;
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
    setPlayerPose('lunge_enemy');
    setEnemyPose('recoil');
    spawnCombatVfx({
      target: 'enemy',
      moveType: quickMove.type,
      isCharged: false,
      text: `-${dmg}`,
      subtext: eff.label || undefined,
      color: isSurgeActive ? '#e9d5ff' : eff.multiplier > 1.2 ? '#fde047' : '#ffffff'
    });
    setTimeout(() => {
      setPlayerPose('idle');
      setEnemyPose('idle');
    }, 280);

    const energyGain = Math.round(
      quickMove.energy * (operative.id === 'rook_scrap' ? 1.35 : 1.15) * (isSurgeActive ? 1.85 : 1.0)
    );
    setPlayerEnergy((prev) => Math.min(100, prev + energyGain));
    if (!isSurgeActive) {
      setShadowSurgeGauge((prev) => Math.min(100, Math.round(prev + 18 * activePlayerShadow.surgeGainMult * heartRole.surgeGainMult)));
    }
    setCombatLog(
      `${activePlayerMon.nickname || activePlayerSpecies.name}: ${quickMove.name} (-${dmg})${
        eff.label ? ` • ${eff.label}` : ''
      }`
    );

    applyDamageToEnemy(dmg);
  };

  // Player Charged Move -> Opens Interactive Overcharge Ring!
  const handleChargedAttack = () => {
    if (phase !== 'battle' || battleOver || playerEnergy < chargedMove.energy || isOvercharging) return;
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

    const distFromBullseye = Math.abs(lockedScale - 1.0);
    const timingTier =
      distFromBullseye <= 0.16
        ? { label: '🔥 EXCELLENT!', mult: 1.45 }
        : distFromBullseye <= 0.34
        ? { label: '⚡ GREAT!', mult: 1.25 }
        : { label: '💥 NICE!', mult: 1.1 };

    const eff = getTypeEffectiveness(chargedMove.type, activeEnemy.species.primaryType, activeEnemy.species.secondaryType);
    const surgeMult = isSurgeActive ? 1.4 : 1.0;
    const shadowMult = activePlayerShadow.atkMult * surgeMult;
    const bossMandate = activeExecutiveId === 'giovanni' ? 1.15 : 1.0;
    const ampMult = ampActive ? 1.35 : 1.0;

    const fullDmg = Math.max(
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

    if (!isSurgeActive) {
      setShadowSurgeGauge((prev) => Math.min(100, Math.round(prev + 28 * activePlayerShadow.surgeGainMult * heartRole.surgeGainMult)));
    }

    const pierceRatio = Math.max(activePlayerShadow.shieldPierce, isSurgeActive ? 0.38 : 0);

    if (enemyShields > 0) {
      setEnemyShields((s) => s - 1);
      sounds.playUiTap();
      setPlayerPose('lunge_enemy');
      const pierceDmg = pierceRatio > 0 ? Math.max(9, Math.round(fullDmg * pierceRatio)) : 0;
      spawnCombatVfx({
        target: 'enemy',
        moveType: pierceDmg > 0 ? 'Ghost' : 'Water',
        isCharged: true,
        text: pierceDmg > 0 ? `🌑 -${pierceDmg} PIERCE!` : '🛡️ SHIELD BREAK!',
        color: pierceDmg > 0 ? '#e9d5ff' : '#38bdf8'
      });
      setTimeout(() => setPlayerPose('idle'), 300);
      setCombatLog(
        pierceDmg > 0
          ? `🌑 Shadow Surge pierced ${archetype.name}'s Shield for ${pierceDmg} DMG!`
          : `🛡️ Broke ${archetype.name}'s Protect Shield!`
      );
      if (pierceDmg > 0) applyDamageToEnemy(pierceDmg);
      return;
    }

    sounds.playAttackHit(true, eff.multiplier > 1.2 || timingTier.mult > 1.3);
    haptics.medium();
    setPlayerPose('lunge_enemy');
    setEnemyPose('recoil');
    spawnCombatVfx({
      target: 'enemy',
      moveType: chargedMove.type,
      isCharged: true,
      text: `-${fullDmg}!`,
      subtext: timingTier.label,
      color: isSurgeActive ? '#e9d5ff' : '#fbbf24'
    });
    setTimeout(() => {
      setPlayerPose('idle');
      setEnemyPose('idle');
    }, 340);

    setCombatLog(`${timingTier.label} ${chargedMove.name} (-${fullDmg})${eff.label ? ` • ${eff.label}` : ''}`);
    applyDamageToEnemy(fullDmg);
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
          // Trainer Defeated! Freeze the battle controls, show a victory beat, THEN open the choice
          // (so rapid battle taps can never land on a Snag / Toll / Spare button).
          setBattleOver(true);
          setCombatLog('🏁 Trainer defeated!');
          setTimeout(() => {
            setPhase('dilemma');
          }, 1700);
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

  // Compute Snag Chance (+15% when Shadow Surge was unleashed!)
  const ballItem = ROCKET_ITEMS[selectedBallId] || ROCKET_ITEMS.snag_ball_mk1;
  const tierResistance = 1 - (archetype.tier - 1) * 0.11;
  const arianaBonus = activeExecutiveId === 'ariana' ? 0.22 : 0;
  const surgeSnagBonus = triggeredSurgeInBattle ? 0.15 : 0;
  const snagProbability = Math.min(
    0.98,
    Math.max(
      0.28,
      0.52 * tierResistance +
        (ballItem.snagBonus || 0) +
        operative.snagRateBonus +
        totalSurpriseBonus * 0.35 +
        smokeSnagBonus +
        surgeSnagBonus +
        heartRole.snagBonus +
        arianaBonus
    )
  );

  // Moral Choice Handlers
  const handleLaunchSnag = () => {
    if ((inventory[selectedBallId] || 0) <= 0) return;
    onConsumeItem(selectedBallId, 1);
    setPhase('snagging');
    setWobbleStep(0);
    setSnagFrameIdx(0);

    setTimeout(() => {
      setSnagFrameIdx(1);
    }, 320);
    setTimeout(() => {
      sounds.playSnagLockClick(1);
      setWobbleStep(1);
      setSnagFrameIdx(2);
    }, 680);
    setTimeout(() => {
      setSnagFrameIdx(3);
    }, 1000);
    setTimeout(() => {
      sounds.playSnagLockClick(2);
      setWobbleStep(2);
      setSnagFrameIdx(4);
    }, 1350);
    setTimeout(() => {
      sounds.playSnagLockClick(3);
      setWobbleStep(3);
      setSnagFrameIdx(5);
    }, 1920);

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
        const creditsGain = Math.round(
          archetype.baseCreditsReward * 0.65 * (heartRole.id === 'enforcer' ? heartRole.creditMult : 1)
        );

        setResolutionData({
          headline: isHeartbreaking
            ? `🌑 SNAGGED — ${targetAcePokemon.nickname || targetAcePokemon.species.name}`
            : `🔴 SNAGGED ${targetAcePokemon.species.name.toUpperCase()}!`,
          storyText: archetype.snagConsequenceText,
          outcome: 'snag',
          credits: creditsGain,
          favor: favorGain,
          humanity: archetype.humanityDeltaOnSnag,
          snaggedTarget: targetAcePokemon
        });
        setPhase('resolution');
      } else {
        setCombatLog(`⚡ ${targetAcePokemon.species.name} broke free! Try a stronger Snag-Ball or Spare!`);
        setPhase('dilemma');
      }
    }, 2450);
  };

  const handleExtortAndSpare = () => {
    sounds.playUiTap();
    const panacheMult = activeExecutiveId === 'jessie_james' ? 1.25 : 1.0;
    const meowthPayday = operative.id === 'viper_cassidy' ? 1.2 : 1.0;
    const tollMult = heartRole.id === 'trickster' ? heartRole.creditMult : 1;
    const credits = Math.round(archetype.baseCreditsReward * 1.45 * panacheMult * meowthPayday * tollMult);
    const favor = Math.round(archetype.favorOnSnag * 0.48);

    setResolutionData({
      headline: '💴 TOLL COLLECTED — SPARED',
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
    const baseStray = (operative.id === 'rook_scrap' ? 0.35 : 0.22) + Math.max(0, heartRole.mercyStrayBonus);
    const strayRoll = heartRole.mercyStrayBonus < 0 ? false : Math.random() < baseStray;
    setResolutionData({
      headline: '🩵 SPARED IN THE SMOKE',
      storyText:
        archetype.mercyReactionText +
        (heartRole.mercyGift ? ' 🍜 They press a thank-you snack into your hand.' : '') +
        (strayRoll ? ' ✨ A stray Pokémon followed you home!' : ''),
      outcome: 'mercy',
      credits: Math.round(archetype.baseCreditsReward * 0.35),
      favor: Math.round(archetype.favorOnSnag * 0.25),
      humanity: archetype.humanityDeltaOnMercy,
      strayJoined: strayRoll,
      mercyGift: heartRole.mercyGift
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
      bonusStrayJoined: resolutionData.strayJoined,
      usedShadowSurge: triggeredSurgeInBattle,
      infuseShadowOnSnag,
      mercyGift: resolutionData.outcome === 'mercy' ? resolutionData.mercyGift : null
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
                  <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <SpriteSheetAnimator
                      spritePath={disguise.sprite}
                      alt={disguise.name}
                      size={84}
                      paused={motionPaused}
                    />
                    <div style={{ fontSize: '0.64rem', color: '#6ee7b7', fontWeight: 800 }}>YOU (IN DISGUISE)</div>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 800 }}>•••</div>
                  <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <SpriteSheetAnimator
                      spritePath={archetype.sprite}
                      alt={archetype.name}
                      size={86}
                      paused={motionPaused}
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
                  padding: '8px 12px',
                  borderRadius: '12px',
                  background: isDisguiseEffective ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.12)',
                  border: isDisguiseEffective ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(245, 158, 11, 0.35)',
                  fontSize: '0.75rem'
                }}
              >
                <span style={{ marginRight: '5px' }}>{disguise.icon}</span>
                <strong>{disguise.name}:</strong>{' '}
                {isDisguiseEffective ? (
                  <span style={{ color: '#34d399', fontWeight: 700 }}>
                    Fooled! (+{Math.round(totalSurpriseBonus * 100)}% Snag)
                  </span>
                ) : (
                  <span style={{ color: '#fbbf24' }}>Skeptical — try another Disguise</span>
                )}
              </div>

              {/* Action Choices */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-rocket"
                  onClick={() => handleTriggerReveal('motto')}
                  style={{ width: '100%', padding: '13px' }}
                >
                  🎭 Reveal &amp; Motto! (5⚡ • +30 Energy)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleTriggerReveal('ambush')}
                  style={{ width: '100%', borderColor: 'rgba(168, 85, 247, 0.5)', color: '#e9d5ff' }}
                >
                  ⚡ Silent Ambush (5⚡ • -18% Enemy HP)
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
                  style={{ width: '100%', opacity: 0.82, fontSize: '0.76rem' }}
                >
                  🚶 Walk Away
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
                    className="animate-disguise-fling"
                    style={{ width: '58px', height: '58px', objectFit: 'contain' }}
                  />
                  <span style={{ fontSize: '1.1rem' }}>💨➔</span>
                  <SpriteSheetAnimator
                    spritePath={operative.sprite}
                    alt={operative.name}
                    size={108}
                    paused={motionPaused}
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
                <BattleVfxOverlay
                  slashes={slashes}
                  popups={popups}
                  smokeActive={Date.now() < enemyStunUntil}
                  shadowSurgeActive={isSurgeActive}
                />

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

                  <AnimatedPokemonSprite
                    species={activeEnemy.species}
                    isShiny={activeEnemy.isShiny}
                    size={96}
                    combatPose={enemyPose}
                    paused={motionPaused}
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
                  <AnimatedPokemonSprite
                    species={activePlayerSpecies}
                    isShiny={activePlayerMon.isShiny}
                    isBack
                    size={86}
                    isShadowBoosted={activePlayerMon.isShadowBoosted}
                    shadowStage={activePlayerShadow.stage}
                    surgeActive={isSurgeActive}
                    combatPose={playerPose}
                    paused={motionPaused}
                  />

                  <div style={{ flex: 1, marginLeft: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#fda4af' }}>
                        {activePlayerMon.nickname || activePlayerSpecies.name}{' '}
                        {activePlayerShadow.badge && (
                          <span style={{ fontSize: '0.66rem', color: '#e9d5ff' }}>{activePlayerShadow.badge}</span>
                        )}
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

              {/* SHADOW SURGE GAUGE & ERUPTION TRIGGER */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 10px',
                  borderRadius: '12px',
                  background: isSurgeActive
                    ? 'linear-gradient(90deg, rgba(147, 51, 234, 0.38), rgba(225, 29, 72, 0.38))'
                    : 'rgba(18, 12, 32, 0.85)',
                  border: isSurgeActive
                    ? '1.5px solid #e9d5ff'
                    : shadowSurgeGauge >= 100
                    ? '1.5px solid #c084fc'
                    : '1px solid rgba(168, 85, 247, 0.35)'
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#e9d5ff', whiteSpace: 'nowrap' }}>
                  🌑 {isSurgeActive ? 'SURGING!' : `Surge ${shadowSurgeGauge}%`}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: '8px',
                    borderRadius: '999px',
                    background: 'rgba(0,0,0,0.6)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${isSurgeActive ? 100 : shadowSurgeGauge}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #9333ea, #e11d48, #fbbf24)',
                      transition: 'width 0.18s ease'
                    }}
                  />
                </div>
                {shadowSurgeGauge >= 100 && !isSurgeActive ? (
                  <button
                    type="button"
                    onClick={() => handleUnleashShadowSurge(false)}
                    className="btn-rocket"
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.68rem',
                      background: 'linear-gradient(135deg, #7e22ce, #e11d48)'
                    }}
                  >
                    🌑 SURGE!
                  </button>
                ) : !isSurgeActive && (inventory.shadow_shards || 0) > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleUnleashShadowSurge(true)}
                    className="btn-secondary"
                    style={{
                      padding: '4px 8px',
                      fontSize: '0.65rem',
                      borderColor: 'rgba(192, 132, 252, 0.55)',
                      color: '#e9d5ff'
                    }}
                  >
                    🔮 Ignite (1)
                  </button>
                ) : null}
              </div>

              {/* Combat Feed */}
              <div
                style={{
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: 'rgba(0,0,0,0.45)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.74rem',
                  color: '#fde047',
                  textAlign: 'center',
                  minHeight: '32px',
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
                  disabled={battleOver}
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
                  disabled={playerEnergy < chargedMove.energy || battleOver}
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
              PHASE 4: CONCISE MORAL DILEMMA — "SNAG, TOLL, OR SPARE?"
              =============================================================== */}
          {phase === 'dilemma' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{
                  padding: '12px',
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.05em' }}>
                    {archetype.isOnlyPokemon
                      ? '💔 TAKE THEIR ONLY POKÉMON?'
                      : archetype.moralWeight === 'arrogant_jerk'
                      ? '🔥 ARROGANT RIVAL DEFEATED'
                      : '⚖️ ROCKET CHOICE'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <img
                    src={archetype.sprite}
                    alt={archetype.name}
                    style={{ width: '62px', height: '62px', objectFit: 'contain', flexShrink: 0 }}
                  />
                  <p style={{ fontSize: '0.82rem', color: '#f8fafc', fontStyle: 'italic', lineHeight: 1.4 }}>
                    {archetype.defeatPlea}
                  </p>
                </div>
              </div>

              {/* Target Pokemon Card & Snag-Ball Selector */}
              <div className="glass-card" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <AnimatedPokemonSprite
                      species={targetAcePokemon.species}
                      isShiny={targetAcePokemon.isShiny}
                      size={54}
                      paused={motionPaused}
                    />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                        {targetAcePokemon.nickname
                          ? `"${targetAcePokemon.nickname}" (${targetAcePokemon.species.name})`
                          : targetAcePokemon.species.name}{' '}
                        {targetAcePokemon.isShiny && '✨'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        CP {targetAcePokemon.cp} • Lock:{' '}
                        <strong style={{ color: '#fb7185' }}>{Math.round(snagProbability * 100)}%</strong>
                        {triggeredSurgeInBattle && <span style={{ color: '#e9d5ff' }}> (🌑 +15%)</span>}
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
                        disabled={count <= 0 || choiceLocked}
                        onClick={() => setSelectedBallId(bId)}
                        style={{
                          padding: '6px',
                          borderRadius: '10px',
                          border: selected ? '1.5px solid #fb7185' : '1.5px solid rgba(255,255,255,0.12)',
                          background: selected ? 'rgba(225, 29, 72, 0.22)' : 'rgba(0,0,0,0.35)',
                          color: '#f8fafc',
                          fontSize: '0.68rem',
                          cursor: count > 0 ? 'pointer' : 'not-allowed',
                          opacity: count > 0 ? 1 : 0.4
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                          {item.sprite ? (
                            <img src={item.sprite} alt={item.name} style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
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

              {/* HEART ROLE STRIP — your style shapes the perks */}
              <div
                style={{
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: 'rgba(0,0,0,0.4)',
                  border: `1px solid ${heartRole.color}55`,
                  fontSize: '0.7rem',
                  color: heartRole.color,
                  fontWeight: 700,
                  textAlign: 'center'
                }}
              >
                {heartRole.badge} {heartRole.label}:{' '}
                <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{heartRole.perks.slice(0, 3).join(' • ')}</span>
              </div>
              {choiceLocked && (
                <div style={{ fontSize: '0.7rem', color: '#94a3b8', textAlign: 'center' }}>⏳ Take a breath… choose in a moment</div>
              )}

              {/* THE THREE MORAL CHOICES */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <button
                  type="button"
                  className="btn-rocket"
                  disabled={(inventory[selectedBallId] || 0) <= 0 || choiceLocked}
                  onClick={handleLaunchSnag}
                  style={{ width: '100%', padding: '12px 14px', justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Flame size={16} />
                    Snag {targetAcePokemon.nickname || targetAcePokemon.species.name}
                    {archetype.isOnlyPokemon ? ' (Only)' : ''}
                  </span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.92 }}>
                    +{archetype.favorOnSnag}👑 • {archetype.humanityDeltaOnSnag >= 0 ? `+${archetype.humanityDeltaOnSnag}` : archetype.humanityDeltaOnSnag}🩵
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={choiceLocked}
                  onClick={handleExtortAndSpare}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    justifyContent: 'space-between',
                    borderColor: 'rgba(251, 191, 36, 0.45)',
                    color: '#fef08a'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Coins size={15} /> Take Toll &amp; Leave Partner
                  </span>
                  <span style={{ fontSize: '0.68rem' }}>+💴 {Math.round(archetype.baseCreditsReward * 1.45)}</span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={choiceLocked}
                  onClick={handleSecretMercy}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    justifyContent: 'space-between',
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    color: '#bae6fd'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <HandHeart size={15} /> Spare &amp; Toss Potion
                  </span>
                  <span style={{ fontSize: '0.68rem' }}>+{archetype.humanityDeltaOnMercy}🩵</span>
                </button>
              </div>
            </div>
          )}

          {/* ===============================================================
              PHASE 5: 6-FRAME SNAG-BALL LOCK ANIMATION
              =============================================================== */}
          {phase === 'snagging' && (
            <div style={{ padding: '22px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#fb7185', letterSpacing: '0.1em' }}>
                🌑 SHADOW SNAG LOCKING...
              </div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '144px', width: '100%' }}>
                {snagFrameIdx <= 1 && (
                  <>
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        width: '120px',
                        height: '6px',
                        borderRadius: '999px',
                        background: 'linear-gradient(90deg, #e11d48, #a855f7, #ffffff)',
                        boxShadow: '0 0 18px #e11d48',
                        transform: 'rotate(-14deg)'
                      }}
                    />
                    <div style={{ position: 'absolute', right: '26px', top: '4px' }}>
                      <AnimatedPokemonSprite
                        species={targetAcePokemon.species}
                        isShiny={targetAcePokemon.isShiny}
                        size={74}
                        combatPose="snag_absorb"
                        paused={motionPaused}
                      />
                    </div>
                  </>
                )}
                <SpriteSheetAnimator
                  spritePath={ROCKET_ITEMS[selectedBallId]?.sprite || '/sprites/items/snag_ball.png'}
                  sheetPathOverride={getSnagSequenceSheet(selectedBallId)}
                  alt="Snag-Ball lock sequence"
                  size={132}
                  frames={6}
                  frameIndex={snagFrameIdx}
                  key={wobbleStep}
                  className={wobbleStep > 0 ? 'animate-snag-wobble' : ''}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    style={{
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: wobbleStep >= n ? '#e11d48' : 'rgba(255,255,255,0.15)',
                      boxShadow: wobbleStep >= n ? '0 0 12px #e11d48' : 'none',
                      transform: wobbleStep === n ? 'scale(1.25)' : 'scale(1)',
                      transition: 'transform 0.2s ease, background-color 0.2s ease'
                    }}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                {wobbleStep === 0 ? 'Pulling into Snag vortex...' : `Seal ${wobbleStep}/3`}
              </p>
            </div>
          )}

          {/* ===============================================================
              PHASE 6: VISUAL RESOLUTION CARD + INSTANT SHADOW INFUSION
              =============================================================== */}
          {phase === 'resolution' && resolutionData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '16px',
                  background: infuseShadowOnSnag
                    ? 'radial-gradient(circle at 50% 30%, rgba(126, 34, 206, 0.36), rgba(12, 8, 22, 0.92))'
                    : 'rgba(255,255,255,0.04)',
                  border: infuseShadowOnSnag ? '1.5px solid #c084fc' : '1px solid rgba(251, 113, 133, 0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {resolutionData.snaggedTarget && (
                  <>
                    <AnimatedPokemonSprite
                      species={resolutionData.snaggedTarget.species}
                      isShiny={resolutionData.snaggedTarget.isShiny}
                      size={94}
                      shadowStage={infuseShadowOnSnag ? 1 : 0}
                      surgeActive={infuseShadowOnSnag}
                      paused={motionPaused}
                    />
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          padding: '2px 9px',
                          borderRadius: '999px',
                          background: archetype.isOnlyPokemon
                            ? 'rgba(127, 29, 29, 0.7)'
                            : archetype.moralWeight === 'arrogant_jerk'
                            ? 'rgba(6, 95, 70, 0.7)'
                            : 'rgba(12, 74, 110, 0.7)',
                          color: archetype.isOnlyPokemon ? '#fde047' : '#7dd3fc'
                        }}
                      >
                        {archetype.isOnlyPokemon ? '💔 Homesick' : archetype.moralWeight === 'arrogant_jerk' ? '🔥 Eager' : '🤝 Recruited'}
                      </span>
                      {infuseShadowOnSnag && (
                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            padding: '2px 9px',
                            borderRadius: '999px',
                            background: 'rgba(88, 28, 135, 0.8)',
                            color: '#e9d5ff'
                          }}
                        >
                          🌑 Shadow I (+18% ATK)
                        </span>
                      )}
                    </div>
                  </>
                )}

                <h2 className="font-display" style={{ fontSize: '0.94rem', color: '#fda4af' }}>
                  {resolutionData.headline}
                </h2>
                {(() => {
                  const parts = resolutionData.storyText.split(/(?<=[.!?])\s+/);
                  const first = parts[0];
                  const rest = parts.slice(1).join(' ');
                  return (
                    <>
                      <p style={{ fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.4 }}>{first}</p>
                      {rest && (
                        <details style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          <summary style={{ cursor: 'pointer' }}>More</summary>
                          <p style={{ marginTop: '4px', lineHeight: 1.4 }}>{rest}</p>
                        </details>
                      )}
                    </>
                  );
                })()}

                {/* Instant Post-Snag Shadow Surge Infusion! */}
                {resolutionData.outcome === 'snag' && !infuseShadowOnSnag && (inventory.shadow_shards || 0) >= 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onConsumeItem('shadow_shards', 1);
                      setInfuseShadowOnSnag(true);
                      sounds.playRocketRevealSting();
                      haptics.medium();
                    }}
                    className="btn-secondary"
                    style={{
                      marginTop: '4px',
                      padding: '8px 14px',
                      fontSize: '0.74rem',
                      borderColor: '#c084fc',
                      color: '#f3e8ff',
                      background: 'rgba(88, 28, 135, 0.42)'
                    }}
                  >
                    🌑 Infuse Shadow I Now (1🔮 Shard • +45 CP)
                  </button>
                )}
              </div>

              {/* Rewards & Moral Shift Pills */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <div className="glass-card" style={{ padding: '9px' }}>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8' }}>CREDITS</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#fbbf24', marginTop: '2px' }}>
                    +💴 {resolutionData.credits}
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '9px' }}>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8' }}>FAVOR</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#fb7185', marginTop: '2px' }}>
                    {resolutionData.favor >= 0 ? `+${resolutionData.favor}` : resolutionData.favor} 👑
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '9px' }}>
                  <div style={{ fontSize: '0.64rem', color: '#94a3b8' }}>HEART</div>
                  <div
                    style={{
                      fontSize: '0.92rem',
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
                <Sparkles size={16} /> Back to Streets
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
