import * as THREE from 'three';
import type { BigKind, Hsl, SmallKind, TreeKind } from './decor';

/**
 * Formes du décor et assemblage en morceaux statiques.
 *
 * Chaque forme est un petit maillage facetté (triangles non partagés, ombrage « plat » façon dessin animé) dont les couleurs sont
 * déjà posées par sommet : une partie « teintée » prend la couleur de l'objet (gris du rocher, brun de la souche...), les autres
 * ont une couleur fixe (mousse, bois de coupe, pied de champignon). Les formes irrégulières (rochers) sont déformées par un bruit
 * qui ne dépend que de la position : le résultat est le même à chaque lancement.
 *
 * Tous les objets sont ensuite copiés, déjà placés, dans des **morceaux** de 20 unités de côté : un seul maillage par morceau,
 * un seul matériau. Le moteur ne dessine que les morceaux que la caméra voit, donc le coût suit ce qu'on voit et non le nombre
 * total d'objets de la carte.
 */

/** Maillage de triangles non partagés : positions, normales, couleurs, et pour chaque sommet « prend la teinte de l'objet ». */
export interface Template {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  /** 1 : le sommet prend la couleur de l'objet ; 0 : il garde la couleur de la forme. */
  tint: Float32Array;
}

type PartColor = 'tint' | [number, number, number];

const GREY_MOSS: [number, number, number] = [0.3, 0.52, 0.22];
const CREAM: [number, number, number] = [0.9, 0.82, 0.62];

/** Bruit qui ne dépend que d'une position : le même point donne toujours la même valeur (entre 0 et 1). */
function hash3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.round(x * 997);
  const iy = Math.round(y * 991);
  const iz = Math.round(z * 983);
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 2246822519) ^ Math.imul(seed, 3266489917);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Déforme une géométrie : chaque sommet est déplacé le long de la direction depuis le centre, d'une quantité fixe par position. */
function displace(geometry: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 1 + (hash3(v.x, v.y, v.z, seed) - 0.5) * 2 * amount;
    v.multiplyScalar(k);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return geometry;
}

/** Convertit une géométrie en gabarit facetté ; `color(normalY)` donne la couleur de chaque face selon son inclinaison. */
function toTemplate(geometry: THREE.BufferGeometry, part: PartColor | ((normalY: number, y: number) => PartColor)): Template {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  flat.computeVertexNormals();
  const pos = flat.getAttribute('position');
  const nor = flat.getAttribute('normal');
  const n = pos.count;
  const position = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const tint = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    position.set([pos.getX(i), pos.getY(i), pos.getZ(i)], i * 3);
    normal.set([nor.getX(i), nor.getY(i), nor.getZ(i)], i * 3);
    const c = typeof part === 'function' ? part(nor.getY(i), pos.getY(i)) : part;
    if (c === 'tint') tint[i] = 1;
    else color.set(c, i * 3);
  }
  flat.dispose();
  return { position, normal, color, tint };
}

/** Assemble plusieurs gabarits en un seul. */
function join(parts: Template[]): Template {
  const total = parts.reduce((sum, p) => sum + p.tint.length, 0);
  const out: Template = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), color: new Float32Array(total * 3), tint: new Float32Array(total) };
  let at = 0;
  for (const p of parts) {
    out.position.set(p.position, at * 3);
    out.normal.set(p.normal, at * 3);
    out.color.set(p.color, at * 3);
    out.tint.set(p.tint, at);
    at += p.tint.length;
  }
  return out;
}

const m4 = new THREE.Matrix4();
const place = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): THREE.BufferGeometry => {
  m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  geometry.applyMatrix4(m4);
  return geometry;
};

/** Lame d'herbe : un cône fin à trois côtés, incliné vers l'extérieur. */
function blade(length: number, width: number, angleAround: number, lean: number, distance: number): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(width, length, 3, 1, true).translate(0, length / 2, 0);
  g.rotateZ(-lean);
  g.rotateY(angleAround);
  g.translate(Math.sin(angleAround) * distance, 0, Math.cos(angleAround) * distance);
  return g;
}

