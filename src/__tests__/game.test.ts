import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getHeartRole, getNextHeartShift } from '../services/heartEngine';
import { getShadowStage, SHADOW_STAGE_META } from '../services/shadowSurgeEngine';
import { getSpriteSheetForAsset, getSnagSequenceSheet } from '../services/pokedexService';
import rawPokedex from '../data/rocketPokedex.json';

const pub = (p: string) => path.join(process.cwd(), 'public', p);

describe('Heart roles', () => {
  it('maps Heart score to role', () => {
    expect(getHeartRole(0).id).toBe('enforcer');
    expect(getHeartRole(30).id).toBe('enforcer');
    expect(getHeartRole(31).id).toBe('trickster');
    expect(getHeartRole(69).id).toBe('trickster');
    expect(getHeartRole(70).id).toBe('soft_rogue');
  });
  it('reports distance to next role', () => {
    expect(getNextHeartShift(20)?.delta).toBe(11);
    expect(getNextHeartShift(50)?.toward.id).toBe('soft_rogue');
    expect(getNextHeartShift(90)).toBeNull();
  });
});

describe('Shadow stages', () => {
  it('escalates ATK and has a final stage', () => {
    expect(SHADOW_STAGE_META[1].atkMult).toBeGreaterThan(SHADOW_STAGE_META[0].atkMult);
    expect(SHADOW_STAGE_META[3].nextCostShards).toBeNull();
  });
  it('derives stage from legacy flag', () => {
    expect(getShadowStage({ dexNr: 25, isShadowBoosted: true })).toBe(1);
    expect(getShadowStage({ dexNr: 25, isShadowBoosted: false })).toBe(0);
    expect(getShadowStage({ dexNr: 1500, isShadowBoosted: false })).toBe(3);
  });
});

describe('Assets', () => {
  it('has 252 species', () => expect((rawPokedex as unknown[]).length).toBe(252));
  it('every mapped sprite sheet exists on disk', () => {
    const sprites = fs.readdirSync(pub('sprites/operatives')).map((f) => `/sprites/operatives/${f}`);
    for (const s of sprites) {
      const sheet = getSpriteSheetForAsset(s);
      if (sheet) expect(fs.existsSync(pub(sheet)), sheet).toBe(true);
    }
    for (const b of ['snag_ball_mk1', 'snag_ball_ultra', 'snag_ball_phantom']) {
      expect(fs.existsSync(pub(getSnagSequenceSheet(b)))).toBe(true);
    }
  });
});
