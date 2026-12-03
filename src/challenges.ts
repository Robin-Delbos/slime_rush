/**
 * Défis (sans affichage, testable sous Node) : quotidiens et hebdomadaires tirés d'après la date à Paris, permanents en séries
 * de trois paliers, trois défis cachés déduits des badges du niveau 100. Le catalogue (cibles, récompenses) est celui de la
 * spec 030 (annexe 12), complété par la spec 036 ; les mesures viennent de `RunStats` (`src/runstats.ts`) par `makeReport`.
 *
 * Règles : une partie compte à sa fin (ou quand on la quitte) ; une partie du mode dev ne compte pas ; le tirage d'une période
 * est mémorisé dans la sauvegarde ; la date ne recule jamais ; un défi réussi se récupère à la main, une seule fois. Une
 * récompense du jour ou de la semaine non récupérée avant le renouvellement est perdue ; permanents et cachés n'expirent pas.
 */
import { openFreeChests, type ChestReward, type Rng } from './chests';
import { DIFFICULTIES, hasLegend, type SaveData } from './meta';
import { dayKey, weekKey } from './paris';
import { makeRng } from './rng';
import type { Run } from './run';
import { BIG_BLAST_KILLS } from './runstats';
import { SPECIALS, specialDef } from './specialData';
import { WEAPONS, weaponDef } from './weaponData';

export interface RunReport {
  /** Temps réellement joué (secondes) et niveau atteint. */
  time: number;
  level: number;
  kills: number;
  bossKills: number;
  coins: number;
  hurts: number;
  /** Temps joué avant la 11e blessure (« touché 10 fois au plus »). */
  calmTime: number;
  weapon: string;
  special: string;
  difficulty: string;
  killsBy: Record<string, number>;
  bossKillsBy: Record<string, number>;
  /** Lancers du pouvoir de la partie. */
  casts: number;
  maxHits: Record<string, number>;
  /** Lancers d'Explosion qui ont tué au moins 50 ennemis (« Grand souffle »). */
  bigBlasts: number;
  frozen: number;
  healed: number;
  doubleBoss: number;
  bestWindow: number;
  /** Partie du mode dev : elle ne compte pas. */
  customStart: boolean;
  /** Le héros est mort (une partie quittée ne compte pas comme « partie jouée »). Faux tant que la partie est en cours. */
  died: boolean;
}

/** Les mesures d'une partie (en cours ou finie), dans la forme que lisent les défis. */
export function makeReport(run: Run, ctx: { weapon: string; difficulty: string }): RunReport {
  const s = run.stats;
  const time = run.survived;
  return {
    time,
    level: run.level,
    kills: run.kills,
    bossKills: run.bossKills,
    coins: Math.floor(run.gold),
    hurts: s.hurts,
    calmTime: Math.min(time, s.hurtLimitAt),
    weapon: ctx.weapon,
    special: run.special.id,
    difficulty: ctx.difficulty,
    killsBy: s.killsBy,
    bossKillsBy: s.bossKillsBy,
    casts: s.casts,
    maxHits: s.maxHits,
    bigBlasts: s.bigBlasts,
    frozen: s.frozen,
    healed: s.healed,
    doubleBoss: s.doubleBoss,
    bestWindow: s.bestWindow,
    customStart: run.customStart,
    died: run.over,
  };
}

export interface Reward {
  coins?: number;
  chests?: number;
}

export type Family = 'daily' | 'weekly' | 'permanent' | 'hidden';
export type Slot = 'weapon' | 'special' | 'open' | 'boss' | 'cumul';

/** Un défi tel que l'écran le montre. */
export interface ChallengeView {
  /** Identifiant d'instance : `modèle[:sujet]` (jour, semaine), `série#palier` (permanent), `h-...` (caché). */
  id: string;
  family: Family;
  slot?: Slot;
  /** Arme, pouvoir ou `arme:difficulté` visés, s'il y en a. */
  subject?: string;
  title: string;
  text: string;
  /** Jeton d'icône ou SVG (celui de l'arme ou du pouvoir visé quand il y en a un). */
  icon: string;
  target: number;
  progress: number;
  done: boolean;
  claimed: boolean;
  reward: Reward;
  /** Permanent dont l'arme ou le pouvoir n'est pas encore possédé : comment l'obtenir. */
  locked?: string;
  /** `min` : la progression et la cible sont en minutes. */
  unit?: 'min';
}

/* ---------- Mots ---------- */

const WITH_WEAPON: Record<string, string> = { rifle: 'la Carabine', aura: "l'Aura ardente", spear: 'le Trident', mines: 'les Mines' };
const WITH_SPECIAL: Record<string, string> = {
  blast: "l'Explosion",
  chain: 'la Foudre en chaîne',
  freeze: 'le Gel',
  regen: 'la Régénération',
  dash: 'la Ruée',
  beam: 'le Rayon dévastateur',
};
const DIFFICULTY_NAME: Record<string, string> = { easy: 'Facile', normal: 'Normal', hard: 'Difficile', extreme: 'Extrême' };

const withWeapon = (id: string): string => WITH_WEAPON[id] ?? weaponDef(id)?.name ?? id;
const withSpecial = (id: string): string => WITH_SPECIAL[id] ?? specialDef(id)?.name ?? id;

