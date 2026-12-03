import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Enemies, Enemy } from './enemies';
import type { Player } from './player';
import { rand } from './rng';
import { weaponDef, type WeaponLevel } from './weaponData';

type ShotKind = 'rifle' | 'spear';

interface Shot {
  kind: ShotKind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  radius: number;
  damage: number;
  /** Distance qu'il peut encore parcourir : la portée de l'arme vaut aussi pour le projectile. */
  left: number;
  pierce: number;
  /** Ennemis déjà touchés, pour qu'un tir perforant ne frappe pas deux fois le même. */
  hit: Set<Enemy>;
}

const MAX_SHOTS = 200;
/**
 * Portées, projectile compris. Volontairement courtes : les ennemis meurent près du héros, leurs gemmes restent accessibles.
 * Le trident frappe large mais moins loin que la carabine.
 */
export const RIFLE_RANGE = 12;
export const TRIDENT_RANGE = 10;
/** `spread` : angle entre deux projectiles d'un éventail. */
const RIFLE = { speed: 18, radius: 0.2, spread: 0.2 };
/** La largeur d'un trident vient de son niveau (`area`). */
const TRIDENT = { speed: 22, spread: 0.3 };
/** Largeur du trident tel qu'il est dessiné. */
const TRIDENT_SHAPE_WIDTH = 1.6;
/** Durée de l'anneau qui se propage à chaque pulsation de l'aura. */
const RING_TIME = 0.3;
/** Les mines ne se posent que si un ennemi rôde à cette distance. */
const MINE_WATCH = 14;
/** Mines : armées après un court délai, elles explosent quand un ennemi s'approche, ou à la fin de leur durée de vie. */
const MINE_ARM_TIME = 0.6;
const MINE_LIFE = 9;
const MINE_TRIGGER = 1.3;
const MINE_RADIUS = 0.32;
const MAX_MINES = 40;
/** Distance à parcourir entre deux poses : on sème un chemin de mines, pas un tas. */
export const MINE_SPACING = 1.8;
/** Les mines sont posées derrière le héros, pas sous ses pieds. */
const MINE_BEHIND = 0.9;
const MINE_IDLE = new THREE.Color(0x6b7280);
const MINE_ARMED = new THREE.Color(0xff4d3a);
const MINE_BLINK = new THREE.Color(0x2a2f45);
const BULLET_COLOR = new THREE.Color(0xfff27a);
const SPEAR_COLOR = new THREE.Color(0xff9d4d);

/** Apparence choisie dans la collection : nombre = couleur fixe, 'rainbow' = arc-en-ciel, null = d'origine. */
export interface WeaponStyle {
  projectile: number | 'rainbow' | null;
  trail: number | 'rainbow' | null;
}

interface Mine {
  x: number;
  z: number;
  age: number;
  damage: number;
  area: number;
}

const TRAIL_COLORS: Record<ShotKind, THREE.Color> = { rifle: new THREE.Color(0xffb347), spear: new THREE.Color(0x9fe6ff) };

/** Un trident vu de dessus, pointé vers +Z comme la direction de tir : trois pointes, une traverse et le manche. */
function tridentGeometry(): THREE.BufferGeometry {
  const along = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
  const side = TRIDENT_SHAPE_WIDTH / 2 - 0.14;
  const parts = [-side, 0, side].map((x) => {
    const length = x === 0 ? 1.2 : 0.9;
    return along(new THREE.ConeGeometry(0.14, length, 8)).translate(x, 0, length / 2 - 0.1);
  });
  parts.push(new THREE.BoxGeometry(side * 2 + 0.16, 0.14, 0.18).translate(0, 0, -0.18));
  parts.push(along(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8)).translate(0, 0, -0.8));
  return mergeGeometries(parts);
}

/**
 * Armes automatiques du joueur. Chaque arme possède un niveau (0 = non possédée) ;
 * ses valeurs viennent de `weaponData.ts`, les dégâts et la cadence sont modulés par les caractéristiques du héros.
 */
