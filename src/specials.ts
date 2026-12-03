import type { Enemies, Enemy } from './enemies';
import type { Player } from './player';
import type { SpecialDef } from './specialData';
import { ARENA } from './world';

/**
 * Effets des pouvoirs spéciaux (simulation seulement : aucun rendu, c'est ce que les tests font tourner).
 * Les données de chaque pouvoir (prix, jauge, visée) sont dans `specialData.ts`. Les dégâts sont en multiple de ceux d'un tir
 * du héros. Les recherches d'ennemis passent par `Enemies.nearby` (index spatial), comme celles des armes.
 */

/** Explosion : rayon de la zone, dégâts (multiple d'un tir) et jauge (points d'XP d'ennemis à tuer, un slime vaut 1). */
export const SPECIAL_RADIUS = 5;
export const SPECIAL_DAMAGE = 8;
export const SPECIAL_COST = 70;

/** Foudre en chaîne : l'ennemi frappé est le plus proche du point touché (à `CHAIN_START_RANGE` au plus), puis l'éclair saute. */
export const CHAIN_DAMAGE = 8;
export const CHAIN_START_RANGE = 6;
export const CHAIN_JUMP = 6;
export const CHAIN_MAX = 30;

/** Gel : rayon de la zone, durée du gel (secondes) et dégâts. Un boss gelé n'est que ralenti (`BOSS_FROZEN_SPEED`). */
export const FREEZE_RADIUS = 6;
export const FREEZE_TIME = 4;
export const FREEZE_DAMAGE = 2;

/** Régénération : part des PV max rendue. */
export const REGEN_PART = 0.35;

/** Ruée : distance parcourue (bornée entre le minimum et le maximum, selon le point touché), durée, dégâts et demi-largeur. */
export const DASH_DISTANCE = 12;
export const DASH_MIN_DISTANCE = 3;
export const DASH_TIME = 0.3;
export const DASH_DAMAGE = 5;
export const DASH_HALF_WIDTH = 1;
/** Le bouclier de la Ruée dure un peu plus que la ruée elle-même : le héros n'est pas touché à l'arrivée. */
const DASH_SHIELD_GRACE = 0.15;

/** Rayon dévastateur : longueur, demi-largeur et dégâts du faisceau. */
export const BEAM_LENGTH = 14;
export const BEAM_HALF_WIDTH = 1;
export const BEAM_DAMAGE = 40;

interface Point {
  x: number;
  z: number;
}

/** Ce qu'un pouvoir vient de faire : de quoi dessiner l'effet et faire le bruit (envoyé à `RunEvents.onSpecial`). */
export interface SpecialCast {
  id: string;
  /** Point touché (ou position du héros pour un pouvoir sans visée). */
  x: number;
  z: number;
  /** Taille de l'effet : rayon de la zone, demi-largeur du faisceau ou de la ruée. */
  radius: number;
  /** Où était le héros au déclenchement. */
  fromX: number;
  fromZ: number;
  /** Éclair : les ennemis frappés, dans l'ordre. Faisceau et Ruée : le point d'arrivée. Sinon vide. */
  points: Point[];
  /** Ennemis touchés par ce lancer (gelés, pour le Gel) ; la Ruée les compte en route (`Dash.lastHits`). Pour les défis. */
  hits: number;
  /** PV réellement rendus au héros (Régénération). Pour les défis. */
  healed: number;
  /** Ennemis tués sur le coup (Explosion seulement). Pour les défis. */
  kills?: number;
}

/** Direction (vecteur unitaire) de (player) vers (x, z) ; devant le héros s'il est exactement dessus. */
function directionTo(player: Player, x: number, z: number): { dx: number; dz: number; dist: number } {
  const dx = x - player.x;
  const dz = z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) {
    const angle = player.group.rotation.y;
    return { dx: Math.sin(angle), dz: Math.cos(angle), dist: 0 };
  }
  return { dx: dx / dist, dz: dz / dist, dist };
}

const clampArena = (v: number): number => Math.max(-ARENA, Math.min(ARENA, v));

/** Ruée en cours : déplace le héros en ligne droite pendant `DASH_TIME` et blesse les ennemis qu'il traverse. */
export class Dash {
  /** Temps restant de la ruée (0 = pas de ruée). */
  time = 0;
  private dx = 0;
  private dz = 0;
  private speed = 0;
  private readonly hit = new Set<Enemy>();
  /** Ennemis traversés par la dernière ruée terminée (pour les défis). */
  lastHits = 0;

  get active(): boolean {
    return this.time > 0;
  }

  reset(): void {
    this.time = 0;
    this.hit.clear();
    this.lastHits = 0;
  }

