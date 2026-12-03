import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DAILY_TEMPLATES,
  HIDDEN_CHALLENGES,
  badgeText,
  makeReport,
  PERMANENT_SERIES,
  WEEKLY_TEMPLATES,
  applyReport,
  claimAllChallenges,
  claimChallenge,
  claimableCount,
  completedHidden,
  dailyViews,
  hiddenViews,
  liveCompleted,
  permanentList,
  permanentViews,
  refreshPeriods,
  secretsLeft,
  weeklyViews,
  type ChallengeView,
  type RunReport,
} from '../src/challenges';
import { defaultSave, DIFFICULTIES, addLegend, type SaveData } from '../src/meta';
import { makeRng } from '../src/rng';
import { SPECIALS } from '../src/specialData';
import { WEAPONS } from '../src/weaponData';
import { dayKey, weekKey } from '../src/paris';
import { makeRun, STILL } from './helpers';

const DAY = 24 * 3600_000;
const T0 = Date.UTC(2026, 11, 2, 12, 0, 0); // mercredi 2 décembre 2026, 13 h à Paris

function report(over: Partial<RunReport> = {}): RunReport {
  return {
    time: 0,
    level: 1,
    kills: 0,
    bossKills: 0,
    coins: 0,
    hurts: 0,
    calmTime: 0,
    weapon: 'rifle',
    special: 'blast',
    difficulty: 'normal',
    killsBy: {},
    bossKillsBy: {},
    casts: 0,
    maxHits: {},
    frozen: 0,
    healed: 0,
    doubleBoss: 0,
    bestWindow: 0,
    bigBlasts: 0,
    customStart: false,
    died: true,
    ...over,
  };
}

/** Une sauvegarde dont les défis du jour et de la semaine sont ceux demandés. */
function withLists(daily: string[], weekly: string[] = [], now = T0): SaveData {
  const save = defaultSave();
  refreshPeriods(save, now);
  save.challenges.daily.ids = daily;
  save.challenges.daily.progress = {};
  save.challenges.daily.claimed = [];
  save.challenges.weekly.ids = weekly;
  save.challenges.weekly.progress = {};
  save.challenges.weekly.claimed = [];
  return save;
}

/** Les défis du jour et de la semaine (les permanents peuvent réussir en même temps, c'est une autre liste). */
const periodic = (views: ChallengeView[]): ChallengeView[] => views.filter((v) => v.family === 'daily' || v.family === 'weekly');

const find = (views: ChallengeView[], id: string): ChallengeView => {
  const v = views.find((x) => x.id === id);
  if (!v) throw new Error(`Défi introuvable : ${id} parmi ${views.map((x) => x.id).join(', ')}`);
  return v;
};

describe('catalogue', () => {
  it('chaque modèle a un identifiant unique, un texte, une cible et une récompense', () => {
    const ids = [...DAILY_TEMPLATES, ...WEEKLY_TEMPLATES].map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DAILY_TEMPLATES.length).toBe(17);
    expect(WEEKLY_TEMPLATES.length).toBe(10);
    const save = withLists([]);
    // Un défi de chaque modèle, pour tous les sujets possibles, se décrit correctement.
    refreshPeriods(save, T0);
    for (let i = 0; i < 60; i++) {
      const s = defaultSave();
      s.weapons = WEAPONS.map((w) => w.id);
      s.specials = SPECIALS.map((p) => p.id);
      refreshPeriods(s, T0 + i * DAY);
      for (const v of [...dailyViews(s), ...weeklyViews(s)]) {
        expect(v.title.length).toBeGreaterThan(2);
        expect(v.text.length).toBeGreaterThan(5);
        expect(v.target).toBeGreaterThan(0);
        expect((v.reward.coins ?? 0) + (v.reward.chests ?? 0)).toBeGreaterThan(0);
        expect(v.text).not.toMatch(/undefined|NaN|\{arme\}|\{pouvoir\}/);
      }
    }
  });

  it('25 séries permanentes de 3 paliers, 3 défis cachés', () => {
    expect(PERMANENT_SERIES.length).toBe(25);
    for (const s of PERMANENT_SERIES) expect(s.tiers.length).toBe(3);
    expect(HIDDEN_CHALLENGES.length).toBe(3);
  });

  it('les récompenses des permanents suivent les profils P, M et C', () => {
    const save = defaultSave();
    const series = (id: string) => PERMANENT_SERIES.find((s) => s.id === id)!;
    expect(series('p-master:rifle').profile).toBe('M');
    expect(series('p-hold:rifle').profile).toBe('C');
    expect(series('p-kills').profile).toBe('P');
    expect(permanentViews(save).length).toBe(25);
    const view = find(permanentViews(save), 'p-kills#0');
    expect(view.reward).toEqual({ coins: 500 });
    expect(view.target).toBe(5000);
  });
});

