import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DECOR_SEED,
  FOREST_BAND,
  GAP_BIG,
  BIG_LIMITS,
  START_CLEAR,
  START_CLEAR_SMALL,
  generateDecor,
  groundCellColor,
  groundTint,
  OUTSIDE_DARKEN,
  outsideShade,
  isDecorColor,
  type BigItem,
  type DecorLayout,
} from '../src/decor';
import { DecorScene } from '../src/decorscene';
import { buildTemplates } from '../src/decorgeo';
import { qualityFor } from '../src/quality';
import { freshSeed, random, resetRandom, seedRandom } from '../src/rng';
import decorSceneSource from '../src/decorscene.ts?raw';
import decorSource from '../src/decor.ts?raw';
import enemiesSource from '../src/enemies.ts?raw';
import playerSource from '../src/player.ts?raw';
import specialsSource from '../src/specials.ts?raw';
import gameSource from '../src/game.ts?raw';
import worldSource from '../src/world.ts?raw';
import { ARENA } from '../src/world';

const SEEDS = Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);
const layout = (seed: number, density = 1): DecorLayout => generateDecor({ arena: ARENA, seed, density });
const gapOf = (a: BigItem, b: BigItem): number => Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;

describe('Décor : disposition reproductible', () => {
  it('donne exactement le même décor avec la même graine, et un autre avec une autre', () => {
    expect(JSON.stringify(layout(DECOR_SEED))).toBe(JSON.stringify(layout(DECOR_SEED)));
    expect(JSON.stringify(layout(1))).not.toBe(JSON.stringify(layout(2)));
  });

  it('contient tous les types prévus : quatre formes de rochers, piles de pierres, souches, plantes, champignons, arbres', () => {
    const l = layout(DECOR_SEED);
    const kinds = new Set(l.big.map((b) => b.kind));
    for (const kind of ['rockRound', 'rockMoss', 'rockSharp', 'rockFlat', 'stones', 'stump']) expect(kinds.has(kind as never), kind).toBe(true);
    // Spec 012 : ni buissons, ni troncs couchés, ni tas de bûches.
    for (const kind of ['bush', 'log', 'logPile']) expect(kinds.has(kind as never), kind).toBe(false);
    const small = new Set(l.small.map((s) => s.kind));
    for (const kind of ['tuft', 'fern', 'tall', 'flower', 'mushrooms', 'pebbles', 'branch']) expect(small.has(kind as never), kind).toBe(true);
    expect(new Set(l.trees.map((t) => t.kind))).toEqual(new Set(['fir2', 'fir1', 'round']));
  });

  it('atteint ses nombres visés : presque tout est posé, très peu est omis', () => {
    for (const seed of SEEDS) {
      const l = layout(seed);
      expect(l.big.length, String(seed)).toBeGreaterThan(130);
      expect(l.omitted, String(seed)).toBeLessThanOrEqual(6);
    }
  });
});

describe('Décor : aucune superposition des gros éléments', () => {
  it('garde 0,3 unité entre deux gros éléments (30 graines, densités PC et mobile)', () => {
    for (const density of [1, 0.6]) {
      for (const seed of SEEDS) {
        const { big } = layout(seed, density);
        for (let i = 0; i < big.length; i++) {
          for (let j = i + 1; j < big.length; j++) {
            // Marge d'arrondi : 1e-9.
            if (gapOf(big[i], big[j]) < GAP_BIG - 1e-9) throw new Error(`graine ${seed}, densité ${density} : ${big[i].kind} et ${big[j].kind} trop proches (${gapOf(big[i], big[j]).toFixed(2)} pour ${GAP_BIG})`);
          }
        }
      }
    }
  });

  it('ne pose aucun petit élément dans l\'encombrement d\'un gros', () => {
    for (const seed of SEEDS) {
      const { big, small } = layout(seed);
      for (const s of small) {
        for (const b of big) {
          if (Math.hypot(s.x - b.x, s.z - b.z) < b.r) throw new Error(`graine ${seed} : ${s.kind} dans ${b.kind}`);
        }
      }
    }
  });

  it('omet un élément plutôt que de le superposer quand la place manque', () => {
    // Une arène minuscule : presque rien ne tient, mais rien ne se chevauche.
    const tiny = generateDecor({ arena: 10, seed: 5, density: 1 });
    expect(tiny.omitted).toBeGreaterThan(50);
    for (let i = 0; i < tiny.big.length; i++) {
      for (let j = i + 1; j < tiny.big.length; j++) {
        expect(gapOf(tiny.big[i], tiny.big[j])).toBeGreaterThanOrEqual(GAP_BIG - 1e-9);
      }
    }
  });
});

