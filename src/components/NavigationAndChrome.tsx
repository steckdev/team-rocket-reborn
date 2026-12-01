import React from 'react';
import { Map, BookOpen, ClipboardList, Settings, Check, RotateCcw, Users } from 'lucide-react';
import { GameSettings, GameStats, MissionQuest, ToastNotification } from '../types';
import { ROCKET_ITEMS } from '../data/itemsData';
import { sounds } from '../services/soundService';

/* =========================================================================
   BOTTOM NAVIGATION DOCK
   ========================================================================= */
export function Navigation({
  currentTab,
  onSelectTab,
  rosterCount,
  claimableQuests
}: {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  rosterCount: number;
  claimableQuests: number;
}) {
  const tabs = [
    { id: 'map', label: 'Streets', icon: <Map size={19} />, badge: null },
    { id: 'hideout', label: 'Hideout', icon: <span style={{ fontSize: '18px' }}>🔴</span>, badge: rosterCount },
    { id: 'dex', label: 'Target Dex', icon: <BookOpen size={19} />, badge: null },
    { id: 'missions', label: 'Directives', icon: <ClipboardList size={19} />, badge: claimableQuests > 0 ? claimableQuests : null },
    { id: 'settings', label: 'Ops', icon: <Settings size={19} />, badge: null }
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      style={{
        position: 'fixed',
        bottom: 'calc(var(--safe-bottom) + 6px)',
        left: '10px',
        right: '10px',
        maxWidth: '520px',
        margin: '0 auto',
        height: '62px',
        background: 'rgba(11, 8, 20, 0.94)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderRadius: '24px',
        border: '1.5px solid rgba(225, 29, 72, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        zIndex: 550,
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.85), 0 0 22px rgba(225, 29, 72, 0.2)'
      }}
    >
      {tabs.map((t) => {
        const active = currentTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              sounds.playUiTap();
              onSelectTab(t.id);
            }}
            style={{
              position: 'relative',
              background: 'none',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '3px',
              color: active ? '#fb7185' : '#94a3b8',
              cursor: 'pointer',
              padding: '6px 10px'
            }}
          >
            {t.icon}
            <span style={{ fontSize: '0.67rem', fontWeight: active ? 800 : 500 }}>{t.label}</span>
            {t.badge !== null && (
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '4px',
                  background: '#e11d48',
                  color: '#fff',
                  fontSize: '9px',
                  fontWeight: 800,
                  padding: '1px 5px',
                  borderRadius: '999px'
                }}
              >
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

/* =========================================================================
   SYNDICATE DIRECTIVES & STATS VIEW
   ========================================================================= */
export function MissionDirectivesView({
  quests,
  stats,
  onClaimQuest
}: {
  quests: MissionQuest[];
  stats: GameStats;
  onClaimQuest: (questId: string) => void;
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 'calc(var(--safe-top) + 12px) 14px 110px',
        background: 'radial-gradient(circle at 50% 10%, #241028 0%, #08060d 85%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div>
        <h1 className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
          SYNDICATE DIRECTIVES
        </h1>
        <p style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
          Complete field bounties for Rocket Credits, Override Balls, and Shadow Shards.
        </p>
      </div>

      {quests.map((q) => {
        const ready = q.current >= q.target && !q.claimed;
        return (
          <div
            key={q.id}
            className="glass-card"
            style={{
              padding: '12px',
              border: ready ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.1)',
              opacity: q.claimed ? 0.6 : 1
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{q.title}</div>
              <span style={{ fontSize: '0.72rem', color: '#fde047', fontWeight: 800 }}>
                {q.current}/{q.target}
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '4px' }}>{q.desc}</p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {Object.entries(q.reward).map(([itemId, qty]) => {
                  const it = ROCKET_ITEMS[itemId];
                  return (
                    <span
                      key={itemId}
                      style={{
                        fontSize: '0.68rem',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: 'rgba(255,255,255,0.08)'
                      }}
                    >
                      {it?.icon || '🎁'} +{qty} {it?.name || itemId}
                    </span>
                  );
                })}
              </div>

              {q.claimed ? (
                <span style={{ fontSize: '0.73rem', color: '#34d399', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={14} /> Claimed
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-rocket"
                  disabled={!ready}
                  onClick={() => {
                    sounds.playRocketRevealSting();
                    onClaimQuest(q.id);
                  }}
                  style={{ padding: '6px 14px', fontSize: '0.73rem' }}
                >
                  Claim Bounty
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Lifetime Operative Dossier */}
      <div className="glass-card" style={{ padding: '14px', marginTop: '4px' }}>
        <div className="font-display" style={{ fontSize: '0.82rem', color: '#fda4af', marginBottom: '8px' }}>
          OPERATIVE SERVICE RECORD
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.75rem', color: '#cbd5e1' }}>
          <div>⚔️ Trainers Defeated: <strong>{stats.trainersDefeated}</strong></div>
          <div>🔴 Pokémon Snagged: <strong>{stats.pokemonSnagged}</strong></div>
          <div>💔 &ldquo;Only Pokémon&rdquo; Taken: <strong style={{ color: '#fde047' }}>{stats.onlyPokemonSnagged}</strong></div>
          <div>🩵 Trainers Spared / Mercy: <strong style={{ color: '#7dd3fc' }}>{stats.trainersSpared + stats.secretMerciesGiven}</strong></div>
          <div>🎭 Disguise Ambushes: <strong>{stats.disguiseAmbushes}</strong></div>
          <div>🕊️ Midnight Returns: <strong>{stats.pokemonReturnedToOwners}</strong></div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   OPERATIVE SETTINGS & CONTROLS VIEW
   ========================================================================= */
export function SettingsView({
  settings,
  onUpdateSettings,
  onOpenOperativeSwitch,
  onResetGame
}: {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onOpenOperativeSwitch: () => void;
  onResetGame: () => void;
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: 'calc(var(--safe-top) + 12px) 14px 110px',
        background: 'radial-gradient(circle at 50% 10%, #1c1229 0%, #08060d 85%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <h1 className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
        FIELD OPS &amp; RADAR CONFIG
      </h1>

      <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>Cartography Atmosphere</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
          {[
            { id: 'eclipse', label: '🌑 Eclipse' },
            { id: 'radar_noir', label: '📡 Radar Noir' },
            { id: 'daylight_cover', label: '☀️ Daylight' }
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onUpdateSettings({ mapStyle: st.id as GameSettings['mapStyle'] })}
              className={settings.mapStyle === st.id ? 'btn-rocket' : 'btn-secondary'}
              style={{ padding: '8px', fontSize: '0.73rem' }}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {[
          {
            key: 'soundEnabled' as const,
            label: 'Synthesized Battle & Motto Audio',
            val: settings.soundEnabled
          },
          {
            key: 'driveMode' as const,
            label: 'Passenger / Cruiser Radar (140m Reach)',
            val: settings.driveMode
          },
          {
            key: 'useVirtualGPS' as const,
            label: 'Lock to Manual Patrol Pad (Ignore Live GPS)',
            val: settings.useVirtualGPS
          },
          {
            key: 'batterySaver' as const,
            label: 'Low-Power Stealth Mode (Reduce FX)',
            val: Boolean(settings.batterySaver)
          }
        ].map((row) => (
          <label
            key={row.key}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', cursor: 'pointer' }}
          >
            <span>{row.label}</span>
            <input
              type="checkbox"
              checked={row.val}
              onChange={(e) => onUpdateSettings({ [row.key]: e.target.checked })}
              style={{ width: '18px', height: '18px' }}
            />
          </label>
        ))}
      </div>

      <button type="button" className="btn-secondary" onClick={onOpenOperativeSwitch} style={{ padding: '12px' }}>
        <Users size={16} /> Switch Active Rocket Operative
      </button>

      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          if (window.confirm('Reset your Team Rocket Reborn campaign, squad, and Conscience Ledger?')) {
            onResetGame();
          }
        }}
        style={{ padding: '12px', borderColor: 'rgba(239,68,68,0.4)', color: '#fca5a5' }}
      >
        <RotateCcw size={15} /> Wipe Dossier &amp; Restart Campaign
      </button>
    </div>
  );
}

/* =========================================================================
   FLOATING ROCKET COMMS TOAST
   ========================================================================= */
export function ToastBanner({
  toast,
  onDismiss
}: {
  toast: ToastNotification | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onDismiss}
      className="glass-panel"
      style={{
        position: 'fixed',
        top: 'calc(var(--safe-top) + 84px)',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(92vw, 420px)',
        padding: '10px 14px',
        zIndex: 1200,
        border:
          toast.type === 'heart'
            ? '1.5px solid #38bdf8'
            : toast.type === 'shadow'
            ? '1.5px solid #a855f7'
            : '1.5px solid #fb7185',
        cursor: 'pointer'
      }}
    >
      {toast.title && <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#fda4af' }}>{toast.title}</div>}
      <div style={{ fontSize: '0.76rem', color: '#f1f5f9', marginTop: '2px' }}>{toast.message}</div>
    </div>
  );
}