describe('tirage du jour et de la semaine', () => {
  it('3 quotidiens (arme, pouvoir, ouvert) et 3 hebdomadaires (arme, boss, cumul)', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    expect(dailyViews(save).map((v) => v.slot)).toEqual(['weapon', 'special', 'open']);
    expect(weeklyViews(save).map((v) => v.slot)).toEqual(['weapon', 'boss', 'cumul']);
  });

  it('est déterministe : même date et même sauvegarde, mêmes défis', () => {
    const a = defaultSave();
    const b = defaultSave();
    refreshPeriods(a, T0);
    refreshPeriods(b, T0 + 3600_000); // une heure plus tard, même jour
    expect(a.challenges.daily.ids).toEqual(b.challenges.daily.ids);
    expect(a.challenges.weekly.ids).toEqual(b.challenges.weekly.ids);
  });

  it('change d\'un jour à l\'autre et d\'une semaine à l\'autre', () => {
    const dailies = new Set<string>();
    const weeklies = new Set<string>();
    const save = defaultSave();
    save.weapons = WEAPONS.map((w) => w.id);
    save.specials = SPECIALS.map((p) => p.id);
    for (let i = 0; i < 28; i++) {
      refreshPeriods(save, T0 + i * DAY);
      dailies.add(save.challenges.daily.ids.join('+'));
      weeklies.add(save.challenges.weekly.ids.join('+'));
    }
    expect(dailies.size).toBeGreaterThan(20);
    expect(weeklies.size).toBeGreaterThan(2);
    expect(save.challenges.daily.key).toBe(dayKey(T0 + 27 * DAY));
    expect(save.challenges.weekly.key).toBe(weekKey(T0 + 27 * DAY));
  });

  it('ne tire jamais une arme ou un pouvoir non possédé', () => {
    const save = defaultSave(); // Carabine et Explosion seulement
    for (let i = 0; i < 120; i++) {
      refreshPeriods(save, T0 + i * DAY);
      for (const v of [...dailyViews(save), ...weeklyViews(save)]) {
        if (v.subject) {
          const [first] = v.subject.split(':');
          expect(['rifle', 'blast'], `${v.id} le jour ${i}`).toContain(first);
        }
        expect(v.locked).toBeUndefined();
      }
    }
  });

  it('un objet possédé peut être tiré (les 4 armes, les 6 pouvoirs)', () => {
    const seen = new Set<string>();
    const save = defaultSave();
    save.weapons = WEAPONS.map((w) => w.id);
    save.specials = SPECIALS.map((p) => p.id);
    for (let i = 0; i < 200; i++) {
      refreshPeriods(save, T0 + i * DAY);
      for (const v of dailyViews(save)) if (v.subject) seen.add(v.subject);
    }
    for (const w of WEAPONS) expect(seen.has(w.id), w.id).toBe(true);
    for (const p of SPECIALS) expect(seen.has(p.id), p.id).toBe(true);
  });

  it('est mémorisé : acheter une arme en cours de journée ne change rien', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    const before = [...save.challenges.daily.ids];
    save.weapons.push('aura');
    save.specials.push('beam');
    refreshPeriods(save, T0 + 5 * 3600_000);
    expect(save.challenges.daily.ids).toEqual(before);
  });

  it('un identifiant qui n\'existe plus fait retirer la liste', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    save.challenges.daily.ids = ['n-importe-quoi', 'dw-kills:rifle'];
    refreshPeriods(save, T0);
    expect(dailyViews(save).length).toBe(3);
    expect(save.challenges.daily.ids).not.toContain('n-importe-quoi');
  });

  it('la date ne recule jamais : une horloge remise en arrière ne change rien', () => {
    const save = defaultSave();
    refreshPeriods(save, T0 + 3 * DAY);
    const ids = [...save.challenges.daily.ids];
    const key = save.challenges.daily.key;
    refreshPeriods(save, T0); // trois jours plus tôt
    expect(save.challenges.daily.key).toBe(key);
    expect(save.challenges.daily.ids).toEqual(ids);
  });

  it('au passage de jour, un défi réussi non récupéré est perdu avec sa récompense (spec 035)', () => {
    const save = withLists(['do-boss', 'dw-kills:rifle', 'ds-casts:blast']);
    applyReport(save, report({ bossKills: 3 }));
    expect(claimableCount(save, 'daily')).toBe(1);
    refreshPeriods(save, T0 + DAY);
    expect(dailyViews(save).length).toBe(3);
    expect(dailyViews(save).some((v) => v.done)).toBe(false);
    expect(claimableCount(save, 'daily')).toBe(0);
    const gold = save.gold;
    if (!save.challenges.daily.ids.includes('do-boss')) expect(claimChallenge(save, 'do-boss', makeRng(1))).toBeNull();
    expect(save.gold).toBe(gold);
  });

  it('au passage de semaine aussi, et la liste reste à trois défis après plusieurs périodes oubliées', () => {
    const save = withLists([], ['wb-boss', 'wc-kills', 'ww-kills:rifle']);
    applyReport(save, report({ bossKills: 15 }));
    expect(claimableCount(save, 'weekly')).toBe(1);
    for (let week = 1; week <= 4; week++) {
      refreshPeriods(save, T0 + week * 7 * DAY);
      applyReport(save, report({ bossKills: 99, kills: 99999, killsBy: { rifle: 99999 } }));
      expect(weeklyViews(save).length).toBe(3);
      expect(dailyViews(save).length).toBe(3);
    }
  });

  it('les permanents et les défis cachés non récupérés n\'expirent jamais', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ bossKills: 5 }));
    addLegend(save, 'rifle', 'normal');
    const permanent = claimableCount(save, 'permanent');
    expect(permanent).toBeGreaterThanOrEqual(2);
    refreshPeriods(save, T0 + 30 * DAY);
    expect(claimableCount(save, 'permanent')).toBe(permanent);
  });
});

