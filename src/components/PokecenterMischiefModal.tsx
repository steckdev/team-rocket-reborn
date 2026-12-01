import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, Shield, Siren, Sparkles, Flame, RefreshCw } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { CapturedPokemon, Operative, PokemonSpecies, Waypoint } from '../types';
import { getPokemonByDex, getTypeEffectiveness } from '../services/pokedexService';
import { TIER_SPECIES_POOLS } from '../services/pokemonGrindEngine';
import { sounds } from '../services/soundService';
import { haptics } from '../services/hapticsService';

interface PokecenterMischiefModalProps {
  waypoint: Waypoint;
  inRange: boolean;
  distMeters: number;
  operative: Operative;
  squad: CapturedPokemon[];
  snagEnergy: number;
  snaggedDex: Record<number, number>;
  onTeleportNear: (lat: number, lng: number) => void;
  onConsumeEnergy: (amt: number) => void;
  onSubtlePrankSuccess: (wpId: string) => void;
  onRaidJackpotClaimed: (data: {
    wpId: string;
    chosenSpecies: PokemonSpecies;
    cp: number;
    credits: number;
    favor: number;
    heatGain: number;
    humanityLoss: number;
  }) => void;
  onClose: () => void;
}

type RaidStep = 'lobby' | 'nurse_stall' | 'jenny_pursuit' | 'tray_jackpot' | 'busted';

