import { AMULETS, amuletOf } from './amulets';
import { CATEGORY_LABELS, cosmeticOf, lootableCosmetics, type CosmeticCategory } from './cosmetics';
import { CHARACTERS, type SaveData } from './meta';
import { SPECIALS, specialDef } from './specialData';
import { WEAPONS, weaponDef } from './weaponData';

/** Un coffre à 1000 pièces, ou trois coffres d'un coup pour 2500 pièces. */
export const CHEST_PRICE = 1000;
export const CHEST_BUNDLE = { count: 3, price: 2500 };

/** Prix d'un coffre et d'un lot de trois. Remplaçables (le mode dev les ramène à 1 et 2 pièces). */
export interface ChestPrices {
  single: number;
  bundle: number;
}

export const CHEST_PRICES: ChestPrices = { single: CHEST_PRICE, bundle: CHEST_BUNDLE.price };

/**
 * Répartition du contenu : ~1 % d'arme exclusive, puis amulette, apparence, héros exclusif (5 % en tout), pouvoir
 * spécial exclusif (1 % en tout) ou pièces. Les tranches se lisent dans cet ordre.
 */
export const CHEST_ODDS = { weapon: 0.01, amulet: 0.38, cosmetic: 0.32, character: 0.05, special: 0.01 };
/** Pièces : tranches de montants (de 200 à 10 000), les petites étant les plus fréquentes. */
export const COIN_TIERS = [
  { weight: 50, min: 200, max: 400 },
  { weight: 30, min: 400, max: 800 },
  { weight: 14, min: 800, max: 1500 },
  { weight: 4.5, min: 1500, max: 3000 },
  { weight: 1.3, min: 3000, max: 6000 },
  { weight: 0.2, min: 6000, max: 10000 },
];

/**
 * Rareté d'un contenu : elle seule décide du son, du flash et des confettis (deux contenus de même rareté
 * ont donc le même). Mythique : l'arme exclusive (~1 %) et les pouvoirs spéciaux exclusifs (~1 %) ; légendaire : héros exclusif et pièces ≥ 3 000 ;
 * rare : amulette, apparence et pièces de 1 000 à 3 000 ; commun : pièces en dessous de 1 000.
 */
export type ChestTier = 'common' | 'rare' | 'legendary' | 'mythic';

/** Montants de pièces à partir desquels le contenu est rare, puis légendaire. */
export const COIN_RARE_FROM = 1000;
export const COIN_LEGENDARY_FROM = 3000;

export type ChestReward =
  | { type: 'weapon'; id: string }
  | { type: 'special'; id: string }
  | { type: 'amulet'; id: string }
  | { type: 'cosmetic'; category: CosmeticCategory; id: string }
  | { type: 'character'; id: string }
  | { type: 'coins'; amount: number };

/** Générateur de nombres dans [0, 1). Remplaçable pour des tirages reproductibles. */
export type Rng = () => number;

