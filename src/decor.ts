import { makeRng } from './rng';

/**
 * Disposition du décor du sol (rochers, souches, bois, plantes, arbres), sans aucun affichage : testable sous Node.
 *
 * - **Reproductible** : générateur à graine (`makeRng`), jamais l'aléatoire de la simulation. La même graine donne le même décor.
 * - **Sans superposition** : les gros éléments (rochers, piles de pierres, souches) ont un
 *   cercle d'encombrement ; deux d'entre eux ne se chevauchent jamais (marge de 0,3). Si la place manque, l'élément est omis. Les
 *   petits éléments (herbe, fleurs, champignons...) ne sont jamais posés dans l'encombrement d'un gros.
 * - **Palette** : verts, gris, bruns (et crème pour fleurs et champignons) : rien qui se confonde avec une gemme ou une pièce.
 * - **Purement décoratif** (décision du propriétaire) : rien ne bloque ni ne ralentit le héros ni les ennemis. Bloqué sans voir
 *   l'obstacle, caché par la horde, n'était pas amusant. Les gros éléments restent donc **bas** (à hauteur de genou du héros
 *   au plus, mais assez larges pour se lire comme des rochers : voir `BIG_LIMITS`) pour qu'on voie qu'on peut passer à travers.
 *   Pas de buissons (hauts, confondus avec des rochers verts) ni de bois couché (formes fines illisibles) : décision du propriétaire.
 */

/** Teinte, saturation et clarté, chacune de 0 à 1 (le format de `THREE.Color.setHSL`). */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export type BigKind = 'rockRound' | 'rockMoss' | 'rockSharp' | 'rockFlat' | 'stones' | 'stump';
export type SmallKind = 'tuft' | 'fern' | 'tall' | 'flower' | 'mushrooms' | 'pebbles' | 'branch';
export type TreeKind = 'fir2' | 'fir1' | 'round';

/** Gros élément : un cercle d'encombrement de rayon `r` centré en (x, z). */
export interface BigItem {
  kind: BigKind;
  x: number;
  z: number;
  /** Rotation autour de l'axe vertical (radians). */
  rot: number;
  /** Échelle uniforme et étirement vertical. */
  scale: number;
  stretchY: number;
  /** Rayon d'encombrement, d'après la taille réelle. */
  r: number;
  color: Hsl;
}

export interface SmallItem {
  kind: SmallKind;
  x: number;
  z: number;
  rot: number;
  scale: number;
  color: Hsl;
}

export interface TreeItem {
  kind: TreeKind;
  x: number;
  z: number;
  rot: number;
  scale: number;
  leaf: Hsl;
  trunk: Hsl;
}

export interface DecorLayout {
  big: BigItem[];
  small: SmallItem[];
  trees: TreeItem[];
  /** Gros éléments non posés faute de place. */
  omitted: number;
}

export interface DecorOptions {
  /** Demi-largeur de l'arène jouable (le héros est borné à ±arena). */
  arena: number;
  seed?: number;
  /** Part du décor conservée, de 0 à 1 (1 sur PC, moins sur mobile). */
  density?: number;
}

export const DECOR_SEED = 7340211;
/** Marge d'écart entre deux gros éléments (ils ne se superposent jamais). */
export const GAP_BIG = 0.3;
/** Zone de départ du héros, dégagée (les gros éléments en restent à cette distance du centre, plus leur rayon). */
export const START_CLEAR = 8;
export const START_CLEAR_SMALL = 3;

/** Nombre de chaque gros élément à densité 1 (146 en tout : le sol reste garni sans buissons ni bois). */
const BIG_COUNTS: Record<BigKind, number> = {
  stones: 18,
  stump: 34,
  rockRound: 34,
  rockMoss: 13,
  rockSharp: 29,
  rockFlat: 18,
};
/** Ordre de pose : les plus encombrants d'abord (ils trouvent plus facilement leur place). */
const BIG_ORDER: BigKind[] = ['stones', 'stump', 'rockFlat', 'rockRound', 'rockMoss', 'rockSharp'];
/**
 * Taille d'un gros élément : rayon d'encombrement pour une échelle de 1, intervalle d'échelle et d'étirement vertical. Les échelles
 * sont réglées d'après les dimensions réelles des formes (`decorgeo.ts`) pour tenir sous `BIG_LIMITS` : le test mesure les formes.
 * Rochers plats et larges, pour se lire comme des rochers sans masquer ce qui est derrière.
 */
