/**
 * Catalogue des icônes du jeu : des SVG dessinés sur mesure, jamais des emojis (règle du projet, voir CLAUDE.md).
 *
 * Convention : cadre `viewBox="0 0 64 64"`, aucune taille fixe (la taille vient de l'endroit où l'icône est posée), `aria-hidden`
 * (une icône est décorative, le texte ou l'`aria-label` du bouton dit la même chose), contour sombre arrondi et aplats colorés
 * avec un reflet clair, comme les icônes des armes, amulettes et pouvoirs. Les icônes des boutons (pause, son, musique,
 * sauvegarde) sont monochromes : elles prennent la couleur du texte (`currentColor`).
 */

export type IconName =
  | 'coin'
  | 'gift'
  | 'backpack'
  | 'music'
  | 'sound'
  | 'mute'
  | 'save'
  | 'pause'
  | 'lock'
  | 'skull'
  | 'heart'
  | 'stopwatch'
  | 'star'
  | 'trophy'
  | 'crown'
  | 'devil'
  | 'warning'
  | 'seedling'
  | 'swords'
  | 'flame'
  | 'burst'
  | 'scythe'
  | 'ingots'
  | 'bolt'
  | 'boots'
  | 'magnet'
  | 'book'
  | 'leaf'
  | 'palette'
  | 'secret';

