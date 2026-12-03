import { describe, expect, it } from 'vitest';
import { AMULETS } from '../src/amulets';
import { ICONS, MONO_ICONS, hasIconToken, isIconName, splitIcons, type IconName } from '../src/icons';
import { SPECIALS } from '../src/specialData';
import { WEAPONS } from '../src/weaponData';
import indexHtml from '../index.html?raw';

/**
 * Règle (décision de l'utilisateur) : chaque icône du jeu est un SVG dessiné sur mesure, jamais un emoji. Plus aucun emoji dans
 * le code ni dans la page : un texte écrit une icône avec un jeton (« {coin} »), que le jeu remplace par le dessin.
 */
const sources = import.meta.glob('../src/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const EVERY_EMOJI = /\p{Extended_Pictographic}️?/gu;
/** Un jeton d'icône : accolades autour d'un nom en minuscules (pas le « ${x} » d'une chaîne gabarit). */
const TOKEN = /(?<!\$)\{([a-z]+)\}/g;

/** Lignes de code et de page, hors commentaires. */
function codeLines(): { file: string; line: string }[] {
  const texts: [string, string][] = [['index.html', indexHtml], ...Object.entries(sources).filter(([file]) => !file.endsWith('/icons.ts'))];
  const out: { file: string; line: string }[] = [];
  for (const [file, text] of texts) {
    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('<!--')) continue;
      out.push({ file, line });
    }
  }
  return out;
}

describe('Icônes : un SVG dessiné, jamais un emoji', () => {
  it('donne un SVG dessiné à chaque arme, amulette et pouvoir spécial', () => {
    for (const item of [...WEAPONS, ...AMULETS, ...SPECIALS]) {
      expect(item.icon.startsWith('<svg'), `${item.name} : l’icône doit être un SVG dessiné, pas un emoji`).toBe(true);
    }
  });

  it('dessine chaque icône dans le même cadre : viewBox 64 × 64, sans taille fixe', () => {
    for (const item of [...WEAPONS, ...AMULETS, ...SPECIALS]) {
      expect(item.icon, item.name).toContain('viewBox="0 0 64 64"');
      // La taille vient de la carte (variable --icon) : un SVG ne doit pas imposer la sienne.
      expect(/<svg[^>]*\s(width|height)=/.test(item.icon), `${item.name} : pas de width/height sur le SVG`).toBe(false);
    }
  });

  it('n’écrit plus aucun emoji dans le code ni dans la page', () => {
    const found: string[] = [];
    for (const { file, line } of codeLines()) {
      for (const match of line.matchAll(EVERY_EMOJI)) found.push(`${file} : ${match[0]} dans « ${line.trim().slice(0, 70)} »`);
    }
    expect(found, 'Dessinez un SVG sur mesure (src/icons.ts) et écrivez-le avec un jeton « {nom} ».').toEqual([]);
  });
});