const FOOT: Record<BigKind, { r: number; min: number; max: number; stretch: [number, number] }> = {
  rockRound: { r: 1.12, min: 0.45, max: 0.6, stretch: [0.55, 0.78] },
  rockMoss: { r: 1.1, min: 0.42, max: 0.56, stretch: [0.45, 0.7] },
  rockSharp: { r: 0.9, min: 0.45, max: 0.6, stretch: [0.35, 0.55] },
  rockFlat: { r: 1.27, min: 0.5, max: 0.62, stretch: [0.8, 1.1] },
  stones: { r: 1.05, min: 0.38, max: 0.5, stretch: [0.6, 0.9] },
  stump: { r: 1.28, min: 0.35, max: 0.5, stretch: [0.8, 1.1] },
};

/**
 * Plafonds de taille réelle à l'écran des gros éléments (hauteur et largeur, en unités ; le héros : 1,9 de haut, 0,9 de large) :
 * bas (à hauteur de genou du héros au plus) mais assez larges pour se lire comme des rochers et des souches.
 */
export const BIG_LIMITS: Record<BigKind, { h: number; w: number }> = {
  rockRound: { h: 0.5, w: 1.4 },
  rockMoss: { h: 0.5, w: 1.4 },
  rockSharp: { h: 0.5, w: 1.2 },
  rockFlat: { h: 0.5, w: 1.6 },
  stones: { h: 0.5, w: 1.1 },
  stump: { h: 0.6, w: 1.3 },
};

/** Nombre de chaque petit élément à densité 1. */
const SMALL_COUNTS: Record<SmallKind, number> = {
  tuft: 420,
  fern: 90,
  tall: 60,
  flower: 240,
  mushrooms: 40,
  pebbles: 60,
  branch: 40,
};
/** Rayon approximatif des petits éléments (pour ne pas les poser contre un gros). */
const SMALL_RADIUS: Record<SmallKind, number> = { tuft: 0.2, fern: 0.4, tall: 0.25, flower: 0.1, mushrooms: 0.25, pebbles: 0.3, branch: 0.5 };

export const TREE_COUNT = 320;
/**
 * Bande de la forêt, hors de l'arène et derrière la clôture (à 1,5 de la limite jouable), comptée depuis cette limite : un tronc
 * n'est donc jamais posé sur un poteau de la clôture (vérifié par les tests).
 */
export const FOREST_BAND = { from: 3, to: 16 };

/** Un élément n'a qu'à être dans les verts, les gris, les bruns ou le crème : voir `isDecorColor`. */
export function isDecorColor(c: Hsl): boolean {
  const grey = c.s <= 0.2;
  const green = c.h >= 0.22 && c.h <= 0.42 && c.s >= 0.25 && c.s <= 0.8 && c.l <= 0.6;
  const brown = c.h >= 0.04 && c.h <= 0.13 && c.s >= 0.25 && c.s <= 0.65 && c.l <= 0.6;
  const cream = c.h >= 0.08 && c.h <= 0.17 && c.s <= 0.5 && c.l >= 0.75;
  return grey || green || brown || cream;
}

/** Cases d'une grille spatiale simple, pour savoir vite ce qui se trouve près d'un point. */
class Spatial<T extends { x: number; z: number }> {
  private cells = new Map<number, T[]>();
  constructor(private cell: number) {}
  private key(cx: number, cz: number): number {
    return cx * 4096 + cz;
  }
  add(item: T): void {
    const k = this.key(Math.floor(item.x / this.cell), Math.floor(item.z / this.cell));
    const list = this.cells.get(k);
    if (list) list.push(item);
    else this.cells.set(k, [item]);
  }
  near(x: number, z: number, reach: number): T[] {
    const out: T[] = [];
    const c0 = Math.floor((x - reach) / this.cell);
    const c1 = Math.floor((x + reach) / this.cell);
    const d0 = Math.floor((z - reach) / this.cell);
    const d1 = Math.floor((z + reach) / this.cell);
    for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) out.push(...(this.cells.get(this.key(cx, cz)) ?? []));
    return out;
  }
}

/** Couleur d'un gros élément, selon son type. */
function bigColor(kind: BigKind, rnd: () => number): Hsl {
  const r = (min: number, max: number) => min + rnd() * (max - min);
  switch (kind) {
    case 'rockRound':
    case 'rockSharp':
    case 'rockFlat':
    case 'rockMoss':
    case 'stones': {
      // Gris chauds et gris froids, du clair au sombre.
      const warm = rnd() < 0.5;
      return { h: warm ? r(0.07, 0.12) : r(0.55, 0.62), s: r(0.02, 0.08), l: r(0.3, 0.46) };
    }
    case 'stump':
      return { h: r(0.06, 0.1), s: r(0.45, 0.6), l: r(0.13, 0.21) };
  }
}

