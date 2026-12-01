/**
 * Catalogue des pouvoirs spéciaux : données pures, sans rendu (utilisées par la simulation, le menu, les coffres et les tests).
 * Un pouvoir se déclenche quand la jauge est pleine (appui bref sur le terrain). Ses effets sont dans `specials.ts`.
 */

export interface SpecialDef {
  id: string;
  /** Icône dessinée (SVG complet : l'interface le reconnaît à son début), comme celles des amulettes. */
  icon: string;
  name: string;
  /** Ce que fait le pouvoir, affiché au menu. */
  desc: string;
  /** Prix de déblocage au menu (0 = disponible dès le départ). */
  cost: number;
  /** Pouvoir exclusif aux coffres : absent de la boutique, invisible au menu tant qu'il n'est pas trouvé. */
  chest?: boolean;
  /** Chance de sortir d'un coffre (de 0 à 1), pour un pouvoir `chest` : fixe, indépendante des autres pouvoirs. */
  chestChance?: number;
  /** Points d'XP d'ennemis à tuer pour remplir la jauge (un slime vaut 1, un orc 6). */
  charge: number;
  /** `point` : l'effet est à l'endroit touché ; `none` : il n'a pas de visée (se déclenche n'importe où sur le terrain). */
  aim: 'point' | 'none';
  /** Couleur des effets visuels (0xRRGGBB) et de la jauge. */
  color: number;
}

