/**
 * Catalogue des armes : données pures, sans rendu (utilisées par la simulation, le menu et les tests).
 * Chaque arme a une liste de niveaux ; le niveau N donne les valeurs cumulées de `levels[N - 1]`.
 */

export interface WeaponLevel {
  /** Ce que ce niveau apporte, affiché sur la carte d'amélioration. */
  desc: string;
  /** Multiple des dégâts de base du héros, pour un coup. */
  damage: number;
  /** Secondes entre deux tirs / pulsations */
  interval: number;
  /** Nombre de balles, de tridents ou de mines par pose. */
  count: number;
  /** Ennemis supplémentaires traversés par un projectile. */
  pierce: number;
  /** Taille de l'effet : rayon de l'aura ou d'une explosion de mine, largeur d'un trident. */
  area: number;
}

export interface WeaponDef {
  id: string;
  icon: string;
  name: string;
  /** Style de jeu, affiché au menu et quand l'arme est proposée en partie. */
  desc: string;
  /** Prix de déblocage dans le menu (0 = disponible dès le départ). */
  cost: number;
  /** Arme exclusive aux coffres : jamais à vendre ; visible au menu, mais pas choisissable tant qu'elle n'est pas trouvée. */
  chest?: boolean;
  /** L'arme tire des projectiles (balles, lances) : les apparences « projectile » et « traînée » ne la concernent que dans ce cas. */
  projectiles?: boolean;
  levels: WeaponLevel[];
}

const lv = (desc: string, damage: number, interval: number, count: number, pierce: number, area: number): WeaponLevel => ({
  desc,
  damage,
  interval,
  count,
  pierce,
  area,
});

/**
 * Icône dessinée de la carabine (SVG, vue de profil, légèrement inclinée), à la place d'un emoji.
 * Une icône peut être un texte (emoji) ou un SVG complet : l'interface reconnaît ce dernier à son début.
 */
const RIFLE_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">' +
  '<g transform="rotate(-14 32 32)" stroke="#2a1f14" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
  '<path d="M3 33 L21 29 L23 41 L7 47 Z" fill="#9a6232"/>' +
  '<rect x="23" y="39" width="5" height="9" rx="1.5" fill="#7a4a24"/>' +
  '<rect x="20" y="28" width="24" height="11" rx="3" fill="#c98a4b"/>' +
  '<rect x="43" y="30.5" width="17" height="5" rx="2.5" fill="#8b93a3"/>' +
  '<rect x="57" y="29.5" width="4" height="7" rx="1.5" fill="#4b5363"/>' +
  '<rect x="30" y="24.5" width="3" height="4" fill="#4b5363"/>' +
  '<rect x="26" y="19.5" width="15" height="6" rx="3" fill="#6b7a99"/>' +
  '<path d="M27 39 Q31 47 36 39" fill="none"/>' +
  '</g></svg>';

/** Icône dessinée des Mines : une bombe hérissée de pointes, avec sa mèche et son voyant rouge. */
const MINES_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">' +
  '<defs><radialGradient id="mine-body" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#8a93a8"/><stop offset="1" stop-color="#2f3547"/></radialGradient></defs>' +
  '<g stroke="#161a2a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' +
  '<path d="M49 38h8M44 50l5 5M32 55v6M20 50l-5 5M15 38H7M20 26l-5-5M44 26l5-5" fill="none" stroke-width="4"/>' +
  '<circle cx="32" cy="38" r="17" fill="url(#mine-body)"/>' +
  '<path d="M32 21q3-8 11-9" fill="none" stroke="#c9a06a" stroke-width="3"/>' +
  '<circle cx="32" cy="38" r="6" fill="#ff4d3a"/>' +
  '</g>' +
  '<path d="M45 6l1.6 3.8 3.9.4-3 2.6.9 3.9-3.4-2-3.4 2 .9-3.9-3-2.6 3.9-.4z" fill="#ffd84d" stroke="#b8760f" stroke-width="1"/>' +
  '<ellipse cx="25" cy="31" rx="4" ry="2.5" fill="#fff" opacity="0.5" transform="rotate(-30 25 31)"/>' +
  '</svg>';

/** Icône dessinée de l'Aura ardente : une flamme à deux couleurs au centre d'un anneau de feu qui pulse. */
const AURA_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">' +
  '<circle cx="32" cy="35" r="25" fill="#ff7a2e" fill-opacity="0.22" stroke="#e8571d" stroke-width="2.5" stroke-dasharray="4 4" stroke-linecap="round"/>' +
  '<g stroke="#2a1f14" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' +
  '<path d="M32 7C34 17 47 22 47 37C47 47 40 55 32 55C24 55 17 47 17 37C17 29 23 27 24 19C28 22 30 14 32 7Z" fill="#ff8a1f"/>' +
  '<path d="M32 26C33 32 40 35 40 43C40 48 36.5 51.5 32 51.5C27.5 51.5 24 48 24 43C24 37 30 34 32 26Z" fill="#ffd23f" stroke-width="2"/>' +
  '<ellipse cx="32" cy="45" rx="3.6" ry="4.6" fill="#fff3b0" stroke="none"/>' +
  '</g></svg>';

