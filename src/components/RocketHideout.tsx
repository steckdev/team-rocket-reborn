import React, { useState } from 'react';
import {
  Search,
  Swords,
  Footprints,
  Flame,
  Utensils,
  Undo2,
  ArrowUpCircle,
  Sparkles,
  Wrench,
  ShoppingBag,
  X,
  Check
} from 'lucide-react';
import { CapturedPokemon, EmotionalState, WorkbenchSlot } from '../types';
import { getPokemonByDex } from '../services/pokedexService';
import { getCalibratedEvolutionCandy, getPowerUpCost } from '../services/pokemonGrindEngine';
import { getShadowMeta } from '../services/shadowSurgeEngine';
import { GADGET_RECIPES, ROCKET_ITEMS } from '../data/itemsData';
import { sounds } from '../services/soundService';
import { AnimatedPokemonSprite } from './AnimatedSprites';

interface RocketHideoutProps {
  roster: CapturedPokemon[];
  squadIds: string[];
  partnerId: string | null;
  inventory: Record<string, number>;
  candiesByDex: Record<number, number>;
  workbenches: WorkbenchSlot[];
  motionPaused?: boolean;
  onToggleSquadMember: (instanceId: string) => void;
  onSetPartner: (instanceId: string) => void;
  onFeedRation: (instanceId: string, rationItemId: string) => void;
  onPowerUp: (instanceId: string) => void;
  onEvolve: (instanceId: string, toDexNr: number, candyCost: number) => void;
  onShadowOverclock: (instanceId: string) => void;
  onCalmShadow: (instanceId: string) => void;
  onMidnightReturnToOwner: (instanceId: string) => void;
  onDispatchToGiovanniHQ: (instanceId: string) => void;
  onBuyBlackMarketItem: (itemId: string, cost: number) => void;
  onCraftInstantOrStart: (recipeId: string) => void;
}

const EMOTIONAL_BADGES: Record<EmotionalState, { label: string; color: string; bg: string }> = {
  homesick: { label: '💔 Homesick', color: '#fde047', bg: 'rgba(127, 29, 29, 0.7)' },
  shadow_overclocked: { label: '🌑 Shadow', color: '#e9d5ff', bg: 'rgba(88, 28, 135, 0.75)' },
  liberated: { label: '🔥 Eager', color: '#6ee7b7', bg: 'rgba(6, 95, 70, 0.7)' },
  reconciled: { label: '🤝 Loyal', color: '#7dd3fc', bg: 'rgba(12, 74, 110, 0.7)' },
  loyal_stray: { label: '🌟 Stray', color: '#fde047', bg: 'rgba(120, 53, 15, 0.7)' },
  starter_partner: { label: '🚀 Starter', color: '#fda4af', bg: 'rgba(136, 19, 55, 0.7)' }
};

