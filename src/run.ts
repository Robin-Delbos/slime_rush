import type * as THREE from 'three';
import { RunStats } from './runstats';
import { BOSS_TYPES, Enemies, NO_MODS, type Enemy, type EnemyMods, type EnemyVisuals } from './enemies';
import { Pickups, type PickupKind } from './pickups';
import { Player, baseStats, type MoveInput, type Stats } from './player';
import { rand, random } from './rng';
import { DEFAULT_SPECIAL, specialDef, type SpecialDef } from './specialData';
import { Dash, SPECIAL_COST, SPECIAL_DAMAGE, SPECIAL_RADIUS, castSpecialEffect, type SpecialCast } from './specials';
import { hasUpgradesLeft, rollUpgrades, WEAPON_PREFIX, type Upgrade } from './upgrades';
import { DEFAULT_WEAPON } from './weaponData';
import { Weapons, type WeaponStyle } from './weapons';

// Les valeurs de l'Explosion (le pouvoir de départ) restent exportées d'ici : les tests et le reste du jeu s'y réfèrent.
export { SPECIAL_COST, SPECIAL_DAMAGE, SPECIAL_RADIUS };

/** Signaux émis par la simulation ; l'affichage s'en sert pour les sons et les effets. */
export interface RunEvents {
  onShoot?(weapon: string, x: number, z: number, angle: number): void;
  /** L'aura vient de pulser. */
  onPulse?(x: number, z: number, radius: number): void;
  onEnemyHit?(e: Enemy, damage: number): void;
  onEnemyKilled?(e: Enemy): void;
  onPickup?(kind: PickupKind, value: number): void;
  onPlayerHurt?(): void;
  onLevelUp?(level: number): void;
  onGameOver?(): void;
  /** La jauge d'attaque spéciale vient de se remplir. */
  onSpecialReady?(): void;
  /** Un pouvoir spécial vient d'être déclenché. */
  onSpecial?(cast: SpecialCast): void;
  /** Une vague de boss commence : numéro de la vague et nombre de boss prévus. */
  onBossWave?(wave: number, count: number): void;
  onBossSpawn?(e: Enemy): void;
  onBossKilled?(e: Enemy): void;
  /** Un boss frappe autour de lui. */
  onBossSlam?(e: Enemy, radius: number): void;
  /** Une mine vient d'exploser. */
  onMineBlast?(x: number, z: number, radius: number): void;
  /** Un boss tire une salve de projectiles. */
  onBossFire?(e: Enemy): void;
  /** Le niveau 100 vient d'être atteint : le mode Légende commence. */
  onLegend?(): void;
  /** Les 60 secondes du mode Légende sont écoulées. */
  onLegendEnd?(): void;
  /** Un niveau sans carte vient de donner un bonus de dégâts (en pourcentage des dégâts de base). */
  onLevelBonus?(percent: number): void;
}

/** Réglages d'une partie, en plus des caractéristiques de départ du héros. */
export interface RunSetup {
  /** Arme choisie : la seule de la partie. */
  weapon?: string;
  /** Pouvoir spécial choisi (Explosion par défaut). */
  special?: string;
  /** Difficulté des ennemis. */
  mods?: EnemyMods;
  /** Apparence des projectiles et de leur traînée. */
  style?: WeaponStyle;
  /** Mode dev : niveau et temps (en secondes) de départ. */
  startLevel?: number;
  startTime?: number;
  /** Mode dev : donne les améliorations d'un joueur de ce niveau. */
  autoUpgrades?: boolean;
}

/** Un boss arrive toutes les 2 minutes, et il y en a un de plus à chaque vague (jusqu'à MAX_BOSSES en même temps). */
export const BOSS_INTERVAL = 120;
export const MAX_BOSSES = 4;
/** Délai entre deux boss d'une même vague. */
export const BOSS_SPACING = 6;
/** Ce qu'un boss lâche en mourant. */
export const BOSS_COINS = 33;
export const BOSS_COIN_VALUE = 3;
export const BOSS_GEMS = 33;
export const BOSS_GEM_VALUE = 3;
/**
 * Niveau secret : l'atteindre déclenche pendant 60 secondes un mode ultra-puissant (invincible, très fort),
 * puis la partie reprend normalement. Aucun bonus de pièces.
 */
