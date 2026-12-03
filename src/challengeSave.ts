/**
 * Forme de la sauvegarde des défis et son nettoyage (sans affichage ni dépendance au reste du jeu : `meta.ts` l'importe).
 * Les identifiants ne sont pas vérifiés ici : `src/challenges.ts` ignore ceux qu'il ne connaît plus.
 */

/** Défis du jour ou de la semaine : la période (clé), les défis tirés, leur progression, ceux déjà récupérés. */
export interface PeriodState {
  /** `AAAA-MM-JJ` du jour (ou du lundi de la semaine) à Paris ; vide : rien n'a encore été tiré. */
  key: string;
  ids: string[];
  progress: Record<string, number>;
  claimed: string[];
}

export interface ChallengeSave {
  daily: PeriodState;
  weekly: PeriodState;
  global: {
    /** Compteur de chaque série permanente (les paliers se lisent sur ce total). */
    progress: Record<string, number>;
    /** Paliers permanents (`série#palier`) et défis cachés récupérés. */
    claimed: string[];
    /** Armes jouées et pouvoirs lancés au moins une fois (séries de variété). */
    weapons: string[];
    specials: string[];
  };
}

function emptyPeriod(): PeriodState {
  return { key: '', ids: [], progress: {}, claimed: [] };
}

export function defaultChallengeSave(): ChallengeSave {
  return { daily: emptyPeriod(), weekly: emptyPeriod(), global: { progress: {}, claimed: [], weapons: [], specials: [] } };
}

const MAX_ID = 80;
const MAX_LIST = 300;
const MAX_COUNT = 1e9;
const KEY = /^\d{4}-\d{2}-\d{2}$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function strings(v: unknown, max = MAX_LIST): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    if (typeof item === 'string' && item.length > 0 && item.length <= MAX_ID && out.length < max) out.push(item);
  }
  return out;
}

function counters(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObject(v)) return out;
  for (const [id, value] of Object.entries(v)) {
    if (id.length > MAX_ID || Object.keys(out).length >= MAX_LIST) continue;
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) out[id] = Math.min(MAX_COUNT, value);
  }
  return out;
}

function period(v: unknown): PeriodState {
  if (!isObject(v) || typeof v.key !== 'string' || !KEY.test(v.key)) return emptyPeriod();
  return { key: v.key, ids: strings(v.ids, 12), progress: counters(v.progress), claimed: strings(v.claimed, 12) };
}

/** Reconstruit les défis d'une sauvegarde à partir de données quelconques : tout ce qui est invalide est ignoré. */
export function sanitizeChallengeSave(raw: unknown): ChallengeSave {
  const out = defaultChallengeSave();
  if (!isObject(raw)) return out;
  out.daily = period(raw.daily);
  out.weekly = period(raw.weekly);
  if (isObject(raw.global)) {
    out.global.progress = counters(raw.global.progress);
    out.global.claimed = strings(raw.global.claimed);
    out.global.weapons = strings(raw.global.weapons, 20);
    out.global.specials = strings(raw.global.specials, 20);
  }
  return out;
}
