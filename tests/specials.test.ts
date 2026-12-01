import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Effects } from '../src/effects';
import { BOSS_FROZEN_SPEED, BOSS_TYPES, Enemies, ICE_COLOR, ICE_FLASH_COLOR, placeholderVisuals } from '../src/enemies';
import { baseStats } from '../src/player';
import { resetRandom, seedRandom } from '../src/rng';
import type { Run } from '../src/run';
import { CHEST_SPECIAL_CHANCE, DEFAULT_SPECIAL, SPECIALS, specialDef } from '../src/specialData';
import {
  BEAM_DAMAGE,
  BEAM_HALF_WIDTH,
  BEAM_LENGTH,
  CHAIN_DAMAGE,
  CHAIN_MAX,
  Dash,
  DASH_DAMAGE,
  DASH_DISTANCE,
  DASH_HALF_WIDTH,
  DASH_MIN_DISTANCE,
  DASH_TIME,
  FREEZE_DAMAGE,
  FREEZE_RADIUS,
  FREEZE_TIME,
  REGEN_PART,
  SPECIAL_COST,
  SPECIAL_DAMAGE,
  SPECIAL_RADIUS,
  type SpecialCast,
} from '../src/specials';
import { ARENA } from '../src/world';
import { STILL, enemyType, makeArena, makeRun, placeEnemy } from './helpers';

beforeEach(() => seedRandom(4321));
afterEach(() => resetRandom());

/**
 * Partie neuve avec le pouvoir donné, sans l'arme de départ (ses tirs fausseraient les mesures), et des dégâts réduits à 5
 * pour que les orcs (70 PV) survivent aux coups.
 */
function runWith(special: string, events = {}): Run {
  const run = makeRun(events);
  run.reset(baseStats(), { special });
  run.weapons.clear();
  run.player.stats.damage = 5;
  return run;
}

/** Orc à (x, z), rangé dans l'index de recherche comme en jeu (où `reindex` est appelé à chaque image). */
function orc(run: Run, x: number, z: number) {
  const e = placeEnemy(run.enemies, x, z, enemyType('orc'));
  run.enemies.reindex();
  return e;
}

/** Avance la partie de `seconds`, par pas de 50 ms. */
function advance(run: Run, seconds: number, move = STILL): void {
  for (let t = 0; t < seconds; t += 0.05) {
    run.update(0.05, move);
    run.pendingChoices = null;
  }
}

describe('Pouvoirs spéciaux : catalogue', () => {
  it('commence par l’Explosion, gratuite, et chaque pouvoir est complet', () => {
    expect(DEFAULT_SPECIAL).toBe('blast');
    expect(specialDef('blast')?.cost).toBe(0);
    expect(new Set(SPECIALS.map((s) => s.id)).size).toBe(SPECIALS.length);
    for (const s of SPECIALS) {
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.icon.startsWith('<svg')).toBe(true);
      expect(s.charge).toBeGreaterThan(0);
      // Un pouvoir se paie ou se trouve : jamais les deux, jamais ni l'un ni l'autre (sauf celui de départ).
      if (s.chest) expect(s.chestChance).toBe(CHEST_SPECIAL_CHANCE);
      else if (s.id !== DEFAULT_SPECIAL) expect(s.cost).toBeGreaterThan(0);
    }
  });

  it('propose les prix et les pouvoirs de coffre décidés', () => {
    expect(['chain', 'freeze', 'regen'].map((id) => specialDef(id)?.cost)).toEqual([1800, 3200, 4500]);
    expect(SPECIALS.filter((s) => s.chest).map((s) => s.id)).toEqual(['dash', 'beam']);
    // Seule la Régénération n'a pas de visée.
    expect(SPECIALS.filter((s) => s.aim === 'none').map((s) => s.id)).toEqual(['regen']);
  });

  it('applique l’équilibrage décidé', () => {
    expect([SPECIAL_RADIUS, SPECIAL_DAMAGE, SPECIAL_COST]).toEqual([5, 8, 70]);
    expect([CHAIN_MAX, CHAIN_DAMAGE]).toEqual([30, 8]);
    expect([FREEZE_RADIUS, FREEZE_TIME, FREEZE_DAMAGE]).toEqual([6, 4, 2]);
    expect(REGEN_PART).toBe(0.35);
    expect([DASH_MIN_DISTANCE, DASH_DISTANCE, DASH_TIME, DASH_DAMAGE, DASH_HALF_WIDTH]).toEqual([3, 12, 0.3, 5, 1]);
    expect([BEAM_DAMAGE, BEAM_LENGTH, BEAM_HALF_WIDTH]).toEqual([40, 14, 1]);
    expect(SPECIALS.map((s) => [s.id, s.charge])).toEqual([['blast', 70], ['chain', 60], ['freeze', 100], ['regen', 60], ['dash', 40], ['beam', 50]]);
  });

  it('prend l’Explosion pour un pouvoir inconnu ou absent', () => {
    const run = makeRun();
    run.reset(baseStats(), { special: 'inconnu' });
    expect(run.special.id).toBe('blast');
    run.reset(baseStats(), {});
    expect(run.special.id).toBe('blast');
  });

  it('remplit la jauge selon le coût du pouvoir choisi', () => {
    const blast = runWith('blast');
    const dash = runWith('dash');
    for (const run of [blast, dash]) {
      for (let i = 0; i < 20; i++) placeEnemy(run.enemies, 30, i).hp = 0;
      run.update(0.001, STILL);
    }
    expect(blast.charge).toBeCloseTo(20 / 70);
    expect(dash.charge).toBeCloseTo(20 / 40);
  });
});

