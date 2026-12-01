import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Car, Volume2, VolumeX, Crown, Compass, Radio, Pause, Play } from 'lucide-react';
import { getDistanceMeters } from '../services/locationService';
import { OPERATIVES, DISGUISES } from '../data/operativesData';
import { getRankFromFavor, getNextRank, SAGA_CHAPTERS } from '../data/sagaData';
import { getPokemonByDex, getSpriteSheetForAsset } from '../services/pokedexService';
import { CapturedPokemon, TrainerEncounterSpawn, Waypoint } from '../types';
import { sounds } from '../services/soundService';
import { getHeartRole } from '../services/heartEngine';

interface MapEngineProps {
  playerPos: { lat: number; lng: number };
  onMovePlayer: (lat: number, lng: number) => void;
  spawns: TrainerEncounterSpawn[];
  waypoints: Waypoint[];
  operativeId: string;
  equippedDisguiseId: string;
  partnerPokemon: CapturedPokemon | null;
  buddyProgressKm: number;
  giovanniFavor: number;
  humanityScore: number;
  worldDarknessIndex: number;
  wantedHeat: number;
  snaggedDex: Record<number, number>;
  snagEnergy: number;
  credits: number;
  completedSagaChapters: string[];
  driveMode: boolean;
  onToggleDriveMode: () => void;
  mapStyle: 'eclipse' | 'radar_noir' | 'daylight_cover';
  soundEnabled: boolean;
  onToggleSound: () => void;
  motionPaused: boolean;
  onToggleMotion: () => void;
  activeLureTimeLeft: number;
  onOpenDisguiseWardrobe: () => void;
  onOpenSagaHQ: () => void;
  onOpenHeists: () => void;
  onOpenHideout: () => void;
  onSelectSpawn: (spawn: TrainerEncounterSpawn, inRange: boolean, distMeters: number) => void;
  onSelectWaypoint: (wp: Waypoint, inRange: boolean, distMeters: number) => void;
}

const DEFAULT_GOOGLE_MAPS_KEY = 'AIzaSyCkIp8w2vY1aAnxAXpd8x5siTbXcnva_rk';