describe('progression : mesures', () => {
  it('arme imposée : tués avec l\'arme (cumulé), minutes avec l\'arme (cumulé), niveau avec l\'arme (meilleur)', () => {
    const save = withLists(['dw-kills:rifle', 'dw-time:rifle', 'dw-level:rifle']);
    applyReport(save, report({ killsBy: { rifle: 700 }, time: 180, level: 40 }));
    applyReport(save, report({ killsBy: { rifle: 600 }, time: 120, level: 25 }));
    const views = dailyViews(save);
    expect(find(views, 'dw-kills:rifle').progress).toBe(1300);
    expect(find(views, 'dw-time:rifle').progress).toBeCloseTo(5, 5);
    expect(find(views, 'dw-level:rifle').progress).toBe(40);
    expect(find(views, 'dw-kills:rifle').target).toBe(2000);
    expect(find(views, 'dw-time:rifle').target).toBe(8);
    expect(find(views, 'dw-level:rifle').target).toBe(70);
  });

  it('une partie avec une autre arme ne compte pas pour une arme imposée', () => {
    const save = withLists(['dw-kills:aura', 'dw-time:aura', 'dw-level:aura']);
    applyReport(save, report({ weapon: 'rifle', killsBy: { rifle: 900 }, time: 600, level: 60 }));
    for (const v of dailyViews(save)) expect(v.progress).toBe(0);
  });

  it('pouvoir imposé : lancers, tués, touchés d\'un lancer (meilleur), gelés, PV rendus (meilleure partie)', () => {
    const save = withLists(['ds-casts:chain', 'ds-kills:chain', 'ds-hits:chain']);
    applyReport(save, report({ special: 'chain', casts: 12, killsBy: { chain: 100 }, maxHits: { chain: 18 } }));
    applyReport(save, report({ special: 'chain', casts: 20, killsBy: { chain: 50 }, maxHits: { chain: 11 } }));
    const v = dailyViews(save);
    expect(find(v, 'ds-casts:chain').progress).toBe(32);
    expect(find(v, 'ds-kills:chain').progress).toBe(150);
    expect(find(v, 'ds-hits:chain').progress).toBe(18);

    const save2 = withLists(['ds-frozen:freeze', 'ds-heal:regen', 'do-kills']);
    applyReport(save2, report({ special: 'freeze', frozen: 300 }));
    applyReport(save2, report({ special: 'freeze', frozen: 250 }));
    applyReport(save2, report({ special: 'regen', healed: 400 }));
    applyReport(save2, report({ special: 'regen', healed: 700 }));
    const w = dailyViews(save2);
    expect(find(w, 'ds-frozen:freeze').progress).toBe(550);
    expect(find(w, 'ds-frozen:freeze').done).toBe(true);
    expect(find(w, 'ds-heal:regen').progress).toBe(700); // « en une partie » : la meilleure
  });

  it('ouverts : en une partie (meilleure), en 2 minutes, boss, pièces, niveau, sans être touché, lancers, double boss', () => {
    const ids = ['do-kills', 'do-window', 'do-boss', 'do-coins', 'do-level', 'do-calm', 'do-casts', 'do-double'];
    const save = withLists(ids);
    applyReport(save, report({ kills: 2500, bestWindow: 120, bossKills: 1, coins: 1200, level: 50, calmTime: 150, casts: 10, doubleBoss: 0 }));
    applyReport(save, report({ kills: 1500, bestWindow: 310, bossKills: 2, coins: 3500, level: 42, calmTime: 260, casts: 41, doubleBoss: 1 }));
    const v = dailyViews(save);
    expect(find(v, 'do-kills').progress).toBe(2500);
    expect(find(v, 'do-window').progress).toBe(310);
    expect(find(v, 'do-window').done).toBe(true);
    expect(find(v, 'do-boss').progress).toBe(3);
    expect(find(v, 'do-boss').done).toBe(true);
    expect(find(v, 'do-coins').progress).toBe(3500);
    expect(find(v, 'do-coins').done).toBe(true);
    expect(find(v, 'do-level').progress).toBe(50);
    expect(find(v, 'do-calm').progress).toBeCloseTo(260 / 60, 5);
    expect(find(v, 'do-calm').done).toBe(true);
    expect(find(v, 'do-casts').progress).toBe(41);
    expect(find(v, 'do-casts').done).toBe(true);
    expect(find(v, 'do-double').done).toBe(true);
    expect(find(v, 'do-kills').done).toBe(false);
  });

  it('hebdomadaires : arme et difficulté, boss, pouvoir, parties, niveau 80 dans N parties', () => {
    const save = withLists([], ['ww-time:rifle:hard', 'wb-special:beam', 'wc-casts:blast']);
    applyReport(save, report({ difficulty: 'hard', time: 1500 }));
    applyReport(save, report({ difficulty: 'normal', time: 1500 })); // pas la bonne difficulté
    applyReport(save, report({ special: 'beam', bossKillsBy: { beam: 4 }, casts: 30 }));
    applyReport(save, report({ special: 'blast', casts: 60 }));
    const v = weeklyViews(save);
    expect(find(v, 'ww-time:rifle:hard').progress).toBeCloseTo(25, 5);
    expect(find(v, 'wb-special:beam').progress).toBe(4);
    expect(find(v, 'wc-casts:blast').progress).toBe(60);

    const s2 = withLists([], ['wc-runs', 'wc-level', 'wb-boss']);
    for (const level of [90, 79, 80, 100]) applyReport(s2, report({ level, bossKills: 2 }));
    const w = weeklyViews(s2);
    expect(find(w, 'wc-runs').progress).toBe(4);
    expect(find(w, 'wc-level').progress).toBe(3); // 80, 80 et 100 atteignent le niveau 80
    expect(find(w, 'wb-boss').progress).toBe(8);
  });

  it('une partie du mode dev ne compte pas', () => {
    const save = withLists(['do-kills', 'do-boss', 'dw-kills:rifle']);
    const done = applyReport(save, report({ kills: 9999, bossKills: 9, killsBy: { rifle: 9999 }, customStart: true }));
    expect(done).toEqual([]);
    for (const v of dailyViews(save)) expect(v.progress).toBe(0);
    expect(save.challenges.global.progress['p-kills']).toBeUndefined();
  });

  it('applique la progression même en changeant de jour pendant la partie (sur la liste du nouveau jour)', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    refreshPeriods(save, T0 + DAY);
    const ids = [...save.challenges.daily.ids];
    applyReport(save, report({ kills: 100 }));
    expect(save.challenges.daily.ids).toEqual(ids);
  });
});