/** 12000 → « 12 000 » (espace insécable). */
export function fmt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** « {coin} 500 », « {gift} 2 coffres », « {gift} 1 coffre + {coin} 2 000 » : la récompense, avec ses jetons d'icônes. */
export function rewardLabel(reward: Reward): string {
  const parts: string[] = [];
  if (reward.chests) parts.push(`{gift} ${reward.chests} ${reward.chests > 1 ? 'coffres' : 'coffre'}`);
  if (reward.coins) parts.push(`{coin} ${fmt(reward.coins)}`);
  return parts.join(' + ');
}

/* ---------- Défis du jour et de la semaine ---------- */

type Mode = 'sum' | 'max' | 'count';

interface Subject {
  weapon?: string;
  special?: string;
  difficulty?: string;
}

interface Template {
  id: string;
  slot: Slot;
  mode: Mode;
  /** `count` : la valeur de la partie doit atteindre ce seuil pour compter une fois. */
  threshold?: number;
  target: number;
  subject: 'none' | 'weapon' | 'special' | 'weaponDifficulty';
  /** Pouvoirs admis (tous si absent). */
  specials?: string[];
  icon: string;
  unit?: 'min';
  title: string;
  text(s: Subject): string;
  measure(r: RunReport, s: Subject): number;
  reward(s: Subject): Reward;
}

const OFFENSIVE = ['blast', 'chain', 'dash', 'beam'];
const minutes = (r: RunReport): number => r.time / 60;
/** Une « partie jouée » ne compte qu'à la mort du héros : abandonner depuis la pause serait trop facile. */
const playedRun = (r: RunReport): number => (r.died ? 1 : 0);
const bigBlasts = (r: RunReport): number => r.bigBlasts;
const BIG_BLAST_TEXT = `Tuez ${BIG_BLAST_KILLS} ennemis d'une seule Explosion`;

export const DAILY_TEMPLATES: Template[] = [
  // Arme imposée
  { id: 'dw-kills', slot: 'weapon', mode: 'sum', target: 2000, subject: 'weapon', icon: '{skull}', title: 'Moisson', text: (s) => `Tuez ${fmt(2000)} ennemis avec ${withWeapon(s.weapon!)}`, measure: (r, s) => r.killsBy[s.weapon!] ?? 0, reward: () => ({ coins: 250 }) },
  { id: 'dw-time', slot: 'weapon', mode: 'sum', target: 8, unit: 'min', subject: 'weapon', icon: '{stopwatch}', title: 'Endurance', text: (s) => `Tenez 8 minutes au total avec ${withWeapon(s.weapon!)}`, measure: (r, s) => (r.weapon === s.weapon ? minutes(r) : 0), reward: () => ({ coins: 250 }) },
  { id: 'dw-level', slot: 'weapon', mode: 'max', target: 70, subject: 'weapon', icon: '{star}', title: 'Ascension', text: (s) => `Atteignez le niveau 70 avec ${withWeapon(s.weapon!)}`, measure: (r, s) => (r.weapon === s.weapon ? r.level : 0), reward: () => ({ coins: 300 }) },
  // Pouvoir imposé
  { id: 'ds-casts', slot: 'special', mode: 'sum', target: 30, subject: 'special', icon: '{bolt}', title: 'Gâchette du pouvoir', text: (s) => `Lancez ${withSpecial(s.special!)} 30 fois`, measure: (r, s) => (r.special === s.special ? r.casts : 0), reward: () => ({ coins: 250 }) },
  { id: 'ds-kills', slot: 'special', mode: 'sum', target: 500, subject: 'special', specials: OFFENSIVE, icon: '{skull}', title: 'Pouvoir meurtrier', text: (s) => `Tuez 500 ennemis avec ${withSpecial(s.special!)}`, measure: (r, s) => r.killsBy[s.special!] ?? 0, reward: () => ({ coins: 300 }) },
  { id: 'ds-hits', slot: 'special', mode: 'max', target: 30, subject: 'special', specials: OFFENSIVE, icon: '{burst}', title: "Coup d'éclat", text: (s) => `Touchez 30 ennemis d'un seul lancer avec ${withSpecial(s.special!)}`, measure: (r, s) => r.maxHits[s.special!] ?? 0, reward: () => ({ coins: 400 }) },
  { id: 'ds-frozen', slot: 'special', mode: 'sum', target: 500, subject: 'special', specials: ['freeze'], icon: '{burst}', title: 'Congélateur', text: () => 'Gelez 500 ennemis avec le Gel', measure: (r) => r.frozen, reward: () => ({ coins: 300 }) },
  { id: 'ds-heal', slot: 'special', mode: 'max', target: 1000, subject: 'special', specials: ['regen'], icon: '{heart}', title: 'Infirmier', text: () => 'Récupérez 1 000 PV en une partie avec la Régénération', measure: (r) => r.healed, reward: () => ({ coins: 200 }) },
  { id: 'ds-bigblast', slot: 'special', mode: 'sum', target: 1, subject: 'special', specials: ['blast'], icon: '{burst}', title: 'Grand souffle', text: () => BIG_BLAST_TEXT, measure: bigBlasts, reward: () => ({ coins: 400 }) },
  // Ouverts
  { id: 'do-kills', slot: 'open', mode: 'max', target: 4000, subject: 'none', icon: '{skull}', title: 'Hécatombe', text: () => `Tuez ${fmt(4000)} ennemis en une partie`, measure: (r) => r.kills, reward: () => ({ coins: 200 }) },
  { id: 'do-window', slot: 'open', mode: 'max', target: 300, subject: 'none', icon: '{burst}', title: 'Déferlante', text: () => 'Tuez 300 ennemis en 2 minutes', measure: (r) => r.bestWindow, reward: () => ({ coins: 300 }) },
  { id: 'do-boss', slot: 'open', mode: 'sum', target: 3, subject: 'none', icon: '{devil}', title: 'Chasseur de boss', text: () => 'Tuez 3 boss', measure: (r) => r.bossKills, reward: () => ({ coins: 300 }) },
  { id: 'do-coins', slot: 'open', mode: 'max', target: 3000, subject: 'none', icon: '{coin}', title: 'Pilleur', text: () => `Ramassez ${fmt(3000)} pièces en une partie`, measure: (r) => r.coins, reward: () => ({ coins: 200 }) },
  { id: 'do-level', slot: 'open', mode: 'max', target: 80, subject: 'none', icon: '{star}', title: 'Grimpeur', text: () => 'Atteignez le niveau 80', measure: (r) => r.level, reward: () => ({ coins: 250 }) },
  { id: 'do-calm', slot: 'open', mode: 'max', target: 4, unit: 'min', subject: 'none', icon: '{heart}', title: 'Intouchable', text: () => 'Tenez 4 minutes en étant touché 10 fois au plus', measure: (r) => r.calmTime / 60, reward: () => ({ coins: 400 }) },
  { id: 'do-casts', slot: 'open', mode: 'max', target: 40, subject: 'none', icon: '{bolt}', title: 'Gâchette facile', text: () => 'Lancez 40 pouvoirs en une partie', measure: (r) => r.casts, reward: () => ({ coins: 200 }) },
  { id: 'do-double', slot: 'open', mode: 'sum', target: 1, subject: 'none', icon: '{crown}', title: 'Double boss', text: () => 'Tuez 2 boss en moins de 30 s', measure: (r) => r.doubleBoss, reward: () => ({ coins: 400 }) },
];

