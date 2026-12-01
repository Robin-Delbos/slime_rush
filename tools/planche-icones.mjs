// Planche des icônes du jeu (src/icons.ts) : une page HTML et sa capture PNG, pour les relire d'un coup d'œil.
//
// Usage : node tools/planche-icones.mjs
// Sortie : tests/e2e/output/planche-icones.html et planche-icones.png (dossier ignoré par git).
//
// Aucune dépendance : Chrome (ou Edge) déjà installé prend la capture, en mode sans fenêtre, avec un profil neuf. Le fichier
// TypeScript est lu directement par Node (sans étape de compilation : icons.ts ne contient que des types simples).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const { ICONS, MONO_ICONS } = await import(pathToFileURL(join(root, 'src', 'icons.ts')).href);

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const browser = BROWSERS.find((path) => existsSync(path));
if (!browser) throw new Error('Ni Chrome ni Edge trouvé.');

const names = Object.keys(ICONS);
const cell = (name) => {
  const mono = MONO_ICONS.includes(name);
  const svg = ICONS[name];
  return `
    <figure class="cell">
      <div class="sizes"><span class="s48">${svg}</span><span class="s34">${svg}</span><span class="s17">${svg}</span></div>
      <figcaption>${name}${mono ? ' <em>(monochrome)</em>' : ''}</figcaption>
    </figure>`;
};

// Exemples en situation : un bouton de menu, le HUD et un prix, avec les mêmes couleurs que dans le jeu.
const inline = (name) => `<span class="icon">${ICONS[name]}</span>`;
const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Planche des icônes</title>
<style>
  body { margin: 0; padding: 20px; background: #2a3a6a; color: #fff; font: 14px/1.3 'Trebuchet MS', 'Segoe UI', sans-serif; width: 1160px; }
  h1 { margin: 0 0 4px; font-size: 20px; }
  p { margin: 0 0 14px; opacity: 0.8; }
  .grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
  .cell { margin: 0; padding: 10px 6px 8px; border-radius: 12px; background: rgba(20, 30, 60, 0.7); text-align: center; }
  .sizes { display: flex; align-items: flex-end; justify-content: center; gap: 10px; height: 52px; color: #fff; }
  .sizes svg { display: block; width: 100%; height: 100%; }
  .s48 { width: 48px; height: 48px; } .s34 { width: 34px; height: 34px; } .s17 { width: 17px; height: 17px; }
  figcaption { margin-top: 8px; font-weight: 800; font-size: 13px; }
  em { font-weight: 400; opacity: 0.7; font-style: normal; }
  h2 { margin: 18px 0 8px; font-size: 15px; }
  .demo { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 12px; border-radius: 14px; background: rgba(20, 30, 60, 0.75); font-size: 15px; font-weight: 800; }
  .icon { display: inline-block; width: 1.15em; height: 1.15em; vertical-align: -0.2em; }
  .icon svg { display: block; width: 100%; height: 100%; }
  .btn { width: 36px; height: 30px; justify-content: center; padding: 0; }
  .btn .icon { width: 20px; height: 20px; vertical-align: 0; }
  .diff { display: inline-flex; flex-direction: column; align-items: center; padding: 5px 14px; border: 3px solid rgba(255,255,255,.45); border-radius: 14px; background: rgba(24,28,70,.72); font-weight: 800; }
  .diff small { color: #ffe14d; font-size: 11.5px; }
</style></head><body>
  <h1>Planche des icônes (${names.length})</h1>
  <p>Chaque icône à 48, 34 et 17 px (la taille d'une icône dans un texte du HUD ou d'un prix). Les icônes monochromes prennent la couleur du texte.</p>
  <div class="grid">${names.map(cell).join('')}</div>
  <h2>En situation</h2>
  <div class="demo">
    <span class="pill">${inline('coin')} 1280</span>
    <span class="pill">${inline('trophy')} 05:10</span>
    <span class="pill">${inline('skull')} 124</span>
    <span class="pill">${inline('stopwatch')} 03:25</span>
    <span class="pill">${inline('star')} Niveau 12</span>
    <span class="pill">${inline('devil')} 2 boss</span>
    <span class="pill">${inline('crown')} Légende 42 s</span>
    <span class="pill">${inline('heart')} 100 / 100</span>
    <span class="pill btn">${inline('pause')}</span>
    <span class="pill btn">${inline('music')}</span>
    <span class="pill btn">${inline('sound')}</span>
    <span class="pill btn">${inline('mute')}</span>
    <span class="pill btn">${inline('save')}</span>
    <span class="pill">${inline('warning')} Boss ×2 !</span>
    <span class="pill">${inline('lock')} ???</span>
  </div>
  <div class="demo" style="margin-top:10px">
    <span class="diff">${inline('seedling')} Facile<small>${inline('coin')} ×0.6</small></span>
    <span class="diff">${inline('swords')} Normal<small>${inline('coin')} ×1</small></span>
    <span class="diff">${inline('flame')} Difficile<small>${inline('coin')} ×1.5</small></span>
    <span class="diff">${inline('scythe')} Extrême<small>${inline('coin')} ×2.2</small></span>
    <span class="pill">${inline('gift')} Boutique</span>
    <span class="pill">${inline('backpack')} Collection</span>
  </div>
</body></html>`;

const out = join(root, 'tests', 'e2e', 'output');
mkdirSync(out, { recursive: true });
const htmlPath = join(out, 'planche-icones.html');
const pngPath = join(out, 'planche-icones.png');
writeFileSync(htmlPath, html);

// Un profil neuf par capture : réutiliser un profil déjà ouvert bloque Chrome.
const profile = mkdtempSync(join(tmpdir(), 'planche-'));
try {
  execFileSync(
    browser,
    ['--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--hide-scrollbars', '--window-size=1200,900', `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href],
    { stdio: 'ignore', timeout: 60000 },
  );
} finally {
  rmSync(profile, { recursive: true, force: true });
}
console.log(`Planche : ${pngPath}`);