describe('réussite, récupération', () => {
  it('un défi réussi n\'est annoncé qu\'une fois et la barre ne dépasse pas la cible', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    const first = applyReport(save, report({ bossKills: 3 }));
    expect(first.map((v) => v.id)).toEqual(['do-boss']);
    const again = applyReport(save, report({ bossKills: 5 }));
    expect(periodic(again)).toEqual([]);
    const v = find(dailyViews(save), 'do-boss');
    expect(v.done).toBe(true);
    expect(Math.min(v.progress, v.target) / v.target).toBe(1);
  });

  it('rien n\'est récupérable avant la réussite ; une fois réussi, une seule fois', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    expect(claimChallenge(save, 'do-boss', makeRng(1))).toBeNull();
    applyReport(save, report({ bossKills: 3 }));
    const gold = save.gold;
    const got = claimChallenge(save, 'do-boss', makeRng(1));
    expect(got).toEqual({ coins: 300, rewards: [] });
    expect(save.gold).toBe(gold + 300);
    expect(find(dailyViews(save), 'do-boss').claimed).toBe(true);
    expect(claimChallenge(save, 'do-boss', makeRng(1))).toBeNull();
    expect(save.gold).toBe(gold + 300);
  });

  it('un défi en coffre ouvre directement ses coffres, sans toucher à l\'or, et se marque récupéré', () => {
    const save = withLists([], ['wb-boss', 'wc-runs', 'ww-kills:rifle']);
    save.gold = 50;
    applyReport(save, report({ bossKills: 15 }));
    const got = claimChallenge(save, 'wb-boss', makeRng(3));
    expect(got).not.toBeNull();
    expect(got!.coins).toBe(0);
    expect(got!.rewards.length).toBe(1);
    expect(save.gold).toBeGreaterThanOrEqual(50); // jamais débité (peut gagner des pièces si le coffre en contient)
    expect(find(weeklyViews(save), 'wb-boss').claimed).toBe(true);
    expect(claimChallenge(save, 'wb-boss', makeRng(3))).toBeNull();
  });

  it('récompense mixte : pièces versées et coffres ouverts (Extrême)', () => {
    const save = withLists([], ['ww-time:rifle:extreme', 'wc-runs', 'wb-boss']);
    applyReport(save, report({ difficulty: 'extreme', time: 41 * 60 }));
    const got = claimChallenge(save, 'ww-time:rifle:extreme', makeRng(5))!;
    expect(got.coins).toBe(1000);
    expect(got.rewards.length).toBe(1);
  });

  it('Tout récupérer verse les pièces et ouvre tous les coffres dus', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins'], ['wb-boss', 'wc-runs', 'ww-kills:rifle']);
    applyReport(save, report({ bossKills: 15, coins: 3500, kills: 4500 }));
    expect(claimableCount(save)).toBeGreaterThanOrEqual(4);
    const gold = save.gold;
    const got = claimAllChallenges(save, makeRng(9));
    expect(got.coins).toBeGreaterThanOrEqual(300 + 200 + 200);
    // Le défi hebdomadaire (1 coffre) et le premier palier de « Chasseur de boss » (1 coffre).
    expect(got.rewards.length).toBe(2);
    expect(save.gold).toBeGreaterThanOrEqual(gold + got.coins);
    expect(claimableCount(save)).toBe(0);
  });
});

