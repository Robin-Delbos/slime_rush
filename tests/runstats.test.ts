import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RunStats, HURT_LIMIT } from '../src/runstats';
import { resetRandom, seedRandom } from '../src/rng';
import { specialDef } from '../src/specialData';
import { enemyType, makeRun, placeEnemy, STILL } from './helpers';

describe('RunStats : mesures d\'une partie', () => {
  it('compte les ennemis tués par source, boss compris', () => {
    const s = new RunStats();
    s.noteKill('rifle', false, 1);
    s.noteKill('rifle', false, 2);
    s.noteKill('beam', true, 3);
    expect(s.kills).toBe(3);
    expect(s.bossKills).toBe(1);
    expect(s.killsBy).toEqual({ rifle: 2, beam: 1 });
    expect(s.bossKillsBy).toEqual({ beam: 1 });
  });

  it('double boss : deux boss en 30 s ou moins comptent une fois, 31 s non', () => {
    const s = new RunStats();
    s.noteKill('', true, 100);
    s.noteKill('', true, 130);
    expect(s.doubleBoss).toBe(1);

    const t = new RunStats();
    t.noteKill('', true, 100);
    t.noteKill('', true, 131);
    expect(t.doubleBoss).toBe(0);
  });

  it('double boss : la fenêtre repart de zéro après chaque occurrence, un boss ne compte jamais deux fois', () => {
    const s = new RunStats();
    s.noteKill('', true, 0);
    s.noteKill('', true, 10); // occurrence 1
    s.noteKill('', true, 20); // le boss de 10 s ne sert pas deux fois : en attente seul
    expect(s.doubleBoss).toBe(1);
    s.noteKill('', true, 45); // 25 s après celui de 20 s : occurrence 2
    expect(s.doubleBoss).toBe(2);
  });

  it('double boss : un boss isolé trop ancien est remplacé par le suivant', () => {
    const s = new RunStats();
    s.noteKill('', true, 0);
    s.noteKill('', true, 40); // trop tard pour 0, devient le boss en attente
    s.noteKill('', true, 60); // 20 s après 40 : occurrence
    expect(s.doubleBoss).toBe(1);
  });

  it('meilleure fenêtre de 2 minutes : nombre maximal de morts sur 120 s glissantes', () => {
    const s = new RunStats();
    for (let t = 0; t < 100; t++) s.noteKill('', false, t); // 100 morts en 100 s
    expect(s.bestWindow).toBe(100);
    for (let t = 300; t < 310; t++) s.noteKill('', false, t); // 10 morts bien plus tard
    expect(s.bestWindow).toBe(100);
    // 120 s exactement : 0 à 119 compte 120 morts s'il y en avait une par seconde.
    const u = new RunStats();
    for (let t = 0; t < 130; t++) u.noteKill('', false, t);
    expect(u.bestWindow).toBe(120);
  });

  it('pouvoirs : lancers, meilleur nombre d\'ennemis touchés, gelés, PV rendus', () => {
    const s = new RunStats();
    s.noteCast('freeze', 12, 0);
    s.noteCast('freeze', 30, 0);
    s.noteCast('regen', 0, 35);
    s.noteCast('regen', 0, 20);
    expect(s.casts).toBe(4);
    expect(s.castsBy).toEqual({ freeze: 2, regen: 2 });
    expect(s.maxHits.freeze).toBe(30);
    expect(s.frozen).toBe(42);
    expect(s.healed).toBe(55);
    s.noteDashHits(17);
    s.noteDashHits(9);
    expect(s.maxHits.dash).toBe(17);
  });

  it('grand souffle : un lancer d\'Explosion qui tue 50 ennemis compte une fois, 49 ou un autre pouvoir non', () => {
    const s = new RunStats();
    s.noteCast('blast', 60, 0, 49);
    expect(s.bigBlasts).toBe(0);
    s.noteCast('blast', 50, 0, 50);
    expect(s.bigBlasts).toBe(1);
    s.noteCast('blast', 90, 0, 90); // un lancer = un exploit, même avec 90 tués
    expect(s.bigBlasts).toBe(2);
    s.noteCast('chain', 60, 0, 60);
    expect(s.bigBlasts).toBe(2);
    s.reset();
    expect(s.bigBlasts).toBe(0);
  });

  it('touché : le temps de la 11e blessure borne le temps « sans être touché plus de 10 fois »', () => {
    const s = new RunStats();
    for (let i = 0; i < HURT_LIMIT; i++) s.noteHurt(10 + i);
    expect(s.hurts).toBe(HURT_LIMIT);
    expect(s.hurtLimitAt).toBe(Infinity);
    s.noteHurt(77);
    expect(s.hurtLimitAt).toBe(77);
    s.noteHurt(90);
    expect(s.hurtLimitAt).toBe(77);
  });

  it('reset remet tout à zéro', () => {
    const s = new RunStats();
    s.noteKill('rifle', true, 1);
    s.noteCast('blast', 3, 0);
    s.noteHurt(1);
    s.reset();
    expect(s.kills).toBe(0);
    expect(s.killsBy).toEqual({});
    expect(s.casts).toBe(0);
    expect(s.hurts).toBe(0);
    expect(s.bestWindow).toBe(0);
  });
});