describe('Foudre en chaîne', () => {
  it('frappe l’ennemi le plus proche du point touché puis saute d’ennemi en ennemi, une fois chacun', () => {
    const casts: SpecialCast[] = [];
    const run = runWith('chain', { onSpecial: (c: SpecialCast) => casts.push(c) });
    const chain = [4, 7, 10, 13].map((x) => orc(run, x, 0));
    const far = orc(run, 40, 0);
    run.charge = 1;
    expect(run.castSpecial(5, 1)).toBe(true);
    const damage = run.player.stats.damage * CHAIN_DAMAGE;
    for (const e of chain) expect(e.hp).toBeCloseTo(e.type.hp - damage);
    expect(far.hp).toBe(far.type.hp);
    expect(casts[0].id).toBe('chain');
    expect(casts[0].points).toHaveLength(4);
    expect(run.charge).toBe(0);
  });

  it('ne saute jamais sur un ennemi déjà frappé, même au milieu d’un groupe serré', () => {
    const run = runWith('chain');
    const group = [orc(run, 5, 0), orc(run, 6, 1), orc(run, 6, -1), orc(run, 7, 0)];
    run.charge = 1;
    run.castSpecial(5, 0);
    for (const e of group) expect(e.hp).toBeCloseTo(e.type.hp - run.player.stats.damage * CHAIN_DAMAGE);
  });

  it('s’arrête à trente ennemis', () => {
    const run = runWith('chain');
    const line = Array.from({ length: 45 }, (_, i) => orc(run, -33 + i * 1.5, 0));
    run.charge = 1;
    run.castSpecial(-33, 0);
    expect(line.filter((e) => e.hp < e.type.hp)).toHaveLength(CHAIN_MAX);
  });

  it('est tirée quand même sans ennemi près du point : aucun dégât', () => {
    const run = runWith('chain');
    const e = orc(run, 30, 0);
    run.charge = 1;
    expect(run.castSpecial(0, 0)).toBe(true);
    expect(e.hp).toBe(e.type.hp);
    expect(run.charge).toBe(0);
  });
});

describe('Gel', () => {
  it('fige et blesse les ennemis de la zone, pas ceux au-delà', () => {
    const run = runWith('freeze');
    const inside = orc(run, 6, 0);
    const outside = orc(run, 6 + FREEZE_RADIUS + 3, 0);
    run.charge = 1;
    run.castSpecial(6, 0);
    expect(inside.frozen).toBe(FREEZE_TIME);
    expect(inside.hp).toBeCloseTo(inside.type.hp - run.player.stats.damage * FREEZE_DAMAGE);
    expect(outside.frozen).toBe(0);
    expect(outside.hp).toBe(outside.type.hp);
  });

  it('immobilise un ennemi gelé, qui ne blesse plus, puis il repart', () => {
    const run = runWith('freeze');
    const frozen = orc(run, 6, 0);
    const free = orc(run, 6, 20);
    run.charge = 1;
    run.castSpecial(6, 0);
    const x0 = frozen.x;
    const z1 = free.z;
    advance(run, 0.5);
    expect(frozen.x).toBe(x0);
    // L'ennemi non gelé, lui, avance vers le héros.
    expect(free.z).toBeLessThan(z1);
    // Collé au héros, un ennemi gelé n'inflige aucun dégât.
    const hp = run.player.hp;
    frozen.x = run.player.x + 0.5;
    frozen.z = run.player.z;
    advance(run, 0.5);
    expect(run.player.hp).toBe(hp);
    // Après FREEZE_TIME, il repart.
    advance(run, FREEZE_TIME);
    expect(frozen.frozen).toBeLessThanOrEqual(0);
  });

  it('ne fait que ralentir un boss de moitié', () => {
    const slowed = runWith('freeze');
    const normal = runWith('freeze');
    const bosses = [slowed, normal].map((run) => {
      const b = run.enemies.spawn(0, 0, 0, BOSS_TYPES[0]);
      b.x = 20;
      b.z = 0;
      run.enemies.reindex();
      return b;
    });
    slowed.charge = 1;
    slowed.castSpecial(20, 0);
    expect(bosses[0].frozen).toBe(FREEZE_TIME);
    advance(slowed, 0.5);
    advance(normal, 0.5);
    const moveSlowed = 20 - bosses[0].x;
    const moveNormal = 20 - bosses[1].x;
    expect(moveNormal).toBeGreaterThan(1);
    expect(moveSlowed / moveNormal).toBeCloseTo(BOSS_FROZEN_SPEED, 1);
  });
});