export const LEGEND_LEVEL = 100;
export const LEGEND_TIME = 60;
export const LEGEND_BOOST = { damage: 10, cooldown: 1 / 3, speed: 1.3, magnet: 6 };

/** Part des PV max rendue à chaque passage de niveau (dès le premier). */
export const LEVEL_HEAL = 0.1;

/**
 * Rythme des cartes d'amélioration : une carte à chaque niveau jusqu'au niveau 6 (le début de partie ne change pas), puis aux
 * niveaux pairs seulement. Les autres niveaux ne rendent que des PV. Avec les 27 cartes du jeu, elles sont épuisées au niveau 50.
 */
export const CARD_EVERY_LEVEL_UNTIL = 6;
export const CARD_EVERY = 2;
/** Une fois les cartes épuisées, chaque niveau ajoute ce bonus aux dégâts de base (additif : +1 % par niveau). */
export const LEVEL_BONUS_DAMAGE = 0.01;

/** Le niveau atteint propose-t-il une carte (s'il en reste) ? */
export function offersCard(level: number): boolean {
  return level <= CARD_EVERY_LEVEL_UNTIL || level % CARD_EVERY === 0;
}

/** Aucun mouvement voulu (le héros est emporté par sa Ruée). */
const NO_MOVE: MoveInput = { x: 0, y: 0 };

/** XP nécessaire pour passer du niveau `level` au suivant. */
export function xpForLevel(level: number): number {
  return Math.round(4 + level * 3.5);
}

/**
 * Simulation d'une partie, sans rendu ni interface : c'est ce que les tests font tourner.
 * La partie se fige tant qu'un choix d'amélioration est en attente (`pendingChoices`).
 */
export class Run {
  readonly player: Player;
  readonly enemies: Enemies;
  readonly weapons: Weapons;
  readonly pickups: Pickups;
  readonly upgradeLevels = new Map<string, number>();
  /** Mesures de la partie pour les défis (tués par source, lancers, boss...). */
  readonly stats = new RunStats();

  time = 0;
  kills = 0;
  /** Boss tués (déjà compris dans `kills`). */
  bossKills = 0;
  level = 1;
  xp = 0;
  gold = 0;
  over = false;
  pendingChoices: Upgrade[] | null = null;
  /** Jauge d'attaque spéciale, de 0 à 1. */
  charge = 0;
  /** Pouvoir spécial de la partie (sa jauge, sa visée et son effet) et la Ruée en cours, s'il y en a une. */
  special: SpecialDef = specialDef(DEFAULT_SPECIAL)!;
  readonly dash = new Dash();
  /** Numéro de la dernière vague de boss lancée (0 = aucune). */
  bossWave = 0;
  /** Temps restant du mode Légende (0 = inactif). */
  legendTime = 0;
  /** Vrai dès que le niveau 100 a été atteint dans cette partie. */
  legendReached = false;
  /** Niveaux ayant donné le bonus de dégâts (cartes épuisées) : les dégâts valent 1 + 0,01 × ce nombre fois leur valeur sans bonus. */
  levelBonus = 0;
  /** Niveau et temps de départ de la partie (1 et 0, sauf en mode dev). */
  startLevel = 1;
  startTime = 0;

  private nextBossAt = BOSS_INTERVAL;
  /** Boss de la vague en cours qui n'ont pas encore été lancés. */
  private bossQueue = 0;
  private bossTimer = 0;
  private bossSerial = 0;
  private hurtCooldown = 0;
  /** Les ennemis tués par l'attaque spéciale ne rechargent pas la jauge. */
  private chargeLocked = false;

