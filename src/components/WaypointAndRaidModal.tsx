import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, Zap, Swords, Radio, Sparkles } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { CapturedPokemon, Waypoint } from '../types';
import { getPokemonByDex } from '../services/pokedexService';
import { sounds } from '../services/soundService';

interface WaypointModalProps {
  waypoint: Waypoint;
  inRange: boolean;
  distMeters: number;
  squad: CapturedPokemon[];
  snagEnergy: number;
  onHijackSuccess: (wpId: string, loot: Record<string, number>) => void;
  onGymRaidSnagSuccess: (wpId: string, dexNr: number, cp: number, leaderName: string) => void;
  onConsumeEnergy: (amount: number) => void;
  onOpenBlackMarket: () => void;
  onTeleportNear: (lat: number, lng: number) => void;
  onClose: () => void;
}

export default function WaypointAndRaidModal({
  waypoint,
  inRange,
  distMeters,
  squad,
  snagEnergy,
  onHijackSuccess,
  onGymRaidSnagSuccess,
  onConsumeEnergy,
  onOpenBlackMarket,
  onTeleportNear,
  onClose
}: WaypointModalProps) {
  const isGym = waypoint.type === 'gym_bastion' && Boolean(waypoint.gymDefender);
  const onCooldown = waypoint.cooldownUntil > Date.now();
  const cooldownSec = Math.max(0, Math.ceil((waypoint.cooldownUntil - Date.now()) / 1000));

  const [spinning, setSpinning] = useState(false);
  const [lootSummary, setLootSummary] = useState<string | null>(null);

  // Gym Raid State
  const [raidPhase, setRaidPhase] = useState<'briefing' | 'battle' | 'snagged'>('briefing');
  const [bossHp, setBossHp] = useState<number>(100);
  const [raidLog, setRaidLog] = useState<string>('Jessie, James & Meowth are standing by with suppressive cover!');

  useEffect(() => {
    if (raidPhase !== 'battle' || bossHp <= 0) return;
    const timer = setInterval(() => {
      const assistDmg = 8 + Math.floor(Math.random() * 6);
      setRaidLog(`🌹 Jessie's Wobbuffet reflected a counter-beam! (-${assistDmg}% Bastion Ward)`);
      setBossHp((prev) => {
        const next = Math.max(0, prev - assistDmg);
        if (next === 0 && waypoint.gymDefender) {
          handleBossDefeated();
        }
        return next;
      });
    }, 2200);
    return () => clearInterval(timer);
  }, [raidPhase, bossHp]);

  const handleBossDefeated = () => {
    if (!waypoint.gymDefender) return;
    sounds.playSnagSuccess(false);
    confetti({ particleCount: 55, spread: 70, colors: ['#e11d48', '#fbbf24', '#a855f7'] });
    setRaidPhase('snagged');
    onGymRaidSnagSuccess(
      waypoint.id,
      waypoint.gymDefender.dexNr,
      waypoint.gymDefender.cp,
      waypoint.gymDefender.leaderName
    );
  };

  const handleHijack = () => {
    if (onCooldown || spinning || lootSummary) return;
    setSpinning(true);
    sounds.playRocketRevealSting();

    setTimeout(() => {
      setSpinning(false);
      if (waypoint.type === 'safehouse') {
        const loot = { snag_energy: 25, rocket_ramen: 2, rocket_credits: 90 };
        onHijackSuccess(waypoint.id, loot);
        setLootSummary('+25⚡ Charge • +2🍜 Hot Ramen • +💴 90 Credits!');
      } else {
        const loot = { snag_energy: 20, snag_ball_mk1: 2, scrap_coil: 2, silph_chip: 1, rocket_credits: 65 };
        onHijackSuccess(waypoint.id, loot);
        setLootSummary('+20⚡ Charge • +2🔴 Snag-Balls • +2🔩 Coils • +1💾 Silph Chip!');
      }
    }, 550);
  };

  const leadSquadPower = squad.reduce((sum, m) => sum + m.cp, 0);

  return (
    <ModalDialog ariaLabelledBy="waypoint-modal-title" onClose={onClose} maxWidth="460px">
      <div className="glass-panel" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {waypoint.sprite ? (
              <img
                src={waypoint.sprite}
                alt={waypoint.name}
                style={{ width: '48px', height: '48px', objectFit: 'contain', filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.6))' }}
              />
            ) : (
              <span style={{ fontSize: '1.8rem' }}>{waypoint.icon}</span>
            )}
            <div>
              <h1 id="waypoint-modal-title" className="font-display" style={{ fontSize: '1rem', color: '#fda4af' }}>
                {waypoint.name}
              </h1>
              <div style={{ fontSize: '0.73rem', color: inRange ? '#34d399' : '#fbbf24' }}>
                {inRange ? `Within Gauntlet Range (${distMeters}m)` : `${distMeters}m away — Move closer or grapple in!`}
              </div>
            </div>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose} aria-label="Close Waypoint">
            <X size={18} />
          </button>
        </div>

        {!inRange && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onTeleportNear(waypoint.lat, waypoint.lng)}
            style={{ width: '100%', borderColor: '#fbbf24', color: '#fde047' }}
          >
            🪝 Rocket Grapple Line Directly to Site
          </button>
        )}

        {/* GYM BASTION RAID */}
        {isGym && waypoint.gymDefender ? (
          raidPhase === 'briefing' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div
                className="glass-card"
                style={{
                  padding: '14px',
                  backgroundImage: `linear-gradient(180deg, rgba(12,9,24,0.55), rgba(9,7,16,0.92)), url(${
                    getPokemonByDex(waypoint.gymDefender.dexNr).backgroundUrl
                  })`,
                  backgroundSize: 'cover'
                }}
              >
                <div style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 800 }}>
                  INDIGO BASTION HEIST • {waypoint.gymDefender.leaderName.toUpperCase()}
                </div>
                <img
                  src={waypoint.gymDefender.spriteUrl}
                  alt={waypoint.gymDefender.pokemonName}
                  className="animate-float"
                  style={{ width: '108px', height: '108px', objectFit: 'contain', margin: '8px auto' }}
                />
                <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  {waypoint.gymDefender.pokemonName}{' '}
                  <span style={{ color: '#fde047', fontSize: '0.85rem' }}>CP {waypoint.gymDefender.cp}</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#cbd5e1', marginTop: '4px' }}>
                  Combined Squad Power: <strong>{leadSquadPower} CP</strong> (+ Jessie &amp; James Air-Balloon Support!)
                </div>
              </div>

              <button
                type="button"
                className="btn-rocket"
                disabled={!inRange || onCooldown || snagEnergy < 15}
                onClick={() => {
                  onConsumeEnergy(15);
                  sounds.playRocketRevealSting();
                  setBossHp(100);
                  setRaidPhase('battle');
                }}
                style={{ width: '100%', padding: '13px' }}
              >
                <Swords size={17} />{' '}
                {onCooldown ? `Bastion Locked (${cooldownSec}s)` : 'BREACH GYM BASTION (15⚡)'}
              </button>
            </div>
          ) : raidPhase === 'battle' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fb7185' }}>
                BASTION SHIELD INTEGRITY: {bossHp}%
              </div>
              <div style={{ width: '100%', height: '12px', borderRadius: '999px', background: 'rgba(0,0,0,0.6)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${bossHp}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #e11d48, #a855f7)',
                    transition: 'width 0.15s ease'
                  }}
                />
              </div>
              <img
                src={waypoint.gymDefender.spriteUrl}
                alt={waypoint.gymDefender.pokemonName}
                style={{ width: '104px', height: '104px', objectFit: 'contain', margin: '0 auto' }}
              />
              <div style={{ fontSize: '0.76rem', color: '#fde047' }}>{raidLog}</div>
              <button
                type="button"
                className="btn-rocket"
                onClick={() => {
                  const hit = Math.max(12, Math.round(14 + leadSquadPower / 260));
                  sounds.playAttackHit(true, true);
                  setRaidLog(`💥 Coordinated Rocket Squad Barrage! (-${hit}% Bastion Integrity)`);
                  setBossHp((prev) => {
                    const next = Math.max(0, prev - hit);
                    if (next === 0) handleBossDefeated();
                    return next;
                  });
                }}
                style={{ width: '100%', padding: '14px' }}
              >
                <Zap size={18} /> UNLEASH SQUAD SHADOW BARRAGE! (TAP!)
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="font-display" style={{ fontSize: '1.05rem', color: '#34d399' }}>
                🔴 GYM BASTION HEIST COMPLETE!
              </div>
              <p style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>
                You overwhelmed {waypoint.gymDefender.leaderName} and snagged their apex{' '}
                <strong>{waypoint.gymDefender.pokemonName}</strong> straight into your Sub-Level B4 Vault!
              </p>
              <button type="button" className="btn-rocket" onClick={onClose}>
                <Sparkles size={16} /> Celebrate Heist
              </button>
            </div>
          )
        ) : waypoint.type === 'black_market' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'center' }}>
            <p style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
              Slip behind the Celadon velvet curtain to purchase contraband Snag-Balls, Shadow Shards, and Tonkotsu Ramen.
            </p>
            <button
              type="button"
              className="btn-rocket"
              onClick={() => {
                onClose();
                onOpenBlackMarket();
              }}
            >
              🕶️ Enter Black Market Fence
            </button>
          </div>
        ) : (
          /* POKESTOP HIJACK OR SAFE-HOUSE */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
            <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.45 }}>
              {waypoint.type === 'safehouse'
                ? 'Grab a steaming bowl of Safe-House Ramen and recharge your Snag-Gauntlet off the grid.'
                : 'Attach a Team Rocket signal siphon to turn this PokéStop crimson and drain its supplies!'}
            </p>

            {lootSummary && (
              <div
                className="glass-card"
                style={{ padding: '10px', border: '1px solid #34d399', color: '#6ee7b7', fontSize: '0.78rem', fontWeight: 800 }}
              >
                {lootSummary}
              </div>
            )}

            <button
              type="button"
              className="btn-rocket"
              disabled={!inRange || onCooldown || spinning || Boolean(lootSummary)}
              onClick={handleHijack}
              style={{ width: '100%', padding: '13px' }}
            >
              <Radio size={17} />
              {lootSummary
                ? '✔ Siphoned — grid recharging'
                : onCooldown
                ? `Recharging Grid (${cooldownSec}s)`
                : spinning
                ? 'Siphoning Supply Cache...'
                : waypoint.type === 'safehouse'
                ? 'Collect Safe-House Rations'
                : 'HIJACK POKÉSTOP'}
            </button>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