describe('Décor : zone de départ, bornes et forêt', () => {
  it('laisse la zone de départ dégagée de gros éléments et de petits', () => {
    for (const seed of SEEDS) {
      const l = layout(seed);
      for (const b of l.big) expect(Math.hypot(b.x, b.z), `${seed} ${b.kind}`).toBeGreaterThanOrEqual(START_CLEAR + b.r - 1e-9);
      for (const s of l.small) expect(Math.hypot(s.x, s.z), `${seed} ${s.kind}`).toBeGreaterThanOrEqual(START_CLEAR_SMALL - 1e-9);
    }
  });

  it('range les gros et petits éléments dans l\'arène, et les arbres dans la bande de la forêt, derrière la clôture', () => {
    const fence = ARENA + 1.5;
    for (const seed of SEEDS) {
      const l = layout(seed);
      for (const b of [...l.big, ...l.small]) {
        expect(Math.abs(b.x)).toBeLessThanOrEqual(ARENA - 1.2 + 1e-9);
        expect(Math.abs(b.z)).toBeLessThanOrEqual(ARENA - 1.2 + 1e-9);
      }
      for (const t of l.trees) {
        const edge = Math.max(Math.abs(t.x), Math.abs(t.z));
        expect(edge).toBeGreaterThanOrEqual(ARENA + FOREST_BAND.from - 1e-9);
        expect(edge).toBeLessThanOrEqual(ARENA + FOREST_BAND.to + 1e-9);
        // Un tronc (rayon d'environ 0,6) n'est jamais posé sur un poteau de la clôture.
        expect(edge - 0.6, `${seed}`).toBeGreaterThan(fence);
      }
    }
  });

  it('réduit le nombre d\'éléments avec la densité mobile, sans supprimer aucun type', () => {
    const pc = layout(DECOR_SEED, 1);
    const mobile = layout(DECOR_SEED, qualityFor({ mobile: true, devicePixelRatio: 2 }).decorDensity);
    expect(qualityFor({ mobile: false, devicePixelRatio: 2 }).decorDensity).toBe(1);
    expect(qualityFor({ mobile: true, devicePixelRatio: 2 }).decorDensity).toBeCloseTo(0.6);
    expect(mobile.big.length).toBeLessThan(pc.big.length * 0.75);
    expect(mobile.small.length).toBeLessThan(pc.small.length * 0.75);
    expect(mobile.trees.length).toBeLessThan(pc.trees.length * 0.75);
    expect(new Set(mobile.big.map((b) => b.kind))).toEqual(new Set(pc.big.map((b) => b.kind)));
    expect(new Set(mobile.small.map((b) => b.kind))).toEqual(new Set(pc.small.map((b) => b.kind)));
  });
});

describe('Décor : palette (verts, gris, bruns, crème)', () => {
  it('n\'emploie jamais de bleu, de rose, de rouge vif, de violet ni de jaune vif', () => {
    for (const seed of SEEDS) {
      const l = layout(seed);
      for (const b of l.big) expect(isDecorColor(b.color), `${b.kind} ${JSON.stringify(b.color)}`).toBe(true);
      for (const s of l.small) expect(isDecorColor(s.color), `${s.kind} ${JSON.stringify(s.color)}`).toBe(true);
      for (const t of l.trees) {
        expect(isDecorColor(t.leaf), `feuillage ${JSON.stringify(t.leaf)}`).toBe(true);
        expect(isDecorColor(t.trunk), `tronc ${JSON.stringify(t.trunk)}`).toBe(true);
      }
    }
  });

  it('reconnaît les couleurs interdites', () => {
    for (const bad of [
      { h: 0.6, s: 0.8, l: 0.5 }, // bleu
      { h: 0.9, s: 0.7, l: 0.6 }, // rose
      { h: 0.0, s: 0.9, l: 0.5 }, // rouge vif
      { h: 0.75, s: 0.6, l: 0.5 }, // violet
      { h: 0.15, s: 0.95, l: 0.5 }, // jaune vif
    ]) {
      expect(isDecorColor(bad), JSON.stringify(bad)).toBe(false);
    }
    for (const good of [
      { h: 0.3, s: 0.6, l: 0.4 },
      { h: 0.08, s: 0.5, l: 0.3 },
      { h: 0.58, s: 0.05, l: 0.5 },
      { h: 0.12, s: 0.3, l: 0.9 },
    ]) {
      expect(isDecorColor(good), JSON.stringify(good)).toBe(true);
    }
  });
});