const WEEKLY_DIFFICULTIES = ['normal', 'hard', 'extreme'];
const TIME_REWARD: Record<string, Reward> = { normal: { coins: 1000 }, hard: { chests: 1 }, extreme: { chests: 1, coins: 1000 } };

export const WEEKLY_TEMPLATES: Template[] = [
  { id: 'ww-kills', slot: 'weapon', mode: 'sum', target: 10000, subject: 'weapon', icon: '{skull}', title: 'Fauchage de la semaine', text: (s) => `Tuez ${fmt(10000)} ennemis avec ${withWeapon(s.weapon!)}`, measure: (r, s) => r.killsBy[s.weapon!] ?? 0, reward: () => ({ coins: 1000 }) },
  {
    id: 'ww-time', slot: 'weapon', mode: 'sum', target: 40, unit: 'min', subject: 'weaponDifficulty', icon: '{stopwatch}', title: 'Tenue de la semaine',
    text: (s) => `Tenez 40 minutes au total avec ${withWeapon(s.weapon!)} en ${DIFFICULTY_NAME[s.difficulty!]}`,
    measure: (r, s) => (r.weapon === s.weapon && r.difficulty === s.difficulty ? minutes(r) : 0),
    reward: (s) => TIME_REWARD[s.difficulty!],
  },
  { id: 'wb-boss', slot: 'boss', mode: 'sum', target: 15, subject: 'none', icon: '{devil}', title: 'Grande chasse', text: () => 'Tuez 15 boss', measure: (r) => r.bossKills, reward: () => ({ chests: 1 }) },
  { id: 'wb-double', slot: 'boss', mode: 'sum', target: 5, subject: 'none', icon: '{crown}', title: 'Doubles boss', text: () => 'Tuez 2 boss en moins de 30 s, 5 fois', measure: (r) => r.doubleBoss, reward: () => ({ coins: 1500 }) },
  { id: 'wb-special', slot: 'boss', mode: 'sum', target: 10, subject: 'special', specials: OFFENSIVE, icon: '{devil}', title: 'Boss à la chaîne', text: (s) => `Tuez 10 boss avec ${withSpecial(s.special!)}`, measure: (r, s) => r.bossKillsBy[s.special!] ?? 0, reward: () => ({ chests: 1 }) },
  { id: 'wc-casts', slot: 'cumul', mode: 'sum', target: 150, subject: 'special', icon: '{bolt}', title: 'Pouvoir à volonté', text: (s) => `Lancez ${withSpecial(s.special!)} 150 fois`, measure: (r, s) => (r.special === s.special ? r.casts : 0), reward: () => ({ coins: 1000 }) },
  { id: 'wc-kills', slot: 'cumul', mode: 'sum', target: 20000, subject: 'none', icon: '{skull}', title: 'Exterminateur de la semaine', text: () => `Tuez ${fmt(20000)} ennemis`, measure: (r) => r.kills, reward: () => ({ coins: 1200 }) },
  { id: 'wc-runs', slot: 'cumul', mode: 'sum', target: 10, subject: 'none', icon: '{boots}', title: 'Assidu', text: () => "Jouez 10 parties jusqu'à la défaite", measure: playedRun, reward: () => ({ coins: 1000 }) },
  { id: 'wc-bigblast', slot: 'cumul', mode: 'sum', target: 5, subject: 'special', specials: ['blast'], icon: '{burst}', title: 'Grand souffle de la semaine', text: () => `${BIG_BLAST_TEXT}, 5 fois`, measure: bigBlasts, reward: () => ({ chests: 1 }) },
  { id: 'wc-level', slot: 'cumul', mode: 'count', threshold: 80, target: 5, subject: 'none', icon: '{star}', title: 'Grimpeur de la semaine', text: () => 'Atteignez le niveau 80 dans 5 parties', measure: (r) => r.level, reward: () => ({ chests: 1 }) },
];