describe('Apparence d’un ennemi gelé', () => {
  /** Couleur d'instance du premier ennemi dessiné avec ce matériau, et nombre de disques de givre au sol. */
  function drawn(scene: THREE.Scene, material: THREE.Material) {
    const meshes = scene.children.filter((m): m is THREE.InstancedMesh => m instanceof THREE.InstancedMesh);
    const body = meshes.find((m) => m.material === material && m.count > 0)!;
    const color = new THREE.Color();
    body.getColorAt(0, color);
    const frost = scene.getObjectByName('frost') as THREE.InstancedMesh;
    return { color: color.toArray(), frost: frost.visible ? frost.count : 0 };
  }

  /** La couleur d'un ennemi gelé est écrite en négatif : le matériau la prend alors à la place des couleurs du modèle. */
  const iced = (c: THREE.Color) => c.toArray().map((v) => expect.closeTo(-v, 5));

  it.each(['slime', 'boss-orc'])('dessine un %s gelé en bleu glace avec son disque, même touché, puis normalement', (id) => {
    const { player } = makeArena();
    const scene = new THREE.Scene();
    const visuals = placeholderVisuals();
    const enemies = new Enemies(scene, visuals);
    const e = placeEnemy(enemies, 10, 0, enemyType(id));
    const step = () => {
      enemies.update(0.001, 0, player);
      return drawn(scene, visuals[id].material);
    };

    let seen = step();
    expect(seen.color[0]).toBeGreaterThanOrEqual(0);
    expect(seen.frost).toBe(0);

    e.frozen = 1;
    expect(step()).toEqual({ color: iced(ICE_COLOR), frost: 1 });

    e.flash = 0.1;
    expect(step()).toEqual({ color: iced(ICE_FLASH_COLOR), frost: 1 });

    e.frozen = 0;
    e.flash = 0;
    seen = step();
    expect(seen.color[0]).toBeGreaterThanOrEqual(0);
    expect(seen.frost).toBe(0);
  });

  it('est un bleu franc : le bleu domine nettement, touché ou non', () => {
    for (const c of [ICE_COLOR, ICE_FLASH_COLOR]) {
      expect(c.r).toBeGreaterThan(0);
      expect(c.b).toBeGreaterThan(c.g * 1.5);
      expect(c.b).toBeGreaterThan(c.r * 2);
    }
  });

  it('remplace les couleurs du modèle dans le matériau de chaque ennemi', () => {
    const visuals = placeholderVisuals();
    new Enemies(new THREE.Scene(), visuals);
    for (const visual of Object.values(visuals)) {
      const shader = { vertexShader: '#include <color_vertex>', fragmentShader: '' };
      visual.material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer);
      expect(shader.vertexShader).toContain('vColor.rgb = - instanceColor.rgb');
    }
    // Le passage de Three.js modifié existe toujours dans la version installée.
    expect(THREE.ShaderLib.toon.vertexShader).toContain('#include <color_vertex>');
  });
});