describe('Décor : sol sans répétition et ombres', () => {
  it('varie à grande échelle : zones claires et sombres, plaques de terre, valeurs raisonnables', () => {
    const values: number[] = [];
    let dirty = 0;
    for (let x = -45; x <= 45; x += 1.5) {
      for (let z = -45; z <= 45; z += 1.5) {
        const [r, g, b] = groundTint(x, z);
        values.push(g);
        for (const c of [r, g, b]) {
          expect(c).toBeGreaterThan(0.6);
          expect(c).toBeLessThan(1.8);
        }
        if (r / g > 1.12) dirty++;
      }
    }
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.2);
    // Des plaques de terre existent, sans recouvrir le sol.
    expect(dirty).toBeGreaterThan(20);
    expect(dirty).toBeLessThan(values.length * 0.35);
  });

  it('ne se répète pas tous les 24 unités (la période de la texture du sol)', () => {
    let same = 0;
    let other = 0;
    let n = 0;
    for (let x = -30; x <= 30; x += 3) {
      for (let z = -30; z <= 30; z += 3) {
        const a = groundTint(x, z)[1];
        same += Math.abs(a - groundTint(x + 24, z)[1]);
        other += Math.abs(a - groundTint(x + 11, z + 7)[1]);
        n++;
      }
    }
    // Un point et le même point 24 unités plus loin diffèrent presque autant que deux points quelconques.
    expect(same / n).toBeGreaterThan(0.02);
    expect(same / n).toBeGreaterThan((other / n) * 0.5);
  });

  it("ne projette d'ombre réelle que depuis le soleil, les poteaux et les lisses de la clôture (CA5)", () => {
    const lines = worldSource.split(/\r?\n/).filter((l) => /castShadow/.test(l) && !l.trim().startsWith('//') && !l.trim().startsWith('*'));
    expect(lines.map((l) => l.trim())).toEqual(['this.sun.castShadow = true;', 'posts.castShadow = true;', 'rail.castShadow = true;']);
  });

  it("n'a plus de damier : toutes les cases de la texture de base sont de la même couleur (CA7)", () => {
    const colors = new Set<string>();
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) colors.add(groundCellColor(i, j));
    expect(colors.size).toBe(1);
    expect(worldSource).toContain('groundCellColor(i, j)');
    // L'ancien damier alternait ces deux verts.
    expect(worldSource).not.toContain('#5b9449');
    expect(worldSource).not.toContain('#538b43');
  });

  it('prolonge le même sol au-delà de la clôture, un peu plus sombre, sans grand carré uni (CA8)', () => {
    expect(worldSource).not.toContain('0x3f6a3a');
    expect(worldSource).not.toContain('outer.holes');
    expect(worldSource).toContain('outsideShade(x, z, FENCE)');
    const edge = ARENA + 1.5;
    expect(outsideShade(0, 0, edge)).toBe(1);
    expect(outsideShade(edge - 0.01, 10, edge)).toBe(1);
    expect(outsideShade(edge + 10, 0, edge)).toBeCloseTo(1 - OUTSIDE_DARKEN, 9);
    // Progressif : jamais de marche brutale d'un sommet au suivant (2,5 unités).
    let last = 1;
    for (let d = 0; d <= 12; d += 2.5) {
      const v = outsideShade(edge + d, 3, edge);
      expect(last - v).toBeLessThan(0.1);
      expect(v).toBeLessThanOrEqual(last + 1e-9);
      last = v;
    }
    // Même chose sur l'axe des z et dans un coin.
    expect(outsideShade(0, -(edge + 10), edge)).toBeCloseTo(1 - OUTSIDE_DARKEN, 9);
    expect(outsideShade(edge + 10, edge + 10, edge)).toBeCloseTo(1 - OUTSIDE_DARKEN, 9);
  });

  it('dessine les ombres de contact en un seul maillage instancié, sans profondeur écrite', () => {
    expect(decorSceneSource).toContain('new THREE.CircleGeometry(1, 12)');
    expect(decorSceneSource).toContain('depthWrite: false');
    expect((decorSceneSource.match(/new THREE\.InstancedMesh\(/g) ?? []).length).toBe(1);
    // Le décor ne projette aucune ombre réelle (seuls le héros, la clôture et le soleil le font).
    expect(decorSceneSource).not.toContain('castShadow');
  });
});