describe('Éclairs : Foudre en chaîne et Célérité', () => {
  type Point = [number, number];

  /** Sommets d'un contour fermé écrit avec M, L et H (coordonnées absolues). */
  const corners = (d: string): Point[] => {
    const out: Point[] = [];
    for (const [, command, args] of d.matchAll(/([MLH])([^MLHZ]*)/g)) {
      const [a, b] = args.trim().split(/\s+/).map(Number);
      out.push(command === 'H' ? [a, out[out.length - 1][1]] : [a, b]);
    }
    return out;
  };

  const distanceToSegment = ([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number => {
    const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
  };

  const inside = ([px, py]: Point, shape: Point[]): boolean =>
    shape.reduce((odd, [ax, ay], i) => {
      const [bx, by] = shape[(i + 1) % shape.length];
      return ay > py !== by > py && px < ax + ((py - ay) / (by - ay)) * (bx - ax) ? !odd : odd;
    }, false);

  it.each([
    ['la Foudre en chaîne', SPECIALS.find((s) => s.id === 'chain')!.icon],
    ['la Célérité', ICONS.bolt],
  ])('%s garde le reflet du haut à l’intérieur de l’éclair, sans toucher le contour', (_, icon) => {
    const bolt = corners(icon.match(/<path d="([^"]+Z)" fill="#ffe94d"/)![1]);
    const shine = icon.match(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)[^"]*" fill="none" stroke="#fff[0-9a-f]+" stroke-width="([\d.]+)"/)!;
    const [x1, y1, x2, y2, width] = shine.slice(1).map(Number);
    // Demi-largeur du contour (2,5, hérité du groupe) et du reflet.
    const margin = (2.5 + width) / 2;
    for (const point of [[x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2]] as Point[]) {
      expect(inside(point, bolt), `${point} dans l’éclair`).toBe(true);
      const nearest = Math.min(...bolt.map((a, i) => distanceToSegment(point, a, bolt[(i + 1) % bolt.length])));
      expect(nearest, `${point} : distance au contour`).toBeGreaterThanOrEqual(margin);
    }
  });
});

describe('Catalogue des icônes (src/icons.ts)', () => {
  it('a les 30 icônes prévues, toutes dans le cadre commun', () => {
    const names = Object.keys(ICONS);
    expect(names).toHaveLength(30);
    for (const name of names) {
      const svg = ICONS[name as IconName];
      expect(svg.startsWith('<svg'), name).toBe(true);
      expect(svg, name).toContain('viewBox="0 0 64 64"');
      expect(svg, name).toContain('aria-hidden="true"');
      // La taille vient de l'endroit où l'icône est posée, jamais du SVG.
      expect(/<svg[^>]*\s(width|height)=/.test(svg), `${name} : pas de width/height`).toBe(false);
    }
  });

  it('dessine les boutons en monochrome (couleur du texte) et les autres icônes en couleur, avec contour sombre', () => {
    for (const name of Object.keys(ICONS) as IconName[]) {
      if (MONO_ICONS.includes(name)) expect(ICONS[name], name).toContain('currentColor');
      else {
        expect(ICONS[name], name).toContain('stroke="#2a1f14"');
        expect(ICONS[name], name).not.toContain('currentColor');
      }
    }
    expect([...MONO_ICONS].sort()).toEqual(['music', 'mute', 'pause', 'save', 'sound']);
  });
});

describe('Jetons d’icône dans les textes', () => {
  it('découpe un texte en texte et en icônes', () => {
    expect(splitIcons('{coin} 120')).toEqual([{ icon: 'coin' }, ' 120']);
    expect(splitIcons('Score : {skull} 5 et {coin} 7')).toEqual(['Score : ', { icon: 'skull' }, ' 5 et ', { icon: 'coin' }, ' 7']);
    expect(splitIcons('{swords} Normal')).toEqual([{ icon: 'swords' }, ' Normal']);
    expect(splitIcons('{heart}{heart}')).toEqual([{ icon: 'heart' }, { icon: 'heart' }]);
  });

  it('laisse le texte sans jeton tel quel', () => {
    expect(splitIcons('Niv. 12 — 00:45 (×1.5)')).toEqual(['Niv. 12 — 00:45 (×1.5)']);
    expect(splitIcons('')).toEqual([]);
    expect(hasIconToken('Niv. 12')).toBe(false);
    expect(hasIconToken('{trophy} 03:20')).toBe(true);
  });

  it('laisse en texte un jeton inconnu, bien visible, sans casser le texte autour', () => {
    expect(splitIcons('a {licorne} b {coin}')).toEqual(['a {licorne} b ', { icon: 'coin' }]);
    expect(hasIconToken('{licorne}')).toBe(false);
    expect(isIconName('coin')).toBe(true);
    expect(isIconName('licorne')).toBe(false);
    // Les noms hérités d'Object ne sont pas des icônes.
    expect(isIconName('constructor')).toBe(false);
  });

  it('a une icône pour chaque jeton écrit dans le code et dans la page, et aucune icône inutilisée', () => {
    const used = new Set<string>();
    const unknown: string[] = [];
    for (const { file, line } of codeLines()) {
      for (const match of line.matchAll(TOKEN)) {
        used.add(match[1]);
        if (!isIconName(match[1])) unknown.push(`${file} : {${match[1]}}`);
      }
    }
    expect(unknown).toEqual([]);
    const unused = (Object.keys(ICONS) as IconName[]).filter((name) => !used.has(name));
    expect(unused, 'icône du catalogue jamais utilisée').toEqual([]);
  });
});