/** Cadre commun des icônes colorées : trait sombre arrondi. */
const color = (inner: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2a1f14" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

/** Cadre des icônes monochromes (boutons) : couleur du texte, sans contour. */
const mono = (inner: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;

/** Une épée droite (pointe en haut), à tourner pour les épées croisées. */
const SWORD =
  '<path d="M32 3L37 9V38H27V9Z" fill="#dfe6f0"/>' +
  '<path d="M32 8V36" fill="none" stroke="#fff" stroke-width="2"/>' +
  '<path d="M21 38H43V44H21Z" fill="#ffc93c"/>' +
  '<rect x="29" y="44" width="6" height="11" rx="2" fill="#9a6232"/>' +
  '<circle cx="32" cy="58" r="3.5" fill="#ffc93c"/>';

export const ICONS: Record<IconName, string> = {
  /** Pièce d'or : disque doré cerclé, avec un reflet. */
  coin: color(
    '<circle cx="32" cy="32" r="26" fill="#ffd23f"/>' +
      '<circle cx="32" cy="32" r="18" fill="#ffe27a" stroke="#b8760f" stroke-width="2"/>' +
      '<circle cx="32" cy="32" r="8" fill="#ffd23f" stroke="#b8760f" stroke-width="2"/>' +
      '<path d="M14 26Q16 16 25 11" fill="none" stroke="#fff6c8" stroke-width="3"/>',
  ),

  /** Cadeau (Boutique, coffres) : une boîte rose nouée d'un ruban doré. */
  gift: color(
    '<rect x="9" y="27" width="46" height="29" rx="3" fill="#ff5a6a"/>' +
      '<rect x="5" y="19" width="54" height="12" rx="3" fill="#ff8a95"/>' +
      '<rect x="27" y="19" width="10" height="37" fill="#ffd23f"/>' +
      '<path d="M32 19C24 4 11 9 19 19Z" fill="#ffd23f"/>' +
      '<path d="M32 19C40 4 53 9 45 19Z" fill="#ffd23f"/>',
  ),

  /** Sac à dos (Collection). */
  backpack: color(
    '<path d="M24 18C24 6 40 6 40 18" fill="none" stroke-width="4"/>' +
      '<rect x="12" y="16" width="40" height="42" rx="11" fill="#e8493a"/>' +
      '<path d="M12 30Q32 38 52 30" fill="none" stroke-width="2.5"/>' +
      '<rect x="20" y="40" width="24" height="14" rx="4" fill="#c23a2c"/>' +
      '<rect x="28.5" y="26" width="7" height="8" rx="2" fill="#ffc93c"/>' +
      '<path d="M17 24Q18 20 22 19" fill="none" stroke="#ffb0a6" stroke-width="3"/>',
  ),

  /** Musique : deux croches liées (monochrome). */
  music: mono(
    '<path d="M24 47V16L52 9V40" fill="none" stroke-width="5"/>' +
      '<ellipse cx="17" cy="47" rx="9" ry="6.5" stroke="none"/>' +
      '<ellipse cx="45" cy="40" rx="9" ry="6.5" stroke="none"/>' +
      '<path d="M24 20L52 13" fill="none" stroke-width="6"/>',
  ),

  /** Son activé : un haut-parleur et ses ondes (monochrome). */
  sound: mono(
    '<path d="M8 24H19L32 13V51L19 40H8Z" stroke-width="3"/>' +
      '<path d="M40 23Q47 32 40 41" fill="none" stroke-width="5"/>' +
      '<path d="M47 15Q60 32 47 49" fill="none" stroke-width="5"/>',
  ),

  /** Son coupé : le haut-parleur barré (monochrome). */
  mute: mono('<path d="M8 24H19L32 13V51L19 40H8Z" stroke-width="3"/>' + '<path d="M41 23L57 41M57 23L41 41" fill="none" stroke-width="5"/>'),

  /** Sauvegarde : une disquette, en traits (monochrome). */
  save: mono(
    '<path d="M9 9H47L56 18V55H9Z" fill="none" stroke-width="5"/>' +
      '<path d="M19 9V25H44V9" fill="none" stroke-width="4"/>' +
      '<path d="M19 55V38H46V55" fill="none" stroke-width="4"/>',
  ),

  /** Pause : deux barres (monochrome). */
  pause: mono('<rect x="14" y="10" width="14" height="44" rx="3" stroke="none"/>' + '<rect x="36" y="10" width="14" height="44" rx="3" stroke="none"/>'),

  /** Cadenas (apparence pas encore trouvée). */
  lock: color(
    '<path d="M20 30V22C20 8 44 8 44 22V30" fill="none" stroke-width="9"/>' +
      '<path d="M20 30V22C20 8 44 8 44 22V30" fill="none" stroke="#c9d1de" stroke-width="4"/>' +
      '<rect x="12" y="28" width="40" height="29" rx="6" fill="#ffc93c"/>' +
      '<circle cx="32" cy="40" r="4.5" fill="#2a1f14" stroke="none"/>' +
      '<rect x="30" y="42" width="4" height="9" rx="1.5" fill="#2a1f14" stroke="none"/>' +
      '<path d="M17 36Q18 32 22 32" fill="none" stroke="#fff2b0" stroke-width="2.5"/>',
  ),

  /** Crâne (ennemis tués). */
  skull: color(
    '<path d="M32 6C17 6 9 16 9 28C9 36 13 40 18 43V50C18 54 21 56 24 56H40C43 56 46 54 46 50V43C51 40 55 36 55 28C55 16 47 6 32 6Z" fill="#f4f1e6"/>' +
      '<circle cx="23" cy="30" r="6.5" fill="#2a1f14" stroke="none"/>' +
      '<circle cx="41" cy="30" r="6.5" fill="#2a1f14" stroke="none"/>' +
      '<path d="M32 38L27.5 46H36.5Z" fill="#2a1f14"/>' +
      '<path d="M26 56V49M32 56V49M38 56V49" fill="none" stroke-width="2"/>' +
      '<path d="M15 20Q17 14 24 11" fill="none" stroke="#fff" stroke-width="3"/>',
  ),

  /** Cœur (points de vie, Vitalité). */
  heart: color(
    '<path d="M32 57C8 41 6 19 20 13C26.5 10.5 31 14.5 32 19C33 14.5 37.5 10.5 44 13C58 19 56 41 32 57Z" fill="#ff4d6a"/>' +
      '<path d="M16 24Q16 18 22 16" fill="none" stroke="#ffc2cc" stroke-width="3.5"/>',
  ),

  /** Chronomètre (temps de partie). */
  stopwatch: color(
    '<rect x="26" y="4" width="12" height="8" rx="2.5" fill="#8a95ab"/>' +
      '<path d="M46 14L51 9" fill="none" stroke-width="5"/>' +
      '<circle cx="32" cy="36" r="23" fill="#f4f1e6"/>' +
      '<path d="M32 15V20M32 52V57M11 36H16M48 36H53" fill="none" stroke-width="2.5"/>' +
      '<path d="M32 36V22M32 36L43 43" fill="none" stroke="#e8493a" stroke-width="3.5"/>' +
      '<circle cx="32" cy="36" r="3" fill="#2a1f14" stroke="none"/>',
  ),

  /** Étoile (niveau). */
  star: color(
    '<path d="M32 5L39.5 24L60 25L44 38L49.5 58L32 46.5L14.5 58L20 38L4 25L24.5 24Z" fill="#ffd23f"/>' +
      '<path d="M22 24L32 12" fill="none" stroke="#fff6c8" stroke-width="3"/>',
  ),

  /** Coupe (meilleur temps, niveau 100). */
  trophy: color(
    '<path d="M18 13H8V17C8 26 13 30 20 31" fill="none" stroke-width="3.5"/>' +
      '<path d="M46 13H56V17C56 26 51 30 44 31" fill="none" stroke-width="3.5"/>' +
      '<path d="M16 7H48V26C48 36 41 42 32 42C23 42 16 36 16 26Z" fill="#ffc93c"/>' +
      '<rect x="27" y="42" width="10" height="9" fill="#e0a020"/>' +
      '<rect x="18" y="50" width="28" height="8" rx="2.5" fill="#b8760f"/>' +
      '<path d="M23 13V26" fill="none" stroke="#fff2b0" stroke-width="3.5"/>',
  ),

  /** Couronne (pastille Légende, héros de coffre). */
  crown: color(
    '<path d="M6 46L10 17L23 30L32 10L41 30L54 17L58 46Z" fill="#ffd23f"/>' +
      '<rect x="6" y="44" width="52" height="11" rx="3.5" fill="#ffb62e"/>' +
      '<circle cx="10" cy="15" r="3.5" fill="#ff6a6a"/>' +
      '<circle cx="32" cy="8.5" r="3.5" fill="#6fe9ff"/>' +
      '<circle cx="54" cy="15" r="3.5" fill="#ff6a6a"/>' +
      '<circle cx="32" cy="49.5" r="2.5" fill="#e8493a" stroke="none"/>',
  ),

  /** Diable (boss, boss tués) : un visage rouge aux cornes recourbées, sourcils obliques et sourire à crocs. */
  devil: color(
    '<path d="M15 22C7 19 4 10 8 3C13 9 19 12 25 15Z" fill="#8f1d28"/>' +
      '<path d="M49 22C57 19 60 10 56 3C51 9 45 12 39 15Z" fill="#8f1d28"/>' +
      '<ellipse cx="32" cy="36" rx="22" ry="21" fill="#ee3b34"/>' +
      '<path d="M13 27L28 33V38Q21 41 14 36Z" fill="#ffe94d" stroke-width="2"/>' +
      '<path d="M51 27L36 33V38Q43 41 50 36Z" fill="#ffe94d" stroke-width="2"/>' +
      '<ellipse cx="22" cy="36" rx="2.4" ry="3" fill="#2a1f14" stroke="none"/>' +
      '<ellipse cx="42" cy="36" rx="2.4" ry="3" fill="#2a1f14" stroke="none"/>' +
      '<path d="M11 23L28 30M53 23L36 30" fill="none" stroke-width="4"/>' +
      '<path d="M16 45Q32 63 48 45Q32 51 16 45Z" fill="#3a0f12"/>' +
      '<path d="M22 48L26 49L24 53ZM42 48L38 49L40 53Z" fill="#fff" stroke-width="1.5"/>' +
      '<path d="M28 58L32 63L36 58Z" fill="#8f1d28" stroke-width="2"/>',
  ),

  /** Avertissement (annonce de boss) : un triangle jaune à point d'exclamation. */
  warning: color(
    '<path d="M32 6L60 56H4Z" fill="#ffd23f"/>' +
      '<rect x="29.5" y="23" width="5" height="19" rx="2.5" fill="#2a1f14" stroke="none"/>' +
      '<circle cx="32" cy="48" r="3.2" fill="#2a1f14" stroke="none"/>',
  ),

  /** Pousse (difficulté Facile) : deux feuilles sur une tige. */
  seedling: color(
    '<path d="M12 57Q32 46 52 57Z" fill="#8a5a2e"/>' +
      '<path d="M32 53V30" fill="none" stroke-width="7"/>' +
      '<path d="M32 53V30" fill="none" stroke="#3f9a3c" stroke-width="3"/>' +
      '<path d="M32 38C17 38 8 29 10 16C26 15 33 24 32 38Z" fill="#6fd14a"/>' +
      '<path d="M32 32C32 18 41 9 55 9C57 24 48 33 32 32Z" fill="#8fe45a"/>',
  ),

  /** Épées croisées (difficulté Normal). */
  swords: color(`<g transform="rotate(45 32 32)">${SWORD}</g><g transform="rotate(-45 32 32)">${SWORD}</g>`),

  /** Flamme (difficulté Difficile). */
  flame: color(
    '<path d="M32 4C35 16 50 22 50 38C50 49 42 58 32 58C22 58 14 49 14 38C14 29 21 27 22 18C27 21 29 12 32 4Z" fill="#ff8a1f"/>' +
      '<path d="M32 26C34 33 42 36 42 45C42 51 38 55 32 55C26 55 22 51 22 45C22 38 29 34 32 26Z" fill="#ffd23f" stroke-width="2"/>' +
      '<ellipse cx="32" cy="48" rx="4" ry="5" fill="#fff3b0" stroke="none"/>',
  ),

  /** Explosion (Puissance) : un éclat irrégulier aux pointes inégales, rouge et orange, au cœur jaune en étoile. */
  burst: color(
    '<path d="M32 2L36.8 18.8L47.6 16.4L43.5 25.9L62.1 24.5L47.8 34.3L49 44.3L39.3 41.5L43.3 58.7L32.3 47L22.2 53.9L23.4 41.7L6.6 49.8L16.3 35.3L10.6 27.1L21.7 25.8L13.3 11.2L27 18.9Z" fill="#ff5a3a"/>' +
      '<path d="M33 13L35.3 23.6L40.4 20.8L38.8 27.9L51.9 29.9L41.8 34L43.7 37.7L37.3 38L37.6 49.1L31.9 41L25.7 45.6L26.6 37.9L15.2 42.9L22.2 33.9L19.3 29.1L25.2 27.9L20.2 19.8L28.7 23.6Z" fill="#ffd23f" stroke-width="2"/>' +
      '<path d="M31 22L33.4 27.8L36.9 30L34.3 32.3L37 37.7L31.2 35L27.1 35.6L27.6 32L23.3 28.8L28.6 27.8Z" fill="#fff6c8" stroke="none"/>',
  ),

  /** Faux (difficulté Extrême) : une lame d'acier recourbée au bout d'un long manche. */
  scythe: color(
    '<g transform="rotate(22 32 32)">' +
      '<rect x="30" y="8" width="5" height="52" rx="2" fill="#9a6232"/>' +
      '<path d="M33 9C54 6 63 22 57 37C55 26 47 18 33 17Z" fill="#cfd8e6"/>' +
      '<path d="M40 12C48 12 54 17 56 24" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.8"/>' +
      '<circle cx="32" cy="58" r="3" fill="#d94f3d"/>' +
      '</g>',
  ),

  /** Lingots d'or (Avidité) : trois barres dorées empilées, avec une étincelle. */
  ingots: color(
    '<path d="M4 58L10 44H30L36 58Z" fill="#ffd23f"/><path d="M28 58L34 44H54L60 58Z" fill="#ffd23f"/>' +
      '<path d="M16 44L22 30H42L48 44Z" fill="#ffc93c"/>' +
      '<path d="M10 49H30M33 49H53M22 36H42" fill="none" stroke="#fff6c8" stroke-width="2.5"/>' +
      '<path d="M18 8L20 13L25 12L22 16L26 19L21 20L21 25L17.5 21L13 24L14 19L9 17L14 15Z" fill="#fff6c8" stroke="#b8760f" stroke-width="1.4"/>',
  ),

  /** Éclair (Célérité). */
  bolt: color(
    '<path d="M38 3L14 35H29L23 61L50 25H35Z" fill="#ffe94d"/>' +
      '<path d="M31.5 17L22.5 29" fill="none" stroke="#fff9c4" stroke-width="3"/>',
  ),

  /** Basket (Agilité) : une chaussure de course rouge. */
  boots: color(
    '<path d="M5 56V42C5 37 9 35 14 35H20C24 28 31 24 40 27L52 34C58 37 60 42 60 48V56Z" fill="#e8493a"/>' +
      '<rect x="3" y="52" width="58" height="8" rx="3.5" fill="#f4f1e6"/>' +
      '<path d="M27 33L31 39M34 31L38 37M41 33L45 39" fill="none" stroke="#fff" stroke-width="2.5"/>' +
      '<path d="M8 46H20" fill="none" stroke="#ffb0a6" stroke-width="3"/>',
  ),

  /** Aimant (Magnétisme) : un fer à cheval aux pôles métalliques. */
  magnet: color(
    '<path d="M10 12H26V38C26 43 38 43 38 38V12H54V38C54 53 44 60 32 60C20 60 10 53 10 38Z" fill="#e8493a"/>' +
      '<rect x="10" y="12" width="16" height="12" rx="2" fill="#dfe6f0"/>' +
      '<rect x="38" y="12" width="16" height="12" rx="2" fill="#dfe6f0"/>' +
      '<path d="M15 33Q16 49 29 53" fill="none" stroke="#ffb0a6" stroke-width="3"/>',
  ),

  /** Livre (Sagesse) : un livre bleu à la tranche claire. */
  book: color(
    '<rect x="11" y="6" width="42" height="52" rx="5" fill="#3b82f6"/>' +
      '<rect x="11" y="6" width="9" height="52" rx="4" fill="#2559b8"/>' +
      '<path d="M26 18H45M26 27H45M26 36H38" fill="none" stroke="#cfe3ff" stroke-width="3"/>' +
      '<path d="M20 52H53" fill="none" stroke="#fff" stroke-width="3"/>',
  ),

  /** Feuille (régénération). */
  leaf: color(
    '<path d="M9 56C9 28 25 8 56 8C56 40 38 56 9 56Z" fill="#6fd14a"/>' +
      '<path d="M9 56L42 22" fill="none" stroke-width="3"/>' +
      '<path d="M26 40L24 28M34 31L36 22M20 46L10 44" fill="none" stroke-width="2.5"/>' +
      '<path d="M20 20Q28 13 38 12" fill="none" stroke="#c9f5b0" stroke-width="3"/>',
  ),

  /** Palette de peintre (apparences). */
  palette: color(
    '<path d="M32 5C16 5 5 17 5 32C5 47 17 59 32 59C39 59 41 55 38 51C35 46 38 42 44 42H50C56 42 59 38 59 32C59 16 47 5 32 5Z" fill="#f1c98a"/>' +
      '<circle cx="19" cy="29" r="5.5" fill="#e8493a"/>' +
      '<circle cx="30" cy="17" r="5.5" fill="#ffd23f"/>' +
      '<circle cx="45" cy="21" r="5.5" fill="#3b82f6"/>' +
      '<circle cx="17" cy="43" r="5" fill="#5ee07a"/>',
  ),

  /** Médaillon violet marqué d'un point d'interrogation (défis secrets). */
  secret: color(
    '<circle cx="32" cy="32" r="27" fill="#8b57c9"/>' +
      '<circle cx="32" cy="32" r="21" fill="none" stroke="#c9a2ff" stroke-width="2"/>' +
      '<path d="M23 24C23 13 42 13 42 24C42 32 32 31 32 39" fill="none" stroke-width="10"/>' +
      '<path d="M23 24C23 13 42 13 42 24C42 32 32 31 32 39" fill="none" stroke="#fff6c8" stroke-width="5"/>' +
      '<circle cx="32" cy="49" r="4" fill="#fff6c8"/>' +
      '<path d="M11 25Q14 15 22 10" fill="none" stroke="#e8d8ff" stroke-width="3"/>',
  ),
};

/** Icônes des boutons : monochromes, elles suivent la couleur du texte. */
export const MONO_ICONS: readonly IconName[] = ['music', 'sound', 'mute', 'save', 'pause'];

// ---------------------------------------------------------------------------------------------------------------------
// Icônes dans les textes
//
// Un texte du jeu écrit une icône avec un jeton entre accolades : « {coin} 1200 ». Au moment de l'affichage, chaque jeton connu
// est remplacé par l'icône SVG, partout, y compris dans les textes changés pendant la partie (HUD, menus, bilans). Un jeton
// inconnu reste écrit tel quel : il se voit, donc il se corrige. Aucun jeton ne contient de chiffre ni d'espace.
// ---------------------------------------------------------------------------------------------------------------------

const TOKEN = /\{([a-z]+)\}/g;

export function isIconName(name: string): name is IconName {
  return Object.prototype.hasOwnProperty.call(ICONS, name);
}

/** Un morceau de texte : du texte, ou le nom d'une icône. */
export type IconPart = string | { icon: IconName };

/** Vrai si le texte contient au moins un jeton d'icône connu. */
export function hasIconToken(text: string): boolean {
  for (const match of text.matchAll(TOKEN)) if (isIconName(match[1])) return true;
  return false;
}

/** Découpe un texte en morceaux : du texte, et les icônes connues (les jetons inconnus restent du texte). */
export function splitIcons(text: string): IconPart[] {
  const parts: IconPart[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (!isIconName(match[1])) continue;
    const start = match.index ?? 0;
    if (start > last) parts.push(text.slice(last, start));
    parts.push({ icon: match[1] });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Une icône prête à poser dans un texte : 1,15 em de haut, alignée sur la ligne (voir `.icon` dans style.css). */
export function icon(name: IconName): HTMLSpanElement {
  const node = document.createElement('span');
  node.className = 'icon';
  // Le nom de l'icône reste lisible dans la page (pour les tests et le débogage).
  node.dataset.icon = name;
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = ICONS[name];
  return node;
}

const SKIPPED = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'TITLE', 'NOSCRIPT']);

function replaceInText(node: Text): void {
  const text = node.data;
  if (!hasIconToken(text) || (node.parentElement && SKIPPED.has(node.parentElement.tagName))) return;
  const fragment = document.createDocumentFragment();
  for (const part of splitIcons(text)) fragment.append(typeof part === 'string' ? document.createTextNode(part) : icon(part.icon));
  node.replaceWith(fragment);
}

/** Remplace les jetons d'icône de tous les textes sous `root` par leurs icônes. */
export function iconize(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    replaceInText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) targets.push(node as Text);
  for (const node of targets) replaceInText(node);
}

/**
 * Applique le remplacement à toute la page, puis le maintient : tout texte ajouté ou modifié ensuite (HUD, menus,
 * bilans...) est converti à son tour.
 */
export function watchIcons(root: Node = document.body): MutationObserver {
  iconize(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') iconize(record.target);
      else record.addedNodes.forEach((added) => iconize(added));
    }
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  return observer;
}