function smallColor(kind: SmallKind, rnd: () => number): Hsl {
  const r = (min: number, max: number) => min + rnd() * (max - min);
  switch (kind) {
    case 'tuft':
      return { h: r(0.27, 0.33), s: 0.6, l: r(0.36, 0.46) };
    case 'fern':
      return { h: r(0.3, 0.37), s: r(0.5, 0.6), l: r(0.3, 0.4) };
    case 'tall':
      return { h: r(0.22, 0.3), s: r(0.45, 0.55), l: r(0.36, 0.48) };
    case 'flower':
      return { h: 0.12, s: 0.3, l: r(0.84, 0.92) };
    case 'mushrooms':
      // Chapeaux bruns ou crème.
      return rnd() < 0.5 ? { h: r(0.06, 0.09), s: r(0.45, 0.55), l: r(0.2, 0.3) } : { h: 0.11, s: r(0.25, 0.4), l: r(0.78, 0.88) };
    case 'pebbles':
      return { h: r(0.07, 0.12), s: r(0.02, 0.08), l: r(0.32, 0.5) };
    case 'branch':
      return { h: r(0.06, 0.09), s: r(0.45, 0.55), l: r(0.12, 0.2) };
  }
}

/** Génère la disposition complète du décor. */
export function generateDecor(options: DecorOptions): DecorLayout {
  const { arena } = options;
  const density = Math.min(1, Math.max(0, options.density ?? 1));
  const rnd = makeRng(options.seed ?? DECOR_SEED);
  const rand = (min: number, max: number) => min + rnd() * (max - min);
  const limit = arena - 1.2;

  const big: BigItem[] = [];
  const bigGrid = new Spatial<BigItem>(4);
  let omitted = 0;
  // Plus grand rayon d'encombrement d'un gros élément (pour borner les recherches de voisins).
  const MAX_FOOT = Math.max(...Object.values(FOOT).map((f) => f.r * f.max));

  const fits = (x: number, z: number, r: number): boolean => {
    if (Math.hypot(x, z) < START_CLEAR + r) return false;
    for (const other of bigGrid.near(x, z, r + MAX_FOOT + GAP_BIG)) {
      if (Math.hypot(x - other.x, z - other.z) < r + other.r + GAP_BIG) return false;
    }
    return true;
  };

  for (const kind of BIG_ORDER) {
    const wanted = Math.round(BIG_COUNTS[kind] * density);
    const foot = FOOT[kind];
    for (let i = 0; i < wanted; i++) {
      const scale = rand(foot.min, foot.max);
      const r = foot.r * scale;
      let placed = false;
      for (let attempt = 0; attempt < 60 && !placed; attempt++) {
        const x = rand(-limit, limit);
        const z = rand(-limit, limit);
        if (!fits(x, z, r)) continue;
        const item: BigItem = {
          kind,
          x,
          z,
          rot: rand(0, Math.PI * 2),
          scale,
          stretchY: rand(foot.stretch[0], foot.stretch[1]),
          r,
          color: bigColor(kind, rnd),
        };
        big.push(item);
        bigGrid.add(item);
        placed = true;
      }
      if (!placed) omitted++;
    }
  }

  // Petits éléments : jamais dans l'encombrement d'un gros.
  const small: SmallItem[] = [];
  const smallOrder: SmallKind[] = ['tuft', 'fern', 'tall', 'mushrooms', 'pebbles', 'branch'];
  const free = (x: number, z: number, radius: number): boolean => {
    if (Math.hypot(x, z) < START_CLEAR_SMALL) return false;
    for (const other of bigGrid.near(x, z, radius + MAX_FOOT)) {
      if (Math.hypot(x - other.x, z - other.z) < other.r + radius + 0.08) return false;
    }
    return true;
  };
  for (const kind of smallOrder) {
    const wanted = Math.round(SMALL_COUNTS[kind] * density);
    for (let i = 0; i < wanted; i++) {
      for (let attempt = 0; attempt < 12; attempt++) {
        const x = rand(-limit, limit);
        const z = rand(-limit, limit);
        if (!free(x, z, SMALL_RADIUS[kind])) continue;
        small.push({ kind, x, z, rot: rand(0, Math.PI * 2), scale: kind === 'tuft' ? rand(0.8, 1.5) : rand(0.8, 1.3), color: smallColor(kind, rnd) });
        break;
      }
    }
  }
  // Fleurs : de petits groupes de trois.
  const clusters = Math.round((SMALL_COUNTS.flower / 3) * density);
  for (let i = 0; i < clusters; i++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const cx = rand(-limit, limit);
      const cz = rand(-limit, limit);
      if (!free(cx, cz, 0.5)) continue;
      for (let k = 0; k < 3; k++) {
        const x = cx + rand(-0.35, 0.35);
        const z = cz + rand(-0.35, 0.35);
        if (Math.abs(x) <= limit && Math.abs(z) <= limit && free(x, z, SMALL_RADIUS.flower)) small.push({ kind: 'flower', x, z, rot: 0, scale: rand(0.8, 1.3), color: smallColor('flower', rnd) });
      }
      break;
    }
  }

  // Forêt : une bande d'arbres hors de l'arène, derrière la clôture.
  const trees: TreeItem[] = [];
  const treeCount = Math.round(TREE_COUNT * density);
  for (let i = 0; i < treeCount; i++) {
    const band = rand(arena + FOREST_BAND.from, arena + FOREST_BAND.to);
    const t = rand(-band, band);
    const side = Math.floor(rnd() * 4);
    const x = side === 0 ? band : side === 1 ? -band : t;
    const z = side === 2 ? band : side === 3 ? -band : t;
    const roll = rnd();
    const kind: TreeKind = roll < 0.4 ? 'fir2' : roll < 0.75 ? 'fir1' : 'round';
    const leaf: Hsl = kind === 'round' ? { h: rand(0.27, 0.33), s: rand(0.5, 0.6), l: rand(0.26, 0.35) } : { h: rand(0.36, 0.42), s: rand(0.55, 0.65), l: rand(0.22, 0.34) };
    trees.push({ kind, x, z, rot: rand(0, Math.PI * 2), scale: kind === 'round' ? rand(0.9, 1.5) : rand(0.8, 1.6), leaf, trunk: { h: rand(0.06, 0.09), s: rand(0.45, 0.55), l: rand(0.12, 0.2) } });
  }

  return { big, small, trees, omitted };
}