/** Feuille de fougère : une lame plate qui se courbe vers le haut puis vers le bas. */
function leaf(length: number, width: number, angle: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const w = width;
  const pts = [
    [0, 0.02, 0],
    [length * 0.35, 0.16, w],
    [length * 0.35, 0.16, -w],
    [length * 0.72, 0.2, w * 0.55],
    [length * 0.72, 0.2, -w * 0.55],
    [length, 0.1, 0],
  ];
  // Triangles tournés vers le haut (la caméra regarde d'en haut).
  const idx = [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5];
  const arr: number[] = [];
  for (const i of idx) arr.push(...pts[i]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  g.rotateY(angle);
  return g;
}

/** Les formes de chaque type de gros élément, de petit élément et d'arbre. */
export interface DecorTemplates {
  big: Record<BigKind, Template>;
  small: Record<SmallKind, Template>;
  tree: Record<TreeKind, { trunk: Template; leaves: Template }>;
}

export function buildTemplates(): DecorTemplates {
  const rock = (detail: number, amount: number, seed: number, sy: number, cy: number, sx = 1, sz = 1): THREE.BufferGeometry => {
    const g = displace(new THREE.IcosahedronGeometry(1, detail), amount, seed);
    return place(g, 0, cy, 0, 0, 0, 0, sx, sy, sz);
  };
  const big: Record<BigKind, Template> = {
    rockRound: toTemplate(rock(1, 0.16, 1, 0.75, 0.35), 'tint'),
    rockMoss: toTemplate(rock(1, 0.16, 2, 0.8, 0.38), (ny) => (ny > 0.55 ? GREY_MOSS : 'tint')),
    rockSharp: toTemplate(rock(0, 0.22, 3, 1.05, 0.5, 0.85, 0.85), 'tint'),
    rockFlat: toTemplate(rock(1, 0.12, 4, 0.45, 0.2, 1.25, 1), 'tint'),
    stones: join([
      toTemplate(place(new THREE.CylinderGeometry(0.95, 1.05, 0.32, 7), 0, 0.14, 0), 'tint'),
      toTemplate(place(new THREE.CylinderGeometry(0.7, 0.8, 0.28, 6), 0.18, 0.44, 0.1), 'tint'),
      toTemplate(place(new THREE.CylinderGeometry(0.45, 0.55, 0.24, 6), -0.05, 0.7, -0.08), 'tint'),
    ]),
    stump: join([
      toTemplate(new THREE.CylinderGeometry(0.85, 1, 1, 9).translate(0, 0.5, 0), 'tint'),
      toTemplate(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 9).translate(0, 1.02, 0), [0.78, 0.63, 0.41]),
      toTemplate(place(new THREE.BoxGeometry(0.55, 0.3, 0.2), 0.95, 0.12, 0.1, 0, 0.4, 0.3), 'tint'),
      toTemplate(place(new THREE.BoxGeometry(0.55, 0.3, 0.2), -0.7, 0.12, 0.7, 0, 2.2, 0.3), 'tint'),
      toTemplate(place(new THREE.BoxGeometry(0.5, 0.28, 0.2), -0.35, 0.1, -0.95, 0, 4.2, 0.3), 'tint'),
    ]),
  };

  const small: Record<SmallKind, Template> = {
    tuft: toTemplate(joinGeometries([blade(0.45, 0.07, 0, 0.1, 0.02), blade(0.5, 0.07, 1.6, 0.35, 0.03), blade(0.4, 0.06, 3.3, 0.3, 0.03), blade(0.48, 0.07, 4.8, 0.4, 0.04)]), 'tint'),
    fern: toTemplate(joinGeometries([0, 1, 2, 3, 4, 5].map((i) => leaf(0.62, 0.11, (i * Math.PI) / 3))), 'tint'),
    tall: toTemplate(joinGeometries([blade(0.95, 0.05, 0.3, 0.08, 0), blade(0.8, 0.05, 1.9, 0.18, 0.03), blade(0.9, 0.05, 3.6, 0.15, 0.03), blade(0.7, 0.05, 5.1, 0.25, 0.03), blade(0.85, 0.05, 2.6, 0.12, 0.05)]), 'tint'),
    flower: toTemplate(new THREE.OctahedronGeometry(0.1, 0).translate(0, 0.22, 0), 'tint'),
    mushrooms: join([
      mushroom(0, 0, 1),
      mushroom(0.2, 0.08, 0.75),
      mushroom(-0.1, 0.18, 0.6),
    ]),
    pebbles: join([
      toTemplate(place(new THREE.DodecahedronGeometry(0.13, 0), 0, 0.05, 0, 0, 0, 0, 1, 0.65, 1), 'tint'),
      toTemplate(place(new THREE.DodecahedronGeometry(0.1, 0), 0.2, 0.04, 0.08, 0.3, 0, 0, 1, 0.65, 1), 'tint'),
      toTemplate(place(new THREE.DodecahedronGeometry(0.08, 0), -0.12, 0.03, 0.17, 0, 1, 0, 1, 0.65, 1), 'tint'),
      toTemplate(place(new THREE.DodecahedronGeometry(0.07, 0), 0.05, 0.03, -0.18, 0, 2, 0, 1, 0.65, 1), 'tint'),
    ]),
    branch: join([
      toTemplate(place(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5).rotateZ(Math.PI / 2), 0, 0.05, 0), 'tint'),
      toTemplate(place(new THREE.CylinderGeometry(0.025, 0.035, 0.4, 5).rotateZ(Math.PI / 2), 0.25, 0.07, 0.15, 0, 0.7, 0), 'tint'),
    ]),
  };

  const trunk = (radius: number, height: number): Template => toTemplate(new THREE.CylinderGeometry(radius * 0.7, radius, height, 7).translate(0, height / 2, 0), 'tint');
  const tree: Record<TreeKind, { trunk: Template; leaves: Template }> = {
    fir2: {
      trunk: trunk(0.36, 1.4),
      leaves: join([toTemplate(new THREE.ConeGeometry(1.55, 2.2, 8).translate(0, 2.0, 0), 'tint'), toTemplate(new THREE.ConeGeometry(1.1, 1.8, 8).translate(0, 3.25, 0), 'tint')]),
    },
    fir1: { trunk: trunk(0.34, 1.4), leaves: toTemplate(new THREE.ConeGeometry(1.45, 3.2, 8).translate(0, 2.8, 0), 'tint') },
    round: {
      trunk: trunk(0.4, 1.7),
      leaves: toTemplate(place(displace(new THREE.IcosahedronGeometry(1.4, 1), 0.1, 12), 0, 2.7, 0, 0, 0, 0, 1, 0.9, 1), 'tint'),
    },
  };
  return { big, small, tree };
}