describe('Effet de la Foudre', () => {
  it('se voit jusqu’à la quarantième cible, même quand les autres effets saturent l’écran', () => {
    const effects = new Effects(new THREE.Scene(), new THREE.PerspectiveCamera(), null as unknown as HTMLElement);
    const white = new THREE.Color(1, 1, 1);
    const color = new THREE.Color(1, 0.9, 0.3);
    effects.burst(0, 0, 0, white, 10_000);
    // Pire cas : des sauts de la longueur maximale.
    const points = Array.from({ length: CHAIN_MAX }, (_, i) => ({ x: (i % 2) * 6.5, z: i * 2 }));
    effects.lightning(0, -6, points, color);
    const particles = (effects as unknown as { particles: { x: number; z: number; color: THREE.Color }[] }).particles;
    for (const p of points) expect(particles.some((q) => q.color === color && Math.hypot(q.x - p.x, q.z - p.z) < 2)).toBe(true);
    // La réserve ne profite qu'à la foudre : les effets ordinaires restent plafonnés.
    const count = particles.length;
    effects.burst(0, 0, 0, white, 10_000);
    expect(particles.length).toBe(count);
  });
});

describe('Régénération', () => {
  it('rend 35 % des PV max, sans dépasser le maximum, et ne blesse personne', () => {
    const run = runWith('regen');
    const e = orc(run, 3, 0);
    run.player.hp = 30;
    run.charge = 1;
    // Aucune visée : le point passé est ignoré.
    expect(run.castSpecial(999, 999)).toBe(true);
    expect(run.player.hp).toBeCloseTo(30 + run.player.stats.maxHp * REGEN_PART);
    expect(e.hp).toBe(e.type.hp);

    run.player.hp = run.player.stats.maxHp - 5;
    run.charge = 1;
    run.castSpecial(0, 0);
    expect(run.player.hp).toBe(run.player.stats.maxHp);
  });
});

describe('Ruée', () => {
  it('fonce vers le point touché sur la distance maximale, blesse ce qu’elle traverse, et le héros ne craint aucun coup', () => {
    const run = runWith('dash');
    const path = [orc(run, 3, 0), orc(run, 6, 0)];
    const beside = orc(run, 6, 6);
    run.charge = 1;
    run.castSpecial(30, 0);
    expect(run.dash.active).toBe(true);
    expect(run.player.shield).toBeCloseTo(0.45);
    // Un ennemi collé au héros ne le blesse pas pendant la ruée.
    const hp = run.player.hp;
    advance(run, DASH_TIME + 0.05);
    expect(run.player.hp).toBe(hp);
    expect(run.player.x).toBeCloseTo(DASH_DISTANCE, 1);
    expect(run.player.z).toBeCloseTo(0, 1);
    for (const e of path) expect(e.hp).toBeCloseTo(e.type.hp - run.player.stats.damage * DASH_DAMAGE, 5);
    expect(beside.hp).toBe(beside.type.hp);
    expect(run.dash.active).toBe(false);
  });

  it('touche une fois chaque ennemi de son couloir, même avec des images longues', () => {
    const { player, enemies } = makeArena();
    // Au bord du couloir : un test limité à la position d'arrivée de chaque image les manquerait.
    const reach = DASH_HALF_WIDTH + player.radius + enemyType('slime').radius;
    const edge = Array.from({ length: 11 }, (_, i) => placeEnemy(enemies, i + 1, (i % 2 ? 1 : -1) * (reach - 0.03)));
    for (const e of edge) e.hp = 1000;
    const outside = placeEnemy(enemies, 6, reach + 0.1);
    outside.hp = 1000;
    const dash = new Dash();
    dash.start(player, 30, 0);
    while (dash.active) dash.step(0.05, player, enemies);
    for (const e of edge) expect(e.hp).toBeCloseTo(1000 - player.stats.damage * DASH_DAMAGE);
    expect(outside.hp).toBe(1000);
  });

  it('va moins loin quand le point est proche, mais toujours au moins la distance minimale', () => {
    const run = runWith('dash');
    run.charge = 1;
    run.castSpecial(10, 0);
    advance(run, DASH_TIME + 0.05);
    expect(run.player.x).toBeCloseTo(10, 1);

    const short = runWith('dash');
    short.charge = 1;
    short.castSpecial(1, 0);
    advance(short, DASH_TIME + 0.05);
    expect(short.player.x).toBeCloseTo(DASH_MIN_DISTANCE, 1);
  });

  it('ignore le joystick pendant la ruée, ne se relance pas, et n’invalide pas l’invincibilité de la Légende', () => {
    const run = runWith('dash');
    run.charge = 1;
    run.castSpecial(30, 0);
    run.update(0.05, { x: 0, y: 1 });
    expect(run.player.z).toBeCloseTo(0, 5);
    run.charge = 1;
    expect(run.castSpecial(30, 0)).toBe(false);

    const legend = runWith('dash');
    legend.player.invincible = true;
    legend.charge = 1;
    legend.castSpecial(30, 0);
    advance(legend, 1);
    expect(legend.player.invincible).toBe(true);
  });

  it('reste dans l’arène', () => {
    const run = runWith('dash');
    run.player.group.position.set(ARENA - 1, 0, 0);
    run.charge = 1;
    run.castSpecial(ARENA + 50, 0);
    advance(run, DASH_TIME + 0.05);
    expect(run.player.x).toBeLessThanOrEqual(ARENA);
  });

  it('ne recharge pas la jauge avec les ennemis qu’elle tue', () => {
    const run = runWith('dash');
    run.player.stats.damage = 10;
    for (const x of [2, 4, 6]) placeEnemy(run.enemies, x, 0);
    run.enemies.reindex();
    run.charge = 1;
    run.castSpecial(30, 0);
    advance(run, DASH_TIME + 0.1);
    expect(run.kills).toBe(3);
    expect(run.charge).toBe(0);
  });

  it('le bouclier retombe : un ennemi collé au héros le blesse de nouveau ensuite', () => {
    const run = runWith('dash');
    run.charge = 1;
    run.castSpecial(30, 0);
    advance(run, DASH_TIME + 0.5);
    expect(run.player.shield).toBe(0);
    const hp = run.player.hp;
    const e = orc(run, run.player.x + 0.5, 0);
    e.hp = 1e9;
    advance(run, 0.3);
    expect(run.player.hp).toBeLessThan(hp);
  });
});