export default function PokecenterMischiefModal({
  waypoint,
  inRange,
  distMeters,
  operative,
  squad,
  snagEnergy,
  snaggedDex,
  onTeleportNear,
  onConsumeEnergy,
  onSubtlePrankSuccess,
  onRaidJackpotClaimed,
  onClose
}: PokecenterMischiefModalProps) {
  const onCooldown = waypoint.cooldownUntil > Date.now();
  const cooldownSec = Math.max(0, Math.ceil((waypoint.cooldownUntil - Date.now()) / 1000));

  const [step, setStep] = useState<RaidStep>('lobby');
  const [log, setLog] = useState<string>('Nurse Joy is guarding the Pokémon Center recovery bay!');

  // Stage 1: Nurse Joy's Chansey/Blissey Wall; Stage 2: Difficult Officer Jenny 3-Pokemon K-9 Unit!
  const joyBoss = getPokemonByDex(113); // Chansey
  const jennyTeam: Array<{ sp: PokemonSpecies; maxHp: number; cp: number }> = [
    { sp: getPokemonByDex(58), maxHp: 135, cp: 1120 },  // Growlithe
    { sp: getPokemonByDex(82), maxHp: 165, cp: 1840 },  // Magneton
    { sp: getPokemonByDex(59), maxHp: 215, cp: 2480 }   // Arcanine (Officer Jenny's K-9 Ace!)
  ];

  const [jennyIdx, setJennyIdx] = useState(0);
  const [enemyHp, setEnemyHp] = useState(160);
  const [enemyMaxHp, setEnemyMaxHp] = useState(160);
  const [jennyShields, setJennyShields] = useState(2);

  const squadMaxHps = squad.map((m) => {
    const sp = getPokemonByDex(m.dexNr);
    return Math.round(100 + m.cp / 17 + sp.stats.stamina * 0.44);
  });
  const [playerIdx, setPlayerIdx] = useState(0);
  const [playerHps, setPlayerHps] = useState<number[]>(squadMaxHps);
  const [playerEnergy, setPlayerEnergy] = useState(25);
  const [playerShields, setPlayerShields] = useState(2);
  const [shieldArmed, setShieldArmed] = useState(false);

  // 3 Mystery Healing-Tray PokéBalls (weighted toward Unsnagged Tier 2–4 Pokemon!)
  const [trayChoices] = useState<Array<{ sp: PokemonSpecies; cp: number; isNew: boolean }>>(() => {
    const pool = [...TIER_SPECIES_POOLS[2], ...TIER_SPECIES_POOLS[3], ...TIER_SPECIES_POOLS[4]];
    const unsnagged = pool.filter((d) => !snaggedDex[d]);
    const picks: Array<{ sp: PokemonSpecies; cp: number; isNew: boolean }> = [];
    const used = new Set<number>();

    for (let i = 0; i < 3; i++) {
      const source = i < 2 && unsnagged.length > i ? unsnagged : pool;
      let dex = source[Math.floor(Math.random() * source.length)] || 133;
      while (used.has(dex)) {
        dex = pool[Math.floor(Math.random() * pool.length)] || 58;
      }
      used.add(dex);
      const sp = getPokemonByDex(dex);
      picks.push({
        sp,
        cp: Math.round(sp.maxCp * (0.42 + Math.random() * 0.22)),
        isNew: !snaggedDex[dex]
      });
    }
    return picks;
  });

  const activePlayerMon = squad[playerIdx] || squad[0];
  const activePlayerSp = getPokemonByDex(activePlayerMon.dexNr);
  const quickMove = activePlayerSp.quickMoves[0];
  const chargedMove = activePlayerSp.chargedMoves[0];
  const currentEnemySp = step === 'nurse_stall' ? joyBoss : jennyTeam[jennyIdx].sp;

  // Autonomous Counter-Attack Loop during Nurse Stall & Officer Jenny Pursuit!
  useEffect(() => {
    if (step !== 'nurse_stall' && step !== 'jenny_pursuit') return;
    const iv = setInterval(() => {
      setShieldArmed((armed) => {
        if (armed) {
          setLog(`🛡️ Rocket Shield blocked ${currentEnemySp.name}'s counter-strike!`);
          sounds.playUiTap();
          return false;
        }
        const hit = step === 'nurse_stall' ? 11 : 19 + jennyIdx * 4;
        setPlayerHps((prev) => {
          const next = [...prev];
          next[playerIdx] = Math.max(0, next[playerIdx] - hit);
          if (next[playerIdx] === 0) {
            const alive = next.findIndex((hp, i) => i !== playerIdx && hp > 0);
            if (alive !== -1) {
              setPlayerIdx(alive);
              setLog(`💥 Squad member down! Next partner sent out against Officer Jenny!`);
            } else {
              setStep('busted');
            }
          }
          return next;
        });
        return false;
      });
    }, 1800);
    return () => clearInterval(iv);
  }, [step, jennyIdx, playerIdx, currentEnemySp]);

  const handleStartFullRaid = () => {
    if (snagEnergy < 18) return;
    onConsumeEnergy(18);
    sounds.playRocketRevealSting();
    setEnemyHp(155);
    setEnemyMaxHp(155);
    setStep('nurse_stall');
    setLog('🏥 Nurse Joy\'s Chansey threw up Soft-Boiled Barrier! Break through before sirens arrive!');
  };

  const dealDamage = (dmg: number, isCharged: boolean) => {
    setEnemyHp((prev) => {
      const next = Math.max(0, prev - dmg);
      if (next === 0) {
        if (step === 'nurse_stall') {
          // Sirens Wail -> Enter Difficult Officer Jenny Pursuit!
          setTimeout(() => {
            sounds.playRocketRevealSting();
            haptics.encounter();
            setStep('jenny_pursuit');
            setJennyIdx(0);
            setEnemyHp(jennyTeam[0].maxHp);
            setEnemyMaxHp(jennyTeam[0].maxHp);
            setLog('🚓 SIRENS OUTSIDE! Officer Jenny breached the lobby with her K-9 Taskforce!');
          }, 350);
        } else if (step === 'jenny_pursuit') {
          if (jennyIdx + 1 < jennyTeam.length) {
            const nextJ = jennyIdx + 1;
            setTimeout(() => {
              setJennyIdx(nextJ);
              setEnemyHp(jennyTeam[nextJ].maxHp);
              setEnemyMaxHp(jennyTeam[nextJ].maxHp);
              sounds.playPokemonCry(jennyTeam[nextJ].sp.cryFreq);
              setLog(`🚓 Officer Jenny deployed ${jennyTeam[nextJ].sp.name} (CP ${jennyTeam[nextJ].cp})!`);
            }, 350);
          } else {
            // Defeated Officer Jenny! Healing Tray Unlocked!
            setTimeout(() => {
              sounds.playSnagSuccess(false);
              confetti({ particleCount: 55, spread: 70, colors: ['#e11d48', '#38bdf8', '#fbbf24'] });
              setStep('tray_jackpot');
            }, 400);
          }
        }
      }
      return next;
    });
    if (isCharged) haptics.medium();
  };

  const handleFastStrike = () => {
    const eff = getTypeEffectiveness(quickMove.type, currentEnemySp.primaryType, currentEnemySp.secondaryType);
    const dmg = Math.max(
      7,
      Math.round((quickMove.power * 1.5 + activePlayerMon.cp / 85) * eff.multiplier * operative.attackMultiplier)
    );
    sounds.playAttackHit(false, eff.multiplier > 1.2);
    setPlayerEnergy((e) => Math.min(100, e + Math.round(quickMove.energy * 1.25)));
    setLog(`${activePlayerMon.nickname || activePlayerSp.name} used ${quickMove.name}! (-${dmg} HP)`);
    dealDamage(dmg, false);
  };

  const handleChargedStrike = () => {
    if (playerEnergy < chargedMove.energy) return;
    setPlayerEnergy((e) => Math.max(0, e - chargedMove.energy));
    if (step === 'jenny_pursuit' && jennyShields > 0) {
      setJennyShields((s) => s - 1);
      sounds.playUiTap();
      setLog(`🚓 Officer Jenny blocked ${chargedMove.name} with Police Riot Shield! (${jennyShields - 1} left)`);
      return;
    }
    const eff = getTypeEffectiveness(chargedMove.type, currentEnemySp.primaryType, currentEnemySp.secondaryType);
    const dmg = Math.max(
      34,
      Math.round((chargedMove.power * 1.1 + activePlayerMon.cp / 38) * eff.multiplier * operative.attackMultiplier)
    );
    sounds.playAttackHit(true, true);
    setLog(`💥 ${chargedMove.name} blasted ${currentEnemySp.name} for ${dmg} DMG!`);
    dealDamage(dmg, true);
  };

  return (
    <ModalDialog ariaLabelledBy="pokecenter-raid-title" allowBackdropDismiss={step === 'lobby'} onClose={() => step === 'lobby' && onClose()} maxWidth="510px">
      <div
        className="glass-panel"
        style={{
          overflow: 'hidden',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          backgroundImage: 'linear-gradient(180deg, rgba(9, 7, 18, 0.58) 0%, rgba(9, 7, 18, 0.94) 72%), url(/assets/pokecenter_raid_bg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {/* Header */}
        <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.45)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/sprites/landmarks/pokecenter.png" alt="Pokémon Center" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
            <div>
              <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#fb7185', letterSpacing: '0.08em' }}>
                TEAM ROCKET MISCHIEF OPERATION
              </div>
              <h1 id="pokecenter-raid-title" className="font-display" style={{ fontSize: '0.98rem' }}>
                {waypoint.name}
              </h1>
            </div>
          </div>
          {step === 'lobby' && (
            <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Close Pokémon Center">
              <X size={18} />
            </button>
          )}
        </div>

        <div style={{ padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!inRange && step === 'lobby' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onTeleportNear(waypoint.lat, waypoint.lng)}
              style={{ width: '100%', borderColor: '#fbbf24', color: '#fde047' }}
            >
              🪝 Sneak Across Rooftops to Entrance ({distMeters}m)
            </button>
          )}

          {/* STEP 1: LOBBY BRIEFING */}
          {step === 'lobby' && (
            <>
              <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '10px' }}>
                <div style={{ textAlign: 'center' }}>
                  <img src="/sprites/trainers/real_nurse_joy.png" alt="Nurse Joy" style={{ width: '78px', height: '78px', objectFit: 'contain' }} />
                  <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#fda4af' }}>STAGE 1: NURSE JOY</div>
                </div>
                <Siren size={22} color="#ef4444" />
                <div style={{ textAlign: 'center' }}>
                  <img src="/sprites/trainers/real_officer_jenny.png" alt="Officer Jenny" style={{ width: '78px', height: '78px', objectFit: 'contain' }} />
                  <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#60a5fa' }}>STAGE 2: OFFICER JENNY</div>
                </div>
              </div>

              <p style={{ fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                Trainers left rare Kanto &amp; Johto PokéBalls charging on the recovery machine! Raiding a Pokémon Center triggers an immediate{' '}
                <strong style={{ color: '#60a5fa' }}>Officer Jenny K-9 Pursuit</strong>—defeat her 3-Pokémon unit to swipe a rare PokéBall off the tray!
              </p>

              <button
                type="button"
                className="btn-rocket"
                disabled={!inRange || onCooldown || snagEnergy < 18}
                onClick={handleStartFullRaid}
                style={{ width: '100%', padding: '13px' }}
              >
                <Flame size={17} />
                {onCooldown ? `Police Lockdown (${cooldownSec}s)` : 'RAID POKÉCENTER HEALING TRAY! (18⚡)'}
              </button>

              <button
                type="button"
                className="btn-secondary"
                disabled={!inRange || onCooldown}
                onClick={() => {
                  sounds.playRocketRevealSting();
                  onSubtlePrankSuccess(waypoint.id);
                  onClose();
                }}
                style={{ width: '100%', fontSize: '0.78rem' }}
              >
                😜 Subtle Mischief: Plant Voltorb Decoy &amp; Swipe 2 Hyper Sprays (+💴 130)
              </button>
            </>
          )}

          {/* STEP 2 & 3: NURSE JOY STALL -> DIFFICULT OFFICER JENNY SHOWDOWN */}
          {(step === 'nurse_stall' || step === 'jenny_pursuit') && (
            <>
              <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src={step === 'nurse_stall' ? '/sprites/trainers/real_nurse_joy.png' : '/sprites/trainers/real_officer_jenny.png'}
                  alt={step === 'nurse_stall' ? 'Nurse Joy' : 'Officer Jenny'}
                  style={{ width: '64px', height: '64px', objectFit: 'contain' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, color: step === 'nurse_stall' ? '#fda4af' : '#60a5fa' }}>
                    {step === 'nurse_stall'
                      ? '🏥 NURSE JOY: "Chansey, protect the patients\' PokéBalls!"'
                      : `🚓 OFFICER JENNY (${jennyIdx + 1}/3): "Freeze, Team Rocket! Arcanine, take \'em down!"`}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>
                      {currentEnemySp.name} {step === 'jenny_pursuit' && jennyShields > 0 ? '🛡️'.repeat(jennyShields) : ''}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#fde047' }}>
                      HP {enemyHp}/{enemyMaxHp}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(0,0,0,0.6)', borderRadius: '999px', overflow: 'hidden', marginTop: '4px' }}>
                    <div
                      style={{
                        width: `${(enemyHp / enemyMaxHp) * 100}%`,
                        height: '100%',
                        background: step === 'nurse_stall' ? '#fb7185' : '#3b82f6',
                        transition: 'width 0.16s ease'
                      }}
                    />
                  </div>
                </div>
                <img src={currentEnemySp.spriteUrl} alt={currentEnemySp.name} style={{ width: '62px', height: '62px', objectFit: 'contain' }} />
              </div>

              {/* Active Rocket Squad Member */}
              <div className="glass-card" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img src={activePlayerSp.spriteUrl} alt={activePlayerSp.name} style={{ width: '52px', height: '52px', objectFit: 'contain' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 800 }}>
                    <span>{activePlayerMon.nickname || activePlayerSp.name}</span>
                    <span style={{ color: '#7dd3fc' }}>
                      HP {playerHps[playerIdx]}/{squadMaxHps[playerIdx]}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '7px', background: 'rgba(0,0,0,0.6)', borderRadius: '999px', overflow: 'hidden', marginTop: '4px' }}>
                    <div style={{ width: `${(playerHps[playerIdx] / squadMaxHps[playerIdx]) * 100}%`, height: '100%', background: '#38bdf8' }} />
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.75rem', color: '#fde047', textAlign: 'center', padding: '6px', background: 'rgba(0,0,0,0.45)', borderRadius: '8px' }}>
                {log}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button type="button" className="btn-rocket" onClick={handleFastStrike} style={{ flexDirection: 'column', gap: '2px' }}>
                  <span>⚡ {quickMove.name}</span>
                  <span style={{ fontSize: '0.64rem' }}>Fast Strike</span>
                </button>
                <button
                  type="button"
                  className="btn-rocket"
                  disabled={playerEnergy < chargedMove.energy}
                  onClick={handleChargedStrike}
                  style={{
                    flexDirection: 'column',
                    gap: '2px',
                    background: playerEnergy >= chargedMove.energy ? 'linear-gradient(135deg, #9333ea, #e11d48)' : 'rgba(30,24,52,0.85)'
                  }}
                >
                  <span>💥 {chargedMove.name}</span>
                  <span style={{ fontSize: '0.64rem' }}>
                    {playerEnergy >= chargedMove.energy ? 'UNLEASH!' : `${playerEnergy}/${chargedMove.energy}`}
                  </span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={playerShields <= 0 || shieldArmed}
                  onClick={() => {
                    setPlayerShields((s) => s - 1);
                    setShieldArmed(true);
                  }}
                  style={{ flex: 1, fontSize: '0.73rem' }}
                >
                  <Shield size={14} /> {shieldArmed ? 'Shield Armed!' : `Protect Shield (${playerShields})`}
                </button>
                {squad.length > 1 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      const next = squad.findIndex((_, i) => i !== playerIdx && playerHps[i] > 0);
                      if (next !== -1) setPlayerIdx(next);
                    }}
                    style={{ fontSize: '0.73rem' }}
                  >
                    <RefreshCw size={14} /> Swap
                  </button>
                )}
              </div>
            </>
          )}

          {/* STEP 4: CHOOSE 1 OF 3 MYSTERY HEALING-TRAY POKÉBALLS! */}
          {step === 'tray_jackpot' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#fde047' }}>
                🚨 OFFICER JENNY OUTMANEUVERED! SWIPE 1 POKÉBALL BEFORE BACKUP ARRIVES!
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {trayChoices.map((choice) => (
                  <button
                    key={choice.sp.dexNr}
                    type="button"
                    onClick={() => {
                      const credits = Math.round(420 * (operative.id === 'classic_grunt_r' ? 1.25 : 1.0));
                      onRaidJackpotClaimed({
                        wpId: waypoint.id,
                        chosenSpecies: choice.sp,
                        cp: choice.cp,
                        credits,
                        favor: 165,
                        heatGain: 35,
                        humanityLoss: 20
                      });
                      onClose();
                    }}
                    className="glass-card"
                    style={{
                      padding: '10px 6px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                      color: '#f8fafc',
                      border: choice.isNew ? '2px solid #34d399' : '1px solid rgba(251,113,133,0.45)'
                    }}
                  >
                    {choice.isNew && (
                      <span style={{ fontSize: '0.6rem', fontWeight: 900, color: '#6ee7b7', background: 'rgba(6,95,70,0.8)', padding: '1px 6px', borderRadius: '999px' }}>
                        ✨ NEW DEX!
                      </span>
                    )}
                    <img src={choice.sp.spriteUrl} alt={choice.sp.name} style={{ width: '62px', height: '62px', objectFit: 'contain' }} />
                    <div style={{ fontWeight: 800, fontSize: '0.78rem' }}>{choice.sp.name}</div>
                    <div style={{ fontSize: '0.68rem', color: '#fde047' }}>CP {choice.cp}</div>
                    <span style={{ fontSize: '0.66rem', color: '#fb7185', fontWeight: 800 }}>Swipe Ball!</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BUSTED */}
          {step === 'busted' && (
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <img src="/sprites/trainers/real_officer_jenny.png" alt="Officer Jenny" style={{ width: '92px', height: '92px', margin: '0 auto', objectFit: 'contain' }} />
              <div className="font-display" style={{ fontSize: '0.98rem', color: '#60a5fa' }}>
                🚓 OFFICER JENNY FOIL — SMOKE ESCAPE!
              </div>
              <p style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                Officer Jenny&apos;s Arcanine cornered your squad! You barely slipped out the side vent empty-handed—power up your 3-Pokémon Squad in the Hideout before raiding a PokéCenter again!
              </p>
              <button type="button" className="btn-rocket" onClick={onClose}>
                <Sparkles size={15} /> Retreat to Safe-House
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