export default function RocketHideout({
  roster,
  squadIds,
  partnerId,
  inventory,
  candiesByDex,
  motionPaused = false,
  onToggleSquadMember,
  onSetPartner,
  onFeedRation,
  onPowerUp,
  onEvolve,
  onShadowOverclock,
  onCalmShadow,
  onMidnightReturnToOwner,
  onDispatchToGiovanniHQ,
  onBuyBlackMarketItem,
  onCraftInstantOrStart
}: RocketHideoutProps) {
  const [subTab, setSubTab] = useState<'vault' | 'workshop' | 'fence'>('vault');
  const [query, setQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmReturn, setConfirmReturn] = useState<boolean>(false);

  const selectedMon = roster.find((m) => m.instanceId === selectedId) || null;
  const selectedSpecies = selectedMon ? getPokemonByDex(selectedMon.dexNr) : null;

  const filteredRoster = [...roster]
    .filter((m) => {
      if (!query.trim()) return true;
      const sp = getPokemonByDex(m.dexNr);
      const q = query.toLowerCase();
      return (
        sp.name.toLowerCase().includes(q) ||
        (m.nickname || '').toLowerCase().includes(q) ||
        m.originStory.trainerName.toLowerCase().includes(q) ||
        sp.primaryType.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const aSquad = squadIds.includes(a.instanceId) ? 1 : 0;
      const bSquad = squadIds.includes(b.instanceId) ? 1 : 0;
      if (aSquad !== bSquad) return bSquad - aSquad;
      return b.cp - a.cp;
    });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'radial-gradient(circle at 50% 10%, #20112a 0%, #08060d 85%)',
        paddingTop: 'calc(var(--safe-top) + 8px)',
        overflow: 'hidden'
      }}
    >
      {/* Top Header */}
      <div style={{ padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
            SUB-LEVEL B4 HIDEOUT
          </h1>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
            Squad {squadIds.length}/3 Active • {roster.length} Recruited • 💴 {inventory.rocket_credits || 0} • 🔮{' '}
            {inventory.shadow_shards || 0} Shards
          </div>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div style={{ display: 'flex', gap: '8px', padding: '4px 14px 10px' }}>
        {[
          { id: 'vault', label: `Pokémon Vault (${roster.length})`, icon: <Swords size={14} /> },
          { id: 'workshop', label: 'Snag Workshop', icon: <Wrench size={14} /> },
          { id: 'fence', label: 'Black Market', icon: <ShoppingBag size={14} /> }
        ].map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sounds.playUiTap();
                setSubTab(t.id as 'vault' | 'workshop' | 'fence');
              }}
              className={active ? 'btn-rocket' : 'btn-secondary'}
              style={{ flex: 1, padding: '8px 10px', fontSize: '0.73rem' }}
            >
              {t.icon} {t.label}
            </button>
          );
        })}
      </div>

      {/* ===================================================================
          TAB 1: POKEMON VAULT & ORIGIN DOSSIER
          =================================================================== */}
      {subTab === 'vault' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ padding: '0 14px 8px' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search species, nickname, type, or original trainer..."
                aria-label="Search Hideout Pokémon"
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 34px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: 'rgba(12, 9, 22, 0.85)',
                  color: '#f8fafc',
                  fontSize: '0.8rem'
                }}
              />
            </div>
          </div>

          <div className="hideout-grid">
            {filteredRoster.map((mon) => {
              const sp = getPokemonByDex(mon.dexNr);
              const inSquad = squadIds.includes(mon.instanceId);
              const isPartner = partnerId === mon.instanceId;
              const sMeta = getShadowMeta(mon);
              const badge =
                sMeta.stage >= 1 && mon.emotionalState !== 'homesick'
                  ? {
                      label: sMeta.badge,
                      color: sMeta.stage >= 3 ? '#fda4af' : '#e9d5ff',
                      bg: sMeta.stage >= 3 ? 'rgba(136, 19, 55, 0.8)' : 'rgba(88, 28, 135, 0.78)'
                    }
                  : EMOTIONAL_BADGES[mon.emotionalState];

              return (
                <button
                  key={mon.instanceId}
                  type="button"
                  onClick={() => {
                    sounds.playPokemonCry(sp.cryFreq);
                    setSelectedId(mon.instanceId);
                    setConfirmReturn(false);
                  }}
                  className="glass-card"
                  style={{
                    position: 'relative',
                    padding: '8px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    color: '#f8fafc',
                    border: inSquad ? '2px solid #fb7185' : '2px solid rgba(255,255,255,0.1)',
                    backgroundImage: `linear-gradient(180deg, rgba(10, 8, 18, 0.35), rgba(10, 8, 18, 0.9)), url(${sp.backgroundUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    overflow: 'hidden'
                  }}
                >
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', fontWeight: 800 }}>
                    <span style={{ color: '#fde047' }}>CP {mon.cp}</span>
                    <span>
                      {inSquad && '⚔️'}
                      {isPartner && '👣'}
                      {sMeta.stage >= 3 ? '🟣' : sMeta.stage >= 1 ? '🌑' : ''}
                    </span>
                  </div>

                  <img
                    src={mon.isShiny ? sp.shinyUrl : sp.spriteUrl}
                    onError={(e) => {
                      e.currentTarget.src = sp.fallbackSpriteUrl;
                    }}
                    alt={sp.name}
                    style={{
                      width: '64px',
                      height: '64px',
                      objectFit: 'contain',
                      filter:
                        sMeta.stage >= 3
                          ? 'drop-shadow(0 0 12px #e11d48) drop-shadow(0 0 8px #a855f7)'
                          : sMeta.stage >= 1
                          ? 'drop-shadow(0 0 10px #a855f7)'
                          : undefined
                    }}
                  />

                  <div style={{ fontSize: '0.76rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                    {mon.nickname || sp.name}
                  </div>

                  <span
                    style={{
                      fontSize: '0.58rem',
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: '999px',
                      background: badge.bg,
                      color: badge.color
                    }}
                  >
                    {badge.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 2: SNAG & SABOTAGE WORKSHOP
          =================================================================== */}
      {subTab === 'workshop' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '6px 14px 110px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="glass-card" style={{ padding: '12px', display: 'flex', justifyContent: 'space-around', fontSize: '0.78rem' }}>
            <span>🔩 Coils: <strong>{inventory.scrap_coil || 0}</strong></span>
            <span>💾 Silph Chips: <strong>{inventory.silph_chip || 0}</strong></span>
            <span>🔮 Shadow Shards: <strong>{inventory.shadow_shards || 0}</strong></span>
          </div>

          {GADGET_RECIPES.map((rec) => {
            const canCraft = rec.ingredients.every((ing) => (inventory[ing.itemId] || 0) >= ing.quantity);
            return (
              <div key={rec.id} className="glass-card" style={{ padding: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.5rem' }}>{rec.icon}</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{rec.name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#6ee7b7' }}>{rec.effectSummary}</div>
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>{rec.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {rec.ingredients.map((ing) => {
                      const it = ROCKET_ITEMS[ing.itemId];
                      const owned = inventory[ing.itemId] || 0;
                      return (
                        <span
                          key={ing.itemId}
                          style={{
                            fontSize: '0.68rem',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: owned >= ing.quantity ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)',
                            color: owned >= ing.quantity ? '#6ee7b7' : '#fca5a5'
                          }}
                        >
                          {it?.icon} {it?.name}: {owned}/{ing.quantity}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="btn-rocket"
                    disabled={!canCraft}
                    onClick={() => {
                      sounds.playRocketRevealSting();
                      onCraftInstantOrStart(rec.id);
                    }}
                    style={{ padding: '7px 14px', fontSize: '0.75rem' }}
                  >
                    Fabricate Now
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================
          TAB 3: CELADON BACKROOM BLACK MARKET FENCE
          =================================================================== */}
      {subTab === 'fence' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '6px 14px 110px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Object.values(ROCKET_ITEMS)
            .filter((it) => typeof it.priceCredits === 'number')
            .map((item) => {
              const price = item.priceCredits || 100;
              const canBuy = (inventory.rocket_credits || 0) >= price;
              return (
                <div
                  key={item.id}
                  className="glass-card"
                  style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {item.sprite ? (
                      <img src={item.sprite} alt={item.name} style={{ width: '38px', height: '38px', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontSize: '1.5rem' }}>{item.icon}</span>
                    )}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>
                        {item.name}{' '}
                        <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>(Owned: {inventory[item.id] || 0})</span>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>{item.gameplayEffect}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={!canBuy}
                    onClick={() => {
                      sounds.playUiTap();
                      onBuyBlackMarketItem(item.id, price);
                    }}
                    style={{ whiteSpace: 'nowrap', borderColor: canBuy ? '#fbbf24' : undefined, color: canBuy ? '#fde047' : undefined }}
                  >
                    💴 {price}
                  </button>
                </div>
              );
            })}
        </div>
      )}

      {/* ===================================================================
          SELECTED POKÉMON ORIGIN DOSSIER & SHADOW LAB SHEET
          =================================================================== */}
      {selectedMon && selectedSpecies && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 800,
            background: 'rgba(5, 3, 12, 0.85)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '14px'
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '470px',
              maxHeight: '88dvh',
              overflowY: 'auto',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              backgroundImage: `linear-gradient(180deg, rgba(12, 9, 24, 0.65) 0%, rgba(9, 7, 16, 0.96) 55%), url(${selectedSpecies.backgroundUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: EMOTIONAL_BADGES[selectedMon.emotionalState].bg,
                      color: EMOTIONAL_BADGES[selectedMon.emotionalState].color
                    }}
                  >
                    {EMOTIONAL_BADGES[selectedMon.emotionalState].label}
                  </span>
                  {getShadowMeta(selectedMon).stage >= 1 && (
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: 'rgba(88, 28, 135, 0.82)',
                        color: '#e9d5ff'
                      }}
                    >
                      {getShadowMeta(selectedMon).badge} (+{Math.round((getShadowMeta(selectedMon).atkMult - 1) * 100)}% ATK)
                    </span>
                  )}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.12rem', marginTop: '6px' }}>
                  {selectedMon.nickname || selectedSpecies.name}{' '}
                  <span style={{ fontSize: '0.84rem', color: '#fde047' }}>CP {selectedMon.cp}</span>
                </h2>
                <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
                  #{String(selectedSpecies.dexNr).padStart(3, '0')} {selectedSpecies.name} • {selectedSpecies.primaryType}
                  {selectedSpecies.secondaryType ? `/${selectedSpecies.secondaryType}` : ''} • Trust {selectedMon.trustLevel}/10
                </div>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setSelectedId(null)} aria-label="Close Dossier">
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0' }}>
              <AnimatedPokemonSprite
                species={selectedSpecies}
                isShiny={selectedMon.isShiny}
                size={112}
                shadowStage={getShadowMeta(selectedMon).stage}
                paused={motionPaused}
              />
            </div>

            {/* COMPACT ORIGIN & STATUS CHIP */}
            <div
              className="glass-card"
              style={{
                padding: '9px 11px',
                border: selectedMon.originStory.wasOnlyPokemon
                  ? '1px solid rgba(251, 191, 36, 0.5)'
                  : '1px solid rgba(255,255,255,0.12)',
                fontSize: '0.74rem'
              }}
            >
              <div style={{ fontWeight: 800, color: '#fda4af' }}>
                From {selectedMon.originStory.trainerName}
                {selectedMon.originStory.wasOnlyPokemon ? ' • Only Pokémon' : ''}
              </div>
              {selectedMon.emotionalState === 'homesick' && (
                <div style={{ color: '#fde047', marginTop: '3px', fontSize: '0.7rem' }}>
                  💔 Homesick (-10% ATK) — Feed Ramen to bond, Infuse Shadow, or Return.
                </div>
              )}
            </div>

            {/* Squad & Walking Partner Toggles */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                className={squadIds.includes(selectedMon.instanceId) ? 'btn-rocket' : 'btn-secondary'}
                onClick={() => onToggleSquadMember(selectedMon.instanceId)}
                style={{ fontSize: '0.75rem', padding: '9px' }}
              >
                {squadIds.includes(selectedMon.instanceId) ? <Check size={14} /> : <Swords size={14} />}
                {squadIds.includes(selectedMon.instanceId) ? 'In Battle Squad' : 'Add to Squad'}
              </button>

              <button
                type="button"
                className={partnerId === selectedMon.instanceId ? 'btn-rocket' : 'btn-secondary'}
                onClick={() => onSetPartner(selectedMon.instanceId)}
                style={{ fontSize: '0.75rem', padding: '9px' }}
              >
                <Footprints size={14} />
                {partnerId === selectedMon.instanceId ? 'Walking Buddy' : 'Set Map Buddy'}
              </button>
            </div>

            {/* Care, Power-Up, Evolve & Shadow Overclock */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={(inventory.rocket_ramen || 0) <= 0}
                onClick={() => onFeedRation(selectedMon.instanceId, 'rocket_ramen')}
                style={{ fontSize: '0.74rem', padding: '9px' }}
              >
                <Utensils size={14} /> Feed Ramen ({inventory.rocket_ramen || 0})
              </button>

              {(() => {
                const pCost = getPowerUpCost(selectedMon.cp);
                const candyAvail = candiesByDex[selectedSpecies.dexNr] || 0;
                const canTrain = (inventory.rocket_credits || 0) >= pCost.credits && candyAvail >= pCost.candy;
                return (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={!canTrain}
                    onClick={() => onPowerUp(selectedMon.instanceId)}
                    style={{ fontSize: '0.72rem', padding: '9px' }}
                  >
                    <ArrowUpCircle size={14} /> Train (💴{pCost.credits} + {pCost.candy}🍬)
                  </button>
                );
              })()}

              {(() => {
                const sMeta = getShadowMeta(selectedMon);
                const shardCost = sMeta.nextCostShards;
                const nextTierLabel =
                  sMeta.stage === 0 ? 'Shadow I (+18% ATK)' : sMeta.stage === 1 ? 'Shadow II (+28% ATK)' : 'Apex Shadow (+40% ATK)';
                return (
                  <>
                    {shardCost !== null && (
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={(inventory.shadow_shards || 0) < shardCost}
                        onClick={() => onShadowOverclock(selectedMon.instanceId)}
                        style={{
                          fontSize: '0.72rem',
                          padding: '9px',
                          borderColor: 'rgba(168,85,247,0.6)',
                          color: '#e9d5ff',
                          gridColumn: sMeta.stage >= 1 ? 'span 1' : 'span 2'
                        }}
                      >
                        <Flame size={14} /> 🌑 {nextTierLabel} ({shardCost}🔮)
                      </button>
                    )}
                    {sMeta.stage >= 1 && selectedSpecies.dexNr !== 1500 && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onCalmShadow(selectedMon.instanceId)}
                        style={{
                          fontSize: '0.72rem',
                          padding: '9px',
                          borderColor: 'rgba(56, 189, 248, 0.5)',
                          color: '#bae6fd',
                          gridColumn: shardCost === null ? 'span 2' : 'span 1'
                        }}
                      >
                        🩵 Calm Shadow (+80 CP • +8🩵)
                      </button>
                    )}
                  </>
                );
              })()}

              {selectedSpecies.evolutions.map((ev) => {
                const targetSp = getPokemonByDex(ev.toDexNr);
                const candyOwned = candiesByDex[selectedSpecies.dexNr] || 0;
                const cost = getCalibratedEvolutionCandy(ev.candies);
                return (
                  <button
                    key={ev.toDexNr}
                    type="button"
                    className="btn-rocket"
                    disabled={candyOwned < cost}
                    onClick={() => onEvolve(selectedMon.instanceId, ev.toDexNr, cost)}
                    style={{ fontSize: '0.75rem', padding: '10px', gridColumn: 'span 2' }}
                  >
                    <Sparkles size={14} /> Evolve into {targetSp.name} ({candyOwned}/{cost} {selectedSpecies.name} Candy)
                  </button>
                );
              })}
            </div>

            {/* Duplicate Grind Loop: Dispatch to Giovanni HQ (+Candy, +Favor, +Credits!) OR Midnight Return */}
            {selectedMon.emotionalState !== 'starter_partner' && roster.length > 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    sounds.playUiTap();
                    onDispatchToGiovanniHQ(selectedMon.instanceId);
                    setSelectedId(null);
                  }}
                  style={{ width: '100%', fontSize: '0.73rem', borderColor: 'rgba(251, 113, 133, 0.45)', color: '#fda4af' }}
                >
                  📡 Dispatch to Viridian HQ (+3 {selectedSpecies.name} Candy • +25 Favor • +💴 55)
                </button>
                {!confirmReturn ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmReturn(true)}
                    style={{ width: '100%', fontSize: '0.73rem', borderColor: 'rgba(56,189,248,0.4)', color: '#bae6fd' }}
                  >
                    <Undo2 size={14} /> Conscience Weighing on You? Secretly Return to {selectedMon.originStory.trainerName}
                  </button>
                ) : (
                  <div
                    className="glass-card"
                    style={{ padding: '10px', border: '1px solid #38bdf8', display: 'flex', flexDirection: 'column', gap: '8px' }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#e0f2fe' }}>
                      Leave {selectedMon.nickname || selectedSpecies.name}&apos;s PokéBall on the Pokémon Center steps for{' '}
                      <strong>{selectedMon.originStory.trainerName}</strong>? (+{selectedMon.originStory.wasOnlyPokemon ? 18 : 10} Humanity)
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setConfirmReturn(false)}
                        style={{ flex: 1, fontSize: '0.74rem' }}
                      >
                        Keep in Vault
                      </button>
                      <button
                        type="button"
                        className="btn-rocket"
                        onClick={() => {
                          sounds.playMercyChime();
                          onMidnightReturnToOwner(selectedMon.instanceId);
                          setSelectedId(null);
                        }}
                        style={{ flex: 1, fontSize: '0.74rem', background: 'linear-gradient(135deg, #0284c7, #0369a1)' }}
                      >
                        Return Partner 🩵
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