/** Un champignon : un pied crème et un chapeau teinté. */
function mushroom(x: number, z: number, size: number): Template {
  const stem = toTemplate(new THREE.CylinderGeometry(0.045 * size, 0.06 * size, 0.18 * size, 5).translate(x, 0.09 * size, z), CREAM);
  const cap = toTemplate(new THREE.SphereGeometry(0.14 * size, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 0.17 * size, z), 'tint');
  return join([stem, cap]);
}

/** Fusionne des géométries simples en une seule (sans index). */
function joinGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const parts = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((sum, g) => sum + g.getAttribute('position').count, 0);
  const arr = new Float32Array(total * 3);
  let at = 0;
  for (const g of parts) {
    arr.set(g.getAttribute('position').array as Float32Array, at);
    at += g.getAttribute('position').count * 3;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Assemblage en morceaux
// ---------------------------------------------------------------------------------------------------------------------

/** Accumulateur d'un morceau : tableaux simples, convertis une fois à la fin. */
interface Chunk {
  position: number[];
  normal: number[];
  color: number[];
}

export class DecorBuilder {
  private chunks = new Map<number, Chunk>();
  private readonly tmp = new THREE.Color();

  /** `size` : côté d'un morceau ; `half` : demi-largeur de la zone couverte (au-delà, le bord est un morceau de plus). */
  constructor(
    private readonly size = 20,
    private readonly half = 70,
  ) {}

  /**
   * Copie un gabarit, déjà placé, dans le morceau qui contient (x, z). Échelle (sx, sy, sz) puis rotation autour de l'axe vertical.
   * `color` donne la teinte des sommets teintés.
   */
  add(template: Template, x: number, y: number, z: number, rot: number, sx: number, sy: number, sz: number, color: Hsl): void {
    const cx = Math.floor((x + this.half) / this.size);
    const cz = Math.floor((z + this.half) / this.size);
    const key = cx * 1024 + cz;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = { position: [], normal: [], color: [] };
      this.chunks.set(key, chunk);
    }
    this.tmp.setHSL(color.h, color.s, color.l);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const n = template.tint.length;
    for (let i = 0; i < n; i++) {
      const px = template.position[i * 3] * sx;
      const py = template.position[i * 3 + 1] * sy;
      const pz = template.position[i * 3 + 2] * sz;
      chunk.position.push(x + px * cos + pz * sin, y + py, z - px * sin + pz * cos);
      // Normale : divisée par l'échelle (transposée inverse), puis tournée et ramenée à 1.
      let nx = template.normal[i * 3] / sx;
      const ny = template.normal[i * 3 + 1] / sy;
      let nz = template.normal[i * 3 + 2] / sz;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      nz /= len;
      chunk.normal.push(nx * cos + nz * sin, ny / len, -nx * sin + nz * cos);
      if (template.tint[i] > 0.5) chunk.color.push(this.tmp.r, this.tmp.g, this.tmp.b);
      else chunk.color.push(template.color[i * 3], template.color[i * 3 + 1], template.color[i * 3 + 2]);
    }
  }

  /** Un maillage par morceau non vide : le moteur ne dessine que ceux que la caméra voit. */
  build(material: THREE.Material): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const chunk of this.chunks.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(chunk.position, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(chunk.normal, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(chunk.color, 3));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, material);
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
    }
    this.chunks.clear();
    return meshes;
  }
}