describe('permanents', () => {
  it('séries : le palier suivant n\'apparaît qu\'après la récupération du précédent, le compteur continue', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ killsBy: { rifle: 2100 } }));
    let v = find(permanentViews(save), 'p-master:rifle#0');
    expect(v.done).toBe(true);
    expect(v.target).toBe(2000);
    expect(permanentViews(save).find((x) => x.id === 'p-master:rifle#1')).toBeUndefined();
    const got = claimChallenge(save, 'p-master:rifle#0', makeRng(1))!;
    expect(got.coins).toBe(500);
    v = find(permanentViews(save), 'p-master:rifle#1');
    expect(v.target).toBe(10000);
    expect(v.progress).toBe(2100);
    expect(v.done).toBe(false);
    applyReport(save, report({ killsBy: { rifle: 8000 } }));
    expect(find(permanentViews(save), 'p-master:rifle#1').done).toBe(true);
  });

  it('plusieurs paliers franchis d\'un coup : ils se récupèrent l\'un après l\'autre', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ kills: 60000 }));
    expect(claimChallenge(save, 'p-kills#0', makeRng(1))!.coins).toBe(500);
    expect(find(permanentViews(save), 'p-kills#1').done).toBe(true);
    expect(claimChallenge(save, 'p-kills#1', makeRng(1))!.coins).toBe(1500);
    expect(find(permanentViews(save), 'p-kills#2').done).toBe(false);
  });

  it('série terminée : plus de palier à afficher, tous marqués récupérés', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ level: 95 }));
    for (let i = 0; i < 3; i++) expect(claimChallenge(save, `p-level#${i}`, makeRng(i + 1))).not.toBeNull();
    const list = permanentViews(save).filter((v) => v.id.startsWith('p-level#'));
    expect(list.length).toBe(1);
    expect(list[0].claimed).toBe(true);
    expect(list[0].id).toBe('p-level#2');
  });

  it('un pouvoir ou une arme non possédés : le défi existe, avec un cadenas', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    const beam = find(permanentViews(save), 'p-special:beam#0');
    expect(beam.locked).toBeTruthy();
    const blast = find(permanentViews(save), 'p-special:blast#0');
    expect(blast.locked).toBeUndefined();
    expect(find(permanentViews(save), 'p-master:aura#0').locked).toBeTruthy();
    save.specials.push('beam');
    expect(find(permanentViews(save), 'p-special:beam#0').locked).toBeUndefined();
  });

  it('séries de variété : armes différentes jouées, pouvoirs différents lancés', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ weapon: 'rifle', special: 'blast', casts: 3 }));
    applyReport(save, report({ weapon: 'rifle', special: 'blast', casts: 3 }));
    expect(find(permanentViews(save), 'p-weapons#0').progress).toBe(1);
    applyReport(save, report({ weapon: 'aura', special: 'chain', casts: 2 }));
    applyReport(save, report({ weapon: 'mines', special: 'freeze', casts: 0 })); // aucun lancer : ne compte pas
    expect(find(permanentViews(save), 'p-weapons#0').progress).toBe(3);
    expect(find(permanentViews(save), 'p-weapons#0').done).toBe(true);
    expect(find(permanentViews(save), 'p-specials#0').progress).toBe(2);
    expect(find(permanentViews(save), 'p-specials#0').done).toBe(false);
  });

  it('Courageux : 10 minutes en Normal, puis Difficile, puis Extrême', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ difficulty: 'easy', time: 900 }));
    expect(find(permanentViews(save), 'p-brave#0').progress).toBe(0);
    applyReport(save, report({ difficulty: 'normal', time: 599 }));
    expect(find(permanentViews(save), 'p-brave#0').done).toBe(false);
    applyReport(save, report({ difficulty: 'normal', time: 600 }));
    expect(find(permanentViews(save), 'p-brave#0').done).toBe(true);
    applyReport(save, report({ difficulty: 'extreme', time: 650 }));
    claimChallenge(save, 'p-brave#0', makeRng(1));
    expect(find(permanentViews(save), 'p-brave#1').done).toBe(true); // Extrême couvre aussi Difficile
  });

  it('Intouchable : tenir 4 minutes en étant touché 10 fois au plus, Grimpeur, Habitué, Régénération, Gel', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ calmTime: 250, level: 75, healed: 600, frozen: 100 }));
    applyReport(save, report({ calmTime: 100, level: 60, healed: 500, frozen: 450 }));
    expect(find(permanentViews(save), 'p-calm#0').done).toBe(true);
    expect(find(permanentViews(save), 'p-level#0').done).toBe(true);
    expect(find(permanentViews(save), 'p-regen#0').progress).toBe(1100);
    expect(find(permanentViews(save), 'p-regen#0').done).toBe(true);
    expect(find(permanentViews(save), 'p-freeze#0').progress).toBe(550);
    expect(find(permanentViews(save), 'p-runs#0').progress).toBe(2);
  });
});

describe('défis cachés (niveau 100)', () => {
  it('sont absents tant que le niveau 100 n\'a jamais été atteint', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    expect(hiddenViews(save)).toEqual([]);
    expect(completedHidden(save)).toEqual([]);
    expect(permanentViews(save).some((v) => v.id.startsWith('h-'))).toBe(false);
  });

  it('premier niveau 100 : 3 coffres', () => {
    const save = defaultSave();
    addLegend(save, 'rifle', 'easy');
    expect(completedHidden(save)).toEqual(['h-first']);
    const views = hiddenViews(save);
    expect(views.map((v) => v.id)).toEqual(['h-first']);
    expect(views[0].reward).toEqual({ chests: 3 });
    expect(views[0].done).toBe(true);
    const got = claimChallenge(save, 'h-first', makeRng(2))!;
    expect(got.rewards.length).toBe(3);
    expect(hiddenViews(save)[0].claimed).toBe(true);
    expect(claimChallenge(save, 'h-first', makeRng(2))).toBeNull();
  });

  it('une arme sur les 4 difficultés : 8 coffres ; toutes les armes : 20 coffres', () => {
    const save = defaultSave();
    for (const d of DIFFICULTIES) addLegend(save, 'rifle', d.id);
    expect(completedHidden(save)).toEqual(['h-first', 'h-weapon']);
    expect(find(hiddenViews(save), 'h-weapon').reward).toEqual({ chests: 8 });
    for (const w of WEAPONS) for (const d of DIFFICULTIES) addLegend(save, w.id, d.id);
    expect(completedHidden(save)).toEqual(['h-first', 'h-weapon', 'h-all']);
    const all = find(hiddenViews(save), 'h-all');
    expect(all.reward).toEqual({ chests: 20 });
    expect(all.done).toBe(true);
    const got = claimChallenge(save, 'h-all', makeRng(4))!;
    expect(got.rewards.length).toBe(20);
  });

  it('une ancienne sauvegarde qui a déjà des badges les voit tout de suite, récupérables', () => {
    const save = defaultSave();
    save.legend = { rifle: ['normal'] };
    refreshPeriods(save, T0);
    expect(claimableCount(save)).toBe(1);
    expect(hiddenViews(save).length).toBe(1);
  });

  it('claimAll les inclut', () => {
    const save = defaultSave();
    addLegend(save, 'rifle', 'hard');
    const got = claimAllChallenges(save, makeRng(1));
    expect(got.rewards.length).toBe(3);
  });

  it('annoncés sans détail : autant de tuiles secrètes que de défis secrets non accomplis (spec 036)', () => {
    const save = defaultSave();
    expect(secretsLeft(save)).toBe(3);
    addLegend(save, 'rifle', 'easy');
    expect(secretsLeft(save)).toBe(2);
    for (const d of DIFFICULTIES) addLegend(save, 'rifle', d.id);
    expect(secretsLeft(save)).toBe(1);
    for (const w of WEAPONS) for (const d of DIFFICULTIES) addLegend(save, w.id, d.id);
    expect(secretsLeft(save)).toBe(0);
  });

  it('ordre des permanents : à récupérer, en cours, secrets en cours, récupérés, secrets récupérés (spec 037)', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    /** Le rang de chaque tuile : `null` est une tuile secrète. */
    const ranks = () => permanentList(save).map((v) => (v === null ? 2 : v.claimed ? (v.family === 'hidden' ? 4 : 3) : v.done ? 0 : 1));
    const ordered = () => expect(ranks()).toEqual([...ranks()].sort((a, b) => a - b));

    // Au départ : les 25 séries en cours, puis les trois tuiles secrètes tout en bas.
    expect(ranks()).toEqual([...Array<number>(25).fill(1), 2, 2, 2]);

    // Une série terminée et récupérée, un permanent et un défi secret à récupérer.
    save.challenges.global.progress['p-kills'] = 200000;
    for (let tier = 0; tier < 3; tier++) claimChallenge(save, `p-kills#${tier}`, makeRng(1));
    save.challenges.global.progress['p-coins'] = 4000;
    addLegend(save, 'rifle', 'easy');
    ordered();
    expect(permanentList(save).slice(0, 2).map((v) => v?.id)).toEqual(['h-first', 'p-coins#0']);
    expect(ranks().filter((r) => r === 2).length).toBe(2);
    expect(permanentList(save).at(-1)?.id).toBe('p-kills#2');

    // Le défi secret récupéré passe à la toute fin, après les séries terminées.
    claimChallenge(save, 'h-first', makeRng(2));
    ordered();
    expect(permanentList(save).at(-1)?.id).toBe('h-first');
    expect(permanentList(save).length).toBe(28);
  });

  it('les tuiles secrètes ne comptent dans aucune pastille', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    expect(secretsLeft(save)).toBe(3);
    expect(claimableCount(save)).toBe(0);
    expect(claimableCount(save, 'permanent')).toBe(0);
  });
});