export class Weapons {
  /** Un projectile part : arme, position du héros et direction (radians, dans le plan du sol). */
  onShoot?: (weapon: string, x: number, z: number, angle: number) => void;
  /** L'aura vient de pulser autour du point donné. */
  onPulse?: (x: number, z: number, radius: number) => void;
  /** Une mine vient d'exploser. */
  onBlast?: (x: number, z: number, radius: number) => void;
  /** Apparence des projectiles et de leur traînée. */
  style: WeaponStyle = { projectile: null, trail: null };

  private levels = new Map<string, number>();
  private timers = new Map<string, number>();
  private shots: Shot[] = [];
  private shotMesh: THREE.InstancedMesh;
  private spearMesh: THREE.InstancedMesh;
  private mines: Mine[] = [];
  /** Où la dernière pose a eu lieu (null : pas encore de pose). */
  private lastMineDrop: { x: number; z: number } | null = null;
  private mineMesh: THREE.InstancedMesh;
  private tint = new THREE.Color();
  /** Traînée lumineuse derrière chaque projectile. */
  private trailMesh: THREE.InstancedMesh;
  private auraDisc: THREE.Mesh;
  private auraRing: THREE.Mesh;
  /** Avancement de l'anneau de la dernière pulsation (1 = terminé). */
  private ringAge = 1;
  private m = new THREE.Matrix4();
  private p = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.shotMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(RIFLE.radius, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff27a }),
      MAX_SHOTS,
    );
    this.spearMesh = new THREE.InstancedMesh(
      tridentGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xff9d4d }),
      MAX_SHOTS,
    );
    // Traînée des projectiles : additive, donc lumineuse sur le sol sombre.
    const glow = (color: number, opacity: number) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    // Cône dont la pointe regarde vers l'arrière (-Z) : posé derrière le projectile, il dessine sa traînée.
    this.trailMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 8).rotateX(-Math.PI / 2), glow(0xffffff, 0.6), MAX_SHOTS);
    this.mineMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(MINE_RADIUS, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_MINES);
    for (const mesh of [this.shotMesh, this.spearMesh, this.trailMesh, this.mineMesh]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
    }

    const flat = (geometry: THREE.BufferGeometry) => geometry.rotateX(-Math.PI / 2);
    this.auraDisc = new THREE.Mesh(
      flat(new THREE.CircleGeometry(1, 48)),
      new THREE.MeshBasicMaterial({ color: 0xff7a2e, transparent: true, opacity: 0.14, depthWrite: false }),
    );
    this.auraRing = new THREE.Mesh(
      flat(new THREE.RingGeometry(0.9, 1, 64)),
      new THREE.MeshBasicMaterial({ color: 0xffc15e, transparent: true, opacity: 0, depthWrite: false }),
    );
    this.auraDisc.position.y = 0.05;
    this.auraRing.position.y = 0.07;
    this.auraDisc.visible = this.auraRing.visible = false;
    scene.add(this.auraDisc, this.auraRing);
  }

  /** Projectiles (balles et lances) actuellement en vol. */
  get shotCount(): number {
    return this.shots.length;
  }

  /** Identifiants des armes possédées. */
  /** Mines posées, pas encore explosées. */
  get mineCount(): number {
    return this.mines.length;
  }

  get owned(): string[] {
    return [...this.levels.keys()];
  }

  /** Niveau d'une arme, 0 si elle n'est pas possédée. */
  level(id: string): number {
    return this.levels.get(id) ?? 0;
  }

  /** Donne une arme (niveau 1) ou la fait monter d'un niveau. Renvoie le nouveau niveau, 0 si l'arme n'existe pas ou est au maximum. */
  levelUp(id: string): number {
    const def = weaponDef(id);
    if (!def) return 0;
    const next = this.level(id) + 1;
    if (next > def.levels.length) return 0;
    this.levels.set(id, next);
    if (next === 1) this.timers.set(id, 0);
    return next;
  }

  clear(): void {
    this.levels.clear();
    this.timers.clear();
    this.shots.length = 0;
    this.mines.length = 0;
    this.lastMineDrop = null;
    this.mineMesh.count = 0;
    this.ringAge = 1;
    this.shotMesh.count = this.spearMesh.count = this.trailMesh.count = 0;
    this.auraDisc.visible = this.auraRing.visible = false;
  }

  update(dt: number, time: number, player: Player, enemies: Enemies): void {
    // Les ennemis ont fini de bouger pour cette image : on les range une fois pour toutes les recherches des armes.
    enemies.reindex();
    this.launcher('rifle', dt, player, enemies, RIFLE_RANGE);
    this.launcher('spear', dt, player, enemies, TRIDENT_RANGE);
    this.moveShots(dt, enemies);
    this.updateAura(dt, player, enemies);
    this.updateMines(dt, time, player, enemies);
    this.render(time);
  }

  /** Mesure d'une arme possédée à son niveau actuel. */
  private stats(id: string): WeaponLevel | null {
    const level = this.level(id);
    return level > 0 ? (weaponDef(id)?.levels[level - 1] ?? null) : null;
  }

  /** Armes qui tirent sur l'ennemi le plus proche : carabine et trident. */
  private launcher(id: ShotKind, dt: number, player: Player, enemies: Enemies, range: number): void {
    const w = this.stats(id);
    if (!w) return;
    const timer = (this.timers.get(id) ?? 0) - dt;
    this.timers.set(id, timer);
    if (timer > 0) return;
    const target = enemies.nearest(player.x, player.z, range);
    if (!target) {
      this.timers.set(id, 0);
      return;
    }
    const angle = this.fire(id, w, player, target);
    this.timers.set(id, w.interval * player.stats.cooldown);
    this.onShoot?.(id, player.x, player.z, angle);
  }

  /** Tire en direction de `target`. Renvoie l'angle du tir. */
  private fire(kind: ShotKind, w: WeaponLevel, player: Player, target: Enemy): number {
    const base = Math.atan2(target.z - player.z, target.x - player.x);
    const rifle = kind === 'rifle';
    const def = rifle ? RIFLE : TRIDENT;
    for (let i = 0; i < w.count && this.shots.length < MAX_SHOTS; i++) {
      // Les projectiles supplémentaires partent en éventail autour de la cible.
      const a = base + (i - (w.count - 1) / 2) * def.spread;
      this.shots.push({
        kind,
        x: player.x,
        z: player.z,
        vx: Math.cos(a) * def.speed,
        vz: Math.sin(a) * def.speed,
        speed: def.speed,
        radius: rifle ? RIFLE.radius : w.area / 2,
        damage: player.stats.damage * w.damage,
        left: rifle ? RIFLE_RANGE : TRIDENT_RANGE,
        pierce: w.pierce,
        hit: new Set(),
      });
    }
    return base;
  }

  private moveShots(dt: number, enemies: Enemies): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      const travel = Math.min(s.speed * dt, s.left);
      s.x += (s.vx / s.speed) * travel;
      s.z += (s.vz / s.speed) * travel;
      s.left -= travel;

      let dead = s.left <= 0;
      // Seuls les ennemis proches du tir, dans l'ordre de la liste (comme un parcours complet).
      const near = enemies.nearby(s.x, s.z, s.radius);
      for (let k = 0; k < near; k++) {
        const e = enemies.list[enemies.nearIds[k]];
        if (e.hp <= 0 || s.hit.has(e)) continue;
        const reach = e.radius + s.radius;
        if ((e.x - s.x) ** 2 + (e.z - s.z) ** 2 > reach * reach) continue;
        enemies.hit(e, s.damage, s.vx / s.speed, s.vz / s.speed, s.kind);
        s.hit.add(e);
        if (s.pierce-- <= 0) {
          dead = true;
          break;
        }
      }
      if (dead) {
        this.shots[i] = this.shots[this.shots.length - 1];
        this.shots.pop();
      }
    }
  }

  /** Aura : à chaque pulsation, blesse tous les ennemis proches, sans les repousser (un héros arrêté les tiendrait à distance). */
  private updateAura(dt: number, player: Player, enemies: Enemies): void {
    const w = this.stats('aura');
    this.auraDisc.visible = !!w;
    if (!w) {
      this.auraRing.visible = false;
      return;
    }
    this.auraDisc.position.x = this.auraRing.position.x = player.x;
    this.auraDisc.position.z = this.auraRing.position.z = player.z;
    this.auraDisc.scale.setScalar(w.area);

    const timer = (this.timers.get('aura') ?? 0) - dt;
    this.timers.set('aura', timer);
    if (timer <= 0) {
      let touched = false;
      const near = enemies.nearby(player.x, player.z, w.area);
      for (let k = 0; k < near; k++) {
        const e = enemies.list[enemies.nearIds[k]];
        if (e.hp <= 0 || Math.hypot(e.x - player.x, e.z - player.z) > w.area + e.radius) continue;
        enemies.hit(e, player.stats.damage * w.damage, 0, 0, 'aura');
        touched = true;
      }
      // Sans ennemi à portée, l'aura attend ; la pulsation suivante se déclenche dès qu'il en vient un.
      this.timers.set('aura', touched ? w.interval * player.stats.cooldown : 0);
      if (touched) {
        this.ringAge = 0;
        this.onPulse?.(player.x, player.z, w.area);
      }
    }

    this.ringAge = Math.min(1, this.ringAge + dt / RING_TIME);
    this.auraRing.visible = this.ringAge < 1;
    if (this.auraRing.visible) {
      this.auraRing.scale.setScalar(w.area * (0.5 + 0.5 * this.ringAge));
      (this.auraRing.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - this.ringAge);
    }
  }

  /** Mines : une pose régulière derrière le héros tant que des ennemis rôdent, puis explosion au contact. */
  private updateMines(dt: number, time: number, player: Player, enemies: Enemies): void {
    const w = this.stats('mines');
    if (w) {
      const timer = (this.timers.get('mines') ?? 0) - dt;
      this.timers.set('mines', timer);
      if (timer <= 0) {
        // On sème en marchant : rester sur place, ou piétiner, ne pose pas de nouvelles mines. Il faut avoir
        // parcouru assez de chemin depuis la dernière pose, et des ennemis doivent rôder.
        const last = this.lastMineDrop;
        const travelled = !last || Math.hypot(player.x - last.x, player.z - last.z) >= MINE_SPACING;
        if (player.moving && travelled && enemies.nearest(player.x, player.z, MINE_WATCH)) {
          // Derrière le héros, dans le sens contraire à sa marche.
          const backX = player.x - Math.sin(player.group.rotation.y) * MINE_BEHIND;
          const backZ = player.z - Math.cos(player.group.rotation.y) * MINE_BEHIND;
          for (let i = 0; i < w.count && this.mines.length < MAX_MINES; i++) {
            this.mines.push({ x: backX + rand(-0.6, 0.6), z: backZ + rand(-0.6, 0.6), age: 0, damage: player.stats.damage * w.damage, area: w.area });
          }
          this.lastMineDrop = { x: player.x, z: player.z };
          this.timers.set('mines', w.interval * player.stats.cooldown);
        } else {
          // Prête à poser dès que les conditions sont réunies.
          this.timers.set('mines', 0);
        }
      }
    }

    for (let i = this.mines.length - 1; i >= 0; i--) {
      const mine = this.mines[i];
      mine.age += dt;
      let blast = mine.age >= MINE_LIFE;
      if (!blast && mine.age >= MINE_ARM_TIME) {
        const near = enemies.nearby(mine.x, mine.z, MINE_TRIGGER);
        for (let k = 0; k < near; k++) {
          const e = enemies.list[enemies.nearIds[k]];
          if (e.hp > 0 && (e.x - mine.x) ** 2 + (e.z - mine.z) ** 2 < (MINE_TRIGGER + e.radius) ** 2) {
            blast = true;
            break;
          }
        }
      }
      if (!blast) continue;
      const hit = enemies.nearby(mine.x, mine.z, mine.area);
      for (let k = 0; k < hit; k++) {
        const e = enemies.list[enemies.nearIds[k]];
        const dx = e.x - mine.x;
        const dz = e.z - mine.z;
        const d = Math.hypot(dx, dz) || 0.0001;
        if (e.hp > 0 && d < mine.area + e.radius) enemies.hit(e, mine.damage, dx / d, dz / d, 'mines');
      }
      this.onBlast?.(mine.x, mine.z, mine.area);
      this.mines[i] = this.mines[this.mines.length - 1];
      this.mines.pop();
    }

    for (let i = 0; i < this.mines.length; i++) {
      const mine = this.mines[i];
      this.mineMesh.setMatrixAt(i, this.m.makeTranslation(mine.x, 0.28, mine.z));
      // Voyant : gris tant que la mine n'est pas armée, puis il clignote en rouge.
      const armed = mine.age >= MINE_ARM_TIME;
      this.mineMesh.setColorAt(i, armed ? (Math.sin(time * 12 + i) > 0 ? MINE_ARMED : MINE_BLINK) : MINE_IDLE);
    }
    this.mineMesh.count = this.mines.length;
    this.mineMesh.instanceMatrix.needsUpdate = true;
    if (this.mineMesh.instanceColor) this.mineMesh.instanceColor.needsUpdate = true;
  }

  /** Couleur d'une apparence à l'instant donné (l'arc-en-ciel change avec le temps), ou null pour la couleur d'origine. */
  private styleColor(spec: number | 'rainbow' | null, time: number): THREE.Color | null {
    if (spec === null) return null;
    return spec === 'rainbow' ? this.tint.setHSL((time * 0.6) % 1, 1, 0.6) : this.tint.setHex(spec);
  }

  private render(time: number): void {
    const projectile = this.styleColor(this.style.projectile, time);
    (this.shotMesh.material as THREE.MeshBasicMaterial).color.copy(projectile ?? BULLET_COLOR);
    (this.spearMesh.material as THREE.MeshBasicMaterial).color.copy(projectile ?? SPEAR_COLOR);
    const trailColor = this.styleColor(this.style.trail, time)?.clone() ?? null;

    let bullets = 0;
    let spears = 0;
    let trails = 0;
    for (const s of this.shots) {
      // Projectile étiré dans le sens du déplacement.
      this.p.set(s.x, 0.9, s.z);
      this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(s.vx, s.vz));
      // Traînée : un cône posé derrière le projectile.
      const length = s.kind === 'rifle' ? 2.4 : 3.6;
      const width = s.kind === 'rifle' ? 0.22 : 0.4;
      const back = length / 2 / s.speed;
      this.v.set(s.x - s.vx * back, 0.9, s.z - s.vz * back);
      this.trailMesh.setMatrixAt(trails, this.m.compose(this.v, this.q, this.s.set(width, width, length)));
      this.trailMesh.setColorAt(trails++, trailColor ?? TRAIL_COLORS[s.kind]);
      if (s.kind === 'rifle') {
        this.s.set(1, 1, 2.2);
        this.shotMesh.setMatrixAt(bullets++, this.m.compose(this.p, this.q, this.s));
      } else {
        // Le dessin a la largeur du coup.
        const width = (s.radius * 2) / TRIDENT_SHAPE_WIDTH;
        this.s.set(width, 1, 1);
        this.spearMesh.setMatrixAt(spears++, this.m.compose(this.p, this.q, this.s));
      }
    }
    this.shotMesh.count = bullets;
    this.spearMesh.count = spears;
    this.trailMesh.count = trails;
    this.trailMesh.instanceMatrix.needsUpdate = true;
    if (this.trailMesh.instanceColor) this.trailMesh.instanceColor.needsUpdate = true;
    this.shotMesh.instanceMatrix.needsUpdate = true;
    this.spearMesh.instanceMatrix.needsUpdate = true;
  }
}