const TEMPLATES = new Map<string, Template>([...DAILY_TEMPLATES, ...WEEKLY_TEMPLATES].map((t) => [t.id, t]));
const DAILY_SLOTS: Slot[] = ['weapon', 'special', 'open'];
const WEEKLY_SLOTS: Slot[] = ['weapon', 'boss', 'cumul'];

/** Lit un identifiant d'instance (`modèle[:sujet...]`) ; null si le modèle ou le sujet n'existe plus. */
function resolve(id: string): { template: Template; subject: Subject } | null {
  const [tid, a, b] = id.split(':');
  const template = TEMPLATES.get(tid);
  if (!template) return null;
  const subject: Subject = {};
  if (template.subject === 'none') return a === undefined ? { template, subject } : null;
  if (template.subject === 'weapon' || template.subject === 'weaponDifficulty') {
    if (!a || !weaponDef(a)) return null;
    subject.weapon = a;
    if (template.subject === 'weaponDifficulty') {
      if (!b || !WEEKLY_DIFFICULTIES.includes(b)) return null;
      subject.difficulty = b;
    } else if (b !== undefined) return null;
    return { template, subject };
  }
  if (!a || !specialDef(a) || (template.specials && !template.specials.includes(a)) || b !== undefined) return null;
  subject.special = a;
  return { template, subject };
}

function instanceId(template: Template, subject: Subject): string {
  const parts = [template.id];
  if (subject.weapon) parts.push(subject.weapon);
  if (subject.special) parts.push(subject.special);
  if (subject.difficulty) parts.push(subject.difficulty);
  return parts.join(':');
}

const subjectText = (s: Subject): string | undefined => {
  const parts = [s.weapon, s.special, s.difficulty].filter((x): x is string => !!x);
  return parts.length > 0 ? parts.join(':') : undefined;
};

function viewOf(id: string, family: Family, progress: number, claimed: boolean): ChallengeView | null {
  const found = resolve(id);
  if (!found) return null;
  const { template, subject } = found;
  const subjectIcon = subject.weapon ? weaponDef(subject.weapon)?.icon : subject.special ? specialDef(subject.special)?.icon : undefined;
  return {
    id,
    family,
    slot: template.slot,
    subject: subjectText(subject),
    title: template.title,
    text: template.text(subject),
    icon: subjectIcon ?? template.icon,
    target: template.target,
    progress,
    done: progress >= template.target,
    claimed,
    reward: template.reward(subject),
    unit: template.unit,
  };
}

