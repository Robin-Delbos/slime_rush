import * as THREE from 'three';
import { atmosphereFor } from './atmosphere';
import { groundCellColor, groundTint, outsideShade } from './decor';
import { DecorScene } from './decorscene';
import type { Quality } from './quality';
import { freshSeed } from './rng';

/** Tirage pour le décor : volontairement indépendant de l'aléatoire de la simulation. */
function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Demi-largeur de la zone jouable (le joueur est borné à ±ARENA). */
export const ARENA = 40;

/** Demi-côté du carré de la clôture : les ennemis apparaissent au-delà (voir src/spawn.ts). */
export const FENCE = ARENA + 1.5;

let gradientMap: THREE.DataTexture | null = null;

/** Matériau cartoon : ombrage en 3 paliers nets au lieu d'un dégradé lisse. */
export function toonMaterial(color: THREE.ColorRepresentation): THREE.MeshToonMaterial {
  if (!gradientMap) {
    gradientMap = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
    gradientMap.minFilter = THREE.NearestFilter;
    gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ color, gradientMap });
}

export type CameraMode = 'menu' | 'play';

/** Zone de l'écran (en pixels) où le héros doit apparaître en entier : de `top` à `bottom`, centré sur `centerX`. */
export interface PreviewView {
  top: number;
  bottom: number;
  centerX: number;
}

/** Hauteur du héros dans la scène (voir HERO_HEIGHT dans assets.ts). */
const PREVIEW_HERO_HEIGHT = 1.9;

/** Hauteur minimale de la caméra : en dessous, le sol (visible d'un seul côté) disparaîtrait. */
export const MIN_CAMERA_HEIGHT = 0.5;

export class World {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  readonly renderer: THREE.WebGLRenderer;