const pick = <T>(list: T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/** Armes que seuls les coffres donnent, et que le joueur n'a pas encore. */
export function missingChestWeapons(save: SaveData): string[] {
  return WEAPONS.filter((w) => w.chest && !save.weapons.includes(w.id)).map((w) => w.id);
}

/** Pouvoirs spéciaux que seuls les coffres donnent, et que le joueur n'a pas encore. */
export function missingChestSpecials(save: SaveData): string[] {
  return SPECIALS.filter((s) => s.chest && !save.specials.includes(s.id)).map((s) => s.id);
}

/** Héros que seuls les coffres donnent, et que le joueur n'a pas encore. */
export function missingChestCharacters(save: SaveData): string[] {
  return CHARACTERS.filter((c) => c.chest && !save.unlocked.includes(c.id)).map((c) => c.id);
}

/** Apparences gagnables que le joueur n'a pas encore. */
export function missingCosmetics(save: SaveData): { category: CosmeticCategory; id: string }[] {
  return lootableCosmetics().filter((c) => !save.cosmetics[c.category].includes(c.id));
}

/**
 * Premier objet rare (exclusif aux coffres) que le joueur n'a pas encore, ou null s'il a tout : l'arme exclusive, puis les pouvoirs
 * exclusifs, puis les héros exclusifs. Sert au mode dev (« Raretés d'abord »), jamais au tirage de la version publiée.
 */
export function nextRareReward(save: SaveData): ChestReward | null {
  const weapon = missingChestWeapons(save)[0];
  if (weapon) return { type: 'weapon', id: weapon };
  const special = missingChestSpecials(save)[0];
  if (special) return { type: 'special', id: special };
  const character = missingChestCharacters(save)[0];
  if (character) return { type: 'character', id: character };
  return null;
}

/** Pièces gagnées : montant tiré dans une tranche, les petites tranches étant les plus fréquentes. */
export function rollCoins(rng: Rng): number {
  const total = COIN_TIERS.reduce((sum, t) => sum + t.weight, 0);
  let roll = rng() * total;
  const tier = COIN_TIERS.find((t) => (roll -= t.weight) < 0) ?? COIN_TIERS[0];
  // Arrondi à la dizaine : des montants lisibles.
  return Math.round((tier.min + rng() * (tier.max - tier.min)) / 10) * 10;
}

/**
 * Tire le contenu d'un coffre, sans modifier la sauvegarde. Quand un type n'est plus disponible
 * (plus d'arme exclusive ou d'apparence à gagner), le tirage donne des pièces à la place.
 */
export function rollChest(save: SaveData, rng: Rng): ChestReward {
  const roll = rng();
  const weapons = missingChestWeapons(save);
  if (roll < CHEST_ODDS.weapon && weapons.length > 0) return { type: 'weapon', id: pick(weapons, rng) };
  if (roll < CHEST_ODDS.weapon + CHEST_ODDS.amulet) return { type: 'amulet', id: pick(AMULETS, rng).id };
  if (roll < CHEST_ODDS.weapon + CHEST_ODDS.amulet + CHEST_ODDS.cosmetic) {
    const missing = missingCosmetics(save);
    if (missing.length > 0) {
      const found = pick(missing, rng);
      return { type: 'cosmetic', category: found.category, id: found.id };
    }
  } else if (roll < CHEST_ODDS.weapon + CHEST_ODDS.amulet + CHEST_ODDS.cosmetic + CHEST_ODDS.character) {
    const characters = missingChestCharacters(save);
    if (characters.length > 0) return { type: 'character', id: pick(characters, rng) };
  } else if (roll < CHEST_ODDS.weapon + CHEST_ODDS.amulet + CHEST_ODDS.cosmetic + CHEST_ODDS.character + CHEST_ODDS.special) {
    const specials = missingChestSpecials(save);
    if (specials.length > 0) return { type: 'special', id: pick(specials, rng) };
  }
  return { type: 'coins', amount: rollCoins(rng) };
}

/** Range le contenu d'un coffre dans la sauvegarde. */
export function applyReward(save: SaveData, reward: ChestReward): void {
  switch (reward.type) {
    case 'weapon':
      if (!save.weapons.includes(reward.id)) save.weapons.push(reward.id);
      break;
    case 'special':
      if (!save.specials.includes(reward.id)) save.specials.push(reward.id);
      break;
    case 'amulet':
      save.amulets[reward.id] = (save.amulets[reward.id] ?? 0) + 1;
      break;
    case 'cosmetic':
      if (!save.cosmetics[reward.category].includes(reward.id)) save.cosmetics[reward.category].push(reward.id);
      break;
    case 'character':
      if (!save.unlocked.includes(reward.id)) save.unlocked.push(reward.id);
      break;
    case 'coins':
      save.gold += reward.amount;
      break;
  }
}

/** Une ligne du tableau des probabilités affiché avant l'achat d'un coffre. */
export interface OddsRow {
  label: string;
  /** Chance par coffre, de 0 à 1. */
  chance: number;
  /** Ligne de détail (tranche de pièces), indentée sous « Pièces ». */
  sub?: boolean;
}

/** « 12 % », « 7,2 % », « 0,05 % » : au plus deux décimales, virgule française. */
export function formatChance(chance: number): string {
  return `${String(Math.round(chance * 10000) / 100).replace('.', ',')} %`;
}

/**
 * Probabilités affichées au joueur, calculées à partir des mêmes constantes que le tirage (`CHEST_ODDS`, `COIN_TIERS`) :
 * ce qui est annoncé est donc toujours ce qui se passe. Les mêmes pour un coffre seul ou pour un lot de trois.
 */
export function chestOddsTable(): OddsRow[] {
  const coins = 1 - CHEST_ODDS.weapon - CHEST_ODDS.amulet - CHEST_ODDS.cosmetic - CHEST_ODDS.character - CHEST_ODDS.special;
  const weight = COIN_TIERS.reduce((sum, t) => sum + t.weight, 0);
  return [
    // Des chances par type, sans nom : les objets exclusifs se voient au menu (armes, pouvoirs) et dans la collection (héros).
    { label: 'Arme exclusive', chance: CHEST_ODDS.weapon },
    { label: 'Pouvoir spécial exclusif', chance: CHEST_ODDS.special },
    { label: 'Héros exclusif', chance: CHEST_ODDS.character },
    { label: 'Amulette', chance: CHEST_ODDS.amulet },
    { label: 'Apparence', chance: CHEST_ODDS.cosmetic },
    { label: 'Pièces', chance: coins },
    ...COIN_TIERS.map((t) => ({ label: `${t.min} à ${t.max} pièces`, chance: (coins * t.weight) / weight, sub: true })),
  ];
}

/** Précision affichée sous le tableau : un contenu déjà obtenu ne ressort jamais. */
export const CHEST_ODDS_NOTE =
  'Un coffre contient une seule chose. Un contenu déjà obtenu (arme, pouvoir, héros, apparence) ne ressort jamais : le tirage donne alors autre chose (amulette ou pièces). Les chances sont les mêmes pour un coffre seul et pour un lot de trois.';

/** Prix d'une ouverture de `count` coffres (1 ou le lot), ou null si ce n'est pas une offre. */
export function chestPrice(count: number, prices: ChestPrices = CHEST_PRICES): number | null {
  if (count === 1) return prices.single;
  if (count === CHEST_BUNDLE.count) return prices.bundle;
  return null;
}

/**
 * Ouvre `count` coffres : débite le prix, tire puis range chaque contenu (l'un après l'autre : un contenu
 * déjà obtenu ne peut pas ressortir). Renvoie null, sans rien changer, si l'offre n'existe pas ou si l'or manque.
 * Avec `rareFirst` (mode dev seulement), chaque coffre donne le premier objet rare manquant tant qu'il en reste, puis le tirage normal.
 */
export function openChests(save: SaveData, count: number, rng: Rng, prices: ChestPrices = CHEST_PRICES, options: { rareFirst?: boolean } = {}): ChestReward[] | null {
  const price = chestPrice(count, prices);
  if (price === null || save.gold < price) return null;
  save.gold -= price;
  const rewards: ChestReward[] = [];
  for (let i = 0; i < count; i++) {
    const reward = (options.rareFirst ? nextRareReward(save) : null) ?? rollChest(save, rng);
    applyReward(save, reward);
    rewards.push(reward);
  }
  return rewards;
}

/**
 * Ouvre `count` coffres offerts (défis) : aucun prix, aucune offre, un nombre quelconque. Le contenu se tire et se range
 * l'un après l'autre, comme à la boutique (un objet déjà obtenu ne ressort pas). Renvoie les contenus ; rien si `count` n'est pas positif.
 */
export function openFreeChests(save: SaveData, count: number, rng: Rng, options: { rareFirst?: boolean } = {}): ChestReward[] {
  const rewards: ChestReward[] = [];
  for (let i = 0; i < count; i++) {
    const reward = (options.rareFirst ? nextRareReward(save) : null) ?? rollChest(save, rng);
    applyReward(save, reward);
    rewards.push(reward);
  }
  return rewards;
}

/** Jusqu'à ce nombre de coffres, le récapitulatif garde une tuile par coffre ; au-delà il regroupe. */
export const RECAP_GROUP_ABOVE = 3;

/** Une tuile du récapitulatif du butin. */
export interface RecapItem {
  /** Le contenu ; pour des pièces regroupées, le total. */
  reward: ChestReward;
  /** Nombre de coffres réunis sur cette tuile. */
  count: number;
  tier: ChestTier;
  icon: string;
  title: string;
  label: string;
}

const TIER_ORDER: ChestTier[] = ['mythic', 'legendary', 'rare', 'common'];
const TYPE_ORDER: ChestReward['type'][] = ['weapon', 'special', 'character', 'cosmetic', 'amulet', 'coins'];
/** Mot court d'une tuile regroupée ; une apparence dit sa catégorie, car des noms reviennent de l'une à l'autre. */
const SHORT_LABELS: Record<ChestReward['type'], string> = { weapon: 'Arme', special: 'Pouvoir', character: 'Héros', cosmetic: 'Apparence', amulet: 'Amulette', coins: 'Pièces' };
const SHORT_CATEGORIES: Record<CosmeticCategory, string> = { projectile: 'Projectiles', trail: 'Traînées', dust: 'Poussière' };

/**
 * Les tuiles du récapitulatif. Au-delà de `RECAP_GROUP_ABOVE` coffres, les pièces sont totalisées sur une tuile, les contenus
 * identiques (amulettes) réunis, et les plus rares passent en premier : même cent coffres tiennent sur l'écran.
 */
export function recapItems(rewards: ChestReward[]): RecapItem[] {
  if (rewards.length <= RECAP_GROUP_ABOVE) {
    return rewards.map((reward) => {
      const { tier, icon, title, label } = rewardView(reward);
      return { reward, count: 1, tier, icon, title, label };
    });
  }
  const groups = new Map<string, RecapItem>();
  for (const reward of rewards) {
    const key = reward.type === 'coins' ? 'coins' : reward.type === 'cosmetic' ? `cosmetic:${reward.category}:${reward.id}` : `${reward.type}:${reward.id}`;
    const view = rewardView(reward);
    const label = reward.type === 'cosmetic' ? SHORT_CATEGORIES[reward.category] : SHORT_LABELS[reward.type];
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { reward, count: 1, tier: view.tier, icon: view.icon, title: view.title, label });
      continue;
    }
    group.count++;
    if (reward.type === 'coins' && group.reward.type === 'coins') {
      group.reward = { type: 'coins', amount: group.reward.amount + reward.amount };
      group.title = rewardView(group.reward).title;
      // La rareté est celle du meilleur coffre : beaucoup de petits montants ne font pas un jackpot.
      if (TIER_ORDER.indexOf(view.tier) < TIER_ORDER.indexOf(group.tier)) group.tier = view.tier;
    }
  }
  const rank = (i: RecapItem): number => TIER_ORDER.indexOf(i.tier) * 10 + TYPE_ORDER.indexOf(i.reward.type);
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}