// ---------------------------------------------------------------------------------------------------------------------
// Sol : variation à grande échelle (clairières, zones sombres, plaques de terre), sans texture de plus.
// ---------------------------------------------------------------------------------------------------------------------

/** Bruit de valeur lissé, déterministe : valeur entre 0 et 1 en un point, à une échelle donnée (en unités). */
function valueNoise(x: number, z: number, scale: number, seed: number): number {
  const hash = (ix: number, iz: number): number => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fx = x / scale;
  const fz = z / scale;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/**
 * Couleur d'une case de la texture de base du sol. Un seul vert pour toutes les cases : un damier (même discret) restait
 * visible au sol, c'est la variation par sommet (`groundTint`) et les plaques de la texture qui animent le sol.
 */
export const GROUND_BASE_COLOR = '#578f46';
export function groundCellColor(_i: number, _j: number): string {
  return GROUND_BASE_COLOR;
}

/** Part de l'assombrissement du sol au-delà de la clôture, et distance sur laquelle il s'installe. */
export const OUTSIDE_DARKEN = 0.12;
const OUTSIDE_FADE = 5;

/**
 * Multiplicateur de luminosité du sol au point (x, z) selon la distance à la clôture (demi-côté `edge`) : 1 dedans, puis un
 * assombrissement progressif jusqu'à `1 - OUTSIDE_DARKEN` : la limite de l'arène reste lisible même sans arbres derrière.
 */
export function outsideShade(x: number, z: number, edge: number): number {
  const beyond = Math.max(Math.abs(x), Math.abs(z)) - edge;
  const t = Math.min(1, Math.max(0, beyond / OUTSIDE_FADE));
  return 1 - OUTSIDE_DARKEN * (t * t * (3 - 2 * t));
}

/**
 * Multiplicateur de couleur du sol au point (x, z) : il se combine à la texture (qui se répète tous les 24 unités) pour que
 * le motif ne soit plus visible. Zones plus claires (clairières), plus sombres, et plaques de terre brune. `seed` (la graine de la
 * carte de la partie) déplace ces zones d'une partie à l'autre ; 0 : le sol d'origine.
 */
export function groundTint(x: number, z: number, seed = 0): [number, number, number] {
  const light = 1 + (valueNoise(x, z, 17, 11 + seed) - 0.5) * 0.3 + (valueNoise(x, z, 6.5, 23 + seed) - 0.5) * 0.14;
  // Plaques de terre : là où un bruit à moyenne échelle dépasse un seuil, fondues sur les bords.
  const dirt = Math.min(1, Math.max(0, (valueNoise(x, z, 9, 37 + seed) - 0.7) / 0.14));
  const glade = Math.min(1, Math.max(0, (valueNoise(x, z, 21, 51 + seed) - 0.7) / 0.15));
  let r = light;
  let g = light;
  let b = light;
  // Terre : rougit et assombrit le vert de la texture. Clairière : un peu plus claire et plus jaune.
  r *= 1 + dirt * 0.3 + glade * 0.08;
  g *= 1 - dirt * 0.14 + glade * 0.08;
  b *= 1 - dirt * 0.1 - glade * 0.04;
  return [r, g, b];
}
