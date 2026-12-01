import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  createInitialGameState,
  createStarterPartner,
  loadActiveSpawns,
  loadGameState,
  saveActiveSpawns,
  saveGameState
} from './services/storageService';
import {
  createEncounterFromArchetype,
  generateTrainerSpawns,
  generateWaypoints,
  getDistanceMeters
} from './services/locationService';
import { getPokemonByDex } from './services/pokedexService';
import { getPowerUpCost } from './services/pokemonGrindEngine';
import { getShadowMeta, rollSnagShadowStage, ShadowStage } from './services/shadowSurgeEngine';
import { DISGUISES, OPERATIVES } from './data/operativesData';
import { GADGET_RECIPES, ROCKET_ITEMS } from './data/itemsData';
import { getRankFromFavor } from './data/sagaData';
import { sounds } from './services/soundService';
import { motionService } from './services/motionService';
import {
  ActiveTrainerPokemon,
  CapturedPokemon,
  ConscienceChoiceType,
  EmotionalState,
  GameState,
  HeistOperation,
  SagaBranchChoice,
  SagaChapter,
  ToastNotification,
  TrainerEncounterSpawn,
  Waypoint
} from './types';

import MapEngine from './components/MapEngine';
import OperativeSelect from './components/OperativeSelect';
import DisguiseWardrobeModal from './components/DisguiseWardrobeModal';
import TrainerEncounterModal from './components/TrainerEncounterModal';
import RocketHideout from './components/RocketHideout';
import SagaHeadquartersModal from './components/SagaHeadquartersModal';
import HeistOperationsModal from './components/HeistOperationsModal';
import RocketDex from './components/RocketDex';
import WaypointAndRaidModal from './components/WaypointAndRaidModal';
import PokecenterMischiefModal from './components/PokecenterMischiefModal';
import { MissionDirectivesView, Navigation, SettingsView, ToastBanner } from './components/NavigationAndChrome';