/** FNV-1a : graine d'un texte. */
function hashText(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const pickOf = <T>(list: T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/** Les instances possibles d'un modèle pour les objets possédés (aucun défi du jour ou de la semaine ne vise un objet non possédé). */
function instancesOf(template: Template, weapons: string[], specials: string[]): string[] {
  switch (template.subject) {
    case 'none':
      return [template.id];
    case 'weapon':
      return weapons.map((w) => instanceId(template, { weapon: w }));
    case 'weaponDifficulty':
      return weapons.flatMap((w) => WEEKLY_DIFFICULTIES.map((d) => instanceId(template, { weapon: w, difficulty: d })));
    default:
      return specials.filter((s) => !template.specials || template.specials.includes(s)).map((s) => instanceId(template, { special: s }));
  }
}

function draw(templates: Template[], slots: Slot[], key: string, save: SaveData): string[] {
  const rng = makeRng(hashText(key));
  const weapons = WEAPONS.map((w) => w.id).filter((id) => save.weapons.includes(id)).sort();
  const specials = SPECIALS.map((s) => s.id).filter((id) => save.specials.includes(id)).sort();
  const ids: string[] = [];
  for (const slot of slots) {
    // Un modèle au hasard parmi ceux qui ont au moins un sujet possédé, puis un sujet au hasard.
    const options = templates.filter((t) => t.slot === slot).map((t) => instancesOf(t, weapons, specials)).filter((list) => list.length > 0);
    if (options.length > 0) ids.push(pickOf(pickOf(options, rng), rng));
  }
  return ids;
}

/**
 * Met les listes du jour et de la semaine à jour d'après l'heure à Paris : tire les nouveaux défis quand la période change
 * (les récompenses non récupérées sont alors perdues), mémorise le tirage, et ne recule jamais si l'horloge est remise en arrière.
 */
export function refreshPeriods(save: SaveData, now: number): void {
  refreshOne(save, 'daily', dayKey(now), DAILY_TEMPLATES, DAILY_SLOTS);
  refreshOne(save, 'weekly', weekKey(now), WEEKLY_TEMPLATES, WEEKLY_SLOTS);
}

function refreshOne(save: SaveData, family: 'daily' | 'weekly', key: string, templates: Template[], slots: Slot[]): void {
  const state = save.challenges[family];
  const valid = state.ids.length > 0 && state.ids.every((id) => resolve(id) !== null);
  if (valid && key <= state.key) return;
  // Période nouvelle (ou liste invalide) : tout repart de zéro, récompenses non récupérées comprises.
  const period = key > state.key ? key : state.key || key;
  state.key = period;
  state.ids = draw(templates, slots, `${family}:${period}`, save);
  state.progress = {};
  state.claimed = [];
}

/* ---------- Défis permanents ---------- */

type Profile = 'P' | 'M' | 'C';

const PROFILES: Record<Profile, [Reward, Reward, Reward]> = {
  P: [{ coins: 500 }, { coins: 1500 }, { coins: 4000 }],
  M: [{ coins: 500 }, { chests: 1 }, { chests: 1, coins: 2000 }],
  C: [{ chests: 1 }, { chests: 2 }, { chests: 3 }],
};

interface Series {
  id: string;
  profile: Profile;
  tiers: [number, number, number];
  /** `distinct` : le compteur est le nombre d'armes (ou de pouvoirs) différents vus. */
  mode: Mode | 'distinct';
  distinct?: 'weapons' | 'specials';
  weapon?: string;
  special?: string;
  icon: string;
  unit?: 'min';
  title: string;
  text(tier: number, target: number): string;
  measure(r: RunReport): number;
}

const RANK: Record<string, number> = { normal: 1, hard: 2, extreme: 3 };

function buildSeries(): Series[] {
  const list: Series[] = [];
  for (const w of WEAPONS) {
    list.push({
      id: `p-master:${w.id}`, profile: 'M', tiers: [2000, 10000, 50000], mode: 'sum', weapon: w.id, icon: '{skull}',
      title: `Maître : ${w.name}`, text: (_, n) => `Tuez ${fmt(n)} ennemis avec ${withWeapon(w.id)}`, measure: (r) => r.killsBy[w.id] ?? 0,
    });
  }
  for (const w of WEAPONS) {
    list.push({
      id: `p-hold:${w.id}`, profile: 'C', tiers: [8, 40, 100], mode: 'sum', unit: 'min', weapon: w.id, icon: '{stopwatch}',
      title: `Tenue : ${w.name}`, text: (_, n) => `Tenez ${n} minutes au total avec ${withWeapon(w.id)}`, measure: (r) => (r.weapon === w.id ? minutes(r) : 0),
    });
  }
  for (const id of OFFENSIVE) {
    list.push({
      id: `p-special:${id}`, profile: 'M', tiers: [500, 2500, 15000], mode: 'sum', special: id, icon: '{skull}',
      title: `Pouvoir : ${specialDef(id)?.name ?? id}`, text: (_, n) => `Tuez ${fmt(n)} ennemis avec ${withSpecial(id)}`, measure: (r) => r.killsBy[id] ?? 0,
    });
  }
  list.push(
    { id: 'p-freeze', profile: 'M', tiers: [500, 2500, 10000], mode: 'sum', special: 'freeze', icon: '{burst}', title: 'Pouvoir : Gel', text: (_, n) => `Gelez ${fmt(n)} ennemis avec le Gel`, measure: (r) => r.frozen },
    { id: 'p-regen', profile: 'M', tiers: [1000, 5000, 25000], mode: 'sum', special: 'regen', icon: '{heart}', title: 'Pouvoir : Régénération', text: (_, n) => `Récupérez ${fmt(n)} PV avec la Régénération`, measure: (r) => r.healed },
    { id: 'p-bigblast', profile: 'M', tiers: [1, 5, 25], mode: 'sum', special: 'blast', icon: '{burst}', title: 'Grand souffle', text: (_, n) => (n === 1 ? BIG_BLAST_TEXT : `${BIG_BLAST_TEXT}, ${n} fois`), measure: bigBlasts },
    { id: 'p-boss', profile: 'C', tiers: [4, 20, 100], mode: 'sum', icon: '{devil}', title: 'Chasseur de boss', text: (_, n) => `Tuez ${fmt(n)} boss`, measure: (r) => r.bossKills },
    { id: 'p-double', profile: 'C', tiers: [2, 10, 50], mode: 'sum', icon: '{crown}', title: 'Double boss', text: (_, n) => `Tuez 2 boss en moins de 30 s, ${n} fois`, measure: (r) => r.doubleBoss },
    { id: 'p-weapons', profile: 'C', tiers: [2, 3, 4], mode: 'distinct', distinct: 'weapons', icon: '{swords}', title: 'Touche-à-tout', text: (_, n) => `Jouez avec ${n} armes différentes`, measure: () => 0 },
    { id: 'p-specials', profile: 'C', tiers: [3, 5, 6], mode: 'distinct', distinct: 'specials', icon: '{bolt}', title: 'Pouvoirs variés', text: (_, n) => `Lancez ${n} pouvoirs différents`, measure: () => 0 },
    { id: 'p-kills', profile: 'P', tiers: [5000, 50000, 200000], mode: 'sum', icon: '{skull}', title: 'Exterminateur', text: (_, n) => `Tuez ${fmt(n)} ennemis`, measure: (r) => r.kills },
    { id: 'p-coins', profile: 'P', tiers: [4000, 40000, 150000], mode: 'sum', icon: '{coin}', title: 'Collectionneur', text: (_, n) => `Ramassez ${fmt(n)} pièces`, measure: (r) => r.coins },
    {
      id: 'p-brave', profile: 'C', tiers: [1, 2, 3], mode: 'max', icon: '{flame}', title: 'Courageux',
      text: (tier) => `Tenez 10 minutes en ${['Normal', 'Difficile', 'Extrême'][tier]}`,
      measure: (r) => (r.time >= 600 ? (RANK[r.difficulty] ?? 0) : 0),
    },
    { id: 'p-calm', profile: 'M', tiers: [4, 6, 8], mode: 'max', unit: 'min', icon: '{heart}', title: 'Intouchable', text: (_, n) => `Tenez ${n} minutes en étant touché 10 fois au plus`, measure: (r) => r.calmTime / 60 },
    { id: 'p-level', profile: 'M', tiers: [70, 80, 90], mode: 'max', icon: '{star}', title: 'Grimpeur', text: (_, n) => `Atteignez le niveau ${n}`, measure: (r) => r.level },
    { id: 'p-runs', profile: 'P', tiers: [5, 25, 100], mode: 'sum', icon: '{boots}', title: 'Habitué', text: (_, n) => `Jouez ${n} parties jusqu'à la défaite`, measure: playedRun },
  );
  return list;
}

export const PERMANENT_SERIES: Series[] = buildSeries();

/* ---------- Défis cachés (niveau 100) ---------- */

export interface HiddenChallenge {
  id: string;
  title: string;
  text: string;
  reward: Reward;
  completed(save: SaveData): boolean;
}

const allDifficulties = (save: SaveData, weaponId: string): boolean => DIFFICULTIES.every((d) => hasLegend(save, weaponId, d.id));

export const HIDDEN_CHALLENGES: HiddenChallenge[] = [
  { id: 'h-first', title: 'Premier sommet', text: 'Atteignez le niveau 100', reward: { chests: 3 }, completed: (s) => Object.values(s.legend).some((list) => list.length > 0) },
  { id: 'h-weapon', title: "Maître d'une arme", text: "Atteignez le niveau 100 dans toutes les difficultés avec une même arme", reward: { chests: 8 }, completed: (s) => WEAPONS.some((w) => allDifficulties(s, w.id)) },
  { id: 'h-all', title: 'Maître de toutes les armes', text: 'Atteignez le niveau 100 dans toutes les difficultés avec toutes les armes', reward: { chests: 20 }, completed: (s) => WEAPONS.every((w) => allDifficulties(s, w.id)) },
];

/** Identifiants des défis cachés atteints (dans l'ordre du catalogue). */
export function completedHidden(save: SaveData): string[] {
  return HIDDEN_CHALLENGES.filter((h) => h.completed(save)).map((h) => h.id);
}

/** Défis cachés pas encore accomplis : l'écran en montre autant de tuiles secrètes, sans aucun détail. */
export function secretsLeft(save: SaveData): number {
  return HIDDEN_CHALLENGES.length - completedHidden(save).length;
}

export function hiddenViews(save: SaveData): ChallengeView[] {
  return HIDDEN_CHALLENGES.filter((h) => h.completed(save)).map((h) => ({
    id: h.id,
    family: 'hidden',
    title: h.title,
    text: h.text,
    icon: '{crown}',
    target: 1,
    progress: 1,
    done: true,
    claimed: save.challenges.global.claimed.includes(h.id),
    reward: h.reward,
  }));
}

/* ---------- Vues ---------- */

function currentTier(save: SaveData, series: Series): number {
  const claimed = save.challenges.global.claimed;
  let tier = 0;
  while (tier < 3 && claimed.includes(`${series.id}#${tier}`)) tier++;
  return tier;
}

function seriesProgress(save: SaveData, series: Series): number {
  const g = save.challenges.global;
  if (series.distinct === 'weapons') return g.weapons.length;
  if (series.distinct === 'specials') return g.specials.length;
  return g.progress[series.id] ?? 0;
}

function lockOf(save: SaveData, series: Series): string | undefined {
  if (series.weapon && !save.weapons.includes(series.weapon)) {
    return weaponDef(series.weapon)?.chest ? 'À gagner dans les coffres' : 'Arme à acheter au menu';
  }
  if (series.special && !save.specials.includes(series.special)) {
    return specialDef(series.special)?.chest ? 'À gagner dans les coffres' : 'Pouvoir à acheter au menu';
  }
  return undefined;
}

function seriesView(save: SaveData, series: Series, tier: number): ChallengeView {
  const target = series.tiers[tier];
  const progress = seriesProgress(save, series);
  const subjectIcon = series.weapon ? weaponDef(series.weapon)?.icon : series.special ? specialDef(series.special)?.icon : undefined;
  return {
    id: `${series.id}#${tier}`,
    family: 'permanent',
    subject: series.weapon ?? series.special,
    // Le palier de la série : I, II ou III.
    title: `${series.title} ${'I'.repeat(tier + 1)}`,
    text: series.text(tier, target),
    icon: subjectIcon ?? series.icon,
    target,
    progress,
    done: progress >= target,
    claimed: save.challenges.global.claimed.includes(`${series.id}#${tier}`),
    reward: PROFILES[series.profile][tier],
    locked: lockOf(save, series),
    unit: series.unit,
  };
}

/** Un défi par série : le palier en cours, ou le dernier (récupéré) quand la série est terminée. */
export function permanentViews(save: SaveData): ChallengeView[] {
  return PERMANENT_SERIES.map((series) => {
    const tier = currentTier(save, series);
    return seriesView(save, series, Math.min(tier, 2));
  });
}

function periodViews(save: SaveData, family: 'daily' | 'weekly', live?: RunReport): ChallengeView[] {
  const state = save.challenges[family];
  const views: ChallengeView[] = [];
  for (const id of state.ids) {
    const claimed = state.claimed.includes(id);
    let progress = state.progress[id] ?? 0;
    // Partie en cours (vue de la pause) : sa progression s'ajoute, sans rien enregistrer.
    const found = live && !live.customStart && !claimed ? resolve(id) : null;
    if (found && live) progress = project(found.template.mode, progress, found.template.measure(live, found.subject), found.template.threshold);
    const view = viewOf(id, family, progress, claimed);
    if (view) views.push(view);
  }
  return views;
}

/** Défis du jour ; avec `live`, la progression de la partie en cours est comptée (rien n'est enregistré). */
export const dailyViews = (save: SaveData, live?: RunReport): ChallengeView[] => periodViews(save, 'daily', live);
export const weeklyViews = (save: SaveData, live?: RunReport): ChallengeView[] => periodViews(save, 'weekly', live);

/**
 * La liste de l'onglet Permanents, dans l'ordre (spec 037) : les récompenses à récupérer (défis secrets accomplis compris),
 * les défis en cours, les défis secrets en cours (`null` : une tuile sans détail), les séries terminées et récupérées, puis les
 * défis secrets récupérés.
 */
export function permanentList(save: SaveData): (ChallengeView | null)[] {
  const secrets = hiddenViews(save);
  const series = permanentViews(save);
  return [
    ...[...secrets, ...series].filter((v) => v.done && !v.claimed),
    ...series.filter((v) => !v.done),
    ...Array<null>(secretsLeft(save)).fill(null),
    ...series.filter((v) => v.claimed),
    ...secrets.filter((v) => v.claimed),
  ];
}

/* ---------- Progression ---------- */

function project(mode: Mode, stored: number, value: number, threshold = 0): number {
  if (mode === 'sum') return stored + value;
  if (mode === 'max') return Math.max(stored, value);
  return stored + (value >= threshold ? 1 : 0);
}

/** Compteur d'une série après une partie (lecture seule). */
function seriesAfter(save: SaveData, series: Series, report: RunReport): number {
  const g = save.challenges.global;
  if (series.distinct === 'weapons') return new Set([...g.weapons, report.weapon]).size;
  if (series.distinct === 'specials') return new Set(report.casts > 0 ? [...g.specials, report.special] : g.specials).size;
  return project(series.mode as Mode, g.progress[series.id] ?? 0, series.measure(report));
}

/** Défis actifs (du jour, de la semaine, palier permanent en cours) qui ne sont ni réussis ni récupérés, avec leur valeur projetée. */
function activeAfter(save: SaveData, report: RunReport): { view: ChallengeView; after: number }[] {
  const out: { view: ChallengeView; after: number }[] = [];
  for (const family of ['daily', 'weekly'] as const) {
    const state = save.challenges[family];
    for (const id of state.ids) {
      const found = resolve(id);
      if (!found) continue;
      const stored = state.progress[id] ?? 0;
      const view = viewOf(id, family, stored, state.claimed.includes(id));
      if (!view || view.done || view.claimed) continue;
      const { template, subject } = found;
      out.push({ view, after: project(template.mode, stored, template.measure(report, subject), template.threshold) });
    }
  }
  for (const series of PERMANENT_SERIES) {
    const tier = currentTier(save, series);
    if (tier > 2) continue;
    const view = seriesView(save, series, tier);
    if (view.done) continue;
    out.push({ view, after: seriesAfter(save, series, report) });
  }
  return out;
}

/** Ajoute une partie terminée (ou quittée) à la progression et renvoie les défis qu'elle fait réussir. Le mode dev ne compte pas. */
export function applyReport(save: SaveData, report: RunReport): ChallengeView[] {
  if (report.customStart) return [];
  const finished = activeAfter(save, report).filter((a) => a.after >= a.view.target).map((a) => a.view.id);
  for (const family of ['daily', 'weekly'] as const) {
    const state = save.challenges[family];
    for (const id of state.ids) {
      const found = resolve(id);
      if (!found || state.claimed.includes(id)) continue;
      const { template, subject } = found;
      state.progress[id] = Math.min(1e9, project(template.mode, state.progress[id] ?? 0, template.measure(report, subject), template.threshold));
    }
  }
  const g = save.challenges.global;
  if (!g.weapons.includes(report.weapon)) g.weapons.push(report.weapon);
  if (report.casts > 0 && !g.specials.includes(report.special)) g.specials.push(report.special);
  for (const series of PERMANENT_SERIES) {
    if (series.distinct) continue;
    g.progress[series.id] = Math.min(1e9, project(series.mode as Mode, g.progress[series.id] ?? 0, series.measure(report)));
  }
  const all = [...dailyViews(save), ...weeklyViews(save), ...permanentViews(save)];
  return finished.map((id) => all.find((v) => v.id === id)).filter((v): v is ChallengeView => !!v);
}

/** Défis que la partie en cours (non terminée) a déjà fait réussir, hors ceux de `known` ; ne modifie rien. */
export function liveCompleted(save: SaveData, report: RunReport, known: ReadonlySet<string>): ChallengeView[] {
  if (report.customStart) return [];
  return activeAfter(save, report)
    .filter((a) => a.after >= a.view.target && !known.has(a.view.id))
    .map((a) => ({ ...a.view, progress: a.after, done: true }));
}

/* ---------- Récompenses ---------- */

export interface ClaimResult {
  /** Pièces versées directement (hors contenu des coffres). */
  coins: number;
  /** Contenu des coffres ouverts, dans l'ordre. */
  rewards: ChestReward[];
}

/** Un onglet de l'écran des défis : les défis cachés sont rangés avec les permanents. */
export type ClaimTab = 'daily' | 'weekly' | 'permanent';

/**
 * Les défis réussis non récupérés d'un onglet (de tous si `tab` est absent), dans l'ordre : jour, semaine, permanents, cachés.
 */
function claimables(save: SaveData, tab?: ClaimTab): ChallengeView[] {
  const lists: Record<ClaimTab, () => ChallengeView[]> = {
    daily: () => dailyViews(save),
    weekly: () => weeklyViews(save),
    permanent: () => [...permanentViews(save), ...hiddenViews(save)],
  };
  const tabs: ClaimTab[] = tab ? [tab] : ['daily', 'weekly', 'permanent'];
  return tabs.flatMap((t) => lists[t]()).filter((v) => v.done && !v.claimed);
}

/** Nombre de récompenses qui attendent, dans un onglet ou au total. */
export function claimableCount(save: SaveData, tab?: ClaimTab): number {
  return claimables(save, tab).length;
}

/** Le nombre écrit dans une pastille : rien à zéro, « 99+ » au-delà de 99. */
export function badgeText(count: number): string {
  if (count <= 0) return '';
  return count > 99 ? '99+' : String(count);
}

/** Marque le défi `id` récupéré et dit s'il y en avait un à récupérer. */
function markClaimed(save: SaveData, id: string): ChallengeView | null {
  const c = save.challenges;
  for (const family of ['daily', 'weekly'] as const) {
    const state = c[family];
    if (!state.ids.includes(id) || state.claimed.includes(id)) continue;
    const view = viewOf(id, family, state.progress[id] ?? 0, false);
    if (!view || !view.done) return null;
    state.claimed.push(id);
    return view;
  }
  const hidden = hiddenViews(save).find((v) => v.id === id);
  if (hidden) {
    if (hidden.claimed) return null;
    c.global.claimed.push(id);
    return hidden;
  }
  const permanent = permanentViews(save).find((v) => v.id === id);
  if (permanent && permanent.done && !permanent.claimed) {
    c.global.claimed.push(id);
    return permanent;
  }
  return null;
}

/** Récupère un défi réussi : verse les pièces et ouvre directement ses coffres (sans payer). Null s'il n'est pas récupérable. */
export function claimChallenge(save: SaveData, id: string, rng: Rng): ClaimResult | null {
  const view = markClaimed(save, id);
  if (!view) return null;
  const coins = view.reward.coins ?? 0;
  save.gold += coins;
  return { coins, rewards: openFreeChests(save, view.reward.chests ?? 0, rng) };
}

/** Récupère tout ce qui est réussi dans un onglet (ou partout), y compris les paliers qui s'ouvrent en chemin. */
export function claimAllChallenges(save: SaveData, rng: Rng, tab?: ClaimTab): ClaimResult {
  const total: ClaimResult = { coins: 0, rewards: [] };
  for (let guard = 0; guard < 500; guard++) {
    const next = claimables(save, tab)[0];
    if (!next) break;
    const got = claimChallenge(save, next.id, rng);
    if (!got) break;
    total.coins += got.coins;
    total.rewards.push(...got.rewards);
  }
  return total;
}
