import './style.css';
import { watchIcons } from './icons';
import { Game } from './game';

// Les jetons d'icône du texte (« {coin} ») deviennent des icônes SVG dessinées pour le jeu (voir src/icons.ts).
watchIcons();
new Game(document.getElementById('game') as HTMLCanvasElement);

// Le service worker rend le jeu installable (public/sw.js). Pas en développement : un cache gênerait le rechargement à chaud.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Navigateur ou mode (navigation privée) qui l'interdit : le jeu marche pareil, sans installation.
    });
  });
}