describe('Rayon dévastateur', () => {
  it('blesse tout ce qu’il traverse sur sa longueur et sa largeur, rien d’autre', () => {
    const casts: SpecialCast[] = [];
    const run = runWith('beam', { onSpecial: (c: SpecialCast) => casts.push(c) });
    const hit = [orc(run, 4, 0), orc(run, 10, 0.5), orc(run, BEAM_LENGTH - 1, -0.4)];
    const miss = [
      orc(run, 6, 4), // à côté du faisceau
      orc(run, BEAM_LENGTH + 4, 0), // au-delà de sa longueur
      orc(run, -4, 0), // derrière le héros
    ];
    run.charge = 1;
    run.castSpecial(3, 0);
    const damage = run.player.stats.damage * BEAM_DAMAGE;
    for (const e of hit) expect(e.hp).toBeCloseTo(e.type.hp - damage);
    for (const e of miss) expect(e.hp).toBe(e.type.hp);
    expect(casts[0].points[0].x).toBeCloseTo(BEAM_LENGTH);
    expect(BEAM_HALF_WIDTH).toBeGreaterThan(0);
  });

  it('suit la direction du point touché, même en diagonale', () => {
    const run = runWith('beam');
    const onAxis = orc(run, 6, 6);
    const off = orc(run, 6, -6);
    run.charge = 1;
    run.castSpecial(1, 1);
    expect(onAxis.hp).toBeLessThan(onAxis.type.hp);
    expect(off.hp).toBe(off.type.hp);
  });
});

describe('Pouvoirs : cas communs', () => {
  it('chaque pouvoir se déclenche une fois la jauge pleine, la vide, et prévient l’affichage', () => {
    for (const s of SPECIALS) {
      const casts: string[] = [];
      const run = runWith(s.id, { onSpecial: (c: SpecialCast) => casts.push(c.id) });
      orc(run, 4, 0);
      expect(run.castSpecial(4, 0)).toBe(false);
      run.charge = 1;
      expect(run.castSpecial(4, 0)).toBe(true);
      expect(run.charge).toBe(0);
      expect(casts).toEqual([s.id]);
    }
  });

  it('ne se déclenche pas en plein choix d’amélioration ni après la mort', () => {
    const run = runWith('chain');
    run.charge = 1;
    run.pendingChoices = [];
    expect(run.castSpecial(0, 0)).toBe(false);
    run.pendingChoices = null;
    run.over = true;
    expect(run.castSpecial(0, 0)).toBe(false);
  });

  it('repart de zéro à chaque partie : plus de ruée, de bouclier ni de gel', () => {
    const run = runWith('dash');
    run.charge = 1;
    run.castSpecial(30, 0);
    run.reset(baseStats(), { special: 'blast' });
    expect(run.dash.active).toBe(false);
    expect(run.player.shield).toBe(0);
  });
});
