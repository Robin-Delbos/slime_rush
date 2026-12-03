/**
 * Jour et semaine « à Paris » (sans affichage, testable sous Node) : les défis du jour et de la semaine changent à minuit
 * heure française, quel que soit le fuseau de l'appareil. La conversion passe par `Intl` (heure d'été et d'hiver comprises),
 * sans bibliothèque. Seul l'instant de l'horloge de l'appareil compte.
 */

const ZONE = 'Europe/Paris';

let formatter: Intl.DateTimeFormat | null = null;

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Date et heure à Paris de l'instant `ms`. */
function parts(ms: number): Parts {
  formatter ??= new Intl.DateTimeFormat('en-US', {
    timeZone: ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });
  const out: Parts = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
  for (const p of formatter.formatToParts(new Date(ms))) {
    if (p.type in out) out[p.type as keyof Parts] = Number(p.value);
  }
  return out;
}

/** Écart entre l'heure de Paris et l'UTC à l'instant `ms` (en ms : 1 h l'hiver, 2 h l'été). */
function offsetAt(ms: number): number {
  const p = parts(ms);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

/** Instant (UTC, en ms) du minuit parisien qui ouvre le jour civil `year-month-day` (les jours hors calendrier se normalisent). */
function parisMidnight(year: number, month: number, day: number): number {
  const guess = Date.UTC(year, month - 1, day);
  // Deux passes : l'écart se lit à l'instant visé, qui n'est connu qu'après la première.
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t);
  return t;
}

const two = (n: number): string => String(n).padStart(2, '0');
const dateText = (y: number, m: number, d: number): string => `${y}-${two(m)}-${two(d)}`;

/** Jour à Paris, `AAAA-MM-JJ` : se compare comme du texte. */
export function dayKey(ms: number): string {
  const p = parts(ms);
  return dateText(p.year, p.month, p.day);
}

/** Jour de la semaine à Paris, 0 = lundi. */
function weekday(ms: number): number {
  const p = parts(ms);
  return (new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() + 6) % 7;
}

/** Semaine à Paris : la date de son lundi, `AAAA-MM-JJ` (se compare comme du texte). */
export function weekKey(ms: number): string {
  const p = parts(ms);
  const monday = new Date(Date.UTC(p.year, p.month - 1, p.day - weekday(ms)));
  return dateText(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate());
}

/** Millisecondes jusqu'au prochain minuit français. */
export function msToNextDay(ms: number): number {
  const p = parts(ms);
  return parisMidnight(p.year, p.month, p.day + 1) - ms;
}

/** Millisecondes jusqu'au prochain lundi, minuit français. */
export function msToNextWeek(ms: number): number {
  const p = parts(ms);
  return parisMidnight(p.year, p.month, p.day + (7 - weekday(ms))) - ms;
}

/** « 5 h 12 min », « 3 j 5 h », « 12 min 08 s » : le temps restant, les secondes seulement sous une heure. */
export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days} j ${hours} h`;
  if (hours > 0) return `${hours} h ${two(minutes)} min`;
  return `${minutes} min ${two(seconds)} s`;
}