// Default starting coordinates (Celadon / Viridian urban hub fallback before GPS locks)
const DEFAULT_LAT = 40.7128;
const DEFAULT_LNG = -74.006;

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => loadGameState());
  const [playerPos, setPlayerPos] = useState<{ lat: number; lng: number }>({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
  const [spawns, setSpawns] = useState<TrainerEncounterSpawn[]>([]);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [currentTab, setCurrentTab] = useState<string>('map');

  // Modals
  const [showOperativeSelect, setShowOperativeSelect] = useState<boolean>(!gameState.hasChosenOperative);
  const [showWardrobe, setShowWardrobe] = useState<boolean>(false);
  const [showSagaHQ, setShowSagaHQ] = useState<boolean>(false);
  const [showHeists, setShowHeists] = useState<boolean>(false);
  const [heistStageProgress, setHeistStageProgress] = useState<Record<string, number>>({});
  const [activeHeistContext, setActiveHeistContext] = useState<{
    heist: HeistOperation;
    stageIdx: number;
  } | null>(null);
  const [activeEncounter, setActiveEncounter] = useState<TrainerEncounterSpawn | null>(null);
  const [activeWaypointState, setActiveWaypointState] = useState<{
    wp: Waypoint;
    inRange: boolean;
    distMeters: number;
  } | null>(null);

  const [toast, setToast] = useState<ToastNotification | null>(null);
  const lastPosRef = useRef<{ lat: number; lng: number }>(playerPos);
  const lastSpawnAnchorRef = useRef<{ lat: number; lng: number }>(playerPos);

  const showToast = useCallback((title: string, message: string, type: ToastNotification['type'] = 'info') => {
    setToast({ id: `t_${Date.now()}`, title, message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist GameState
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    sounds.toggleSound(gameState.settings.soundEnabled);
  }, [gameState.settings.soundEnabled]);

  useEffect(() => {
    document.body.classList.toggle('battery-saver', Boolean(gameState.settings.batterySaver));
  }, [gameState.settings.batterySaver]);

  useEffect(() => {
    document.body.classList.toggle('motion-paused', Boolean(gameState.settings.motionPaused));
  }, [gameState.settings.motionPaused]);

  const rankInfo = getRankFromFavor(gameState.giovanniFavor);
  const operative = OPERATIVES.find((o) => o.id === gameState.operativeId) || OPERATIVES[0];
  const disguise = DISGUISES.find((d) => d.id === gameState.equippedDisguiseId) || DISGUISES[0];

  const squad: CapturedPokemon[] = gameState.hideoutRoster.filter((m) =>
    gameState.squadInstanceIds.includes(m.instanceId)
  );
  const effectiveSquad = squad.length > 0 ? squad : [gameState.hideoutRoster[0]];
  const partnerPokemon =
    gameState.hideoutRoster.find((m) => m.instanceId === gameState.partnerInstanceId) || effectiveSquad[0] || null;

  // Initial Spawns & Waypoints
  useEffect(() => {
    const stored = loadActiveSpawns().filter(
      (s) => s && !gameState.attemptedSpawns[s.id] && s.expiresAt > Date.now()
    );
    if (stored.length >= 6) {
      setSpawns(stored);
    } else {
      const fresh = generateTrainerSpawns(
        playerPos.lat,
        playerPos.lng,
        10,
        rankInfo.maxEncounterTier,
        gameState.snaggedDex,
        gameState.wantedHeat || 0
      );
      setSpawns(fresh);
      saveActiveSpawns(fresh);
    }
    setWaypoints(generateWaypoints(playerPos.lat, playerPos.lng));
  }, []);

  // Live GPS Watcher
  useEffect(() => {
    if (!navigator.geolocation || gameState.settings.useVirtualGPS) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        handleMovePlayer(latitude, longitude);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gameState.settings.useVirtualGPS]);

  // Device Motion Step Listener
  useEffect(() => {
    motionService.startListening(() => accumulateDistance(0.0008));
    return () => motionService.stopListening();
  }, []);

  const accumulateDistance = (kmDelta: number) => {
    if (kmDelta <= 0) return;
    setGameState((prev) => {
      const nextTotal = +(prev.totalKmWalked + kmDelta).toFixed(3);
      let nextBuddy = +(prev.buddyKmProgress + kmDelta).toFixed(3);
      const nextCandies = { ...prev.candiesByDex };
      const nextInv = { ...prev.inventory };

      if (nextBuddy >= 1.0 && prev.partnerInstanceId) {
        nextBuddy = +(nextBuddy - 1.0).toFixed(3);
        const buddy = prev.hideoutRoster.find((m) => m.instanceId === prev.partnerInstanceId);
        if (buddy) {
          nextCandies[buddy.dexNr] = (nextCandies[buddy.dexNr] || 0) + 3;
          nextInv.snag_energy = Math.min(120, (nextInv.snag_energy || 0) + 15);
          showToast('Partner Patrol Bonus!', 'Walked 1.0 km! Found +3 Species Candy & +15⚡ Gauntlet Charge!', 'success');
        }
      }

      return {
        ...prev,
        totalKmWalked: nextTotal,
        buddyKmProgress: nextBuddy,
        candiesByDex: nextCandies,
        inventory: nextInv,
        stats: { ...prev.stats, kmWalked: nextTotal }
      };
    });
  };

  const handleMovePlayer = (lat: number, lng: number) => {
    const dMeters = getDistanceMeters(lastPosRef.current.lat, lastPosRef.current.lng, lat, lng);
    lastPosRef.current = { lat, lng };
    setPlayerPos({ lat, lng });

    if (dMeters >= 2 && dMeters <= 600) {
      accumulateDistance(dMeters / 1000);
    }

    // Refresh spawns & waypoints if player moved > 110m from spawn anchor
    const anchorDist = getDistanceMeters(lastSpawnAnchorRef.current.lat, lastSpawnAnchorRef.current.lng, lat, lng);
    if (anchorDist > 110) {
      lastSpawnAnchorRef.current = { lat, lng };
      const fresh = generateTrainerSpawns(
        lat,
        lng,
        10,
        rankInfo.maxEncounterTier,
        gameState.snaggedDex,
        gameState.wantedHeat || 0
      );
      setSpawns(fresh);
      saveActiveSpawns(fresh);
      setWaypoints(generateWaypoints(lat, lng));
    }
  };

  // Confirm Operative Selection
  const handleConfirmOperative = (opId: string) => {
    setGameState((prev) => {
      const isNew = !prev.hasChosenOperative;
      if (!isNew) {
        return { ...prev, operativeId: opId, hasChosenOperative: true };
      }
      const starter = createStarterPartner(opId);
      const op = OPERATIVES.find((o) => o.id === opId) || OPERATIVES[0];
      return {
        ...prev,
        operativeId: opId,
        hasChosenOperative: true,
        partnerInstanceId: starter.instanceId,
        squadInstanceIds: [starter.instanceId],
        hideoutRoster: [starter],
        candiesByDex: { [starter.dexNr]: 15 },
        seenDex: { [starter.dexNr]: 1 },
        snaggedDex: { [starter.dexNr]: 1 },
        inventory: {
          ...prev.inventory,
          [op.startingGadget]: (prev.inventory[op.startingGadget] || 0) + 2
        }
      };
    });
    setShowOperativeSelect(false);
    showToast('Welcome to Team Rocket: Reborn!', 'Check your Disguise before ambushing Traveling Trainers!', 'shadow');
  };

  // Consume Inventory Item
  const handleConsumeItem = (itemId: string, qty: number = 1) => {
    setGameState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        [itemId]: Math.max(0, (prev.inventory[itemId] || 0) - qty)
      }
    }));
  };

  // Complete Trainer Encounter (Snag / Extort / Mercy / Walked Away / Lost)
  const handleCompleteEncounter = (res: {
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
  }) => {
    const enc = activeEncounter;
    setActiveEncounter(null);
    if (!enc) return;

    // Remove resolved spawn & backfill if low
    setSpawns((prev) => {
      const remaining = prev.filter((s) => s.id !== res.spawnId);
      if (remaining.length < 5) {
        const more = generateTrainerSpawns(
          playerPos.lat,
          playerPos.lng,
          6,
          rankInfo.maxEncounterTier,
          gameState.snaggedDex,
          gameState.wantedHeat || 0
        );
        const merged = [...remaining, ...more];
        saveActiveSpawns(merged);
        return merged;
      }
      saveActiveSpawns(remaining);
      return remaining;
    });

    setGameState((prev) => {
      const nextSeen = { ...prev.seenDex };
      enc.party.forEach((p) => {
        nextSeen[p.dexNr] = (nextSeen[p.dexNr] || 0) + 1;
      });

      const nextSnagged = { ...prev.snaggedDex };
      const nextRoster = [...prev.hideoutRoster];
      const nextSquad = [...prev.squadInstanceIds];
      const nextCandies = { ...prev.candiesByDex };
      const nextMoral = [...prev.moralHistory];

      if (res.outcome === 'snag' && res.snaggedPokemon) {
        const target = res.snaggedPokemon;
        const initialShadowStage: ShadowStage = res.infuseShadowOnSnag
          ? 1
          : rollSnagShadowStage(prev.worldDarknessIndex, Boolean(res.usedShadowSurge));

        const emotionalState: EmotionalState =
          enc.archetype.moralWeight === 'arrogant_jerk'
            ? 'liberated'
            : enc.archetype.isOnlyPokemon
            ? 'homesick'
            : initialShadowStage >= 1
            ? 'shadow_overclocked'
            : 'reconciled';

        const newMon: CapturedPokemon = {
          instanceId: `snag_${target.dexNr}_${Date.now()}`,
          dexNr: target.dexNr,
          nickname: target.nickname,
          cp: target.cp + (res.infuseShadowOnSnag ? 45 : 0),
          isShiny: target.isShiny,
          emotionalState,
          isShadowBoosted: initialShadowStage >= 1,
          shadowStage: initialShadowStage,
          trustLevel: emotionalState === 'liberated' ? 4 : emotionalState === 'homesick' ? 1 : 2,
          trustXP: 0,
          capturedAt: Date.now(),
          originStory: {
            trainerName: enc.archetype.name,
            trainerClass: enc.archetype.trainerClass,
            wasOnlyPokemon: enc.archetype.isOnlyPokemon,
            moralWeight: enc.archetype.moralWeight,
            note: enc.archetype.isOnlyPokemon
              ? `Taken from ${enc.archetype.name} (Only Pokémon).`
              : `Snagged from ${enc.archetype.name}.`
          },
          quickMoveId: target.species.quickMoves[0]?.id || 'TACKLE_FAST',
          chargedMoveId: target.species.chargedMoves[0]?.id || 'STRUGGLE',
          timesFed: 0,
          timesTrained: 0,
          kmWalked: 0
        };

        nextRoster.push(newMon);
        if (nextSquad.length < 3) nextSquad.push(newMon.instanceId);
        nextSnagged[target.dexNr] = (nextSnagged[target.dexNr] || 0) + 1;
        const candyGain = prev.operativeId === 'classic_grunt_r' ? 5 : 4;
        nextCandies[target.dexNr] = (nextCandies[target.dexNr] || 0) + candyGain;
      }

      // Bonus Loyal Alley Stray from Secret Mercy!
      if (res.bonusStrayJoined) {
        const strayPool = [52, 58, 133, 198, 215, 104, 37];
        const strayDex = strayPool[Math.floor(Math.random() * strayPool.length)];
        const straySp = getPokemonByDex(strayDex);
        const strayMon: CapturedPokemon = {
          instanceId: `stray_${strayDex}_${Date.now()}`,
          dexNr: strayDex,
          nickname: null,
          cp: Math.round(straySp.maxCp * 0.36),
          isShiny: Math.random() < 0.08,
          emotionalState: 'loyal_stray',
          isShadowBoosted: false,
          trustLevel: 5,
          trustXP: 20,
          capturedAt: Date.now(),
          originStory: {
            trainerName: 'Street Alleyway Witness',
            trainerClass: 'Voluntary Recruit',
            wasOnlyPokemon: false,
            moralWeight: 'sympathetic',
            note: `Saw you spare ${enc.archetype.name} and chose to follow your hidden code of honor!`
          },
          quickMoveId: straySp.quickMoves[0]?.id || 'TACKLE_FAST',
          chargedMoveId: straySp.chargedMoves[0]?.id || 'STRUGGLE',
          timesFed: 0,
          timesTrained: 0,
          kmWalked: 0
        };
        nextRoster.push(strayMon);
        if (nextSquad.length < 3) nextSquad.push(strayMon.instanceId);
        nextSnagged[strayDex] = (nextSnagged[strayDex] || 0) + 1;
      }

      if (res.outcome === 'snag' || res.outcome === 'extort' || res.outcome === 'mercy') {
        const ace = enc.party[enc.party.length - 1];
        nextMoral.unshift({
          id: `m_${Date.now()}`,
          timestamp: Date.now(),
          trainerName: enc.archetype.name,
          trainerClass: enc.archetype.trainerClass,
          pokemonName: ace.nickname ? `${ace.nickname} (${ace.species.name})` : ace.species.name,
          pokemonDexNr: ace.dexNr,
          wasOnlyPokemon: enc.archetype.isOnlyPokemon,
          choice: res.outcome,
          summary:
            res.outcome === 'snag'
              ? `Overrode ${enc.archetype.name}'s PokéBall and claimed ${ace.species.name}.`
              : res.outcome === 'extort'
              ? `Collected 💴 ${res.creditsEarned} protection toll and spared ${enc.archetype.name}'s partner.`
              : `Dropped a secret Potion for ${enc.archetype.name} and vanished into the mist.`
        });
      }

      // Update Quests
      const nextQuests = prev.quests.map((q) => {
        if (q.id === 'q_disguise_ambush' && res.usedDisguiseSurprise && res.outcome !== 'walked_away') {
          return { ...q, current: Math.min(q.target, q.current + 1) };
        }
        if (q.id === 'q_first_snag' && res.outcome === 'snag') {
          return { ...q, current: Math.min(q.target, q.current + 1) };
        }
        if (
          q.id === 'q_moral_conscience' &&
          (res.outcome === 'mercy' || res.outcome === 'extort') &&
          enc.archetype.isOnlyPokemon
        ) {
          return { ...q, current: Math.min(q.target, q.current + 1) };
        }
        return q;
      });

      const darknessShift =
        res.outcome === 'snag' ? (enc.archetype.isOnlyPokemon ? 7 : 4) : res.outcome === 'mercy' ? -3 : 1;

      const isDefeatedJenny =
        enc.archetype.id === 'officer_jenny_patrol' && res.outcome !== 'lost' && res.outcome !== 'walked_away';
      const heatShift = isDefeatedJenny
        ? -30
        : res.outcome === 'snag'
        ? enc.archetype.isOnlyPokemon
          ? 24
          : 14
        : res.outcome === 'extort'
        ? 4
        : res.outcome === 'mercy'
        ? -5
        : 0;

      const bonusShards = res.outcome !== 'lost' && res.outcome !== 'walked_away' && prev.activeExecutiveId === 'archer' ? 2 : 1;

      return {
        ...prev,
        giovanniFavor: Math.max(0, prev.giovanniFavor + res.favorDelta),
        humanityScore: Math.min(100, Math.max(0, prev.humanityScore + res.humanityDelta)),
        worldDarknessIndex: Math.min(100, Math.max(5, prev.worldDarknessIndex + darknessShift)),
        wantedHeat: Math.min(100, Math.max(0, (prev.wantedHeat || 0) + heatShift)),
        inventory: {
          ...prev.inventory,
          ...(res.mercyGift ? { [res.mercyGift]: (prev.inventory[res.mercyGift] || 0) + 1 } : {}),
          rocket_credits: (prev.inventory.rocket_credits || 0) + res.creditsEarned,
          shadow_shards:
            res.outcome !== 'lost' && res.outcome !== 'walked_away'
              ? (prev.inventory.shadow_shards || 0) + bonusShards
              : prev.inventory.shadow_shards || 0
        },
        candiesByDex: nextCandies,
        hideoutRoster: nextRoster,
        squadInstanceIds: nextSquad,
        seenDex: nextSeen,
        snaggedDex: nextSnagged,
        attemptedSpawns: {
          ...prev.attemptedSpawns,
          [res.spawnId]: { outcome: res.outcome, timestamp: Date.now() }
        },
        moralHistory: nextMoral.slice(0, 40),
        quests: nextQuests,
        stats: {
          ...prev.stats,
          trainersDefeated:
            res.outcome !== 'lost' && res.outcome !== 'walked_away'
              ? prev.stats.trainersDefeated + 1
              : prev.stats.trainersDefeated,
          pokemonSnagged: res.outcome === 'snag' ? prev.stats.pokemonSnagged + 1 : prev.stats.pokemonSnagged,
          onlyPokemonSnagged:
            res.outcome === 'snag' && enc.archetype.isOnlyPokemon
              ? prev.stats.onlyPokemonSnagged + 1
              : prev.stats.onlyPokemonSnagged,
          trainersSpared: res.outcome === 'extort' ? prev.stats.trainersSpared + 1 : prev.stats.trainersSpared,
          secretMerciesGiven: res.outcome === 'mercy' ? prev.stats.secretMerciesGiven + 1 : prev.stats.secretMerciesGiven,
          disguiseAmbushes: res.usedDisguiseSurprise ? prev.stats.disguiseAmbushes + 1 : prev.stats.disguiseAmbushes,
          dramaticMottosRecited: res.recitedMotto ? prev.stats.dramaticMottosRecited + 1 : prev.stats.dramaticMottosRecited
        }
      };
    });

    // Advance Special Heist Operation Stage if this encounter came from a Heist!
    if (activeHeistContext && res.outcome !== 'lost' && res.outcome !== 'walked_away') {
      const { heist, stageIdx } = activeHeistContext;
      setActiveHeistContext(null);
      const nextIdx = stageIdx + 1;

      if (nextIdx >= heist.stages.length) {
        // Heist Completed! Award Grand Prize Pokemon & Bonus Loot!
        const prizeSp = getPokemonByDex(heist.completionReward.bonusDexNr);
        setHeistStageProgress((p) => ({ ...p, [heist.id]: 0 }));
        setGameState((prev) => {
          const alreadyDone = (prev.completedHeists || []).includes(heist.id);
          const prizeMon: CapturedPokemon = {
            instanceId: `heist_prize_${prizeSp.dexNr}_${Date.now()}`,
            dexNr: prizeSp.dexNr,
            nickname: heist.completionReward.bonusPokemonLabel,
            cp: Math.round(prizeSp.maxCp * 0.68),
            isShiny: Math.random() < 0.12,
            emotionalState: 'liberated',
            isShadowBoosted: false,
            trustLevel: 6,
            trustXP: 0,
            capturedAt: Date.now(),
            originStory: {
              trainerName: heist.title,
              trainerClass: heist.locationLabel,
              wasOnlyPokemon: false,
              moralWeight: 'neutral',
              note: `Claimed as Grand Syndicate Prize upon clearing all 3 stages of ${heist.title}!`
            },
            quickMoveId: prizeSp.quickMoves[0]?.id || 'TACKLE_FAST',
            chargedMoveId: prizeSp.chargedMoves[0]?.id || 'STRUGGLE',
            timesFed: 0,
            timesTrained: 0,
            kmWalked: 0
          };

          return {
            ...prev,
            completedHeists: alreadyDone ? prev.completedHeists : [...(prev.completedHeists || []), heist.id],
            giovanniFavor: prev.giovanniFavor + heist.completionReward.favor,
            inventory: {
              ...prev.inventory,
              rocket_credits: (prev.inventory.rocket_credits || 0) + heist.completionReward.credits,
              shadow_shards: (prev.inventory.shadow_shards || 0) + heist.completionReward.shadowShards
            },
            seenDex: { ...prev.seenDex, [prizeSp.dexNr]: 1 },
            snaggedDex: { ...prev.snaggedDex, [prizeSp.dexNr]: 1 },
            hideoutRoster: alreadyDone ? prev.hideoutRoster : [prizeMon, ...prev.hideoutRoster]
          };
        });
        showToast(
          `🏆 ${heist.title} Complete!`,
          `Recruited ${heist.completionReward.bonusPokemonLabel} + 💴 ${heist.completionReward.credits}!`,
          'shadow'
        );
      } else {
        setHeistStageProgress((p) => ({ ...p, [heist.id]: nextIdx }));
        setShowHeists(true);
        showToast('Heist Stage Cleared!', `Proceed to Stage ${nextIdx + 1}/${heist.stages.length}!`, 'success');
      }
    } else if (activeHeistContext) {
      setActiveHeistContext(null);
    }
  };

  // Complete Saga Chapter (Act VI awards Armored Mewtwo!)
  const handleCompleteSagaChapter = (chapter: SagaChapter, choice: SagaBranchChoice) => {
    setGameState((prev) => {
      const nextInv = { ...prev.inventory };
      nextInv.rocket_credits = (nextInv.rocket_credits || 0) + chapter.rewardCredits + choice.creditsReward;
      if (chapter.rewardItem) {
        nextInv[chapter.rewardItem.itemId] = (nextInv[chapter.rewardItem.itemId] || 0) + chapter.rewardItem.qty;
      }

      const nextRoster = [...prev.hideoutRoster];
      const nextSnagged = { ...prev.snaggedDex };

      // Act VI Vault Zero Reward: Armored Mewtwo!
      if (chapter.id === 'act_6_right_hand_of_giovanni' && !nextSnagged[1500]) {
        const mewtwoSp = getPokemonByDex(1500);
        nextRoster.unshift({
          instanceId: `armored_mewtwo_${Date.now()}`,
          dexNr: 1500,
          nickname: 'Vault-Zero Mewtwo',
          cp: 3650,
          isShiny: false,
          emotionalState: 'shadow_overclocked',
          isShadowBoosted: true,
          trustLevel: 8,
          trustXP: 0,
          capturedAt: Date.now(),
          originStory: {
            trainerName: 'Boss Giovanni',
            trainerClass: 'Supreme Underboss Coronation',
            wasOnlyPokemon: false,
            moralWeight: 'neutral',
            note: 'Entrusted directly to Giovanni\'s Right Hand upon completing the Crimson Eclipse Saga!'
          },
          quickMoveId: mewtwoSp.quickMoves[0].id,
          chargedMoveId: mewtwoSp.chargedMoves[0].id,
          timesFed: 0,
          timesTrained: 0,
          kmWalked: 0
        });
        nextSnagged[1500] = 1;
      }

      return {
        ...prev,
        completedSagaChapters: [...prev.completedSagaChapters, chapter.id],
        giovanniFavor: prev.giovanniFavor + chapter.rewardFavor + choice.favorReward,
        humanityScore: Math.min(100, Math.max(0, prev.humanityScore + choice.humanityDelta)),
        inventory: nextInv,
        hideoutRoster: nextRoster,
        snaggedDex: nextSnagged
      };
    });

    showToast('Saga Act Completed!', `${chapter.title} recorded in Viridian Command!`, 'shadow');
  };

  return (
    <main style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {currentTab === 'map' && (
        <MapEngine
          playerPos={playerPos}
          onMovePlayer={handleMovePlayer}
          spawns={spawns}
          waypoints={waypoints}
          operativeId={gameState.operativeId}
          equippedDisguiseId={gameState.equippedDisguiseId}
          partnerPokemon={partnerPokemon}
          buddyProgressKm={gameState.buddyKmProgress}
          giovanniFavor={gameState.giovanniFavor}
          humanityScore={gameState.humanityScore}
          worldDarknessIndex={gameState.worldDarknessIndex}
          wantedHeat={gameState.wantedHeat || 0}
          snaggedDex={gameState.snaggedDex}
          snagEnergy={gameState.inventory.snag_energy || 0}
          credits={gameState.inventory.rocket_credits || 0}
          completedSagaChapters={gameState.completedSagaChapters}
          driveMode={gameState.settings.driveMode}
          onToggleDriveMode={() =>
            setGameState((p) => ({ ...p, settings: { ...p.settings, driveMode: !p.settings.driveMode } }))
          }
          mapStyle={gameState.settings.mapStyle}
          soundEnabled={gameState.settings.soundEnabled}
          onToggleSound={() =>
            setGameState((p) => ({ ...p, settings: { ...p.settings, soundEnabled: !p.settings.soundEnabled } }))
          }
          motionPaused={Boolean(gameState.settings.motionPaused)}
          onToggleMotion={() =>
            setGameState((p) => ({ ...p, settings: { ...p.settings, motionPaused: !p.settings.motionPaused } }))
          }
          activeLureTimeLeft={
            gameState.activeLureUntil ? Math.max(0, Math.floor((gameState.activeLureUntil - Date.now()) / 1000)) : 0
          }
          onOpenDisguiseWardrobe={() => setShowWardrobe(true)}
          onOpenSagaHQ={() => setShowSagaHQ(true)}
          onOpenHeists={() => setShowHeists(true)}
          onOpenHideout={() => setCurrentTab('hideout')}
          onSelectSpawn={(sp, inRange, distMeters) => {
            if (!inRange) {
              // Smoothly patrol closer on tap so players can play seamlessly from home or mobile!
              handleMovePlayer(sp.lat, sp.lng);
              showToast('Approaching Target...', `Closed ${distMeters}m gap in your ${disguise.name}! Tap again or engage!`);
            }
            setActiveEncounter(sp);
          }}
          onSelectWaypoint={(wp, inRange, distMeters) => {
            setActiveWaypointState({ wp, inRange, distMeters });
          }}
        />
      )}

      {currentTab === 'hideout' && (
        <RocketHideout
          roster={gameState.hideoutRoster}
          squadIds={gameState.squadInstanceIds}
          partnerId={gameState.partnerInstanceId}
          inventory={gameState.inventory}
          candiesByDex={gameState.candiesByDex}
          workbenches={gameState.workbenches}
          motionPaused={Boolean(gameState.settings.motionPaused)}
          onToggleSquadMember={(instanceId) => {
            setGameState((prev) => {
              const exists = prev.squadInstanceIds.includes(instanceId);
              if (exists) {
                if (prev.squadInstanceIds.length <= 1) return prev;
                return { ...prev, squadInstanceIds: prev.squadInstanceIds.filter((id) => id !== instanceId) };
              }
              const next = [...prev.squadInstanceIds, instanceId].slice(-3);
              return { ...prev, squadInstanceIds: next };
            });
          }}
          onSetPartner={(instanceId) => {
            setGameState((prev) => ({ ...prev, partnerInstanceId: instanceId }));
            showToast('Map Buddy Updated!', 'Walking together earns Species Candy & Snag Charge!');
          }}
          onFeedRation={(instanceId, rationId) => {
            setGameState((prev) => {
              if ((prev.inventory[rationId] || 0) <= 0) return prev;
              const nextRoster = prev.hideoutRoster.map((m) => {
                if (m.instanceId !== instanceId) return m;
                const nextLevel = Math.min(10, m.trustLevel + 1);
                const healedState: EmotionalState =
                  m.emotionalState === 'homesick' && nextLevel >= 4 ? 'reconciled' : m.emotionalState;
                return {
                  ...m,
                  trustLevel: nextLevel,
                  emotionalState: healedState,
                  cp: m.cp + 28,
                  timesFed: m.timesFed + 1
                };
              });
              return {
                ...prev,
                inventory: { ...prev.inventory, [rationId]: prev.inventory[rationId] - 1 },
                hideoutRoster: nextRoster
              };
            });
            showToast('Warm Ration Shared!', '+1 Trust Level & +28 CP!', 'heart');
          }}
          onPowerUp={(instanceId) => {
            setGameState((prev) => {
              const target = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!target) return prev;
              const pCost = getPowerUpCost(target.cp);
              if ((prev.inventory.rocket_credits || 0) < pCost.credits) return prev;
              if ((prev.candiesByDex[target.dexNr] || 0) < pCost.candy) return prev;
              return {
                ...prev,
                inventory: { ...prev.inventory, rocket_credits: prev.inventory.rocket_credits - pCost.credits },
                candiesByDex: {
                  ...prev.candiesByDex,
                  [target.dexNr]: (prev.candiesByDex[target.dexNr] || 0) - pCost.candy
                },
                hideoutRoster: prev.hideoutRoster.map((m) => {
                  if (m.instanceId !== instanceId) return m;
                  const sp = getPokemonByDex(m.dexNr);
                  return {
                    ...m,
                    cp: Math.min(sp.maxCp, m.cp + Math.max(38, Math.round(sp.maxCp * 0.055))),
                    timesTrained: m.timesTrained + 1
                  };
                })
              };
            });
          }}
          onEvolve={(instanceId, toDexNr, candyCost) => {
            const targetSp = getPokemonByDex(toDexNr);
            setGameState((prev) => {
              const mon = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!mon) return prev;
              if ((prev.candiesByDex[mon.dexNr] || 0) < candyCost) return prev;
              const nextCandies = {
                ...prev.candiesByDex,
                [mon.dexNr]: (prev.candiesByDex[mon.dexNr] || 0) - candyCost
              };

              return {
                ...prev,
                candiesByDex: nextCandies,
                seenDex: { ...prev.seenDex, [toDexNr]: 1 },
                snaggedDex: { ...prev.snaggedDex, [toDexNr]: 1 },
                hideoutRoster: prev.hideoutRoster.map((m) =>
                  m.instanceId === instanceId
                    ? {
                        ...m,
                        dexNr: toDexNr,
                        cp: Math.min(targetSp.maxCp, Math.round(m.cp * 1.52)),
                        quickMoveId: targetSp.quickMoves[0]?.id || m.quickMoveId,
                        chargedMoveId: targetSp.chargedMoves[0]?.id || m.chargedMoveId
                      }
                    : m
                )
              };
            });
            showToast('Evolution Complete!', `Your partner evolved into ${targetSp.name}!`, 'success');
          }}
          onShadowOverclock={(instanceId) => {
            setGameState((prev) => {
              const target = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!target) return prev;
              const sMeta = getShadowMeta(target);
              if (sMeta.nextCostShards === null) return prev;
              if ((prev.inventory.shadow_shards || 0) < sMeta.nextCostShards) return prev;
              const nextStage = Math.min(3, sMeta.stage + 1) as ShadowStage;
              const sp = getPokemonByDex(target.dexNr);

              return {
                ...prev,
                inventory: { ...prev.inventory, shadow_shards: prev.inventory.shadow_shards - sMeta.nextCostShards },
                humanityScore: Math.max(0, prev.humanityScore - sMeta.humanityCost),
                worldDarknessIndex: Math.min(100, prev.worldDarknessIndex + 4),
                stats: {
                  ...prev.stats,
                  shadowInfusions: (prev.stats.shadowInfusions || 0) + 1
                },
                hideoutRoster: prev.hideoutRoster.map((m) =>
                  m.instanceId === instanceId
                    ? {
                        ...m,
                        isShadowBoosted: true,
                        shadowStage: nextStage,
                        emotionalState: 'shadow_overclocked',
                        cp: Math.min(sp.maxCp + 260, m.cp + sMeta.nextCpBoost)
                      }
                    : m
                )
              };
            });
            showToast('🌑 Shadow Surge Upgraded!', 'Dark resonance deepened!', 'shadow');
          }}
          onCalmShadow={(instanceId) => {
            setGameState((prev) => {
              const target = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!target) return prev;
              const sp = getPokemonByDex(target.dexNr);
              return {
                ...prev,
                humanityScore: Math.min(100, prev.humanityScore + 8),
                worldDarknessIndex: Math.max(5, prev.worldDarknessIndex - 3),
                hideoutRoster: prev.hideoutRoster.map((m) =>
                  m.instanceId === instanceId
                    ? {
                        ...m,
                        isShadowBoosted: false,
                        shadowStage: 0,
                        emotionalState: 'reconciled',
                        trustLevel: Math.min(10, m.trustLevel + 2),
                        cp: Math.min(sp.maxCp, m.cp + (prev.humanityScore >= 70 ? 120 : 80))
                      }
                    : m
                )
              };
            });
            showToast('🩵 Shadow Calmed!', '+80 CP & Loyal bond restored (+8 Heart).', 'heart');
          }}
          onMidnightReturnToOwner={(instanceId) => {
            setGameState((prev) => {
              const target = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!target || prev.hideoutRoster.length <= 1) return prev;
              const remaining = prev.hideoutRoster.filter((m) => m.instanceId !== instanceId);
              const nextSquad = prev.squadInstanceIds.filter((id) => id !== instanceId);
              if (nextSquad.length === 0) nextSquad.push(remaining[0].instanceId);
              const heartGain = target.originStory.wasOnlyPokemon ? 18 : 10;

              return {
                ...prev,
                hideoutRoster: remaining,
                squadInstanceIds: nextSquad,
                partnerInstanceId:
                  prev.partnerInstanceId === instanceId ? remaining[0].instanceId : prev.partnerInstanceId,
                humanityScore: Math.min(100, prev.humanityScore + heartGain),
                worldDarknessIndex: Math.max(5, prev.worldDarknessIndex - 4),
                stats: { ...prev.stats, pokemonReturnedToOwners: prev.stats.pokemonReturnedToOwners + 1 }
              };
            });
            showToast('Midnight PokéCenter Return', 'Their PokéBall was safely returned before dawn (+Humanity).', 'heart');
          }}
          onDispatchToGiovanniHQ={(instanceId) => {
            setGameState((prev) => {
              const target = prev.hideoutRoster.find((m) => m.instanceId === instanceId);
              if (!target || prev.hideoutRoster.length <= 1) return prev;
              const remaining = prev.hideoutRoster.filter((m) => m.instanceId !== instanceId);
              const nextSquad = prev.squadInstanceIds.filter((id) => id !== instanceId);
              if (nextSquad.length === 0) nextSquad.push(remaining[0].instanceId);

              return {
                ...prev,
                hideoutRoster: remaining,
                squadInstanceIds: nextSquad,
                partnerInstanceId:
                  prev.partnerInstanceId === instanceId ? remaining[0].instanceId : prev.partnerInstanceId,
                giovanniFavor: prev.giovanniFavor + 25,
                candiesByDex: {
                  ...prev.candiesByDex,
                  [target.dexNr]: (prev.candiesByDex[target.dexNr] || 0) + 3
                },
                inventory: {
                  ...prev.inventory,
                  rocket_credits: (prev.inventory.rocket_credits || 0) + 55
                },
                stats: {
                  ...prev.stats,
                  duplicatesDispatched: (prev.stats.duplicatesDispatched || 0) + 1
                }
              };
            });
            showToast(
              '📡 Dispatched to Viridian HQ!',
              'Received +3🍬 Species Candy, +25 Favor & +💴 55 Tribute!',
              'shadow'
            );
          }}
          onBuyBlackMarketItem={(itemId, cost) => {
            setGameState((prev) => {
              if ((prev.inventory.rocket_credits || 0) < cost) return prev;
              return {
                ...prev,
                inventory: {
                  ...prev.inventory,
                  rocket_credits: prev.inventory.rocket_credits - cost,
                  [itemId]: (prev.inventory[itemId] || 0) + 1
                }
              };
            });
            showToast('Contraband Acquired!', `Added 1x ${ROCKET_ITEMS[itemId]?.name || itemId} to bag.`);
          }}
          onCraftInstantOrStart={(recipeId) => {
            const rec = GADGET_RECIPES.find((r) => r.id === recipeId);
            if (!rec) return;
            setGameState((prev) => {
              const canCraft = rec.ingredients.every((ing) => (prev.inventory[ing.itemId] || 0) >= ing.quantity);
              if (!canCraft) return prev;
              const nextInv = { ...prev.inventory };
              rec.ingredients.forEach((ing) => {
                nextInv[ing.itemId] -= ing.quantity;
              });
              nextInv[rec.resultItemId] = (nextInv[rec.resultItemId] || 0) + rec.resultQty;
              return {
                ...prev,
                inventory: nextInv,
                stats: { ...prev.stats, gadgetsCrafted: prev.stats.gadgetsCrafted + 1 }
              };
            });
            showToast('Gadget Fabricated!', `Crafted ${rec.name}!`, 'success');
          }}
        />
      )}

      {currentTab === 'dex' && <RocketDex seenDex={gameState.seenDex} snaggedDex={gameState.snaggedDex} />}

      {currentTab === 'missions' && (
        <MissionDirectivesView
          quests={gameState.quests}
          stats={gameState.stats}
          onClaimQuest={(questId) => {
            setGameState((prev) => {
              const target = prev.quests.find((q) => q.id === questId);
              if (!target || target.claimed) return prev;
              const nextInv = { ...prev.inventory };
              Object.entries(target.reward).forEach(([k, v]) => {
                nextInv[k] = (nextInv[k] || 0) + v;
              });
              return {
                ...prev,
                inventory: nextInv,
                giovanniFavor: prev.giovanniFavor + 30,
                quests: prev.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q))
              };
            });
            showToast('Directive Claimed!', '+30 Giovanni Favor & Bounty Supplies!', 'success');
          }}
        />
      )}

      {currentTab === 'settings' && (
        <SettingsView
          settings={gameState.settings}
          onUpdateSettings={(patch) => setGameState((p) => ({ ...p, settings: { ...p.settings, ...patch } }))}
          onOpenOperativeSwitch={() => setShowOperativeSelect(true)}
          onResetGame={() => {
            const fresh = createInitialGameState();
            setGameState(fresh);
            setShowOperativeSelect(true);
            setCurrentTab('map');
          }}
        />
      )}

      {/* Persistent Bottom Navigation */}
      <Navigation
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        rosterCount={gameState.hideoutRoster.length}
        claimableQuests={gameState.quests.filter((q) => q.current >= q.target && !q.claimed).length}
      />

      {/* Modals */}
      {showOperativeSelect && (
        <OperativeSelect
          currentOperativeId={gameState.operativeId}
          isFirstTime={!gameState.hasChosenOperative}
          motionPaused={Boolean(gameState.settings.motionPaused)}
          onConfirmOperative={handleConfirmOperative}
          onClose={() => setShowOperativeSelect(false)}
        />
      )}

      {showWardrobe && (
        <DisguiseWardrobeModal
          equippedDisguiseId={gameState.equippedDisguiseId}
          unlockedDisguiseIds={gameState.unlockedDisguiseIds}
          credits={gameState.inventory.rocket_credits || 0}
          giovanniFavor={gameState.giovanniFavor}
          mottoLine1={gameState.customMottoLine1}
          mottoLine2={gameState.customMottoLine2}
          onEquipDisguise={(id) => {
            setGameState((p) => {
              const changed = p.equippedDisguiseId !== id;
              const nextHeat = changed ? Math.max(0, (p.wantedHeat || 0) - 30) : p.wantedHeat || 0;
              return { ...p, equippedDisguiseId: id, wantedHeat: nextHeat };
            });
            if ((gameState.wantedHeat || 0) > 0 && gameState.equippedDisguiseId !== id) {
              showToast('🎭 Fresh Cover Equipped!', 'Slipped Officer Jenny\'s APB (-30% Wanted Heat)!', 'success');
            }
          }}
          onUnlockDisguise={(id, cost) => {
            setGameState((p) => {
              if ((p.inventory.rocket_credits || 0) < cost) return p;
              return {
                ...p,
                equippedDisguiseId: id,
                unlockedDisguiseIds: [...p.unlockedDisguiseIds, id],
                inventory: { ...p.inventory, rocket_credits: p.inventory.rocket_credits - cost }
              };
            });
            showToast('New Disguise Tailored!', 'Equipped right onto the streets!');
          }}
          onSaveMotto={(l1, l2) => setGameState((p) => ({ ...p, customMottoLine1: l1, customMottoLine2: l2 }))}
          onClose={() => setShowWardrobe(false)}
        />
      )}

      {showSagaHQ && (
        <SagaHeadquartersModal
          giovanniFavor={gameState.giovanniFavor}
          humanityScore={gameState.humanityScore}
          worldDarknessIndex={gameState.worldDarknessIndex}
          activeExecutiveId={gameState.activeExecutiveId}
          completedSagaChapters={gameState.completedSagaChapters}
          moralHistory={gameState.moralHistory}
          onSelectExecutive={(id) => setGameState((p) => ({ ...p, activeExecutiveId: id }))}
          onCompleteSagaChapter={handleCompleteSagaChapter}
          onClose={() => setShowSagaHQ(false)}
        />
      )}

      {showHeists && (
        <HeistOperationsModal
          giovanniFavor={gameState.giovanniFavor}
          equippedDisguiseId={gameState.equippedDisguiseId}
          completedHeists={gameState.completedHeists || []}
          heistStageProgress={heistStageProgress}
          onOpenWardrobe={() => setShowWardrobe(true)}
          onLaunchHeistStage={(heist, stage, stageIdx) => {
            setShowHeists(false);
            setActiveHeistContext({ heist, stageIdx });
            const spawned = createEncounterFromArchetype(stage.trainerArchetypeId, playerPos.lat, playerPos.lng);
            setActiveEncounter(spawned);
          }}
          onClose={() => setShowHeists(false)}
        />
      )}

      {activeEncounter && (
        <TrainerEncounterModal
          spawn={activeEncounter}
          operative={operative}
          disguise={disguise}
          activeExecutiveId={gameState.activeExecutiveId}
          squad={effectiveSquad}
          inventory={gameState.inventory}
          mottoLine1={gameState.customMottoLine1}
          mottoLine2={gameState.customMottoLine2}
          humanityScore={gameState.humanityScore}
          motionPaused={Boolean(gameState.settings.motionPaused)}
          onConsumeItem={handleConsumeItem}
          onCompleteEncounter={handleCompleteEncounter}
          onClose={() => setActiveEncounter(null)}
        />
      )}

      {activeWaypointState &&
        (activeWaypointState.wp.type === 'pokecenter_raid' ? (
          <PokecenterMischiefModal
            waypoint={waypoints.find((w) => w.id === activeWaypointState.wp.id) || activeWaypointState.wp}
            inRange={activeWaypointState.inRange}
            distMeters={activeWaypointState.distMeters}
            operative={operative}
            squad={effectiveSquad}
            snagEnergy={gameState.inventory.snag_energy || 0}
            snaggedDex={gameState.snaggedDex}
            onConsumeEnergy={(amt) => handleConsumeItem('snag_energy', amt)}
            onTeleportNear={(lat, lng) => {
              handleMovePlayer(lat, lng);
              setActiveWaypointState((prev) => (prev ? { ...prev, inRange: true, distMeters: 5 } : null));
            }}
            onSubtlePrankSuccess={(wpId) => {
              setWaypoints((prev) =>
                prev.map((w) => (w.id === wpId ? { ...w, cooldownUntil: Date.now() + 4 * 60 * 1000 } : w))
              );
              setGameState((prev) => ({
                ...prev,
                giovanniFavor: prev.giovanniFavor + 40,
                wantedHeat: Math.min(100, (prev.wantedHeat || 0) + 15),
                inventory: {
                  ...prev.inventory,
                  hyper_potion: (prev.inventory.hyper_potion || 0) + 2,
                  rocket_credits: (prev.inventory.rocket_credits || 0) + 130
                },
                quests: prev.quests.map((q) =>
                  q.id === 'q_pokecenter_mischief' ? { ...q, current: Math.min(q.target, q.current + 1) } : q
                ),
                stats: {
                  ...prev.stats,
                  pokecentersRaided: (prev.stats.pokecentersRaided || 0) + 1
                }
              }));
              showToast(
                '😜 PokéCenter Prank Pulled!',
                'Swiped +2💊 Hyper Sprays, +💴 130 & +40 Favor (+15% Heat)!',
                'shadow'
              );
            }}
            onRaidJackpotClaimed={(data) => {
              setWaypoints((prev) =>
                prev.map((w) => (w.id === data.wpId ? { ...w, cooldownUntil: Date.now() + 6 * 60 * 1000 } : w))
              );
              setGameState((prev) => {
                const raidMon: CapturedPokemon = {
                  instanceId: `pokecenter_${data.chosenSpecies.dexNr}_${Date.now()}`,
                  dexNr: data.chosenSpecies.dexNr,
                  nickname: null,
                  cp: data.cp,
                  isShiny: Math.random() < 0.08,
                  emotionalState: 'homesick',
                  isShadowBoosted: false,
                  trustLevel: 2,
                  trustXP: 0,
                  capturedAt: Date.now(),
                  originStory: {
                    trainerName: 'Pokémon Center Recovery Tray',
                    trainerClass: 'Officer Jenny K-9 Raid',
                    wasOnlyPokemon: false,
                    moralWeight: 'sympathetic',
                    note: `Swiped right off Nurse Joy's healing machine after outmaneuvering Officer Jenny's K-9 unit!`
                  },
                  quickMoveId: data.chosenSpecies.quickMoves[0]?.id || 'TACKLE_FAST',
                  chargedMoveId: data.chosenSpecies.chargedMoves[0]?.id || 'STRUGGLE',
                  timesFed: 0,
                  timesTrained: 0,
                  kmWalked: 0
                };
                const nextSquad = [...prev.squadInstanceIds];
                if (nextSquad.length < 3) nextSquad.push(raidMon.instanceId);

                return {
                  ...prev,
                  giovanniFavor: prev.giovanniFavor + data.favor,
                  humanityScore: Math.max(0, prev.humanityScore - data.humanityLoss),
                  worldDarknessIndex: Math.min(100, prev.worldDarknessIndex + 8),
                  wantedHeat: Math.min(100, (prev.wantedHeat || 0) + data.heatGain),
                  inventory: {
                    ...prev.inventory,
                    rocket_credits: (prev.inventory.rocket_credits || 0) + data.credits,
                    shadow_shards: (prev.inventory.shadow_shards || 0) + 2
                  },
                  candiesByDex: {
                    ...prev.candiesByDex,
                    [data.chosenSpecies.dexNr]: (prev.candiesByDex[data.chosenSpecies.dexNr] || 0) + 6
                  },
                  seenDex: { ...prev.seenDex, [data.chosenSpecies.dexNr]: 1 },
                  snaggedDex: {
                    ...prev.snaggedDex,
                    [data.chosenSpecies.dexNr]: (prev.snaggedDex[data.chosenSpecies.dexNr] || 0) + 1
                  },
                  hideoutRoster: [raidMon, ...prev.hideoutRoster],
                  squadInstanceIds: nextSquad,
                  quests: prev.quests.map((q) =>
                    q.id === 'q_pokecenter_mischief' ? { ...q, current: Math.min(q.target, q.current + 1) } : q
                  ),
                  stats: {
                    ...prev.stats,
                    pokecentersRaided: (prev.stats.pokecentersRaided || 0) + 1,
                    pokemonSnagged: prev.stats.pokemonSnagged + 1
                  }
                };
              });
              showToast(
                `🚨 PokéCenter Heist Jackpot!`,
                `Swiped ${data.chosenSpecies.name} (CP ${data.cp}) + 💴 ${data.credits} (+35% Police Heat)!`,
                'shadow'
              );
            }}
            onClose={() => setActiveWaypointState(null)}
          />
        ) : (
          <WaypointAndRaidModal
            waypoint={waypoints.find((w) => w.id === activeWaypointState.wp.id) || activeWaypointState.wp}
            inRange={activeWaypointState.inRange}
            distMeters={activeWaypointState.distMeters}
            squad={effectiveSquad}
            snagEnergy={gameState.inventory.snag_energy || 0}
            onConsumeEnergy={(amt) => handleConsumeItem('snag_energy', amt)}
            onTeleportNear={(lat, lng) => {
              handleMovePlayer(lat, lng);
              setActiveWaypointState((prev) => (prev ? { ...prev, inRange: true, distMeters: 5 } : null));
            }}
            onOpenBlackMarket={() => setCurrentTab('hideout')}
            onHijackSuccess={(wpId, loot) => {
              setWaypoints((prev) =>
                prev.map((w) => (w.id === wpId ? { ...w, cooldownUntil: Date.now() + 3 * 60 * 1000 } : w))
              );
              setGameState((prev) => {
                const nextInv = { ...prev.inventory };
                Object.entries(loot).forEach(([k, v]) => {
                  nextInv[k] = k === 'snag_energy' ? Math.min(120, (nextInv[k] || 0) + v) : (nextInv[k] || 0) + v;
                });
                return {
                  ...prev,
                  inventory: nextInv,
                  quests: prev.quests.map((q) =>
                    q.id === 'q_hijack_stops' ? { ...q, current: Math.min(q.target, q.current + 1) } : q
                  ),
                  stats: { ...prev.stats, pokestopsHijacked: prev.stats.pokestopsHijacked + 1 }
                };
              });
            }}
            onGymRaidSnagSuccess={(wpId, dexNr, cp, leaderName) => {
              const sp = getPokemonByDex(dexNr);
              setWaypoints((prev) =>
                prev.map((w) => (w.id === wpId ? { ...w, cooldownUntil: Date.now() + 8 * 60 * 1000 } : w))
              );
              setGameState((prev) => {
                const bossMon: CapturedPokemon = {
                  instanceId: `gym_${dexNr}_${Date.now()}`,
                  dexNr,
                  nickname: null,
                  cp,
                  isShiny: Math.random() < 0.1,
                  emotionalState: 'liberated',
                  isShadowBoosted: false,
                  trustLevel: 4,
                  trustXP: 0,
                  capturedAt: Date.now(),
                  originStory: {
                    trainerName: leaderName,
                    trainerClass: 'Indigo Gym Bastion Raid',
                    wasOnlyPokemon: false,
                    moralWeight: 'rival_hunter',
                    note: `Captured during a high-stakes Gym Bastion heist against ${leaderName}!`
                  },
                  quickMoveId: sp.quickMoves[0]?.id || 'TACKLE_FAST',
                  chargedMoveId: sp.chargedMoves[0]?.id || 'STRUGGLE',
                  timesFed: 0,
                  timesTrained: 0,
                  kmWalked: 0
                };
                return {
                  ...prev,
                  giovanniFavor: prev.giovanniFavor + 120,
                  worldDarknessIndex: Math.min(100, prev.worldDarknessIndex + 6),
                  wantedHeat: Math.min(100, (prev.wantedHeat || 0) + 18),
                  seenDex: { ...prev.seenDex, [dexNr]: 1 },
                  snaggedDex: { ...prev.snaggedDex, [dexNr]: 1 },
                  hideoutRoster: [bossMon, ...prev.hideoutRoster],
                  stats: {
                    ...prev.stats,
                    gymsRaided: prev.stats.gymsRaided + 1,
                    pokemonSnagged: prev.stats.pokemonSnagged + 1
                  }
                };
              });
            }}
            onClose={() => setActiveWaypointState(null)}
          />
        ))}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