  /** Lance la ruée vers (x, z) ; renvoie le point d'arrivée. */
  start(player: Player, x: number, z: number): Point {
    const { dx, dz, dist } = directionTo(player, x, z);
    const length = dist === 0 ? DASH_DISTANCE : Math.min(DASH_DISTANCE, Math.max(DASH_MIN_DISTANCE, dist));
    this.dx = dx;
    this.dz = dz;
    this.speed = length / DASH_TIME;
    this.time = DASH_TIME;
    this.hit.clear();
    player.shield = Math.max(player.shield, DASH_TIME + DASH_SHIELD_GRACE);
    player.group.rotation.y = Math.atan2(dx, dz);
    return { x: clampArena(player.x + dx * length), z: clampArena(player.z + dz * length) };
  }

  /** Avance d'une image : à appeler après `player.update`, tant que `active`. */
  step(dt: number, player: Player, enemies: Enemies): void {
    const step = Math.min(dt, this.time);
    const fromX = player.x;
    const fromZ = player.z;
    player.group.position.x = clampArena(player.x + this.dx * this.speed * step);
    player.group.position.z = clampArena(player.z + this.dz * this.speed * step);
    player.moving = true;
    this.time -= step;
    const damage = player.stats.damage * DASH_DAMAGE;
    // Le contact se teste sur tout le segment parcouru pendant l'image : à cette vitesse, ne regarder que le point d'arrivée
    // laisserait passer des ennemis au bord du couloir quand les images sont longues.
    const sx = player.x - fromX;
    const sz = player.z - fromZ;
    const length2 = sx * sx + sz * sz;
    const near = enemies.nearby(fromX + sx / 2, fromZ + sz / 2, Math.sqrt(length2) / 2 + DASH_HALF_WIDTH + player.radius);
    for (let k = 0; k < near; k++) {
      const e = enemies.list[enemies.nearIds[k]];
      if (e.hp <= 0 || this.hit.has(e)) continue;
      // Point du segment le plus proche de l'ennemi.
      const t = length2 > 0 ? Math.max(0, Math.min(1, ((e.x - fromX) * sx + (e.z - fromZ) * sz) / length2)) : 0;
      if (Math.hypot(e.x - fromX - sx * t, e.z - fromZ - sz * t) > e.radius + player.radius + DASH_HALF_WIDTH) continue;
      this.hit.add(e);
      // Le recul écarte l'ennemi du héros.
      const ex = e.x - player.x;
      const ez = e.z - player.z;
      const d = Math.hypot(ex, ez) || 0.0001;
      enemies.hit(e, damage, ex / d, ez / d, 'dash');
    }
    if (this.time <= 0) {
      this.lastHits = this.hit.size;
      this.hit.clear();
    }
  }
}

/** Explosion : blesse et repousse tous les ennemis dans le rayon, plus fort qu'un tir. */
function blast(player: Player, enemies: Enemies, x: number, z: number): SpecialCast {
  const damage = player.stats.damage * SPECIAL_DAMAGE;
  let hits = 0;
  let kills = 0;
  // Copie de la liste : les callbacks de hit ne doivent pas perturber le parcours.
  for (const e of [...enemies.list]) {
    const dx = e.x - x;
    const dz = e.z - z;
    const d = Math.hypot(dx, dz);
    if (d > SPECIAL_RADIUS + e.radius) continue;
    // Recul vers l'extérieur de l'explosion, plus fort que celui d'un tir.
    const push = d > 0.001 ? 4 / d : 0;
    // Un ennemi déjà mort (tué par une arme, pas encore retiré) ne compte pas pour l'Explosion.
    const alive = e.hp > 0;
    enemies.hit(e, damage, dx * push, dz * push, 'blast');
    if (alive && e.hp <= 0) kills++;
    hits++;
  }
  return { id: 'blast', x, z, radius: SPECIAL_RADIUS, fromX: player.x, fromZ: player.z, points: [], hits, healed: 0, kills };
}