describe('défi « Grand souffle » : 50 ennemis tués d\'une seule Explosion (spec 036)', () => {
  const DAILY = 'ds-bigblast:blast';
  const WEEKLY = 'wc-bigblast:blast';

  it('quotidien : une fois, 400 pièces', () => {
    const save = withLists([DAILY]);
    const view = find(dailyViews(save), DAILY);
    expect(view.text).toBe("Tuez 50 ennemis d'une seule Explosion");
    expect(view.target).toBe(1);
    expect(view.reward).toEqual({ coins: 400 });
    expect(view.slot).toBe('special');
    expect(periodic(applyReport(save, report({ casts: 5, killsBy: { blast: 400 } })))).toEqual([]);
    expect(periodic(applyReport(save, report({ bigBlasts: 1 }))).map((v) => v.id)).toEqual([DAILY]);
  });

  it('hebdomadaire : cinq fois, cumulées d\'une partie à l\'autre, 1 coffre', () => {
    const save = withLists([], [WEEKLY]);
    applyReport(save, report({ bigBlasts: 2 }));
    expect(find(weeklyViews(save), WEEKLY).progress).toBe(2);
    expect(find(weeklyViews(save), WEEKLY).done).toBe(false);
    applyReport(save, report({ bigBlasts: 3 }));
    const view = find(weeklyViews(save), WEEKLY);
    expect(view.text).toBe("Tuez 50 ennemis d'une seule Explosion, 5 fois");
    expect(view.target).toBe(5);
    expect(view.done).toBe(true);
    expect(view.reward).toEqual({ chests: 1 });
    expect(view.slot).toBe('cumul');
  });

  it('permanent : paliers 1, 5 et 25 fois, jamais verrouillé', () => {
    const save = defaultSave();
    const view = () => permanentViews(save).find((v) => v.id.startsWith('p-bigblast#'))!;
    expect(view().title).toBe('Grand souffle I');
    expect(view().target).toBe(1);
    expect(view().reward).toEqual({ coins: 500 });
    expect(view().locked).toBeUndefined();
    applyReport(save, report({ bigBlasts: 1 }));
    claimChallenge(save, view().id, makeRng(1));
    expect(view().target).toBe(5);
    expect(view().reward).toEqual({ chests: 1 });
    applyReport(save, report({ bigBlasts: 4 }));
    claimChallenge(save, view().id, makeRng(1));
    expect(view().target).toBe(25);
    expect(view().reward).toEqual({ chests: 1, coins: 2000 });
    expect(view().text).toBe("Tuez 50 ennemis d'une seule Explosion, 25 fois");
    expect(view().progress).toBe(5);
  });

  it('entre dans le tirage du jour et de la semaine ; les listes déjà tirées ne changent pas', () => {
    const daily = new Set<string>();
    const weekly = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const save = defaultSave();
      refreshPeriods(save, T0 + i * DAY);
      for (const v of dailyViews(save)) daily.add(v.id);
      for (const v of weeklyViews(save)) weekly.add(v.id);
    }
    expect(daily.has(DAILY)).toBe(true);
    expect(weekly.has(WEEKLY)).toBe(true);

    const save = withLists(['do-boss', 'do-kills', 'do-coins'], ['wb-boss']);
    refreshPeriods(save, T0 + 3600_000);
    expect(save.challenges.daily.ids).toEqual(['do-boss', 'do-kills', 'do-coins']);
    expect(save.challenges.weekly.ids).toEqual(['wb-boss']);
  });

  it('une partie du mode dev ne compte pas', () => {
    const save = withLists([DAILY]);
    applyReport(save, report({ bigBlasts: 3, customStart: true }));
    expect(find(dailyViews(save), DAILY).progress).toBe(0);
  });

  it('la partie rapporte ses exploits', () => {
    const run = makeRun();
    run.stats.noteCast('blast', 55, 0, 55);
    expect(makeReport(run, { weapon: 'rifle', difficulty: 'normal' }).bigBlasts).toBe(1);
  });
});