describe('Run : attribution des ennemis tués à leur source', () => {
  beforeEach(() => seedRandom(7));
  afterEach(() => resetRandom());

  it('un coup porté avec une source la retient pour le tué', () => {
    const run = makeRun();
    run.weapons.clear();
    const e = placeEnemy(run.enemies, 20, 20);
    run.enemies.hit(e, 9999, 0, 0, 'rifle');
    run.update(1 / 30, STILL);
    expect(run.stats.killsBy.rifle).toBe(1);
    expect(run.stats.kills).toBe(1);
  });

  it('c\'est la dernière source qui compte', () => {
    const run = makeRun();
    run.weapons.clear();
    const e = placeEnemy(run.enemies, 20, 20);
    run.enemies.hit(e, 1, 0, 0, 'aura');
    run.enemies.hit(e, 9999, 0, 0, 'blast');
    run.update(1 / 30, STILL);
    expect(run.stats.killsBy).toEqual({ blast: 1 });
  });

  it('une vraie arme attribue ses morts à son identifiant', () => {
    const run = makeRun();
    for (let i = 0; i < 6; i++) placeEnemy(run.enemies, 3 + i * 0.3, 0.5);
    for (let i = 0; i < 300 && run.stats.kills < 3; i++) run.update(1 / 30, STILL);
    expect(run.stats.kills).toBeGreaterThan(0);
    expect(run.stats.killsBy.rifle).toBe(run.stats.kills);
  });

  it('les pouvoirs attribuent leurs morts, y compris la Ruée, et comptent lancers et touchés', () => {
    for (const id of ['blast', 'chain', 'beam', 'dash'] as const) {
      const run = makeRun();
      run.weapons.clear();
      run.special = specialDef(id)!;
      for (let i = 0; i < 5; i++) placeEnemy(run.enemies, 3 + i * 1.5, 0.2 * i, enemyType('slime'));
      run.charge = 1;
      expect(run.castSpecial(12, 0)).toBe(true);
      for (let i = 0; i < 40; i++) run.update(1 / 30, STILL);
      expect(run.stats.casts).toBe(1);
      expect(run.stats.castsBy[id]).toBe(1);
      expect(run.stats.killsBy[id], id).toBeGreaterThan(0);
      expect(run.stats.maxHits[id], id).toBeGreaterThan(0);
    }
  });

  it('le Gel compte les ennemis gelés et la Régénération les PV réellement rendus', () => {
    const run = makeRun();
    run.weapons.clear();
    run.special = specialDef('freeze')!;
    for (let i = 0; i < 4; i++) placeEnemy(run.enemies, 3 + i, 0, enemyType('orc'));
    run.charge = 1;
    run.castSpecial(5, 0);
    expect(run.stats.frozen).toBe(4);

    const heal = makeRun();
    heal.weapons.clear();
    heal.special = specialDef('regen')!;
    heal.player.hp = heal.player.stats.maxHp - 10;
    heal.charge = 1;
    heal.castSpecial(0, 0);
    expect(heal.stats.healed).toBeCloseTo(10, 5);
    heal.charge = 1;
    heal.castSpecial(0, 0);
    expect(heal.stats.healed).toBeCloseTo(10, 5); // déjà au maximum : rien de plus
  });

  describe('grand souffle : 50 ennemis tués d\'un seul lancer d\'Explosion', () => {
    /** Une partie sans arme, avec `count` slimes groupés autour du point (12, 0). */
    function crowd(count: number) {
      const run = makeRun();
      run.weapons.clear();
      run.special = specialDef('blast')!;
      for (let i = 0; i < count; i++) placeEnemy(run.enemies, 12 + (i % 8) * 0.2 - 0.7, Math.floor(i / 8) * 0.2 - 0.7);
      return run;
    }
    const cast = (run: ReturnType<typeof crowd>) => {
      run.charge = 1;
      expect(run.castSpecial(12, 0)).toBe(true);
    };

    it('50 tués comptent un exploit', () => {
      const run = crowd(50);
      cast(run);
      expect(run.stats.bigBlasts).toBe(1);
    });

    it('49 tués n\'en comptent pas', () => {
      const run = crowd(49);
      cast(run);
      expect(run.stats.bigBlasts).toBe(0);
    });

    it('50 tués répartis sur deux lancers n\'en comptent pas', () => {
      const run = crowd(25);
      cast(run);
      run.update(1 / 30, STILL);
      for (let i = 0; i < 25; i++) placeEnemy(run.enemies, 12, 0);
      cast(run);
      expect(run.stats.bigBlasts).toBe(0);
    });

    it('les ennemis déjà tués par une arme ne comptent pas, ni ceux qui survivent', () => {
      const run = crowd(49);
      const dead = placeEnemy(run.enemies, 12, 0);
      run.enemies.hit(dead, 9999, 0, 0, 'rifle'); // mort, pas encore retiré
      placeEnemy(run.enemies, 12, 0, enemyType('orc')).hp = 1e9; // touché mais debout
      cast(run);
      expect(run.stats.bigBlasts).toBe(0);
    });
  });

  it('une nouvelle partie remet les mesures à zéro', () => {
    const run = makeRun();
    run.stats.noteKill('rifle', false, 1);
    run.reset();
    expect(run.stats.kills).toBe(0);
  });
});

describe('Run : chaque arme attribue ses morts à son identifiant', () => {
  beforeEach(() => seedRandom(11));
  afterEach(() => resetRandom());

  for (const weapon of ['rifle', 'aura', 'spear', 'mines']) {
    it(`${weapon}`, () => {
      const run = makeRun();
      run.reset(undefined, { weapon });
      run.player.invincible = true;
      for (let i = 0; i < 40 && run.stats.kills < 5; i++) {
        // Des ennemis tout près, renouvelés ; le héros marche (les mines ne se posent qu'en marchant).
        for (let k = 0; k < 6; k++) placeEnemy(run.enemies, 2 + k * 0.4, (k % 2 ? 1 : -1) * 0.8);
        for (let t = 0; t < 30; t++) run.update(1 / 30, { x: Math.cos(i * 0.5), y: Math.sin(i * 0.5) });
      }
      expect(run.stats.kills).toBeGreaterThan(0);
      expect(run.stats.killsBy[weapon]).toBe(run.stats.kills);
    });
  }
});