export default function MapEngine({
  playerPos,
  onMovePlayer,
  spawns,
  waypoints,
  operativeId,
  equippedDisguiseId,
  partnerPokemon,
  buddyProgressKm,
  giovanniFavor,
  humanityScore,
  worldDarknessIndex,
  wantedHeat,
  snaggedDex,
  snagEnergy,
  credits,
  completedSagaChapters,
  driveMode,
  onToggleDriveMode,
  mapStyle,
  soundEnabled,
  onToggleSound,
  motionPaused,
  onToggleMotion,
  activeLureTimeLeft,
  onOpenDisguiseWardrobe,
  onOpenSagaHQ,
  onOpenHeists,
  onOpenHideout,
  onSelectSpawn,
  onSelectWaypoint
}: MapEngineProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const playerMarkerRef = useRef<L.Marker | null>(null);
  const pulseCircleRef = useRef<L.Circle | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  const operative = OPERATIVES.find((o) => o.id === operativeId) || OPERATIVES[0];
  const disguise = DISGUISES.find((d) => d.id === equippedDisguiseId) || DISGUISES[0];
  const rankInfo = getRankFromFavor(giovanniFavor);
  const nextRank = getNextRank(giovanniFavor);
  const partnerSpecies = partnerPokemon ? getPokemonByDex(partnerPokemon.dexNr) : null;

  const availableSagaCount = SAGA_CHAPTERS.filter(
    (ch) => rankInfo.rank >= ch.requiredRank && !completedSagaChapters.includes(ch.id)
  ).length;

  const interactionRadius = driveMode ? 140 : 90;

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [playerPos.lat, playerPos.lng],
      zoom: 17,
      minZoom: 15,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: false
    });

    const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || DEFAULT_GOOGLE_MAPS_KEY;
    const styleClass =
      mapStyle === 'daylight_cover'
        ? 'rocket-map-daylight'
        : mapStyle === 'radar_noir'
        ? 'rocket-map-noir'
        : 'rocket-map-eclipse';

    const tileLayer = L.tileLayer(
      `https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&apistyle=s.t:3%7Cs.e:l%7Cp.v:off%7Cs.t:21%7Cs.e:l%7Cp.v:off&key=${googleMapsKey}`,
      {
        minZoom: 15,
        maxZoom: 18,
        subdomains: ['0', '1', '2', '3'],
        className: styleClass
      }
    ).addTo(map);

    // Tap map to walk smoothly when exploring from home
    map.on('click', (e: L.LeafletMouseEvent) => {
      const dist = getDistanceMeters(playerPos.lat, playerPos.lng, e.latlng.lat, e.latlng.lng);
      if (dist < 350) {
        onMovePlayer(e.latlng.lat, e.latlng.lng);
      }
    });

    tileLayerRef.current = tileLayer;
    markersGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
  }, []);

  // Update Map Filter Style
  useEffect(() => {
    if (!tileLayerRef.current) return;
    const styleClass =
      mapStyle === 'daylight_cover'
        ? 'rocket-map-daylight'
        : mapStyle === 'radar_noir'
        ? 'rocket-map-noir'
        : 'rocket-map-eclipse';
    const container = tileLayerRef.current.getContainer();
    if (container) container.className = `leaflet-layer ${styleClass}`;
  }, [mapStyle]);

  // Update Player Avatar, Disguise Badge & Snag Radar Circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const latlng: [number, number] = [playerPos.lat, playerPos.lng];
    map.panTo(latlng, { animate: true, duration: 0.35 });

    const disguiseSheet = getSpriteSheetForAsset(disguise.sprite);
    const disguiseHtml =
      disguiseSheet && !motionPaused
        ? `<div class="sprite-strip-box sprite-strip-play-4f" style="width: 50px; height: 50px; background-image: url('${disguiseSheet}'); background-size: 400% 100%; background-repeat: no-repeat;" role="img" aria-label="${disguise.name}"></div>`
        : `<img src="${disguise.sprite}" style="width: 50px; height: 50px; object-fit: contain;" alt="${disguise.name}" />`;

    const playerIcon = L.divIcon({
      className: 'rocket-player-marker',
      html: `
        <div style="
          position: relative;
          width: 60px;
          height: 60px;
          border-radius: 50%;
          border: 3px solid #e11d48;
          box-shadow: 0 0 22px rgba(225, 29, 72, 0.8), inset 0 0 10px rgba(0,0,0,0.7);
          background: #0f0b1a;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          ${
            !motionPaused
              ? `<span class="map-radar-sonar" style="position: absolute; inset: -4px; border-radius: 50%; border: 2px solid rgba(251, 113, 133, 0.72); pointer-events: none;"></span>`
              : ''
          }
          ${disguiseHtml}
          <div style="
            position: absolute;
            bottom: -5px;
            right: -5px;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: #090710;
            border: 1.5px solid #fb7185;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
          ">
            <img src="${operative.sprite}" style="width: 20px; height: 20px; object-fit: contain;" alt="${operative.codename}" />
          </div>
        </div>
      `,
      iconSize: [60, 60],
      iconAnchor: [30, 30]
    });

    if (!playerMarkerRef.current) {
      playerMarkerRef.current = L.marker(latlng, { icon: playerIcon, zIndexOffset: 900 }).addTo(map);
    } else {
      playerMarkerRef.current.setLatLng(latlng);
      playerMarkerRef.current.setIcon(playerIcon);
    }

    if (!pulseCircleRef.current) {
      pulseCircleRef.current = L.circle(latlng, {
        radius: interactionRadius,
        color: '#e11d48',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#e11d48',
        fillOpacity: 0.08
      }).addTo(map);
    } else {
      pulseCircleRef.current.setLatLng(latlng);
      pulseCircleRef.current.setRadius(interactionRadius);
    }
  }, [playerPos, operative, disguise, interactionRadius, motionPaused]);

  // Render Traveling Trainer Spawns & Waypoints
  useEffect(() => {
    const group = markersGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Waypoints — Custom Isometric RPG Landmark Buildings!
    waypoints.forEach((wp) => {
      const dist = getDistanceMeters(playerPos.lat, playerPos.lng, wp.lat, wp.lng);
      const inRange = dist <= interactionRadius;
      const onCooldown = wp.cooldownUntil > Date.now();

      const wpIcon = L.divIcon({
        className: 'rocket-wp-marker',
        html: `
          <div style="
            position: relative;
            width: 58px;
            height: 58px;
            border-radius: 16px;
            background: radial-gradient(circle, rgba(22, 16, 40, 0.94), rgba(8, 6, 15, 0.96));
            border: 2px solid ${onCooldown ? '#475569' : wp.color};
            box-shadow: 0 0 ${inRange ? '20px' : '8px'} ${onCooldown ? 'transparent' : wp.color};
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: ${onCooldown ? 0.55 : 1};
          ">
            ${
              wp.sprite
                ? `<img src="${wp.sprite}" style="width: 48px; height: 48px; object-fit: contain;" alt="${wp.name}" />`
                : `<span style="font-size: 22px;">${wp.icon}</span>`
            }
          </div>
        `,
        iconSize: [58, 58],
        iconAnchor: [29, 29]
      });

      L.marker([wp.lat, wp.lng], { icon: wpIcon })
        .on('click', () => onSelectWaypoint(wp, inRange, Math.round(dist)))
        .addTo(group);
    });

    // Traveling Trainers — High Visibility + NEW Dex Target Badges + Staggered Bob!
    spawns.forEach((sp, sIdx) => {
      const dist = getDistanceMeters(playerPos.lat, playerPos.lng, sp.lat, sp.lng);
      const inRange = dist <= interactionRadius;
      const ace = sp.party[sp.party.length - 1];
      const disguiseMatches = disguise.effectiveClasses.includes(sp.archetype.category);
      const isNewDexTarget = !snaggedDex[ace.dexNr];
      const bobClass = !motionPaused ? 'map-pin-bob' : '';
      const bobDelay = `${(sIdx * 0.34).toFixed(2)}s`;

      const trIcon = L.divIcon({
        className: 'rocket-trainer-marker',
        html: `
          <div class="${bobClass}" style="
            --bob-delay: ${bobDelay};
            position: relative;
            width: 68px;
            height: 68px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          ">
            <div style="
              width: 56px;
              height: 56px;
              border-radius: 50%;
              background: radial-gradient(circle, rgba(28, 20, 48, 0.96), rgba(9, 7, 16, 0.98));
              border: 2.5px solid ${sp.auraColor};
              box-shadow: 0 0 ${inRange ? '20px' : '9px'} ${sp.auraColor};
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
            ">
              <img src="${sp.archetype.sprite}" style="width: 48px; height: 48px; object-fit: contain;" alt="${sp.archetype.name}" />
            </div>
            <img src="${ace.species.spriteUrl}" style="
              position: absolute;
              bottom: 0;
              right: -2px;
              width: 28px;
              height: 28px;
              border-radius: 50%;
              background: #090710;
              border: 1.5px solid ${isNewDexTarget ? '#34d399' : sp.auraColor};
              object-fit: contain;
            " alt="${ace.species.name}" />
            ${
              isNewDexTarget
                ? `<span style="
                    position: absolute;
                    bottom: -4px;
                    left: -2px;
                    background: #065f46;
                    color: #6ee7b7;
                    border: 1px solid #34d399;
                    border-radius: 8px;
                    font-size: 7.5px;
                    font-weight: 900;
                    padding: 1px 4px;
                  ">NEW!</span>`
                : ''
            }
            ${
              sp.archetype.isOnlyPokemon
                ? `<span style="
                    position: absolute;
                    top: -4px;
                    left: -4px;
                    background: #7f1d1d;
                    color: #fde047;
                    border: 1px solid #fbbf24;
                    border-radius: 8px;
                    font-size: 8px;
                    font-weight: 800;
                    padding: 1px 4px;
                  ">1P💔</span>`
                : ''
            }
            ${
              disguiseMatches
                ? `<span style="
                    position: absolute;
                    top: -4px;
                    right: -4px;
                    background: #065f46;
                    color: #6ee7b7;
                    border: 1px solid #10b981;
                    border-radius: 8px;
                    font-size: 8px;
                    font-weight: 800;
                    padding: 1px 4px;
                  ">🎭!</span>`
                : ''
            }
          </div>
        `,
        iconSize: [68, 68],
        iconAnchor: [34, 34]
      });

      L.marker([sp.lat, sp.lng], { icon: trIcon })
        .on('click', () => onSelectSpawn(sp, inRange, Math.round(dist)))
        .addTo(group);
    });
  }, [spawns, waypoints, playerPos, disguise, snaggedDex, interactionRadius, motionPaused, onSelectSpawn, onSelectWaypoint]);

  const nudgeStep = (dLat: number, dLng: number) => {
    sounds.playUiTap();
    onMovePlayer(playerPos.lat + dLat, playerPos.lng + dLng);
  };

  // Darkness Eclipse vignette intensity scales with worldDarknessIndex (0..100)
  const eclipseOpacity = Math.min(0.46, 0.1 + (worldDarknessIndex / 100) * 0.36);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Dynamic World-Shifting-to-Dark Atmospheric Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 380,
          background: `radial-gradient(circle at 50% 50%, transparent 48%, rgba(136, 19, 55, ${eclipseOpacity}) 100%)`
        }}
      />

      {/* TOP ROCKET OPERATIVE HUD */}
      <div
        className="glass-panel game-chrome"
        style={{
          position: 'absolute',
          top: 'calc(var(--safe-top) + 6px)',
          left: '10px',
          right: '10px',
          maxWidth: '540px',
          margin: '0 auto',
          padding: '9px 12px',
          zIndex: 450,
          display: 'flex',
          flexDirection: 'column',
          gap: '7px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          {/* Rank & Favor */}
          <button
            type="button"
            onClick={onOpenSagaHQ}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'none',
              border: 'none',
              color: '#f8fafc',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <img
              src="/sprites/items/executive_crest.png"
              alt="Rank Crest"
              style={{ width: '34px', height: '34px', objectFit: 'contain' }}
            />
            <div>
              <div className="font-display" style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fda4af' }}>
                RANK {rankInfo.rank}: {rankInfo.title.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.67rem', color: '#cbd5e1' }}>
                👑 {giovanniFavor}
                {nextRank ? ` / ${nextRank.minFavor}` : ' (MAX)'} • 🌑 {worldDarknessIndex}%
                {wantedHeat > 0 ? ` • 🚓 Heat ${wantedHeat}%` : ''}
              </div>
            </div>
          </button>

          {/* Resources */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                padding: '3px 8px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                fontSize: '0.72rem',
                fontWeight: 800,
                color: '#7dd3fc'
              }}
            >
              ⚡ {snagEnergy}
            </span>
            <span
              style={{
                padding: '3px 8px',
                borderRadius: '999px',
                background: 'rgba(251, 191, 36, 0.15)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                fontSize: '0.72rem',
                fontWeight: 800,
                color: '#fde047'
              }}
            >
              💴 {credits}
            </span>
          </div>
        </div>

        {/* Conscience Meter Bar (Shadow <-> Humanity) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.64rem', color: '#c084fc', fontWeight: 700 }}>🌑 Ruthless</span>
          <div
            style={{
              flex: 1,
              height: '6px',
              borderRadius: '999px',
              background: 'linear-gradient(90deg, #9333ea 0%, #e11d48 50%, #38bdf8 100%)',
              position: 'relative'
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-3px',
                left: `calc(${Math.min(100, Math.max(0, humanityScore))}% - 6px)`,
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: '#ffffff',
                border: '2px solid #090710',
                boxShadow: '0 0 8px #fff'
              }}
            />
          </div>
          <span style={{ fontSize: '0.64rem', color: getHeartRole(humanityScore).color, fontWeight: 700, whiteSpace: 'nowrap' }}>
            {getHeartRole(humanityScore).badge} {getHeartRole(humanityScore).label} · {humanityScore}
          </span>
        </div>
      </div>

      {/* LEFT FLOATING ACTION STACK: Disguise Quick-Switch + Saga HQ + Partner */}
      <div
        className="game-chrome"
        style={{
          position: 'absolute',
          left: '12px',
          bottom: 'calc(var(--safe-bottom) + 84px)',
          zIndex: 450,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        {/* Partner Buddy Pill */}
        {partnerPokemon && partnerSpecies && (
          <button
            type="button"
            onClick={onOpenHideout}
            className="glass-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '5px 10px 5px 6px',
              borderRadius: '999px',
              color: '#f8fafc',
              cursor: 'pointer',
              border: '1.5px solid rgba(251, 113, 133, 0.5)'
            }}
          >
            <img
              src={partnerSpecies.spriteUrl}
              onError={(e) => {
                e.currentTarget.src = partnerSpecies.fallbackSpriteUrl;
              }}
              alt={partnerSpecies.name}
              style={{ width: '32px', height: '32px', objectFit: 'contain' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                {partnerPokemon.nickname || partnerSpecies.name}
              </div>
              <div style={{ fontSize: '0.6rem', color: '#94a3b8' }}>
                {(buddyProgressKm * 1000).toFixed(0)}/1000m Candy
              </div>
            </div>
          </button>
        )}

        {/* Active Disguise Button with Live Costume Sprite */}
        <button
          type="button"
          onClick={onOpenDisguiseWardrobe}
          className="glass-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 12px 5px 6px',
            borderRadius: '999px',
            color: '#f8fafc',
            cursor: 'pointer',
            border: '1.5px solid rgba(16, 185, 129, 0.55)'
          }}
        >
          <img
            src={disguise.sprite}
            alt={disguise.name}
            style={{ width: '34px', height: '34px', objectFit: 'contain' }}
          />
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '0.62rem', color: '#6ee7b7', fontWeight: 800 }}>DISGUISE</div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {disguise.name}
            </div>
          </div>
        </button>

        {/* Special Heist Operations Button */}
        <button
          type="button"
          onClick={onOpenHeists}
          className="btn-secondary"
          style={{
            padding: '8px 13px',
            fontSize: '0.73rem',
            borderColor: 'rgba(251, 191, 36, 0.55)',
            color: '#fde047',
            justifyContent: 'flex-start'
          }}
        >
          🚢 SPECIAL HEISTS (3)
        </button>

        {/* Giovanni Saga Button */}
        <button
          type="button"
          onClick={onOpenSagaHQ}
          className="btn-rocket"
          style={{ padding: '8px 13px', fontSize: '0.73rem', position: 'relative' }}
        >
          <Crown size={15} /> SAGA HQ
          {availableSagaCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                background: '#fbbf24',
                color: '#090710',
                fontSize: '10px',
                fontWeight: 900,
                padding: '1px 6px',
                borderRadius: '999px'
              }}
            >
              {availableSagaCount}!
            </span>
          )}
        </button>
      </div>

      {/* RIGHT FLOATING CONTROLS: Drive Mode, Sound & Virtual Scout Pad */}
      <div
        className="game-chrome"
        style={{
          position: 'absolute',
          right: '12px',
          bottom: 'calc(var(--safe-bottom) + 84px)',
          zIndex: 450,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px'
        }}
      >
        {activeLureTimeLeft > 0 && (
          <div
            className="glass-card"
            style={{ padding: '4px 9px', fontSize: '0.68rem', color: '#e9d5ff', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Radio size={12} /> Beacon {Math.ceil(activeLureTimeLeft / 60)}m
          </div>
        )}

        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={onToggleMotion}
            className="btn-secondary"
            aria-label={motionPaused ? 'Play animations' : 'Pause animations'}
            title={motionPaused ? 'Play animations' : 'Pause animations'}
            style={{ width: '38px', height: '38px', padding: 0 }}
          >
            {motionPaused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="btn-secondary"
            aria-label={soundEnabled ? 'Mute audio' : 'Unmute audio'}
            style={{ width: '38px', height: '38px', padding: 0 }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            type="button"
            onClick={onToggleDriveMode}
            className="btn-secondary"
            aria-label="Toggle Passenger Radar Boost"
            style={{
              height: '38px',
              padding: '0 10px',
              fontSize: '0.7rem',
              borderColor: driveMode ? '#fbbf24' : undefined,
              color: driveMode ? '#fde047' : undefined
            }}
          >
            <Car size={15} /> {driveMode ? '140m' : '90m'}
          </button>
        </div>

        {/* Compact 4-Way Street Patrol Pad */}
        <div
          className="glass-card"
          style={{
            padding: '5px',
            borderRadius: '18px',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 28px)',
            gridTemplateRows: 'repeat(3, 28px)',
            gap: '2px',
            alignItems: 'center',
            justifyItems: 'center'
          }}
        >
          <div />
          <button
            type="button"
            aria-label="Patrol North"
            onClick={() => nudgeStep(0.00028, 0)}
            style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(225,29,72,0.22)', border: '1px solid rgba(251,113,133,0.4)', color: '#fff', cursor: 'pointer', fontSize: '11px' }}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="Patrol West"
            onClick={() => nudgeStep(0, -0.00034)}
            style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(225,29,72,0.22)', border: '1px solid rgba(251,113,133,0.4)', color: '#fff', cursor: 'pointer', fontSize: '11px' }}
          >
            ◀
          </button>
          <Compass size={14} color="#fb7185" />
          <button
            type="button"
            aria-label="Patrol East"
            onClick={() => nudgeStep(0, 0.00034)}
            style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(225,29,72,0.22)', border: '1px solid rgba(251,113,133,0.4)', color: '#fff', cursor: 'pointer', fontSize: '11px' }}
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            aria-label="Patrol South"
            onClick={() => nudgeStep(-0.00028, 0)}
            style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(225,29,72,0.22)', border: '1px solid rgba(251,113,133,0.4)', color: '#fff', cursor: 'pointer', fontSize: '11px' }}
          >
            ▼
          </button>
          <div />
        </div>
      </div>
    </div>
  );
}