describe('notification en partie (réussite pendant la partie)', () => {
  it('signale un défi dès que la partie en cours atteint la cible, une seule fois', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    const known = new Set<string>();
    expect(liveCompleted(save, report({ bossKills: 2 }), known)).toEqual([]);
    const now = liveCompleted(save, report({ bossKills: 3 }), known);
    expect(now.map((v) => v.id)).toEqual(['do-boss']);
    known.add('do-boss');
    expect(periodic(liveCompleted(save, report({ bossKills: 4 }), known))).toEqual([]);
    // Rien n'est modifié dans la sauvegarde.
    expect(find(dailyViews(save), 'do-boss').progress).toBe(0);
  });

  it('tient compte de la progression déjà enregistrée', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    applyReport(save, report({ bossKills: 2 }));
    expect(liveCompleted(save, report({ bossKills: 1 }), new Set()).map((v) => v.id)).toEqual(['do-boss']);
  });

  it('ignore ce qui est déjà réussi ou récupéré, et les parties du mode dev', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    applyReport(save, report({ bossKills: 3 }));
    expect(periodic(liveCompleted(save, report({ bossKills: 9 }), new Set()))).toEqual([]);
    const dev = withLists(['do-boss', 'do-kills', 'do-coins']);
    expect(liveCompleted(dev, report({ bossKills: 9, customStart: true }), new Set())).toEqual([]);
  });

  it('annonce aussi un palier permanent atteint, et la fin de partie renvoie les mêmes défis', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    const live = liveCompleted(save, report({ level: 71 }), new Set());
    expect(live.some((v) => v.id === 'p-level#0')).toBe(true);
    const done = applyReport(save, report({ level: 71 }));
    expect(done.map((v) => v.id).sort()).toEqual(live.map((v) => v.id).sort());
  });
});

describe('vue de la pause : progression de la partie en cours comprise', () => {
  it('ajoute la partie en cours à la progression enregistrée, sans rien enregistrer', () => {
    const save = withLists(['do-boss', 'dw-kills:rifle', 'do-level'], ['wc-kills']);
    applyReport(save, report({ bossKills: 1, killsBy: { rifle: 500 }, level: 20, kills: 100 }));
    const live = report({ bossKills: 1, killsBy: { rifle: 300 }, level: 35, kills: 50 });
    const daily = dailyViews(save, live);
    expect(find(daily, 'do-boss').progress).toBe(2);
    expect(find(daily, 'dw-kills:rifle').progress).toBe(800);
    expect(find(daily, 'do-level').progress).toBe(35);
    expect(find(weeklyViews(save, live), 'wc-kills').progress).toBe(150);
    // Rien d'enregistré.
    expect(find(dailyViews(save), 'do-boss').progress).toBe(1);
    expect(find(weeklyViews(save), 'wc-kills').progress).toBe(100);
  });

  it('ignore une partie du mode dev', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    expect(find(dailyViews(save, report({ bossKills: 5, customStart: true })), 'do-boss').progress).toBe(0);
  });
});

describe('défis « ouverts »', () => {
  it('n\'imposent ni arme ni pouvoir et se réussissent avec n\'importe quel équipement', () => {
    const open = [...DAILY_TEMPLATES, ...WEEKLY_TEMPLATES].filter((t) => t.subject === 'none');
    expect(open.length).toBeGreaterThanOrEqual(11);
    for (const weapon of ['rifle', 'aura', 'spear', 'mines']) {
      for (const special of ['blast', 'freeze', 'regen']) {
        const big = report({
          weapon, special, time: 5000, level: 100, kills: 99999, bossKills: 99, coins: 99999, calmTime: 5000, casts: 999,
          doubleBoss: 99, bestWindow: 9999,
        });
        for (const t of open) {
          const value = t.measure(big, {});
          // « Jouer 10 parties » et « niveau 80 dans 5 parties » comptent des parties : une partie en apporte une.
          const reached = t.mode === 'count' ? value >= (t.threshold ?? 0) : t.id === 'wc-runs' ? value > 0 : value >= t.target;
          expect(reached, `${t.id} avec ${weapon} et ${special}`).toBe(true);
        }
      }
    }
  });
});