  private sun = new THREE.DirectionalLight(0xfff2d6, 2.0);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x7ccf5a, 1.2);
  private sky: THREE.CanvasTexture | null = null;
  private portrait = false;
  private mode: CameraMode = 'menu';
  /** Cadrage d'aperçu du héros (écran des héros de la collection), ou null. */
  private preview: PreviewView | null = null;
  /** Position de la caméra par rapport au joueur, lissée d'un mode à l'autre. */
  private offset = new THREE.Vector3(0, 2.3, 6);
  private targetOffset = new THREE.Vector3();
  private lookY = 1.1;
  /** Intensité du tremblement d'écran, de 0 à 1. */
  private trauma = 0;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private hit = new THREE.Vector3();
  /** Le décor de la carte courante (voir `newMap`). */
  private readonly decor: DecorScene;
  /** Sol : sa géométrie (couleurs par sommet selon la graine de la carte). */
  private groundGeometry: THREE.BufferGeometry | null = null;

  /** Graine de la carte courante. */
  get mapSeed(): number {
    return this.decor.seed;
  }

  /** `mapSeed` : graine de la première carte (tirée au hasard si absente) ; `newMap` en pose une autre à chaque partie. */
  constructor(canvas: HTMLCanvasElement, quality: Quality, mapSeed: number = freshSeed()) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: quality.antialias,
      // Le navigateur choisit : sur un portable à deux cartes graphiques, la puce intégrée suffit à ce jeu
      // (« high-performance » forçait la plus gourmande, donc la plus chaude).
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(quality.maxPixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.fog = new THREE.Fog(0xffffff, 35, 80);
    this.scene.add(this.hemi);
    this.setAtmosphere('normal');

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    const cam = this.sun.shadow.camera;
    cam.left = -22;
    cam.right = 22;
    cam.top = 22;
    cam.bottom = -22;
    cam.near = 1;
    cam.far = 60;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.buildGround(quality.anisotropy);
    this.buildBorder();
    const decorMaterial = toonMaterial(0xffffff);
    decorMaterial.vertexColors = true;
    this.decor = new DecorScene(ARENA, quality.decorDensity, decorMaterial);
    this.scene.add(this.decor.group);
    this.newMap(mapSeed);

    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.follow(0, 0, 1);
  }

  /** Applique l'ambiance (ciel en dégradé, brume, lumières) liée à une difficulté. */
  setAtmosphere(difficultyId: string): void {
    const a = atmosphereFor(difficultyId);
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#' + a.skyTop.toString(16).padStart(6, '0'));
    gradient.addColorStop(1, '#' + a.skyBottom.toString(16).padStart(6, '0'));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2, 256);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.sky?.dispose();
    this.sky = texture;
    this.scene.background = texture;

    (this.scene.fog as THREE.Fog).color.setHex(a.fog);
    this.sun.color.setHex(a.sun);
    this.sun.intensity = a.sunIntensity;
    this.hemi.color.setHex(a.hemiSky);
    this.hemi.groundColor.setHex(a.hemiGround);
    this.hemi.intensity = a.hemiIntensity;
  }

  /** 'menu' : gros plan sur le héros ; 'play' : vue de dessus inclinée. */
  setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  /** Cadre le héros en entier dans une zone de l'écran (null : retour au gros plan du menu). */
  setPreview(view: PreviewView | null): void {
    this.preview = view;
  }

  /** Secoue la caméra (dégâts subis, mort d'un gros ennemi). */
  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /** Place la caméra et le soleil (donc la zone d'ombres) autour du joueur. */
  follow(x: number, z: number, dt: number): void {
    const play = this.mode === 'play';
    // En portrait le champ horizontal est étroit : on recule la caméra.
    const zoom = this.portrait ? 1.35 : 1;
    let lookTarget = play ? 0.5 : 1.1;
    if (play) this.targetOffset.set(0, 14 * zoom, 13 * zoom);
    else if (this.preview && this.preview.bottom - this.preview.top > 60) {
      // Aperçu : on recule jusqu'à ce que le héros (1,9) remplisse la zone demandée, et on le centre dedans.
      const { top, bottom, centerX } = this.preview;
      const height = window.innerHeight;
      const visible = (PREVIEW_HERO_HEIGHT * height) / ((bottom - top) * 0.88);
      const perPixel = visible / height;
      const distance = visible / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
      lookTarget = PREVIEW_HERO_HEIGHT / 2 - (height / 2 - (top + bottom) / 2) * perPixel;
      this.targetOffset.set(-(centerX - window.innerWidth / 2) * perPixel, lookTarget + 0.15, distance);
    } else this.targetOffset.set(0, 2.3, this.portrait ? 7.5 : 6);

    const k = 1 - Math.exp(-dt * 5);
    this.offset.lerp(this.targetOffset, k);
    this.lookY += (lookTarget - this.lookY) * k;

    // Le sol n'est visible que de dessus : la caméra ne descend jamais dessous (aperçu d'un héros en haut de l'écran).
    // On la relève et on réoriente l'axe de visée pour que le héros reste au même endroit de l'écran.
    let cameraY = this.offset.y;
    let aimY = this.lookY;
    if (cameraY < MIN_CAMERA_HEIGHT) {
      const distance = this.offset.z;
      const heroAngle = Math.atan((PREVIEW_HERO_HEIGHT / 2 - cameraY) / distance) - Math.atan((aimY - cameraY) / distance);
      cameraY = MIN_CAMERA_HEIGHT;
      aimY = cameraY + distance * Math.tan(Math.atan((PREVIEW_HERO_HEIGHT / 2 - cameraY) / distance) - heroAngle);
    }

    this.trauma = Math.max(0, this.trauma - dt * 2.5);
    const amplitude = this.trauma * this.trauma * 0.6;
    this.camera.position.set(
      x + this.offset.x + (Math.random() - 0.5) * amplitude,
      cameraY + (Math.random() - 0.5) * amplitude,
      z + this.offset.z,
    );
    this.camera.lookAt(x + this.offset.x, aimY, z);
    this.sun.position.set(x + 10, 20, z + 8);
    this.sun.target.position.set(x, 0, z);
  }

  /** Point du sol situé sous une position de l'écran, ou null si le rayon part vers le ciel. */
  groundPoint(clientX: number, clientY: number): { x: number; z: number } | null {
    this.pointer.set((clientX / window.innerWidth) * 2 - 1, 1 - (clientY / window.innerHeight) * 2);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.ground, this.hit);
    return hit ? { x: hit.x, z: hit.z } : null;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  /** Change la résolution de rendu (pixels dessinés par pixel CSS) : l'ajustement automatique s'en sert (voir src/quality.ts). */
  setPixelRatio(ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.resize();
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.portrait = w < h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Sol : damier doux, volontairement plus sombre et moins saturé que les ennemis et les gemmes
   * pour qu'ils ressortent, avec des plaques d'herbe et de terre pour casser l'uniformité.
   */
  private buildGround(anisotropy: number): void {
    const SIZE = 512;
    const CELLS = 8;
    const cell = SIZE / CELLS;
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const ctx = c.getContext('2d')!;
    for (let i = 0; i < CELLS; i++) {
      for (let j = 0; j < CELLS; j++) {
        ctx.fillStyle = groundCellColor(i, j);
        ctx.fillRect(i * cell, j * cell, cell, cell);
      }
    }
    // Plaques : dessinées aussi de l'autre côté du bord pour que la texture se raccorde en se répétant.
    const patches = ['#66a152', '#4d843f', '#6a9a4e', '#5f9246', '#778f50'];
    for (let n = 0; n < 46; n++) {
      const x = rand(0, SIZE);
      const y = rand(0, SIZE);
      const rx = rand(14, 46);
      const ry = rx * rand(0.55, 0.9);
      ctx.fillStyle = patches[Math.floor(Math.random() * patches.length)];
      ctx.globalAlpha = rand(0.2, 0.4);
      for (const dx of [-SIZE, 0, SIZE]) {
        for (const dy of [-SIZE, 0, SIZE]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y + dy, rx, ry, rand(0, Math.PI), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    // Filtrage anisotrope : sol net vu de biais, mais chaque niveau coûte de la bande passante mémoire (voir src/quality.ts).
    tex.anisotropy = anisotropy;
    // Le sol couvre l'arène et toute la forêt (jusqu'à ARENA + 16 = 56 du centre) ; au-delà, le brouillard cache son bord.
    const size = 160;
    // Une texture couvre 8 cases de 3 unités, soit 24 unités de côté.
    tex.repeat.set(size / 24, size / 24);

    const mat = toonMaterial(0xffffff);
    mat.map = tex;
    mat.vertexColors = true;
    // Le sol est subdivisé (cases de 2,5 unités) : chaque sommet porte une variation de couleur à grande échelle (zones claires et
    // sombres, clairières, plaques de terre) qui se combine à la texture et efface le motif qui se répète tous les 24 unités.
    const cells = size / 2.5;
    const geometry = new THREE.PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2);
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
    this.groundGeometry = geometry;
    const ground = new THREE.Mesh(geometry, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  /**
   * Limite de l'arène : une clôture en bois. Le sol se prolonge au-delà (même texture, un peu plus sombre : voir `buildGround`).
   */
  private buildBorder(): void {
    const edge = FENCE;

    // Poteaux tous les 3 unités, puis deux lisses par côté.
    const wood = toonMaterial(0x8b5a2b);
    const step = 3;
    const perSide = Math.floor((edge * 2) / step) + 1;
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 1.35, 0.26).translate(0, 0.675, 0), wood, perSide * 4);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < perSide; i++) {
      const t = -edge + i * step;
      for (const [x, z] of [
        [t, -edge],
        [t, edge],
        [-edge, t],
        [edge, t],
      ]) {
        posts.setMatrixAt(n++, m.makeTranslation(x, 0, z));
      }
    }
    posts.count = n;
    // L'ombre de la clôture est la seule ombre réelle du décor (avec celle du héros) : elle ne se voit que près de lui.
    posts.castShadow = true;
    posts.frustumCulled = false;
    this.scene.add(posts);

    const railMaterial = toonMaterial(0xa56d3a);
    for (const y of [0.5, 1.0]) {
      for (const [x, z, alongX] of [
        [0, -edge, true],
        [0, edge, true],
        [-edge, 0, false],
        [edge, 0, false],
      ] as const) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(alongX ? edge * 2 : 0.14, 0.14, alongX ? 0.14 : edge * 2), railMaterial);
        rail.position.set(x, y, z);
        rail.castShadow = true;
        this.scene.add(rail);
      }
    }
  }

  /**
   * Nouvelle carte : remplace tout le décor du sol (rochers, plantes, bois, forêt et ombres de contact) par celui de la
   * graine donnée, et déplace les zones claires, sombres et les plaques de terre du sol. L'ancienne carte est libérée. À appeler au
   * lancement d'une partie. Le décor est purement décoratif : rien ne bloque ni ne ralentit personne.
   */
  newMap(seed: number): void {
    this.decor.rebuild(seed);
    this.tintGround(this.decor.seed);
  }

  /**
   * Couleurs de sommets du sol : variation à grande échelle selon la graine de la carte (zones claires et sombres, clairières,
   * plaques de terre), qui se combine à la texture et efface le motif qui se répète tous les 24 unités ; au-delà de la clôture,
   * le même sol un peu plus sombre (la limite de l'arène reste lisible).
   */
  private tintGround(seed: number): void {
    const geometry = this.groundGeometry;
    if (!geometry) return;
    const position = geometry.getAttribute('position');
    const color = geometry.getAttribute('color') as THREE.BufferAttribute;
    // Le sol est subdivisé (cases de 2,5 unités) : le calcul porte sur environ 4 200 sommets, négligeable.
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const shade = outsideShade(x, z, FENCE);
      const tint = groundTint(x, z, seed);
      color.setXYZ(i, tint[0] * shade, tint[1] * shade, tint[2] * shade);
    }
    color.needsUpdate = true;
  }
}