  constructor(
    scene: THREE.Scene,
    visuals: EnemyVisuals,
    public events: RunEvents = {},
  ) {
    this.player = new Player(scene);
    this.enemies = new Enemies(scene, visuals);
    this.weapons = new Weapons(scene);
    this.pickups = new Pickups(scene);

    this.weapons.onShoot = (weapon, x, z, angle) => this.events.onShoot?.(weapon, x, z, angle);
    this.weapons.onPulse = (x, z, radius) => this.events.onPulse?.(x, z, radius);
    this.weapons.onBlast = (x, z, radius) => this.events.onMineBlast?.(x, z, radius);
    this.enemies.onHit = (e, damage) => this.events.onEnemyHit?.(e, damage);
    this.enemies.onSlam = (e, radius) => this.events.onBossSlam?.(e, radius);
    this.enemies.onFire = (e) => this.events.onBossFire?.(e);
    this.pickups.onPickup = (kind, value) => this.events.onPickup?.(kind, value);
  }

  get xpNeeded(): number {
    return xpForLevel(this.level);
  }

  /** Remet tout à zéro pour une nouvelle partie avec les caractéristiques de départ et les réglages donnés. */
  reset(stats: Stats = baseStats(), setup: RunSetup = {}): void {
    this.player.reset(stats);
    this.enemies.clear();
    this.weapons.clear();
    this.pickups.clear();
    this.upgradeLevels.clear();
    this.enemies.mods = setup.mods ?? NO_MODS;
    this.weapons.style = setup.style ?? { projectile: null, trail: null };
    const weapon = setup.weapon ?? DEFAULT_WEAPON;
    if (this.weapons.levelUp(weapon) > 0) this.upgradeLevels.set(WEAPON_PREFIX + weapon, 1);
    this.stats.reset();
    this.time = 0;
    this.kills = 0;
    this.bossKills = 0;
    this.level = 1;
    this.xp = 0;
    this.gold = 0;
    this.over = false;
    this.pendingChoices = null;
    this.hurtCooldown = 0;
    this.charge = 0;
    this.chargeLocked = false;
    this.special = specialDef(setup.special ?? DEFAULT_SPECIAL) ?? specialDef(DEFAULT_SPECIAL)!;
    this.dash.reset();
    this.bossWave = 0;
    this.legendTime = 0;
    this.legendReached = false;
    this.levelBonus = 0;
    this.nextBossAt = BOSS_INTERVAL;
    this.bossQueue = 0;
    this.bossTimer = 0;
    this.bossSerial = 0;
    this.startLevel = 1;
    this.startTime = 0;
    this.applyCustomStart(setup);
  }

  /** Temps réellement joué : le temps de départ du mode dev n'est pas compté. */
  get survived(): number {
    return Math.max(0, this.time - this.startTime);
  }

  /** Vrai si la partie n'a pas démarré au niveau 1 et à 0 s (mode dev) : ni record ni récompense « normale ». */
  get customStart(): boolean {
    return this.startTime > 0 || this.startLevel > 1;
  }

  /** Mode dev : démarre au niveau et au temps demandés, avec (ou sans) les améliorations correspondantes. */
  private applyCustomStart(setup: RunSetup): void {
    const level = Math.max(1, Math.floor(setup.startLevel ?? 1));
    const time = Math.max(0, setup.startTime ?? 0);
    this.startLevel = level;
    this.startTime = time;
    this.time = time;
    // Les vagues de boss « déjà passées » ne se déclenchent pas toutes d'un coup : la prochaine arrive à l'échéance suivante.
    this.bossWave = Math.floor(time / BOSS_INTERVAL);
    this.nextBossAt = (this.bossWave + 1) * BOSS_INTERVAL;
    if (level > 1) {
      this.level = level;
      if (setup.autoUpgrades) this.grantUpgrades(level);
      this.player.hp = this.player.stats.maxHp;
    }
  }