describe('parties jouées : comptées à la mort seulement (spec 031)', () => {
  it('une mort les fait avancer, un abandon non', () => {
    const save = withLists([], ['wc-runs', 'wb-boss', 'wc-kills']);
    applyReport(save, report({ died: false, kills: 100, bossKills: 2 }));
    expect(find(weeklyViews(save), 'wc-runs').progress).toBe(0);
    expect(find(permanentViews(save), 'p-runs#0').progress).toBe(0);
    // Les autres défis comptent toujours une partie quittée.
    expect(find(weeklyViews(save), 'wc-kills').progress).toBe(100);
    expect(find(weeklyViews(save), 'wb-boss').progress).toBe(2);
    applyReport(save, report({ died: true }));
    expect(find(weeklyViews(save), 'wc-runs').progress).toBe(1);
    expect(find(permanentViews(save), 'p-runs#0').progress).toBe(1);
  });

  it('la partie en cours n\'est comptée d\'avance ni dans la pause ni par une notification', () => {
    const save = withLists([], ['wc-runs', 'wb-boss', 'wc-kills']);
    for (let i = 0; i < 4; i++) applyReport(save, report({ died: true }));
    save.challenges.weekly.progress['wc-runs'] = 9;
    const live = report({ died: false });
    expect(find(weeklyViews(save, live), 'wc-runs').progress).toBe(9);
    const announced = liveCompleted(save, live, new Set()).map((v) => v.id);
    expect(announced).not.toContain('wc-runs');
    expect(announced).not.toContain('p-runs#0'); // 4 sur 5
    // À la mort, ils sont réussis et le bilan les annonce.
    const done = applyReport(save, report({ died: true })).map((v) => v.id);
    expect(done).toContain('wc-runs');
    expect(done).toContain('p-runs#0');
  });

  it('la consigne le dit', () => {
    const save = withLists([], ['wc-runs']);
    expect(find(weeklyViews(save), 'wc-runs').text).toContain('jusqu\'à la défaite');
    expect(find(permanentViews(save), 'p-runs#0').text).toContain('jusqu\'à la défaite');
  });

  it('le rapport d\'une partie dit si le héros est mort', () => {
    const run = makeRun();
    expect(makeReport(run, { weapon: 'rifle', difficulty: 'normal' }).died).toBe(false);
    run.player.hp = 0;
    run.update(1 / 30, STILL);
    expect(run.over).toBe(true);
    expect(makeReport(run, { weapon: 'rifle', difficulty: 'normal' }).died).toBe(true);
  });
});

describe('récupération et compteurs par onglet (spec 031)', () => {
  const prepared = (): SaveData => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins'], ['wb-boss', 'wc-kills', 'ww-kills:rifle']);
    applyReport(save, report({ bossKills: 15, coins: 3500, kills: 4500 }));
    addLegend(save, 'rifle', 'normal');
    return save;
  };

  it('compte ce qui attend dans chaque onglet ; les cachés comptent dans les permanents', () => {
    const save = prepared();
    const daily = claimableCount(save, 'daily');
    const weekly = claimableCount(save, 'weekly');
    const permanent = claimableCount(save, 'permanent');
    expect(daily).toBe(3);
    expect(weekly).toBe(1);
    expect(permanent).toBeGreaterThanOrEqual(2); // « Chasseur de boss » I et le défi caché
    expect(claimableCount(save)).toBe(daily + weekly + permanent);
  });

  it('« Tout récupérer » ne touche pas aux autres onglets', () => {
    const save = prepared();
    const weekly = claimableCount(save, 'weekly');
    const permanent = claimableCount(save, 'permanent');
    claimAllChallenges(save, makeRng(2), 'daily');
    expect(claimableCount(save, 'daily')).toBe(0);
    expect(claimableCount(save, 'weekly')).toBe(weekly);
    expect(claimableCount(save, 'permanent')).toBe(permanent);
    claimAllChallenges(save, makeRng(3), 'permanent');
    expect(claimableCount(save, 'permanent')).toBe(0);
    expect(claimableCount(save, 'weekly')).toBe(weekly);
  });

  it('« Tout récupérer » des permanents prend aussi le palier suivant déjà atteint', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    applyReport(save, report({ kills: 60000, died: false }));
    claimAllChallenges(save, makeRng(4), 'permanent');
    expect(save.challenges.global.claimed).toEqual(expect.arrayContaining(['p-kills#0', 'p-kills#1']));
  });

  it('le texte d\'une pastille : rien à zéro, le nombre, puis « 99+ »', () => {
    expect(badgeText(0)).toBe('');
    expect(badgeText(1)).toBe('1');
    expect(badgeText(99)).toBe('99');
    expect(badgeText(100)).toBe('99+');
  });
});

describe('paliers des permanents : I, II, III (spec 031)', () => {
  it('chaque palier porte son chiffre ; une série terminée reste III', () => {
    const save = defaultSave();
    refreshPeriods(save, T0);
    expect(find(permanentViews(save), 'p-freeze#0').title).toBe('Pouvoir : Gel I');
    applyReport(save, report({ frozen: 20000, died: false }));
    claimChallenge(save, 'p-freeze#0', makeRng(1));
    expect(find(permanentViews(save), 'p-freeze#1').title).toBe('Pouvoir : Gel II');
    claimChallenge(save, 'p-freeze#1', makeRng(2));
    claimChallenge(save, 'p-freeze#2', makeRng(3));
    expect(find(permanentViews(save), 'p-freeze#2').title).toBe('Pouvoir : Gel III');
    for (const v of permanentViews(save)) expect(v.title).toMatch(/ I{1,3}$/);
  });

  it('la notification et le bilan reprennent le même titre ; ni les défis du jour ni les cachés n\'ont de chiffre', () => {
    const save = withLists(['do-boss', 'do-kills', 'do-coins']);
    const live = liveCompleted(save, report({ bossKills: 4, died: false }), new Set());
    expect(live.find((v) => v.id === 'p-boss#0')!.title).toBe('Chasseur de boss I');
    expect(applyReport(save, report({ bossKills: 4 })).find((v) => v.id === 'p-boss#0')!.title).toBe('Chasseur de boss I');
    addLegend(save, 'rifle', 'normal');
    for (const v of [...dailyViews(save), ...hiddenViews(save)]) expect(v.title).not.toMatch(/ I{1,3}$/);
  });
});
