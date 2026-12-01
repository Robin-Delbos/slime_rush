/**
 * Cartes des armes et des pouvoirs du menu : ce que chacune montre d'après la sauvegarde et l'aperçu en cours. Sans affichage
 * (testé sous Node) ; `ui.ts` en fait les cartes, la description et le bouton « Acheter ».
 */
import type { SaveData } from './meta';
import { SPECIALS } from './specialData';
import { WEAPONS } from './weaponData';

/** Suite de la description d'un objet de coffre (arme, pouvoir ou héros) pas encore trouvé. */
export const CHEST_HINT = ' (à trouver dans les coffres)';

export interface LoadoutCard {
  id: string;
  unlocked: boolean;
  selected: boolean;
  /** Regardé sans être possédé : cadre blanc. */
  previewing: boolean;
  /** Texte sous le nom : le choix, « Choisir », le prix, « Coffres » ou « Aperçu ». */
  status: string;
}

export interface Loadout {
  /** Tous les éléments, dans l'ordre du catalogue : ceux des coffres aussi, même pas encore trouvés. */
  cards: LoadoutCard[];
  /** Élément décrit sous les cartes : celui de l'aperçu, sinon le choix. */
  shownId: string;
  /** Suite de sa description (`CHEST_HINT` pour un aperçu d'objet de coffre, vide sinon). */
  hint: string;
  /** Aperçu qui peut s'acheter (bouton « Acheter »), ou null : un objet de coffre ne s'achète jamais. */
  forSale: { id: string; cost: number } | null;
}

interface Item {
  id: string;
  cost: number;
  chest?: boolean;
}

function loadout(items: Item[], owned: string[], chosen: string, tried: string | null, chosenLabel: string): Loadout {
  // Un aperçu devenu inutile (élément acquis entre-temps, par un coffre par exemple) ne compte plus.
  const preview = items.find((item) => item.id === tried && !owned.includes(item.id));
  const cards = items.map((item) => {
    const unlocked = owned.includes(item.id);
    const selected = chosen === item.id;
    const previewing = item === preview;
    const locked = !item.chest ? `{coin} ${item.cost}` : previewing ? 'Aperçu' : '{gift} Coffres';
    return { id: item.id, unlocked, selected, previewing, status: selected ? chosenLabel : unlocked ? 'Choisir' : locked };
  });
  return {
    cards,
    shownId: preview?.id ?? (items.find((item) => item.id === chosen) ?? items[0]).id,
    hint: preview?.chest ? CHEST_HINT : '',
    forSale: preview && !preview.chest ? { id: preview.id, cost: preview.cost } : null,
  };
}

export function weaponLoadout(save: SaveData, tried: string | null): Loadout {
  return loadout(WEAPONS, save.weapons, save.weapon, tried, 'Choisie');
}

export function specialLoadout(save: SaveData, tried: string | null): Loadout {
  return loadout(SPECIALS, save.specials, save.special, tried, 'Choisi');
}
