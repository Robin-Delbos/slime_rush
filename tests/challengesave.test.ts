import { describe, expect, it } from 'vitest';
import { openFreeChests } from '../src/chests';
import { refreshPeriods, applyReport, dailyViews } from '../src/challenges';
import { SAVE_KEY, defaultSave, exportSave, importSave, loadSave, type StorageLike } from '../src/meta';
import { makeRng } from '../src/rng';

function storageWith(value: unknown): StorageLike {
  const data = new Map<string, string>([[SAVE_KEY, JSON.stringify(value)]]);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('openFreeChests : coffres offerts', () => {
  it('ouvre N coffres sans toucher à l\'or', () => {
    const save = defaultSave();
    save.gold = 123;
    const rewards = openFreeChests(save, 5, makeRng(1));
    expect(rewards.length).toBe(5);
    // L'or ne baisse jamais ; il peut monter si un coffre contient des pièces.
    const coins = rewards.reduce((n, r) => n + (r.type === 'coins' ? r.amount : 0), 0);
    expect(save.gold).toBe(123 + coins);
  });

  it('va jusqu\'à 20 coffres, sans jamais donner deux fois le même objet', () => {
    const save = defaultSave();
    const rewards = openFreeChests(save, 20, makeRng(11));
    expect(rewards.length).toBe(20);
    const items = rewards.filter((r) => r.type !== 'coins').map((r) => JSON.stringify(r));
    expect(new Set(items).size).toBe(items.length);
  });

  it('0 coffre ou moins : rien', () => {
    const save = defaultSave();
    expect(openFreeChests(save, 0, makeRng(1))).toEqual([]);
    expect(openFreeChests(save, -3, makeRng(1))).toEqual([]);
  });
});

describe('sauvegarde des défis', () => {
  it('une sauvegarde neuve a des défis vides', () => {
    const save = defaultSave();
    expect(save.challenges.daily.key).toBe('');
    expect(save.challenges.daily.ids).toEqual([]);
    expect(save.challenges.global.claimed).toEqual([]);
    expect('pending' in save.challenges).toBe(false);
  });

  it('une ancienne sauvegarde sans champ de défis se charge', () => {
    const old = defaultSave() as unknown as Record<string, unknown>;
    delete old.challenges;
    const save = loadSave(storageWith(old));
    expect(save.challenges.daily.ids).toEqual([]);
    expect(save.challenges.global.progress).toEqual({});
  });

  it('ignore les valeurs absurdes', () => {
    const bad = {
      ...defaultSave(),
      challenges: {
        daily: { key: '2026-12-01', ids: 'oui', progress: { a: 'x', b: -5, c: 1e300, d: NaN }, claimed: [1, 'ok'] },
        weekly: 'non',
        pending: [null, 'do-boss', 7],
        global: { progress: { 'p-kills': 12.7, 'p-x': 'a' }, claimed: ['p-kills#0', 3], weapons: ['rifle', 5], specials: 'blast' },
      },
    };
    const save = loadSave(storageWith(bad));
    const c = save.challenges;
    expect(c.daily.key).toBe('2026-12-01');
    expect(c.daily.ids).toEqual([]);
    expect(c.daily.progress.a).toBeUndefined();
    expect(c.daily.progress.b).toBeUndefined();
    expect(Number.isFinite(c.daily.progress.c ?? 0)).toBe(true);
    expect(c.daily.progress.d).toBeUndefined();
    expect(c.daily.claimed).toEqual(['ok']);
    expect(c.weekly.ids).toEqual([]);
    expect('pending' in c).toBe(false);
    expect(c.global.progress['p-kills']).toBe(12.7);
    expect(c.global.progress['p-x']).toBeUndefined();
    expect(c.global.claimed).toEqual(['p-kills#0']);
    expect(c.global.weapons).toEqual(['rifle']);
    expect(c.global.specials).toEqual([]);
  });

  it('une sauvegarde avec l\'ancienne liste de récompenses en attente se charge ; la liste est abandonnée', () => {
    const old = { ...defaultSave(), challenges: { ...defaultSave().challenges, pending: ['do-boss', 'wb-boss'] } };
    const save = loadSave(storageWith(old));
    expect('pending' in save.challenges).toBe(false);
    expect(save.gold).toBe(0);
  });

  it('une clé de période mal formée est rejetée', () => {
    const save = loadSave(storageWith({ ...defaultSave(), challenges: { daily: { key: 'hier', ids: ['do-boss'], progress: {}, claimed: [] } } }));
    expect(save.challenges.daily.key).toBe('');
  });

  it('un tirage dont les objets ont disparu est retiré à la mise à jour de la période', () => {
    const save = defaultSave();
    refreshPeriods(save, Date.UTC(2026, 11, 2, 12));
    save.challenges.daily.ids = ['dw-kills:orbs', 'do-boss', 'do-kills'];
    refreshPeriods(save, Date.UTC(2026, 11, 2, 12));
    expect(save.challenges.daily.ids.every((id) => !id.includes('orbs'))).toBe(true);
    expect(dailyViews(save).length).toBe(3);
  });

  it('exportée puis réimportée, la progression est conservée', () => {
    const save = defaultSave();
    refreshPeriods(save, Date.UTC(2026, 11, 2, 12));
    save.challenges.daily.ids = ['do-boss', 'do-kills', 'do-coins'];
    applyReport(save, {
      time: 100, level: 10, kills: 50, bossKills: 2, coins: 10, hurts: 0, calmTime: 100, weapon: 'rifle', special: 'blast', difficulty: 'normal',
      killsBy: { rifle: 50 }, bossKillsBy: {}, casts: 0, maxHits: {}, bigBlasts: 2, frozen: 0, healed: 0, doubleBoss: 0, bestWindow: 50, customStart: false, died: true,
    });
    const back = importSave(exportSave(save));
    expect(back).not.toBeNull();
    expect(back!.challenges.daily.ids).toEqual(['do-boss', 'do-kills', 'do-coins']);
    expect(back!.challenges.daily.progress['do-boss']).toBe(2);
    expect(back!.challenges.global.progress['p-kills']).toBe(50);
    expect(back!.challenges.global.progress['p-bigblast']).toBe(2);
    expect(back!.challenges.daily.key).toBe(save.challenges.daily.key);
  });
});
