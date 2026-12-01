import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { ROCKET_POKEDEX, TYPE_COLORS } from '../services/pokedexService';
import { PokemonSpecies } from '../types';

interface RocketDexProps {
  seenDex: Record<number, number>;
  snaggedDex: Record<number, number>;
}

export default function RocketDex({ seenDex, snaggedDex }: RocketDexProps) {
  const [regionTab, setRegionTab] = useState<'kanto' | 'johto' | 'snagged'>('kanto');
  const [query, setQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<PokemonSpecies | null>(null);

  const snaggedCount = Object.keys(snaggedDex).length;
  const seenCount = Object.keys(seenDex).length;

  const list = ROCKET_POKEDEX.filter((sp) => {
    if (regionTab === 'kanto' && (sp.dexNr > 151 && sp.dexNr !== 1500)) return false;
    if (regionTab === 'johto' && (sp.dexNr <= 151 || sp.dexNr === 1500)) return false;
    if (regionTab === 'snagged' && !snaggedDex[sp.dexNr]) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        sp.name.toLowerCase().includes(q) ||
        String(sp.dexNr).includes(q) ||
        sp.primaryType.toLowerCase().includes(q) ||
        (sp.secondaryType || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'radial-gradient(circle at 50% 10%, #1c122e 0%, #08060d 85%)',
        paddingTop: 'calc(var(--safe-top) + 8px)',
        overflow: 'hidden'
      }}
    >
      <div style={{ padding: '8px 14px' }}>
        <h1 className="font-display title-crimson-glow" style={{ fontSize: '1.08rem', color: '#fda4af' }}>
          SYNDICATE TARGET DEX
        </h1>
        <div style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
          Snagged: <strong style={{ color: '#fb7185' }}>{snaggedCount}</strong> • Scouted:{' '}
          <strong style={{ color: '#cbd5e1' }}>{seenCount}</strong> / {ROCKET_POKEDEX.length} Targets
        </div>
      </div>

      {/* Region Filters */}
      <div style={{ display: 'flex', gap: '6px', padding: '4px 14px 8px' }}>
        {[
          { id: 'kanto', label: 'Kanto #001–151' },
          { id: 'johto', label: 'Dark Surge (Johto)' },
          { id: 'snagged', label: `Acquired (${snaggedCount})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRegionTab(tab.id as 'kanto' | 'johto' | 'snagged')}
            className={regionTab === tab.id ? 'btn-rocket' : 'btn-secondary'}
            style={{ flex: 1, padding: '7px 8px', fontSize: '0.71rem' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '0 14px 8px', position: 'relative' }}>
        <Search size={15} style={{ position: 'absolute', left: '25px', top: '11px', color: '#94a3b8' }} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by #Dex, name, or elemental type..."
          aria-label="Filter Syndicate Dex"
          style={{
            width: '100%',
            padding: '8px 12px 8px 34px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.14)',
            background: 'rgba(12, 9, 22, 0.85)',
            color: '#f8fafc',
            fontSize: '0.78rem'
          }}
        />
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div className="hideout-grid">
          {list.map((sp) => {
            const isSnagged = Boolean(snaggedDex[sp.dexNr]);
            const isSeen = Boolean(seenDex[sp.dexNr]) || isSnagged;

            return (
              <button
                key={sp.dexNr}
                type="button"
                onClick={() => setSelectedSpecies(sp)}
                className="glass-card"
                style={{
                  padding: '8px 6px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '3px',
                  cursor: 'pointer',
                  color: '#f8fafc',
                  border: isSnagged ? '1.5px solid #fb7185' : '1px solid rgba(255,255,255,0.08)'
                }}
              >
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: '#94a3b8' }}>
                  <span>#{sp.dexNr === 1500 ? '000' : String(sp.dexNr).padStart(3, '0')}</span>
                  <span>{isSnagged ? '🔴' : sp.isRocketSignature ? '🚀' : ''}</span>
                </div>
                <img
                  src={sp.spriteUrl}
                  onError={(e) => {
                    e.currentTarget.src = sp.fallbackSpriteUrl;
                  }}
                  alt={sp.name}
                  loading="lazy"
                  style={{
                    width: '58px',
                    height: '58px',
                    objectFit: 'contain',
                    filter: isSeen ? 'none' : 'brightness(0.28) contrast(1.2)'
                  }}
                />
                <div style={{ fontSize: '0.74rem', fontWeight: 700 }}>{sp.name}</div>
                <span
                  style={{
                    fontSize: '0.6rem',
                    color: TYPE_COLORS[sp.primaryType] || '#cbd5e1',
                    fontWeight: 700
                  }}
                >
                  {sp.primaryType}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Species Target Dossier Sheet */}
      {selectedSpecies && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 800,
            background: 'rgba(5, 3, 12, 0.84)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '420px',
              padding: '18px',
              backgroundImage: `linear-gradient(180deg, rgba(12, 9, 24, 0.65), rgba(9, 7, 16, 0.96)), url(${selectedSpecies.backgroundUrl})`,
              backgroundSize: 'cover',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#fda4af', fontWeight: 800 }}>
                  #{selectedSpecies.dexNr === 1500 ? 'VAULT-0' : String(selectedSpecies.dexNr).padStart(3, '0')} • TIER{' '}
                  {selectedSpecies.tierGrade}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.15rem' }}>
                  {selectedSpecies.name}
                </h2>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setSelectedSpecies(null)} aria-label="Close Target Info">
                <X size={18} />
              </button>
            </div>

            <div style={{ textAlign: 'center' }}>
              <img
                src={selectedSpecies.spriteUrl}
                onError={(e) => {
                  e.currentTarget.src = selectedSpecies.fallbackSpriteUrl;
                }}
                alt={selectedSpecies.name}
                style={{ width: '115px', height: '115px', objectFit: 'contain' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', fontSize: '0.75rem' }}>
              <div className="glass-card" style={{ padding: '8px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.65rem' }}>ATK</div>
                <strong>{selectedSpecies.stats.attack}</strong>
              </div>
              <div className="glass-card" style={{ padding: '8px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.65rem' }}>DEF</div>
                <strong>{selectedSpecies.stats.defense}</strong>
              </div>
              <div className="glass-card" style={{ padding: '8px' }}>
                <div style={{ color: '#94a3b8', fontSize: '0.65rem' }}>MAX CP</div>
                <strong style={{ color: '#fde047' }}>{selectedSpecies.maxCp}</strong>
              </div>
            </div>

            <div className="glass-card" style={{ padding: '10px', fontSize: '0.75rem' }}>
              <div style={{ fontWeight: 800, color: '#fda4af', marginBottom: '4px' }}>Signature Combat Moves</div>
              <div>Fast: {selectedSpecies.quickMoves.map((m) => m.name).join(', ')}</div>
              <div style={{ marginTop: '3px' }}>Charged: {selectedSpecies.chargedMoves.map((m) => m.name).join(', ')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