/** Texte et pictogramme d'un contenu, pour l'affichage. `label` est l'annonce en gros sur la carte plein écran. */
export function rewardView(reward: ChestReward): {
  icon: string;
  title: string;
  subtitle: string;
  label: string;
  tier: ChestTier;
  /** Pour des pièces : le montant, que l'écran fait défiler de 0 jusqu'à lui. */
  amount?: number;
} {
  switch (reward.type) {
    case 'weapon': {
      const w = weaponDef(reward.id);
      return { icon: w?.icon ?? '{gift}', title: w?.name ?? reward.id, subtitle: 'Arme exclusive aux coffres', label: 'Nouvelle arme exclusive !', tier: 'mythic' };
    }
    case 'special': {
      const s = specialDef(reward.id);
      return {
        icon: s?.icon ?? '{gift}',
        title: s?.name ?? reward.id,
        subtitle: `Pouvoir exclusif aux coffres · ${s?.desc ?? ''}`,
        label: 'Nouveau pouvoir spécial !',
        tier: 'mythic',
      };
    }
    case 'amulet': {
      const a = amuletOf(reward.id);
      return { icon: a?.icon ?? '{gift}', title: a?.name ?? reward.id, subtitle: `${a?.describe(1) ?? ''} · une seule partie`, label: 'Amulette', tier: 'rare' };
    }
    case 'cosmetic': {
      const c = cosmeticOf(reward.category, reward.id);
      return { icon: '{palette}', title: c?.name ?? reward.id, subtitle: CATEGORY_LABELS[reward.category], label: 'Nouvelle apparence', tier: 'rare' };
    }
    case 'character': {
      const c = CHARACTERS.find((h) => h.id === reward.id);
      return { icon: '{crown}', title: c?.name ?? reward.id, subtitle: `Héros exclusif aux coffres · ${c?.desc ?? ''}`, label: 'Nouveau héros !', tier: 'legendary' };
    }
    case 'coins': {
      // Moins de 1 000 : commun ; de 1 000 à 3 000 : rare ; 3 000 et plus : légendaire (jackpot).
      const tier: ChestTier = reward.amount >= COIN_LEGENDARY_FROM ? 'legendary' : reward.amount >= COIN_RARE_FROM ? 'rare' : 'common';
      const subtitle = tier === 'legendary' ? 'Un énorme trésor !' : tier === 'rare' ? 'Un beau trésor' : 'Un petit trésor';
      return { icon: '{coin}', title: `${reward.amount} pièces`, subtitle, label: tier === 'legendary' ? 'Jackpot !' : 'Pièces', tier, amount: reward.amount };
    }
  }
}