  /**
   * Donne ce qu'un joueur aurait reçu en montant jusqu'au niveau `toLevel` : une carte tirée au hasard parmi celles qui seraient
   * proposées aux niveaux qui en offrent (comme un joueur qui choisirait au hasard), et le bonus de dégâts aux niveaux où les
   * cartes sont épuisées.
   */
  private grantUpgrades(toLevel: number): void {
    for (let level = 2; level <= toLevel; level++) {
      const picks = offersCard(level) ? rollUpgrades(this.upgradeLevels, 3) : [];
      if (picks.length > 0) this.applyUpgrade(picks[Math.floor(random() * picks.length)]);
      else if (!hasUpgradesLeft(this.upgradeLevels)) this.giveLevelBonus(false);
    }
  }

  /** Un niveau sans carte parce qu'il n'y a plus rien à améliorer : +1 % de dégâts de base, additif. */
  private giveLevelBonus(announce: boolean): void {
    const before = 1 + LEVEL_BONUS_DAMAGE * this.levelBonus;
    this.levelBonus++;
    this.player.stats.damage *= (1 + LEVEL_BONUS_DAMAGE * this.levelBonus) / before;
    if (announce) this.events.onLevelBonus?.(LEVEL_BONUS_DAMAGE * 100);
  }

  get specialReady(): boolean {
    return this.charge >= 1;
  }

  /**
   * Déclenche le pouvoir spécial choisi au point visé (sans effet de visée pour la Régénération). Les ennemis qu'il
   * tue ne rechargent pas la jauge. Renvoie false si la jauge n'est pas pleine.
   */
  castSpecial(x: number, z: number): boolean {
    if (this.over || this.pendingChoices || !this.specialReady || this.dash.active) return false;
    this.charge = 0;
    this.chargeLocked = true;
    const cast = castSpecialEffect(this.special, this.player, this.enemies, this.dash, x, z);
    this.stats.noteCast(cast.id, cast.hits, cast.healed, cast.kills);
    this.events.onSpecial?.(cast);
    return true;
  }

  update(dt: number, move: MoveInput): void {
    if (this.over || this.pendingChoices) return;
    const { player } = this;
    this.time += dt;

    if (this.legendTime > 0) {
      this.legendTime -= dt;
      if (this.legendTime <= 0) this.endLegend();
    }

    // Pendant la Ruée, le héros file tout droit : le joystick est ignoré, et ce que la ruée tue ne recharge pas la jauge.
    const dashing = this.dash.active;
    player.update(dt, dashing ? NO_MOVE : move);
    if (dashing) {
      this.dash.step(dt, player, this.enemies);
      if (!this.dash.active) this.stats.noteDashHits(this.dash.lastHits);
      this.chargeLocked = true;
    }
    this.updateBosses(dt);
    this.enemies.update(dt, this.time, player);
    this.weapons.update(dt, this.time, player, this.enemies);
    this.enemies.sweepDead((e) => {
      this.kills++;
      this.stats.noteKill(e.lastSource, !!e.boss, this.survived);
      if (e.boss) {
        this.bossKills++;
        this.dropBossLoot(e);
      } else {
        this.pickups.spawn('xp', e.x, e.z, e.type.xp);
        if (random() < e.type.coinChance) this.pickups.spawn('gold', e.x, e.z, e.type.coinValue);
      }
      this.events.onEnemyKilled?.(e);
      if (!this.chargeLocked && !this.specialReady) {
        this.charge = Math.min(1, this.charge + e.type.xp / this.special.charge);
        if (this.specialReady) this.events.onSpecialReady?.();
      }
    });
    this.chargeLocked = false;

    const gained = this.pickups.update(dt, this.time, player);
    this.xp += gained.xp * player.stats.xpMult;
    this.gold += gained.gold * player.stats.goldMult;

    this.hurtCooldown -= dt;
    if (player.hurt && this.hurtCooldown <= 0) {
      this.events.onPlayerHurt?.();
      this.stats.noteHurt(this.survived);
      this.hurtCooldown = 0.4;
    }
    player.hurt = false;

    if (player.hp <= 0) {
      this.over = true;
      this.events.onGameOver?.();
      return;
    }

    if (this.xp >= this.xpNeeded) {
      this.xp -= this.xpNeeded;
      this.level++;
      this.events.onLevelUp?.(this.level);
      // Chaque niveau rend un peu de vie, même quand il n'y a plus rien à améliorer.
      player.heal(player.stats.maxHp * LEVEL_HEAL);
      // Une carte seulement aux niveaux qui en offrent (voir `offersCard`), et s'il reste quelque chose à améliorer.
      const picks = offersCard(this.level) ? rollUpgrades(this.upgradeLevels, 3) : [];
      if (this.level === LEGEND_LEVEL && !this.legendReached) {
        // Niveau 100 : pas de cartes, le mode Légende commence.
        this.startLegend();
      } else if (picks.length > 0) {
        this.pendingChoices = picks;
      } else if (!hasUpgradesLeft(this.upgradeLevels)) {
        // Plus rien à améliorer : le soin est complété par un petit bonus de dégâts. Tant qu'il reste des cartes, un niveau sans
        // carte (impair) ne donne que le soin.
        this.giveLevelBonus(true);
      }
    }
  }