describe('Carte différente à chaque partie (spec 010)', () => {
  const makeScene = (density = 1): DecorScene => new DecorScene(ARENA, density, new THREE.MeshBasicMaterial({ vertexColors: true }));

  it('freshSeed donne des entiers sur 32 bits, presque toujours différents (CA1)', () => {
    const seeds = Array.from({ length: 200 }, () => freshSeed());
    for (const v of seeds) {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(4294967296);
    }
    expect(new Set(seeds).size).toBeGreaterThan(195);
  });

  it('deux graines donnent deux cartes différentes, la même graine la même carte (CA1)', () => {
    const a = makeScene();
    const b = makeScene();
    a.rebuild(1234);
    b.rebuild(1234);
    expect(JSON.stringify(a.layout)).toBe(JSON.stringify(b.layout));
    b.rebuild(98765);
    expect(JSON.stringify(a.layout)).not.toBe(JSON.stringify(b.layout));
    // Les rochers ne sont pas aux mêmes endroits (pas seulement un détail).
    const spots = (l: DecorLayout | null): Set<string> => new Set((l?.big ?? []).map((i) => `${i.x.toFixed(2)},${i.z.toFixed(2)}`));
    const sa = spots(a.layout);
    const common = [...spots(b.layout)].filter((p) => sa.has(p)).length;
    expect(common).toBeLessThan(3);
  });

  it('la graine de la carte ne perturbe pas la simulation : la suite seedée est la même avec ou sans freshSeed (CA8)', () => {
    seedRandom(5);
    const plain = [random(), random(), random()];
    seedRandom(5);
    const first = random();
    freshSeed();
    freshSeed();
    expect([first, random(), random()]).toEqual(plain);
    resetRandom();
  });

  it('toutes les règles du décor tiennent sur 200 graines et les deux densités (CA2)', () => {
    const fence = ARENA + 1.5;
    const problems: string[] = [];
    for (let k = 0; k < 200; k++) {
      const seed = 5000 + k * 104729;
      for (const density of [1, 0.6]) {
        const l = generateDecor({ arena: ARENA, seed, density });
        const tag = `graine ${seed}, densité ${density}`;
        for (let i = 0; i < l.big.length; i++) {
          const a = l.big[i];
          if (Math.hypot(a.x, a.z) < START_CLEAR + a.r - 1e-9) problems.push(`${tag} : ${a.kind} dans la zone de départ`);
          if (!isDecorColor(a.color)) problems.push(`${tag} : couleur de ${a.kind}`);
          for (let j = i + 1; j < l.big.length; j++) {
            const b = l.big[j];
            if (gapOf(a, b) < GAP_BIG - 1e-9) problems.push(`${tag} : ${a.kind}/${b.kind} à ${gapOf(a, b).toFixed(2)}`);
          }
        }
        for (const t of l.trees) {
          const edge = Math.max(Math.abs(t.x), Math.abs(t.z));
          if (edge - 0.6 <= fence) problems.push(`${tag} : arbre sur la clôture`);
        }
        if (l.omitted > 8) problems.push(`${tag} : ${l.omitted} éléments omis`);
        if (problems.length > 10) break;
      }
    }
    expect(problems.slice(0, 10)).toEqual([]);
  }, 60000);

  it("remplacer la carte libère l'ancienne : rien ne s'accumule après 12 remplacements (CA3)", () => {
    const scene = makeScene();
    scene.rebuild(1);
    const countAfterOne = scene.group.children.length;
    const meshes = (): THREE.Mesh[] => scene.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh && !(c instanceof THREE.InstancedMesh));
    expect(meshes().length).toBeGreaterThan(10);
    let released = scene.releasedCount;
    expect(released).toBe(0);
    for (let seed = 2; seed <= 13; seed++) {
      const before = new Set(meshes().map((m) => m.geometry.uuid));
      const disposed: string[] = [];
      for (const g of meshes().map((m) => m.geometry)) g.addEventListener('dispose', () => disposed.push(g.uuid));
      scene.rebuild(seed);
      // Toutes les anciennes géométries ont été libérées, et aucune n'est restée dans la scène.
      expect(new Set(disposed)).toEqual(before);
      for (const m of meshes()) expect(before.has(m.geometry.uuid)).toBe(false);
      released += before.size;
      expect(scene.releasedCount).toBe(released);
    }
    // Même ordre de grandeur que pour la première carte (les morceaux vides ne sont pas créés).
    expect(Math.abs(scene.group.children.length - countAfterOne)).toBeLessThan(12);
    expect(scene.group.children.filter((c) => c instanceof THREE.InstancedMesh).length).toBe(1);
    scene.dispose();
    expect(scene.group.children.length).toBe(0);
  });

  it("la variation de couleur du sol suit la graine ; sans graine, le sol d'origine (CA5)", () => {
    const sample = (seed?: number): number[] => {
      const out: number[] = [];
      for (let x = -40; x <= 40; x += 5) for (let z = -40; z <= 40; z += 5) out.push(groundTint(x, z, seed)[1]);
      return out;
    };
    expect(sample(7)).toEqual(sample(7));
    expect(sample(7)).not.toEqual(sample(8));
    expect(sample()).toEqual(sample(0));
    const a = sample(7);
    const b = sample(8);
    let different = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.01) different++;
    expect(different).toBeGreaterThan(a.length * 0.3);
    for (const v of [...a, ...b]) {
      expect(v).toBeGreaterThan(0.6);
      expect(v).toBeLessThan(1.8);
    }
    // Le sol extérieur reste assombri, quelle que soit la graine.
    expect(worldSource).toContain('groundTint(x, z, seed)');
    expect(worldSource).toContain('outsideShade(x, z, FENCE)');
  });

  it('chaque lancement de partie tire une nouvelle carte, avant la remise à zéro (CA1)', () => {
    const start = gameSource.slice(gameSource.indexOf('private startRun(): void'));
    const body = start.slice(0, start.indexOf('\n  }\n'));
    expect(body).toContain('this.world.newMap(this.forcedMapSeed ?? freshSeed())');
    expect(body.indexOf('newMap')).toBeLessThan(body.indexOf('this.resetRun('));
    // Ni la pause, ni le retour au menu, ni la fin de partie ne changent la carte : les deux autres appels sont les raccourcis ?debug.
    const outside = gameSource.replace(body, '');
    expect((outside.match(/world\.newMap\(/g) ?? []).length).toBe(2);
    expect(gameSource.indexOf('setMapSeed: (seed')).toBeGreaterThan(gameSource.indexOf('private installDebug'));
  });

  it("?seed= n'est lu qu'avec ?debug (CA6)", () => {
    expect(gameSource).toContain("params.has('debug') && params.has('seed')");
    expect(gameSource).toContain('mapSeed: this.world.mapSeed');
  });
});