/** Foudre en chaîne : frappe l'ennemi le plus proche du point, puis saute d'ennemi en ennemi sans jamais frapper deux fois le même. */
function chain(player: Player, enemies: Enemies, x: number, z: number): SpecialCast {
  const targets: Enemy[] = [];
  const first = enemies.nearest(x, z, CHAIN_START_RANGE);
  if (first) {
    targets.push(first);
    let current = first;
    while (targets.length < CHAIN_MAX) {
      let best: Enemy | null = null;
      let bestD = Infinity;
      const near = enemies.nearby(current.x, current.z, CHAIN_JUMP);
      for (let k = 0; k < near; k++) {
        const e = enemies.list[enemies.nearIds[k]];
        if (e.hp <= 0 || targets.includes(e)) continue;
        const d = Math.hypot(e.x - current.x, e.z - current.z);
        if (d > CHAIN_JUMP + e.radius || d >= bestD) continue;
        best = e;
        bestD = d;
      }
      if (!best) break;
      targets.push(best);
      current = best;
    }
  }
  const damage = player.stats.damage * CHAIN_DAMAGE;
  const points: Point[] = [];
  let from: Point = { x, z };
  for (const e of targets) {
    const d = Math.hypot(e.x - from.x, e.z - from.z) || 0.0001;
    enemies.hit(e, damage, (e.x - from.x) / d, (e.z - from.z) / d, 'chain');
    points.push({ x: e.x, z: e.z });
    from = e;
  }
  return { id: 'chain', x, z, radius: CHAIN_JUMP, fromX: player.x, fromZ: player.z, points, hits: targets.length, healed: 0 };
}

/** Gel : fige les ennemis de la zone (les boss sont ralentis) et leur inflige des dégâts. */
function freeze(player: Player, enemies: Enemies, x: number, z: number): SpecialCast {
  const damage = player.stats.damage * FREEZE_DAMAGE;
  const near = enemies.nearby(x, z, FREEZE_RADIUS);
  let hits = 0;
  for (let k = 0; k < near; k++) {
    const e = enemies.list[enemies.nearIds[k]];
    if (e.hp <= 0 || Math.hypot(e.x - x, e.z - z) > FREEZE_RADIUS + e.radius) continue;
    e.frozen = FREEZE_TIME;
    enemies.hit(e, damage, 0, 0, 'freeze');
    hits++;
  }
  return { id: 'freeze', x, z, radius: FREEZE_RADIUS, fromX: player.x, fromZ: player.z, points: [], hits, healed: 0 };
}

/** Régénération : rend une part des PV max au héros (jamais au-delà du maximum). Ne blesse personne. */
function regen(player: Player): SpecialCast {
  const before = player.hp;
  player.heal(player.stats.maxHp * REGEN_PART);
  return { id: 'regen', x: player.x, z: player.z, radius: 2.5, fromX: player.x, fromZ: player.z, points: [], hits: 0, healed: player.hp - before };
}

/** Rayon dévastateur : un faisceau depuis le héros vers le point touché, qui blesse tout ce qu'il traverse. */
function beam(player: Player, enemies: Enemies, x: number, z: number): SpecialCast {
  const { dx, dz } = directionTo(player, x, z);
  const damage = player.stats.damage * BEAM_DAMAGE;
  const near = enemies.nearby(player.x + dx * (BEAM_LENGTH / 2), player.z + dz * (BEAM_LENGTH / 2), BEAM_LENGTH / 2 + BEAM_HALF_WIDTH);
  let hits = 0;
  for (let k = 0; k < near; k++) {
    const e = enemies.list[enemies.nearIds[k]];
    if (e.hp <= 0) continue;
    const rx = e.x - player.x;
    const rz = e.z - player.z;
    // Distance le long du faisceau, et à côté de son axe.
    const along = rx * dx + rz * dz;
    const aside = Math.abs(rx * dz - rz * dx);
    if (along < -e.radius || along > BEAM_LENGTH + e.radius || aside > BEAM_HALF_WIDTH + e.radius) continue;
    enemies.hit(e, damage, dx, dz, 'beam');
    hits++;
  }
  const end = { x: player.x + dx * BEAM_LENGTH, z: player.z + dz * BEAM_LENGTH };
  return { id: 'beam', x, z, radius: BEAM_HALF_WIDTH, fromX: player.x, fromZ: player.z, points: [end], hits, healed: 0 };
}

/** Déclenche le pouvoir au point (x, z) (ignoré par la Régénération) et dit ce qui s'est passé. */
export function castSpecialEffect(def: SpecialDef, player: Player, enemies: Enemies, dash: Dash, x: number, z: number): SpecialCast {
  switch (def.id) {
    case 'chain':
      return chain(player, enemies, x, z);
    case 'freeze':
      return freeze(player, enemies, x, z);
    case 'regen':
      return regen(player);
    case 'beam':
      return beam(player, enemies, x, z);
    case 'dash': {
      const fromX = player.x;
      const fromZ = player.z;
      const end = dash.start(player, x, z);
      return { id: 'dash', x, z, radius: DASH_HALF_WIDTH, fromX, fromZ, points: [end], hits: 0, healed: 0 };
    }
    default:
      return blast(player, enemies, x, z);
  }
}