  private startLegend(): void {
    const { player } = this;
    this.legendReached = true;
    this.legendTime = LEGEND_TIME;
    player.invincible = true;
    player.stats.damage *= LEGEND_BOOST.damage;
    player.stats.cooldown *= LEGEND_BOOST.cooldown;
    player.stats.speed *= LEGEND_BOOST.speed;
    player.stats.magnet *= LEGEND_BOOST.magnet;
    this.events.onLegend?.();
  }

  private endLegend(): void {
    const { player } = this;
    this.legendTime = 0;
    player.invincible = false;
    player.stats.damage /= LEGEND_BOOST.damage;
    player.stats.cooldown /= LEGEND_BOOST.cooldown;
    player.stats.speed /= LEGEND_BOOST.speed;
    player.stats.magnet /= LEGEND_BOOST.magnet;
    this.events.onLegendEnd?.();
  }

  /** Lance les vagues de boss : une toutes les 2 minutes, avec un boss de plus à chaque fois. */
  private updateBosses(dt: number): void {
    if (this.time >= this.nextBossAt) {
      this.bossWave++;
      this.nextBossAt += BOSS_INTERVAL;
      const count = Math.min(this.bossWave, MAX_BOSSES);
      this.bossQueue += count;
      this.bossTimer = 0;
      this.events.onBossWave?.(this.bossWave, count);
    }
    if (this.bossQueue <= 0) return;
    this.bossTimer -= dt;
    // Les boss arrivent un par un, et jamais plus de MAX_BOSSES à la fois.
    if (this.bossTimer <= 0 && this.enemies.bossCount < MAX_BOSSES) {
      const type = BOSS_TYPES[this.bossSerial++ % BOSS_TYPES.length];
      const boss = this.enemies.spawn(this.time, this.player.x, this.player.z, type);
      this.bossQueue--;
      this.bossTimer = BOSS_SPACING;
      this.events.onBossSpawn?.(boss);
    }
  }

  /** Gerbe de pièces et de gemmes d'XP autour du boss mort. */
  private dropBossLoot(e: Enemy): void {
    const scatter = (kind: 'gold' | 'xp', count: number, value: number) => {
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const distance = rand(0.6, 3.2);
        this.pickups.spawn(kind, e.x + Math.cos(angle) * distance, e.z + Math.sin(angle) * distance, value);
      }
    };
    scatter('gold', BOSS_COINS, BOSS_COIN_VALUE);
    scatter('xp', BOSS_GEMS, BOSS_GEM_VALUE);
    this.events.onBossKilled?.(e);
  }

  /** Applique l'amélioration choisie et relance la partie. */
  choose(upgrade: Upgrade): void {
    if (!this.pendingChoices?.includes(upgrade)) return;
    this.applyUpgrade(upgrade);
    this.pendingChoices = null;
  }

  private applyUpgrade(upgrade: Upgrade): void {
    upgrade.apply(this);
    this.upgradeLevels.set(upgrade.id, (this.upgradeLevels.get(upgrade.id) ?? 0) + 1);
  }
}