/** Cadre commun des icônes dessinées : trait sombre arrondi, comme les autres icônes du jeu. */
const svg = (inner: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2a1f14" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

/** Explosion : un fagot de dynamite à la mèche allumée, qui crache une étincelle. */
const BLAST_ICON = svg(
  '<g transform="rotate(-18 32 40)">' +
    '<rect x="12" y="26" width="13" height="32" rx="3" fill="#e8493a"/>' +
    '<rect x="25.5" y="26" width="13" height="32" rx="3" fill="#e8493a"/>' +
    '<rect x="39" y="26" width="13" height="32" rx="3" fill="#e8493a"/>' +
    '<rect x="10" y="38" width="44" height="8" rx="2" fill="#f4e6c0"/>' +
    '<path d="M32 26Q30 14 40 10" fill="none" stroke="#8a6a3c" stroke-width="3"/>' +
    '</g>' +
    '<path d="M44 4L46.5 10L52 8L49 13.5L55 16L48.5 17L50 23L44 19L40 24L40 17.5L34 16.5L40.5 13Z" fill="#ffd23f" stroke-width="1.6"/>',
);

/** Foudre en chaîne : un éclair jaune qui rebondit entre deux nœuds d'énergie. */
const CHAIN_ICON = svg(
  '<path d="M37 4L16 34H29L23 60L48 26H34Z" fill="#ffe94d"/>' +
    '<path d="M30 14L26 24M31 38L28 48" fill="none" stroke="#fff6c8" stroke-width="2"/>' +
    '<circle cx="9" cy="22" r="4.5" fill="#7ad4ff"/>' +
    '<circle cx="55" cy="44" r="4.5" fill="#7ad4ff"/>' +
    '<path d="M13 23L20 27M51 42L45 38" fill="none" stroke="#7ad4ff" stroke-width="2.5"/>',
);

/** Gel : un flocon de glace à six branches. */
const FREEZE_ICON = svg(
  '<circle cx="32" cy="32" r="25" fill="#bfeaff"/>' +
    '<path d="M32 9V55M12 20.5L52 43.5M12 43.5L52 20.5" fill="none" stroke="#3b9ad6" stroke-width="4"/>' +
    '<path d="M26 12L32 18L38 12M26 52L32 46L38 52M9 26L17 27L15 35M55 38L47 37L49 29M9 38L17 37L15 29M55 26L47 27L49 35" fill="none" stroke="#3b9ad6" stroke-width="2.5"/>' +
    '<circle cx="32" cy="32" r="5" fill="#fff" stroke-width="2"/>',
);

/** Régénération : un cœur vert marqué d'une croix. */
const REGEN_ICON = svg(
  '<path d="M32 57C8 41 6 19 20 13C26.5 10.5 31 14.5 32 19C33 14.5 37.5 10.5 44 13C58 19 56 41 32 57Z" fill="#5ee07a"/>' +
    '<path d="M32 26V44M23 35H41" fill="none" stroke="#fff" stroke-width="6"/>' +
    '<path d="M32 26V44M23 35H41" fill="none" stroke="#1f8a3c" stroke-width="2" stroke-linecap="butt"/>',
);

/** Ruée : une flèche orange lancée vers l'avant, avec ses traînées de vitesse. */
const DASH_ICON = svg(
  '<path d="M30 12L58 32L30 52V40H6V24H30Z" fill="#ff8a3d"/>' +
    '<path d="M30 24H18V40H30" fill="#ffc07a" stroke="none"/>' +
    '<path d="M4 14H20M4 50H20M2 32H10" fill="none" stroke="#9a5a2e" stroke-width="3"/>',
);

/** Rayon dévastateur : un faisceau rose qui part d'un orbe et s'évase. */
const BEAM_ICON = svg(
  '<path d="M18 26L60 12V52L18 38Z" fill="#ff4dd8"/>' +
    '<path d="M26 30L58 24V40L26 34Z" fill="#ffd0f4" stroke="none"/>' +
    '<circle cx="14" cy="32" r="11" fill="#7a4dff"/>' +
    '<circle cx="14" cy="32" r="5" fill="#fff" stroke="none"/>',
);

/** Chance de sortir d'un coffre, pour chacun des pouvoirs exclusifs (deux fois 0,5 % : 1 % de pouvoir spécial par coffre). */
export const CHEST_SPECIAL_CHANCE = 0.005;

/**
 * Pouvoirs, dans l'ordre d'affichage. Pour en ajouter un : une entrée ici, ses effets dans `specials.ts`
 * (et ses effets visuels dans `game.ts`).
 */
export const SPECIALS: SpecialDef[] = [
  {
    id: 'blast',
    icon: BLAST_ICON,
    name: 'Explosion',
    desc: 'Zone qui blesse et repousse tout',
    cost: 0,
    charge: 70,
    aim: 'point',
    color: 0xffb13d,
  },
  {
    id: 'chain',
    icon: CHAIN_ICON,
    name: 'Foudre en chaîne',
    desc: 'Un éclair qui saute d’ennemi en ennemi',
    cost: 1800,
    charge: 60,
    aim: 'point',
    color: 0xffe94d,
  },
  {
    id: 'freeze',
    icon: FREEZE_ICON,
    name: 'Gel',
    desc: 'Fige les ennemis (boss ralentis)',
    cost: 3200,
    charge: 100,
    aim: 'point',
    color: 0x8fe0ff,
  },
  {
    id: 'regen',
    icon: REGEN_ICON,
    name: 'Régénération',
    desc: 'Rend de la vie au héros',
    cost: 4500,
    charge: 60,
    aim: 'none',
    color: 0x5ee07a,
  },
  // Pouvoirs secrets : ils ne s'achètent pas, ils sortent des coffres (0,5 % chacun).
  {
    id: 'dash',
    icon: DASH_ICON,
    name: 'Ruée',
    desc: 'Fonce à travers les ennemis, intouchable',
    cost: 0,
    chest: true,
    chestChance: CHEST_SPECIAL_CHANCE,
    charge: 40,
    aim: 'point',
    color: 0xff7a3d,
  },
  {
    id: 'beam',
    icon: BEAM_ICON,
    name: 'Rayon dévastateur',
    desc: 'Un faisceau qui transperce tout',
    cost: 0,
    chest: true,
    chestChance: CHEST_SPECIAL_CHANCE,
    charge: 50,
    aim: 'point',
    color: 0xff4dd8,
  },
];

/** Pouvoir de départ : gratuit, débloqué d'office, choisi par défaut. */
export const DEFAULT_SPECIAL = 'blast';

export function specialDef(id: string): SpecialDef | undefined {
  return SPECIALS.find((s) => s.id === id);
}
