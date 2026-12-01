import * as THREE from 'three';
import { generateDecor, type DecorLayout } from './decor';
import { DecorBuilder, buildTemplates, type DecorTemplates } from './decorgeo';

/**
 * Le décor du sol dans la scène : une carte (disposition tirée d'une graine) assemblée en morceaux statiques, ses ombres de
 * contact. Purement décoratif : aucun obstacle. `rebuild(seed)` remplace la carte par une autre en libérant tout ce que la
 * précédente occupait (géométries, ombres) : rien ne s'accumule d'une partie à l'autre.
 *
 * Sans WebGL : testable sous Node (les tests comptent les objets et les libérations).
 *
 * Aucun maillage du décor ne projette d'ombre réelle (seuls le héros et la clôture le font) : une ombre de contact, un disque sombre
 * sous chaque gros élément et chaque arbre, tous dessinés en un seul appel, les ancre au sol.
 */
export class DecorScene {
  /** Tous les maillages de la carte courante (morceaux et ombres). */
  readonly group = new THREE.Group();
  /** Graine de la carte courante, et sa disposition. */
  seed = 0;
  layout: DecorLayout | null = null;

  private templates: DecorTemplates | null = null;
  private readonly shadowGeometry = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  private readonly shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x10240f, transparent: true, opacity: 0.32, depthWrite: false });
  private disposed = 0;

  /**
   * `arena` : demi-largeur jouable ; `density` : part du décor conservée (`Quality.decorDensity`) ; `material` : matériau des
   * morceaux (couleurs par sommet), créé une fois par l'appelant et gardé d'une carte à l'autre.
   */
  constructor(
    private readonly arena: number,
    private readonly density: number,
    private readonly material: THREE.Material,
  ) {}

  /** Nombre de géométries libérées depuis la création (pour les tests). */
  get releasedCount(): number {
    return this.disposed;
  }

  /** Remplace la carte : libère l'ancienne, génère et assemble celle de `seed`. */
  rebuild(seed: number): void {
    this.clear();
    this.seed = seed >>> 0;
    // Les gabarits de formes (25 ms) ne dépendent pas de la carte : créés une fois.
    this.templates ??= buildTemplates();
    const templates = this.templates;
    const layout = generateDecor({ arena: this.arena, seed: this.seed, density: this.density });
    const builder = new DecorBuilder(20, 70);
    for (const item of layout.big) {
      const s = item.scale;
      builder.add(templates.big[item.kind], item.x, 0, item.z, item.rot, s, s * item.stretchY, s, item.color);
    }
    for (const item of layout.small) {
      const s = item.scale;
      builder.add(templates.small[item.kind], item.x, 0, item.z, item.rot, s, s, s, item.color);
    }
    for (const item of layout.trees) {
      const t = templates.tree[item.kind];
      builder.add(t.trunk, item.x, 0, item.z, item.rot, item.scale, item.scale, item.scale, item.trunk);
      builder.add(t.leaves, item.x, 0, item.z, item.rot, item.scale, item.scale, item.scale, item.leaf);
    }
    for (const chunk of builder.build(this.material)) this.group.add(chunk);

    // Ombres de contact : un disque sombre et transparent sous chaque gros élément et chaque arbre (un tronc couché : une ellipse).
    const shadows = new THREE.InstancedMesh(this.shadowGeometry, this.shadowMaterial, layout.big.length + layout.trees.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let n = 0;
    for (const item of layout.big) {
      q.setFromAxisAngle(up, item.rot);
      p.set(item.x, 0.04, item.z);
      sc.set(item.r * 1.1, 1, item.r * 1.1);
      shadows.setMatrixAt(n++, m.compose(p, q, sc));
    }
    for (const item of layout.trees) {
      q.identity();
      p.set(item.x, 0.04, item.z);
      sc.setScalar(item.scale * (item.kind === 'round' ? 1.15 : 1.0));
      shadows.setMatrixAt(n++, m.compose(p, q, sc));
    }
    shadows.frustumCulled = false;
    this.group.add(shadows);
    this.layout = layout;
  }

  /** Retire de la scène et libère les maillages de la carte courante (le matériau et la forme des ombres sont gardés). */
  private clear(): void {
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      if (child instanceof THREE.InstancedMesh) {
        // Géométrie et matériau des ombres sont partagés : seul le tampon des instances est libéré.
        child.dispose();
      } else if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        this.disposed++;
      }
    }
  }

  /** Libère tout, définitivement. */
  dispose(): void {
    this.clear();
    this.shadowGeometry.dispose();
    this.shadowMaterial.dispose();
  }
}