/** Icône dessinée du Trident : trois pointes d'acier, une attache rouge et un manche de bois, en diagonale. */
const TRIDENT_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">' +
  '<g transform="rotate(40 32 32)" stroke="#2a1f14" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' +
  '<rect x="29.5" y="30" width="5" height="31" rx="2" fill="#9a6232"/>' +
  '<path d="M14 5L22 15H19V22Q19 25 23 25H29V13H26L32 2L38 13H35V25H41Q45 25 45 22V15H42L50 5V23Q50 33 38 33H26Q14 33 14 23Z" fill="#d6deea"/>' +
  '<rect x="26.5" y="31" width="11" height="6" rx="2" fill="#d94f3d"/>' +
  '</g></svg>';

/** Pour ajouter une arme : une entrée ici, son comportement dans `src/weapons.ts`. */
export const WEAPONS: WeaponDef[] = [
  {
    id: 'rifle',
    icon: RIFLE_ICON,
    name: 'Carabine',
    desc: 'Les tirs traversent plusieurs ennemis',
    cost: 0,
    projectiles: true,
    levels: [
      lv('Les tirs traversent plusieurs ennemis', 1.4, 0.6, 1, 2, 0),
      lv('+1 balle', 1.4, 0.6, 2, 2, 0),
      lv('+43 % de dégâts', 2, 0.6, 2, 2, 0),
      lv('Tire 25 % plus vite, traverse 3 ennemis', 2, 0.45, 2, 3, 0),
      lv('+1 balle', 2, 0.45, 3, 3, 0),
      lv('Les tirs traversent 4 ennemis', 2, 0.45, 3, 4, 0),
    ],
  },
  {
    id: 'aura',
    icon: AURA_ICON,
    name: 'Aura ardente',
    desc: 'Brûle tout ce qui s’approche',
    cost: 1200,
    levels: [
      lv('Brûle tout ce qui s’approche', 1.1, 0.9, 1, 0, 3.3),
      lv('+20 % de rayon', 1.1, 0.9, 1, 0, 4),
      lv('Pulse 25 % plus vite', 1.1, 0.68, 1, 0, 4),
      lv('+45 % de dégâts', 1.6, 0.68, 1, 0, 4),
      lv('+20 % de rayon', 1.6, 0.68, 1, 0, 4.8),
      lv('Pulse 33 % plus vite', 1.6, 0.45, 1, 0, 4.8),
    ],
  },
  {
    id: 'spear',
    icon: TRIDENT_ICON,
    name: 'Trident',
    desc: 'Balaie les paquets d’ennemis proches',
    cost: 3000,
    projectiles: true,
    // `count` : tridents lancés en éventail, chacun avec sa pénétration (`pierce`) ; `area` est la largeur d'un trident.
    levels: [
      lv('Balaie les paquets d’ennemis proches', 2.4, 1.4, 1, 1, 1.6),
      lv('+1 trident', 2.4, 1.4, 2, 1, 1.6),
      lv('+30 % de dégâts', 3.1, 1.4, 2, 1, 1.6),
      lv('Lance 25 % plus vite, traverse 2 ennemis', 3.1, 1.05, 2, 2, 1.6),
      lv('+1 trident', 3.1, 1.05, 3, 2, 1.6),
      lv('+94 % de dégâts et lance plus vite', 6, 0.88, 3, 2, 1.6),
    ],
  },
  // Arme exclusive des coffres : elle ne tire pas, elle sème des pièges (il faut bouger pour les placer).
  // La plus forte contre les foules, parce qu’elle expose le plus le héros (voir `tests/systems.test.ts` pour les valeurs).
  {
    id: 'mines',
    icon: MINES_ICON,
    name: 'Mines',
    desc: 'Sème des mines en marchant',
    cost: 0,
    chest: true,
    levels: [
      lv('Sème des mines en marchant : elles explosent au passage des ennemis', 3.4, 1.6, 1, 0, 1.6),
      lv('+1 mine à chaque pose', 3.4, 1.6, 2, 0, 1.6),
      lv('+25 % de dégâts', 4.25, 1.6, 2, 0, 1.6),
      lv('Explosions plus larges', 4.25, 1.6, 2, 0, 2),
      lv('Pose 30 % plus vite', 4.25, 1.1, 2, 0, 2),
      lv('+1 mine et +20 % de dégâts', 5.1, 1.1, 3, 0, 2),
    ],
  },
];

export const DEFAULT_WEAPON = 'rifle';

export function weaponDef(id: string): WeaponDef | undefined {
  return WEAPONS.find((w) => w.id === id);
}