describe('Décor traversable et plus petit (spec 011)', () => {
  // Dimensions réelles des formes (hauteur, rayon du cercle englobant, longueur et épaisseur) pour une échelle de 1.
  const templates = buildTemplates();
  const unit = (kind: BigItem['kind']): { y: number; r: number; x: number; z: number } => {
    const t = templates.big[kind];
    let y = 0;
    let r = 0;
    let x = 0;
    let z = 0;
    for (let i = 0; i < t.position.length; i += 3) {
      y = Math.max(y, t.position[i + 1]);
      r = Math.max(r, Math.hypot(t.position[i], t.position[i + 2]));
      x = Math.max(x, Math.abs(t.position[i]));
      z = Math.max(z, Math.abs(t.position[i + 2]));
    }
    return { y, r, x, z };
  };
  const extents = Object.fromEntries((Object.keys(BIG_LIMITS) as BigItem['kind'][]).map((k) => [k, unit(k)])) as Record<BigItem['kind'], ReturnType<typeof unit>>;

  it('aucun gros élément ne dépasse les plafonds de taille : bas, mais assez large pour se lire comme un rocher (200 graines)', () => {
    const problems: string[] = [];
    for (let k = 0; k < 200; k++) {
      for (const density of [1, 0.6]) {
        for (const item of generateDecor({ arena: ARENA, seed: 9000 + k * 7919, density }).big) {
          const e = extents[item.kind];
          const limit = BIG_LIMITS[item.kind];
          const height = e.y * item.scale * item.stretchY;
          // Largeur : le cercle englobant de la forme.
          const width = 2 * e.r * item.scale;
          if (height > limit.h + 1e-9) problems.push(`${item.kind} haut de ${height.toFixed(2)} (plafond ${limit.h})`);
          if (width > limit.w + 1e-9) problems.push(`${item.kind} large de ${width.toFixed(2)} (plafond ${limit.w})`);
          // Jamais plus haut que le genou du héros (0,6 au plus : un tiers de sa hauteur de 1,9).
          if (height > 0.6) problems.push(`${item.kind} plus haut que le genou du héros (${height.toFixed(2)})`);
          // Le cercle d'encombrement couvre bien la forme (rien ne dépasse dans un voisin ou sur un petit élément).
          if (item.r < 0.9 * e.r * item.scale) problems.push(`${item.kind} : encombrement ${item.r.toFixed(2)} plus petit que la forme`);
        }
      }
    }
    expect([...new Set(problems)].slice(0, 10)).toEqual([]);
  }, 60000);

  it("les rochers et souches sont plus larges qu'avant (spec 012) mais restent bas, et rien n'a la forme d'un buisson ou de bois couché (CA1, CA2)", () => {
    // Avant la spec 012 : rochers 0,4 de haut sur 0,9 de large au plus ; souche 0,4 sur 0,8.
    expect(BIG_LIMITS.rockRound).toEqual({ h: 0.5, w: 1.4 });
    expect(BIG_LIMITS.rockFlat).toEqual({ h: 0.5, w: 1.6 });
    expect(BIG_LIMITS.stump).toEqual({ h: 0.6, w: 1.3 });
    expect(Object.keys(BIG_LIMITS).sort()).toEqual(['rockFlat', 'rockMoss', 'rockRound', 'rockSharp', 'stones', 'stump']);
    const widest: Record<string, number> = {};
    for (const item of generateDecor({ arena: ARENA, seed: DECOR_SEED }).big) {
      widest[item.kind] = Math.max(widest[item.kind] ?? 0, 2 * extents[item.kind].r * item.scale);
    }
    // Les plus gros restent bien plus larges que les anciens plafonds (ils se lisent comme des rochers) sans les dépasser.
    expect(widest.rockFlat).toBeGreaterThan(1.1);
    expect(widest.rockRound).toBeGreaterThan(1.0);
    expect(widest.stump).toBeGreaterThan(0.9);
    for (const [kind, w] of Object.entries(widest)) expect(w, kind).toBeLessThanOrEqual(BIG_LIMITS[kind as BigItem['kind']].w);
  });

  it('aucun buisson, tronc couché ni tas de bûches sur 200 graines et les deux densités, et leur code est retiré (CA1)', () => {
    for (let k = 0; k < 200; k++) {
      for (const density of [1, 0.6]) {
        const kinds = new Set(generateDecor({ arena: ARENA, seed: 300 + k * 7907, density }).big.map((b) => b.kind as string));
        for (const gone of ['bush', 'log', 'logPile']) if (kinds.has(gone)) throw new Error(`graine ${300 + k * 7907} : ${gone}`);
      }
    }
    for (const [name, text] of Object.entries({ 'decor.ts': decorSource, 'decorscene.ts': decorSceneSource })) {
      for (const word of ["'bush'", "'log'", "'logPile'", 'logTemplate', 'logGeometry']) expect(text.includes(word), `${name} contient encore ${word}`).toBe(false);
    }
    // Les formes aussi : seuls les six gros éléments gardés ont un gabarit.
    expect(Object.keys(templates.big).sort()).toEqual(['rockFlat', 'rockMoss', 'rockRound', 'rockSharp', 'stones', 'stump']);
  });

  it('le sol reste garni : au moins 130 gros éléments à pleine densité, 78 à densité mobile, très peu d\'omissions (CA3)', () => {
    for (let k = 0; k < 50; k++) {
      const full = generateDecor({ arena: ARENA, seed: 77 + k * 6007, density: 1 });
      const mobile = generateDecor({ arena: ARENA, seed: 77 + k * 6007, density: 0.6 });
      expect(full.big.length).toBeGreaterThanOrEqual(130);
      expect(mobile.big.length).toBeGreaterThanOrEqual(78);
      expect(full.omitted).toBeLessThanOrEqual(8);
    }
  });

  it('le héros traverse chaque gros élément d\'une carte réelle sans être dévié ni ralenti, à la marche (CA1)', async () => {
    const { makeArena } = await import('./helpers');
    const { player } = makeArena();
    const items = generateDecor({ arena: ARENA, seed: DECOR_SEED }).big.filter((b) => Math.abs(b.x) < ARENA - 12);
    expect(items.length).toBeGreaterThan(70);
    for (const item of items) {
      player.group.position.set(item.x - 3, 0, item.z);
      for (let i = 0; i < 60; i++) player.update(1 / 30, { x: 1, y: 0 });
      // 60 images à vitesse pleine : exactement speed × 2 s, tout droit.
      if (Math.abs(player.x - (item.x - 3 + player.stats.speed * 2)) > 1e-9 || Math.abs(player.z - item.z) > 1e-9) throw new Error(`${item.kind} a dévié ou ralenti le héros`);
    }
  });

  it('la Ruée traverse aussi le décor sans s\'arrêter (CA1)', async () => {
    const { makeArena } = await import('./helpers');
    const { Dash } = await import('../src/specials');
    const { player, enemies } = makeArena();
    for (const item of generateDecor({ arena: ARENA, seed: DECOR_SEED }).big.filter((b) => Math.abs(b.x) < ARENA - 14).slice(0, 40)) {
      player.group.position.set(item.x - 4, 0, item.z);
      const dash = new Dash();
      const end = dash.start(player, item.x + 20, item.z);
      for (let i = 0; i < 20 && dash.active; i++) dash.step(1 / 30, player, enemies);
      if (Math.abs(player.x - end.x) > 1e-6) throw new Error(`${item.kind} a arrêté la Ruée`);
    }
  });

  it('les ennemis de tout type, boss compris, traversent le décor en ligne droite et à pleine vitesse, buissons compris (CA2)', async () => {
    const { makeArena, placeEnemy, enemyType } = await import('./helpers');
    const { ENEMY_TYPES } = await import('../src/enemies');
    const items = generateDecor({ arena: ARENA, seed: DECOR_SEED }).big.filter((b) => Math.abs(b.x) < ARENA - 14);
    const kinds = ['rockRound', 'rockSharp', 'rockFlat', 'stump', 'stones'] as const;
    for (const type of ENEMY_TYPES) {
      for (const kind of kinds) {
        const item = items.find((b) => b.kind === kind)!;
        const { enemies, player } = makeArena();
        enemies.mods = { count: 0, hp: 1, damage: 1 };
        player.group.position.set(item.x + 12, 0, item.z);
        const enemy = placeEnemy(enemies, item.x - 5, item.z, enemyType(type.id));
        const startX = enemy.x;
        // Un boss attaque (charge, salve) et s'arrête pour viser : on ne mesure que les ennemis ordinaires à la vitesse exacte.
        for (let i = 0; i < 30; i++) enemies.update(1 / 30, 0, player);
        if (!type.boss && Math.abs(enemy.x - (startX + type.speed)) > 1e-6) throw new Error(`${type.id} ralenti ou dévié par ${kind}`);
        if (!type.boss && Math.abs(enemy.z - item.z) > 1e-6) throw new Error(`${type.id} dévié par ${kind}`);
        if (type.boss) expect(enemy.x).toBeGreaterThan(startX);
      }
    }
  });

  it('le code des obstacles et des buissons ralentissants est retiré (CA5)', () => {
    const banned = ['ObstacleGrid', 'collide(', 'slows', 'keepOutOfObstacles', 'ignoresObstacles', 'BUSH_SLOW', 'OBSTACLE_RADIUS_MAX', 'GAP_SOLID', 'SOLID_KINDS', 'detour'];
    const sources = { 'decor.ts': decorSource, 'decorscene.ts': decorSceneSource, 'world.ts': worldSource, 'game.ts': gameSource, 'player.ts': playerSource, 'enemies.ts': enemiesSource, 'specials.ts': specialsSource };
    for (const [name, text] of Object.entries(sources)) {
      for (const word of banned) expect(text.includes(word), `${name} contient encore « ${word} »`).toBe(false);
    }
    // La carte reste différente à chaque partie (spec 010).
    expect(gameSource).toContain('this.world.newMap(this.forcedMapSeed ?? freshSeed())');
    const l = generateDecor({ arena: ARENA, seed: 5 }) as unknown as Record<string, unknown>;
    expect('obstacles' in l).toBe(false);
    expect('slows' in l).toBe(false);
  });
});
