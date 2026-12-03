import { describe, expect, it } from 'vitest';
import { dayKey, msToNextDay, msToNextWeek, weekKey } from '../src/paris';

const H = 3600_000;
const utc = (y: number, m: number, d: number, h = 0, mi = 0, s = 0): number => Date.UTC(y, m - 1, d, h, mi, s);

describe('heure de Paris (jour et semaine des défis)', () => {
  it('le jour change à minuit français, pas à minuit UTC', () => {
    // Hiver (UTC+1) : 22 h 59 UTC = 23 h 59 à Paris, 23 h 00 UTC = minuit passé.
    expect(dayKey(utc(2026, 12, 1, 22, 59))).toBe('2026-12-01');
    expect(dayKey(utc(2026, 12, 1, 23, 0))).toBe('2026-12-02');
    // Été (UTC+2) : le changement a lieu à 22 h UTC.
    expect(dayKey(utc(2026, 7, 14, 21, 59))).toBe('2026-07-14');
    expect(dayKey(utc(2026, 7, 14, 22, 0))).toBe('2026-07-15');
  });

  it('la semaine commence le lundi à minuit français', () => {
    // Le lundi 30 novembre 2026 : dimanche 29 à 23 h 59 (Paris) est encore la semaine du 23.
    expect(weekKey(utc(2026, 11, 29, 22, 59))).toBe('2026-11-23');
    expect(weekKey(utc(2026, 11, 29, 23, 0))).toBe('2026-11-30');
    expect(weekKey(utc(2026, 12, 2, 12))).toBe('2026-11-30');
    expect(weekKey(utc(2026, 12, 6, 20))).toBe('2026-11-30');
  });

  it('les clés se comparent comme du texte (ne reculent pas)', () => {
    expect(dayKey(utc(2027, 1, 1, 12)) > dayKey(utc(2026, 12, 31, 12))).toBe(true);
    expect(weekKey(utc(2027, 1, 5, 12)) > weekKey(utc(2026, 12, 29, 12))).toBe(true);
  });

  it('le temps restant jusqu\'à minuit est exact', () => {
    expect(msToNextDay(utc(2026, 12, 1, 22, 0))).toBe(H); // 23 h à Paris
    expect(msToNextDay(utc(2026, 12, 1, 11, 0, 0))).toBe(12 * H); // midi à Paris
    expect(msToNextDay(utc(2026, 12, 1, 23, 0))).toBe(24 * H); // pile minuit
  });

  it('le passage à l\'heure d\'été fait une journée de 23 h, celui à l\'heure d\'hiver une journée de 25 h', () => {
    // 29 mars 2026 : à 2 h il est 3 h. Minuit français = 23 h UTC la veille.
    expect(msToNextDay(utc(2026, 3, 28, 23, 0))).toBe(23 * H);
    // 25 octobre 2026 : à 3 h il est 2 h. Minuit français = 22 h UTC la veille.
    expect(msToNextDay(utc(2026, 10, 24, 22, 0))).toBe(25 * H);
  });

  it('le temps restant jusqu\'à lundi minuit est exact', () => {
    // Mercredi 2 décembre midi UTC = 13 h à Paris : il reste 4 j 11 h jusqu'à lundi 7 décembre 00 h.
    expect(msToNextWeek(utc(2026, 12, 2, 12))).toBe((4 * 24 + 11) * H);
    // Lundi à 0 h pile : une semaine entière.
    expect(msToNextWeek(utc(2026, 11, 29, 23, 0))).toBe(7 * 24 * H);
    // Dimanche à 23 h 30 à Paris : 30 min.
    expect(msToNextWeek(utc(2026, 12, 6, 22, 30))).toBe(H / 2);
  });

  it('ne dépend pas du fuseau de l\'appareil (seul l\'instant compte)', () => {
    const t = utc(2026, 12, 1, 23, 30);
    expect(dayKey(t)).toBe('2026-12-02');
    expect(dayKey(t + 24 * H)).toBe('2026-12-03');
  });
});
