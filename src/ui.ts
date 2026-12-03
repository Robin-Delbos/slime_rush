import { CHARACTERS, DIFFICULTIES, SHOP_ITEMS, exportSave, hasLegend, importSave, shopCost, type SaveData } from './meta';
import { AMULETS, AMULET_MAX_LEVEL, amuletOf, type Amulet } from './amulets';
import { countUp } from './anim';
import { icon as drawIcon, splitIcons } from './icons';
import { ChallengesUi } from './challengesui';
import type { ChallengeView, ClaimResult, ClaimTab, RunReport } from './challenges';
import { CHEST_BUNDLE, CHEST_ODDS_NOTE, RECAP_GROUP_ABOVE, chestOddsTable, formatChance, recapItems, rewardView, type ChestPrices, type ChestReward, type ChestTier } from './chests';
import { REVEAL_TIMING, RevealFlow } from './reveal';
import { CATEGORIES, CATEGORY_HELP, CATEGORY_LABELS, CATEGORY_WEAPONS, COSMETICS, type CosmeticCategory } from './cosmetics';
import { WEAPON_PREFIX } from './upgrades';
import { CHANGELOG, CHANGE_LABELS, formatReleaseDate } from './changelog';
import { CREDITS, THREE_LICENSE } from './credits';
import { VERSION_LABEL } from './version';
import { SPECIALS, specialDef } from './specialData';
import { WEAPONS, weaponDef } from './weaponData';
import { CHEST_HINT, specialLoadout, weaponLoadout } from './loadout';
import type { Upgrade } from './upgrades';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Élément #${id} introuvable`);
  return node as T;
}

/** Coffre au trésor : un corps et un couvercle séparés, pour que le couvercle puisse s'ouvrir. */
const CHEST_ART =
  '<svg class="chest-lid" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" aria-hidden="true"><g stroke="#3b2412" stroke-width="3" stroke-linejoin="round">' +
  '<path d="M10 48Q10 8 50 8Q90 8 90 48Z" fill="#b5733c"/>' +
  '<path d="M10 40Q50 28 90 40V48H10Z" fill="#ffc93c" stroke="#8a5a0a" stroke-width="2.5"/>' +
  '<path d="M30 12V46M70 12V46" fill="none" stroke="#7a4a24" stroke-width="2.5"/>' +
  '<ellipse cx="38" cy="20" rx="9" ry="4" fill="#fff" opacity="0.35" stroke="none"/></g></svg>' +
  '<span class="chest-glow"></span>' +
  '<svg class="chest-body" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" aria-hidden="true"><g stroke="#3b2412" stroke-width="3" stroke-linejoin="round">' +
  '<rect x="10" y="2" width="80" height="44" rx="7" fill="#9a6232"/>' +
  '<path d="M10 20H90M10 34H90" fill="none" stroke="#7a4a24" stroke-width="2"/>' +
  '<rect x="10" y="9" width="80" height="9" fill="#ffc93c" stroke="#8a5a0a" stroke-width="2.5"/>' +
  '<rect x="42" y="6" width="16" height="22" rx="4" fill="#ffd84d" stroke="#8a5a0a" stroke-width="2.5"/>' +
  '<circle cx="50" cy="15" r="3" fill="#3b2412" stroke="none"/><rect x="48.5" y="15" width="3" height="8" fill="#3b2412" stroke="none"/></g></svg>';

/**
 * Crée l'élément d'une icône : un dessin SVG complet (la valeur commence par « <svg »), ou un jeton du catalogue (« {heart} »,
 * voir src/icons.ts). Les icônes viennent du code du jeu (jamais de l'utilisateur), l'insertion de SVG est donc sûre.
 */
/** Confettis et étincelles de l'ouverture d'un coffre : plus la rareté est haute, plus il y en a. */
const CONFETTI_COLORS: Record<ChestTier, string[]> = {
  common: ['#c9d7f5', '#ffffff', '#8fb0ff'],
  rare: ['#d8b8ff', '#ffffff', '#a97bff', '#6fe9ff'],
  legendary: ['#ffd84d', '#ffffff', '#ff9a3d', '#fff27a', '#ff7ad9'],
  mythic: ['#ff4d8d', '#ffd84d', '#6fe9ff', '#8cff6f', '#a97bff', '#ffffff'],
};
const CONFETTI_COUNT: Record<ChestTier, number> = { common: 22, rare: 45, legendary: 80, mythic: 130 };
const SPARK_COLORS: Record<ChestTier, string[]> = {
  common: ['#c9d7f5', '#ffffff'],
  rare: ['#d8b8ff', '#ffffff'],
  legendary: ['#ffd84d', '#ffffff', '#ff9a3d'],
  mythic: ['#ff4d8d', '#ffd84d', '#6fe9ff', '#ffffff'],
};
const SPARK_COUNT: Record<ChestTier, number> = { common: 18, rare: 30, legendary: 46, mythic: 80 };

function iconElement(className: string, icon: string): HTMLSpanElement {
  const node = make('span', className);
  if (icon.startsWith('<svg')) node.innerHTML = icon;
  else for (const part of splitIcons(icon)) node.append(typeof part === 'string' ? part : drawIcon(part.icon));
  return node;
}

/** Lien externe : s'ouvre dans un nouvel onglet sans donner accès à la page du jeu. */
function link(text: string, href: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.textContent = text;
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

/** Crée un élément avec une classe et un texte. */
function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export interface UiHandlers {
  onPlay(): void;
  onMenu(): void;
  /** Ouverture / fermeture d'un écran (pour le son de clic). */
  onNavigate(): void;
  /** Choisit un héros possédé, ou achète un héros (appelé seulement par le bouton « Acheter »). */
  onSelectCharacter(id: string): void;
  /** Montre un héros à acheter dans l'aperçu, sans l'acheter (null : retour au héros choisi). */
  onTryHero(id: string | null): void;
  onSelectWeapon(id: string): void;
  onSelectDifficulty(id: string): void;
  /** Ouvre `count` coffres. Renvoie leur contenu, ou null s'il manque des pièces. */
  onOpenChests(count: number): ChestReward[] | null;
  /** Choisit un pouvoir spécial, en l'achetant d'abord s'il est verrouillé. */
  onSelectSpecial(id: string): void;
  /** Équipe une amulette pour la prochaine partie (id vide : aucune). */
  onEquipAmulet(id: string, level: number): void;
  onSelectCosmetic(category: CosmeticCategory, id: string): void;
  /** Prix actuels des coffres (ceux du jeu, ou ceux du mode dev). */
  chestPrices(): ChestPrices;
  /** Un son de l'ouverture des coffres (impact, grondement, éclat, rareté du contenu, suite, récapitulatif). */
  onChestSound(sound: 'rumble' | 'thud' | 'boom' | ChestTier | 'next' | 'recap'): void;
  /** Le plein écran d'ouverture des coffres s'ouvre (true) ou se ferme (false) : la musique dédiée en dépend. */
  onChestMusic(on: boolean): void;
  onBuy(id: string): void;
  onToggleSound(): void;
  /** Cadre le héros en entier dans cette zone de l'écran (null : fin de l'aperçu). */
  onPreview(view: { top: number; bottom: number; centerX: number } | null): void;
  /** Zone libre du menu principal où cadrer le héros (null : cadrage par défaut). Contrairement à l'aperçu, il ne tourne pas. */
  onFrameHero(view: { top: number; bottom: number; centerX: number } | null): void;
  /** Coupe ou remet la musique seule (les bruitages restent). */
  onToggleMusic(): void;
  /** Remplacement de la progression par une sauvegarde importée, déjà validée. */
  onImportSave(data: SaveData): void;
  onPause(): void;
  onResume(): void;
  /** Abandon de la partie en cours depuis le menu de pause. */
  onQuit(): void;
  /** Récupère un défi réussi (null : tout dans l'onglet). Renvoie ce qui a été versé et les coffres ouverts, ou null s'il n'y avait rien. */
  onClaimChallenges(id: string | null, tab: ClaimTab): ClaimResult | null;
  /** Heure de l'appareil (ms), remplaçable pour les tests. */
  now(): number;
  /** Mesures de la partie en cours (null hors partie), pour la vue des défis de la pause. */
  liveReport(): RunReport | null;
}

export interface GameOverInfo {
  time: number;
  kills: number;
  level: number;
  reward: number;
  /** Multiplicateur d'or de la difficulté jouée. */
  multiplier: number;
  isRecord: boolean;
  /** Boss tués pendant la partie (déjà compris dans `kills`). */
  bossKills: number;
  /** Difficulté de la partie jouée (et non celle choisie ensuite au menu). */
  difficulty: { icon: string; name: string };
  /** Amulette consommée au lancement de la partie, s'il y en avait une. */
  amulet: { id: string; level: number } | null;
  /** Arme et pouvoir spécial de la partie jouée (identifiants, retenus au lancement). */
  weapon: string;
  special: string;
  /** Titres des défis que cette partie a fait réussir. */
  challenges?: string[];
}

/** Toute l'interface HTML posée par-dessus le canvas 3D : HUD, menu, boutique, écrans de partie. */
/** Au-delà de ce nombre de tuiles, le récapitulatif du butin passe en tuiles très serrées. */
const RECAP_DENSE_ABOVE = 14;

export class Ui {
  private hud = el('hud');
  private xpFill = el('xp-fill');
  private level = el('level');
  private hpFill = el('hp-fill');
  private hpGhost = el('hp-ghost');
  private hpBar = el('hp-bar');
  private hpLabel = el('hp-label');
  private timer = el('timer');
  private kills = el('kills');
  private gold = el('gold');
  private special = el('special');
  private specialHint = el('special-hint');
  private flash = el('hit-flash');
  private lowHp = el('low-hp');
  private start = el('overlay-start');
  private shop = el('overlay-shop');
  private levelUp = el('overlay-levelup');
  private cards = el('cards');
  private bossBars = el('boss-bars');
  private banner = el('banner');
  private bannerTimer = 0;
  private legendPill = el('legend');
  private legendShown = 0;
  private pause = el('overlay-pause');
  private challengesUi!: ChallengesUi;
  /** Les coffres du plein écran viennent d'un défi : offerts, on ne propose pas d'en racheter. */
  private revealFree = false;
  /** Facteur des minuteries du plein écran et de la notification (1, sauf accélération demandée par les tests en `?debug`). */
  private timeScale = 1;
  private gameOver = el('overlay-gameover');
  private playButton = el<HTMLButtonElement>('btn-start');
  private saveScreen = el('overlay-save');
  private credits = el('overlay-credits');
  private changelog = el('overlay-changelog');
  private collection = el('overlay-collection');
  private reveal = el('overlay-reveal');
  private revealStage = el('reveal-stage');
  private revealFlow: RevealFlow | null = null;
  private revealRewards: ChestReward[] = [];
  /** Délais de l'animation d'ouverture en cours (annulés si on quitte l'écran). */
  private chestTimers: number[] = [];
  private saveCode = el<HTMLTextAreaElement>('save-code');
  private saveStatus = el('save-status');
  private importButton = el<HTMLButtonElement>('btn-import');
  /** Sauvegarde lue dans le champ, en attente de confirmation avant d'écraser la progression. */
  private pendingImport: SaveData | null = null;
  /** Dernières valeurs écrites dans le HUD (voir `changed`). */
  private written = new Map<HTMLElement, Map<string, string | boolean>>();
  /** Animation de l'or du bilan de fin de partie en cours. */
  private rewardFrame = 0;
  /** Dernier texte écrit dans chaque élément du HUD (voir setText). */
  private shownText = new Map<HTMLElement, string>();
  /** Héros à acheter que l'on regarde dans l'aperçu (pas encore acheté), ou null. */
  private tryHero: string | null = null;
  /** Arme et pouvoir payants regardés au menu sans être achetés (jamais sauvegardés : seul l'achat change le choix). */
  private tryWeapon: string | null = null;
  private trySpecial: string | null = null;

  constructor(
    private save: SaveData,
    private handlers: UiHandlers,
  ) {
    this.playButton.addEventListener('click', () => handlers.onPlay());
    el('btn-restart').addEventListener('click', () => handlers.onPlay());
    el('btn-menu').addEventListener('click', () => handlers.onMenu());
    el('btn-sound').addEventListener('click', () => handlers.onToggleSound());
    el('btn-music').addEventListener('click', () => handlers.onToggleMusic());
    el('btn-sound-pause').addEventListener('click', () => handlers.onToggleSound());
    el('btn-music-menu').addEventListener('click', () => handlers.onToggleMusic());
    el('chest-preview').innerHTML = CHEST_ART;
    el('btn-pause').addEventListener('click', () => handlers.onPause());
    el('btn-resume').addEventListener('click', () => handlers.onResume());
    // Quitter demande confirmation : un toucher accidentel ne doit pas mettre fin à la partie.
    el('btn-quit').addEventListener('click', () => this.openQuitConfirm());
    el('btn-quit-cancel').addEventListener('click', () => this.closeQuitConfirm());
    el('btn-quit-confirm').addEventListener('click', () => handlers.onQuit());
    el('btn-shop-back').addEventListener('click', () => {
      handlers.onNavigate();
      this.shop.classList.add('hidden');
      this.updateCover();
    });
    this.bindSaveScreen();
    this.bindCredits();
    this.bindChangelog();
    this.fillChestOdds();
    this.bindChestScreens();
    el('version').textContent = VERSION_LABEL;
    el('gameover-version').textContent = VERSION_LABEL;
    this.challengesUi = new ChallengesUi({
      save,
      now: () => handlers.now(),
      onNavigate: () => handlers.onNavigate(),
      onClaim: (id, tab) => handlers.onClaimChallenges(id, tab),
      showChests: (rewards) => this.startReveal(rewards, true),
      liveReport: () => handlers.liveReport(),
      onVisibility: () => this.updateCover(),
    });
    // La zone d'aperçu change avec la taille de l'écran (rotation du téléphone) : on recadre le héros.
    window.addEventListener('resize', () => requestAnimationFrame(() => this.syncPreview()));
    // Si l'écran des héros défile (écran très court), la fenêtre d'aperçu bouge : le héros la suit.
    this.collection.addEventListener('scroll', () => this.syncPreview());
    this.refresh();
  }

  /** Écran « Crédits et licences » : les mentions que les licences des ressources tierces exigent de montrer dans le jeu. */
  private bindCredits(): void {
    const { handlers } = this;
    el('credits-intro').textContent = `Slime Rush ${VERSION_LABEL}. Le jeu utilise les ressources libres suivantes, avec leur licence.`;
    const list = el('credits-list');
    for (const credit of CREDITS) {
      const box = make('div', 'save-box credit');
      box.append(make('span', 'credit-what', credit.what), make('strong', 'credit-name', credit.name), make('span', 'credit-author', credit.author));
      const license = make('span', 'credit-license', 'Licence : ');
      license.append(credit.licenseUrl ? link(credit.license, credit.licenseUrl) : document.createTextNode(credit.license));
      box.append(license);
      if (credit.sourceUrl) box.append(link(credit.sourceLabel ?? credit.sourceUrl, credit.sourceUrl));
      list.append(box);
    }
    el('credits-three').textContent = THREE_LICENSE;

    el('btn-credits').addEventListener('click', () => {
      handlers.onNavigate();
      this.credits.classList.remove('hidden');
      this.updateCover();
    });
    el('btn-credits-back').addEventListener('click', () => {
      handlers.onNavigate();
      this.credits.classList.add('hidden');
      this.updateCover();
    });

    // Politique de confidentialité : affichée dans le jeu, par-dessus les crédits (qui restent ouverts dessous). Un lien vers
    // sa page, dans l'application installée, la ferait s'ouvrir hors du jeu ; la fermer fermerait alors l'application.
    const privacy = el('overlay-privacy');
    const frame = el<HTMLIFrameElement>('privacy-frame');
    el('btn-privacy').addEventListener('click', () => {
      handlers.onNavigate();
      // Chargée à la première ouverture seulement.
      if (!frame.getAttribute('src')) frame.src = frame.dataset.src ?? './confidentialite.html';
      privacy.classList.remove('hidden');
    });
    el('btn-privacy-back').addEventListener('click', () => {
      handlers.onNavigate();
      privacy.classList.add('hidden');
    });
  }

  /** Écran « Nouveautés » : un menu déroulant par version, la plus récente ouverte ; on y arrive en touchant la version au menu. */
  private bindChangelog(): void {
    const { handlers } = this;
    const list = el('changelog-list');
    CHANGELOG.forEach((release, index) => {
      const box = make('details', 'odds changelog-release');
      box.open = index === 0;
      const title = make('summary', '', `v${release.version}`);
      title.append(make('span', 'changelog-date', formatReleaseDate(release.date)));
      const items = make('ul', 'changelog-items');
      for (const change of release.changes) {
        const item = make('li', 'changelog-item');
        item.append(make('span', `changelog-kind ${change.kind}`, CHANGE_LABELS[change.kind]), document.createTextNode(change.text));
        items.append(item);
      }
      box.append(title, items);
      list.append(box);
    });
    el('version').addEventListener('click', () => {
      handlers.onNavigate();
      this.changelog.classList.remove('hidden');
      this.updateCover();
    });
    el('btn-changelog-back').addEventListener('click', () => {
      handlers.onNavigate();
      this.changelog.classList.add('hidden');
      this.updateCover();
    });
  }

  /** Probabilités du contenu des coffres, visibles avant tout achat (« Probabilités du contenu » dans l'onglet Coffres). */
  private fillChestOdds(): void {
    const list = el('chest-odds-list');
    for (const row of chestOddsTable()) {
      const line = make('div', `odds-row${row.sub ? ' sub' : ''}`);
      line.append(make('span', 'odds-label', row.label), make('span', 'odds-chance', formatChance(row.chance)));
      list.append(line);
    }
    el('chest-odds-note').textContent = CHEST_ODDS_NOTE;
    // Petite icône « i » à côté du texte d'accroche : elle montre ou cache le tableau.
    const toggle = el('btn-chest-odds');
    toggle.addEventListener('click', () => {
      this.handlers.onNavigate();
      const open = el('chest-odds').classList.toggle('hidden') === false;
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /** Écran d'export / import de la sauvegarde. */
  private bindSaveScreen(): void {
    const { handlers } = this;
    const fileInput = el<HTMLInputElement>('save-file');

    el('btn-save').addEventListener('click', () => {
      handlers.onNavigate();
      this.saveCode.value = '';
      this.resetImport();
      this.setSaveStatus('');
      this.saveScreen.classList.remove('hidden');
      this.updateCover();
    });
    el('btn-save-back').addEventListener('click', () => {
      handlers.onNavigate();
      this.saveScreen.classList.add('hidden');
      this.updateCover();
    });

    el('btn-export-copy').addEventListener('click', async () => {
      handlers.onNavigate();
      this.resetImport();
      // Le code est aussi affiché et sélectionné : si le presse-papiers est refusé, il reste copiable à la main.
      this.saveCode.value = exportSave(this.save);
      this.saveCode.select();
      try {
        await navigator.clipboard.writeText(this.saveCode.value);
        this.setSaveStatus('Code copié. Collez-le dans l’autre navigateur, ou envoyez-le-vous par message.');
      } catch {
        this.setSaveStatus('Copie automatique impossible : copiez le code affiché ci-dessus.');
      }
    });

    el('btn-export-file').addEventListener('click', () => {
      handlers.onNavigate();
      const url = URL.createObjectURL(new Blob([exportSave(this.save)], { type: 'text/plain' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'slime-rush-sauvegarde.txt';
      link.click();
      URL.revokeObjectURL(url);
      this.setSaveStatus('Fichier « slime-rush-sauvegarde.txt » téléchargé.');
    });

    el('btn-import-file').addEventListener('click', () => {
      handlers.onNavigate();
      fileInput.click();
    });
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      // Permet de rechoisir le même fichier ensuite.
      fileInput.value = '';
      if (!file) return;
      this.saveCode.value = await file.text();
      this.previewImport();
    });

    // Toute modification du code annule une confirmation en attente.
    this.saveCode.addEventListener('input', () => {
      this.resetImport();
      this.setSaveStatus('');
    });

    this.importButton.addEventListener('click', () => {
      handlers.onNavigate();
      if (!this.pendingImport) {
        this.previewImport();
        return;
      }
      const data = this.pendingImport;
      this.resetImport();
      this.saveCode.value = '';
      handlers.onImportSave(data);
      this.setSaveStatus('Sauvegarde importée.');
    });
  }

  /** Premier temps de l'import : vérifie le code et annonce ce qui va remplacer la progression actuelle. */
  private previewImport(): void {
    const data = importSave(this.saveCode.value);
    if (!data) {
      this.resetImport();
      this.setSaveStatus(
        this.saveCode.value.trim() ? 'Ce code de sauvegarde n’est pas valide.' : 'Collez d’abord un code ou choisissez un fichier.',
        true,
      );
      return;
    }
    this.pendingImport = data;
    this.importButton.textContent = 'Confirmer';
    const best = data.bestTime > 0 ? formatTime(data.bestTime) : '--:--';
    const characters = `${data.unlocked.length} personnage${data.unlocked.length > 1 ? 's' : ''}`;
    this.setSaveStatus(
      `Sauvegarde trouvée : {coin} ${data.gold} · {trophy} ${best} · ${characters}. Elle remplacera votre progression actuelle ({coin} ${this.save.gold}).`,
    );
  }

  private resetImport(): void {
    this.pendingImport = null;
    this.importButton.textContent = 'Importer';
  }

  private setSaveStatus(text: string, error = false): void {
    this.saveStatus.textContent = text;
    this.saveStatus.classList.toggle('error', error);
  }

  /** Active le bouton Jouer une fois les modèles chargés. */
  setReady(): void {
    this.playButton.disabled = false;
    this.playButton.textContent = 'Jouer';
  }

  /** Pastille du menu : l'amulette équipée pour la prochaine partie, avec son niveau (cachée s'il n'y en a pas). */
  private refreshAmuletPill(): void {
    const { save } = this;
    const pill = el('btn-amulet');
    const worn = save.amulet ? amuletOf(save.amulet) : undefined;
    const count = worn ? (save.amulets[worn.id] ?? 0) : 0;
    pill.classList.toggle('hidden', !worn || count < 1);
    if (!worn || count < 1) return;
    const level = Math.min(save.amuletLevel, count, AMULET_MAX_LEVEL);
    this.fillAmuletPill(pill, worn, level, 'Amulette équipée');
  }

  /** Icône et « ×niveau » d'une amulette dans une pastille (menu et HUD), avec son nom pour les lecteurs d'écran. */
  private fillAmuletPill(pill: HTMLElement, worn: Amulet, level: number, prefix: string): void {
    const label = `${prefix} : ${worn.name}, niveau ${level}`;
    pill.title = label;
    pill.setAttribute('aria-label', label);
    pill.replaceChildren(iconElement('pill-icon', worn.icon), make('span', 'pill-level', `×${level}`));
  }

  /** Redessine le menu et la boutique d'après la sauvegarde. */
  refresh(): void {
    const { save } = this;
    el('menu-gold').textContent = `{coin} ${save.gold}`;
    el('shop-gold').textContent = `{coin} ${save.gold}`;
    el('collection-gold').textContent = `{coin} ${save.gold}`;
    el('best-start').textContent = save.bestTime > 0 ? `{trophy} ${formatTime(save.bestTime)}` : '{trophy} --:--';
    this.refreshAmuletPill();
    el('btn-sound').textContent = save.muted ? '{mute}' : '{sound}';
    // Tout le son coupé : la musique l'est aussi, et son bouton est grisé (on ne peut la remettre qu'avec le son).
    const musicOn = save.music && !save.muted;
    el('btn-music-menu').classList.toggle('off', !musicOn);
    el<HTMLButtonElement>('btn-music-menu').disabled = save.muted;
    el('btn-music-menu').setAttribute('aria-pressed', String(musicOn));
    el('btn-music').textContent = `{music} Musique : ${musicOn ? 'oui' : 'non'}`;
    el<HTMLButtonElement>('btn-music').disabled = save.muted;
    el('btn-music').setAttribute('aria-pressed', String(musicOn));
    el('btn-sound-pause').textContent = `${save.muted ? '{mute}' : '{sound}'} Son : ${save.muted ? 'non' : 'oui'}`;
    el('btn-sound-pause').setAttribute('aria-pressed', String(!save.muted));
    this.challengesUi.refresh();

    const characters = el('characters');
    characters.replaceChildren();
    // Un héros acheté entre-temps n'est plus « à essayer ».
    if (this.tryHero && save.unlocked.includes(this.tryHero)) this.tryHero = null;
    for (const c of CHARACTERS) {
      const unlocked = save.unlocked.includes(c.id);
      const selected = save.selected === c.id;
      const trying = this.tryHero === c.id;
      const card = make('button', `char-card${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}${trying ? ' trying' : ''}`);
      card.dataset.id = c.id;
      const status = selected ? 'Choisie' : unlocked ? 'Choisir' : trying ? 'Aperçu' : c.chest ? '{gift} Coffres' : `{coin} ${c.cost}`;
      card.append(make('span', 'char-name', c.name), make('span', 'char-desc', c.desc), make('span', 'char-status', status));
      card.addEventListener('click', () => {
        if (unlocked) {
          // Un héros possédé se choisit tout de suite.
          this.setTryHero(null);
          this.handlers.onSelectCharacter(c.id);
        } else {
          // Un héros à acheter s'affiche seulement : l'achat se fait avec le bouton « Acheter ».
          this.handlers.onNavigate();
          this.setTryHero(c.id);
        }
      });
      characters.append(card);
    }
    const tried = CHARACTERS.find((c) => c.id === this.tryHero);
    const buy = el<HTMLButtonElement>('btn-buy-hero');
    // Un héros de coffre ne s'achète pas : pas de bouton, juste l'aperçu et l'indication d'où le trouver.
    buy.classList.toggle('hidden', !tried || !!tried.chest);
    if (tried && !tried.chest) {
      buy.textContent = `Acheter ${tried.name} · ${tried.cost} {coin}`;
      buy.disabled = save.gold < tried.cost;
      buy.onclick = () => {
        this.setTryHero(null);
        this.handlers.onSelectCharacter(tried.id);
      };
    }

    const shownHero = CHARACTERS.find((c) => c.id === (this.tryHero ?? save.selected)) ?? CHARACTERS[0];
    const hint = shownHero.chest && !save.unlocked.includes(shownHero.id) ? CHEST_HINT : '';
    el('hero-desc').textContent = `${shownHero.name} : ${shownHero.desc}${hint}`;

    // Un aperçu devenu inutile (élément acquis entre-temps, par un coffre par exemple) disparaît.
    if (this.tryWeapon && save.weapons.includes(this.tryWeapon)) this.tryWeapon = null;
    if (this.trySpecial && save.specials.includes(this.trySpecial)) this.trySpecial = null;
    const weapons = el('weapons');
    weapons.replaceChildren();
    // Les armes des coffres sont là aussi, même pas encore trouvées : on peut les regarder, comme les héros des coffres.
    const weaponView = weaponLoadout(save, this.tryWeapon);
    for (const { id, unlocked, selected, previewing, status } of weaponView.cards) {
      const w = weaponDef(id)!;
      const card = make('button', `weapon-card${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}${previewing ? ' previewing' : ''}`);
      card.dataset.id = w.id;
      card.append(iconElement('weapon-icon', w.icon), make('span', 'char-name', w.name), make('span', status === 'Choisir' ? 'char-status pick' : 'char-status', status));
      // Le badge n'apparaît que pour la difficulté avec laquelle le niveau 100 a été atteint.
      if (hasLegend(save, w.id)) {
        const badge = make('span', 'legend-badge', '{trophy}');
        const difficulty = DIFFICULTIES.find((d) => d.id === save.difficulty)?.name ?? '';
        badge.title = `Niveau 100 atteint avec cette arme en difficulté ${difficulty}`;
        // La tuile réserve la place du trophée à côté de son texte (menu à l'horizontale).
        card.classList.add('crowned');
        card.append(badge);
      }
      card.addEventListener('click', () => {
        // Une arme possédée se choisit tout de suite ; les autres se regardent seulement (le bouton « Acheter » achète une arme payante).
        if (unlocked) {
          this.tryWeapon = null;
          this.handlers.onSelectWeapon(w.id);
          return;
        }
        this.handlers.onNavigate();
        this.tryWeapon = w.id;
        this.refresh();
      });
      weapons.append(card);
    }
    // Le nombre d'armes règle la taille des tuiles : elles restent toutes sur une ligne (voir `#weapons` dans style.css).
    weapons.style.setProperty('--count', String(Math.max(1, weapons.children.length)));

    const shownWeapon = weaponDef(weaponView.shownId)!;
    const weaponDesc = el('weapon-desc');
    weaponDesc.replaceChildren(make('span', 'desc-name', `${shownWeapon.name} : `), shownWeapon.desc + weaponView.hint);
    // Le trophée du coin de la tuile n'a qu'une info-bulle (invisible au toucher) : la même information est écrite ici.
    // Le badge ne vaut que pour la difficulté choisie, donc la mention aussi. Un aperçu (arme pas encore possédée) n'en a pas.
    if (shownWeapon.id === save.weapon && hasLegend(save, shownWeapon.id)) weaponDesc.append(' · ', make('span', 'legend-note', '{trophy} Niveau 100 atteint'));
    this.fillBuyButton('btn-buy-weapon', weaponView.forSale, (id) => {
      this.tryWeapon = null;
      this.handlers.onSelectWeapon(id);
    });

    // Pouvoirs spéciaux : mêmes cartes que les armes, ceux des coffres compris.
    const specials = el('specials');
    specials.replaceChildren();
    const specialView = specialLoadout(save, this.trySpecial);
    for (const { id, unlocked, selected, previewing, status } of specialView.cards) {
      const sp = specialDef(id)!;
      const card = make('button', `weapon-card special-card${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}${previewing ? ' previewing' : ''}`);
      card.dataset.id = sp.id;
      card.append(iconElement('weapon-icon', sp.icon), make('span', 'char-name', sp.name), make('span', status === 'Choisir' ? 'char-status pick' : 'char-status', status));
      card.addEventListener('click', () => {
        if (unlocked) {
          this.trySpecial = null;
          this.handlers.onSelectSpecial(sp.id);
          return;
        }
        this.handlers.onNavigate();
        this.trySpecial = sp.id;
        this.refresh();
      });
      specials.append(card);
    }
    // Au plus quatre cartes par ligne : au-delà, le pouvoir passe à la ligne au lieu de rétrécir.
    specials.style.setProperty('--cols', String(Math.min(4, Math.max(1, specials.children.length))));
    const shownSpecial = specialDef(specialView.shownId)!;
    el('special-desc').replaceChildren(make('span', 'desc-name', `${shownSpecial.name} : `), shownSpecial.desc + specialView.hint);
    this.fillBuyButton('btn-buy-special', specialView.forSale, (id) => {
      this.trySpecial = null;
      this.handlers.onSelectSpecial(id);
    });

    const difficulty = el('difficulty');
    difficulty.replaceChildren();
    for (const d of DIFFICULTIES) {
      const button = make('button', `diff-btn${save.difficulty === d.id ? ' selected' : ''}`);
      button.dataset.id = d.id;
      button.append(make('span', 'diff-name', `${d.icon} ${d.name}`), make('span', 'diff-gold', `{coin} ×${d.gold}`));
      button.addEventListener('click', () => this.handlers.onSelectDifficulty(d.id));
      difficulty.append(button);
    }

    this.refreshChests();
    this.refreshCollection();

    const items = el('shop-items');
    items.replaceChildren();
    for (const item of SHOP_ITEMS) {
      const level = save.shop[item.id] ?? 0;
      const maxed = level >= item.max;
      const cost = shopCost(item, level);
      const row = make('div', 'shop-row');
      const text = make('div', 'shop-text');
      text.append(
        make('span', 'shop-name', `${item.name} `),
        make('span', 'shop-level', `${level} / ${item.max}`),
        make('span', 'shop-desc', item.desc),
      );
      const buy = make('button', 'shop-buy', maxed ? 'MAX' : `{coin} ${cost}`);
      buy.dataset.id = item.id;
      buy.disabled = maxed || save.gold < cost;
      buy.addEventListener('click', () => this.handlers.onBuy(item.id));
      row.append(make('span', 'shop-icon', item.icon), text, buy);
      items.append(row);
    }
    // Le nombre de cartes et la longueur des descriptions changent la hauteur de l'équipement : on recadre le héros dans ce qui reste.
    requestAnimationFrame(() => this.syncPreview());
  }

  /**
   * Bouton « Acheter » d'une arme ou d'un pouvoir regardé sans être acheté (caché s'il n'y en a pas). Seul lui achète ; il est
   * grisé quand l'or manque, et son texte ne contient que le prix (la pièce est sur la carte).
   */
  private fillBuyButton(id: string, tried: { id: string; cost: number } | null, buy: (id: string) => void): void {
    const button = el<HTMLButtonElement>(id);
    button.classList.toggle('hidden', !tried);
    if (!tried) return;
    button.textContent = `Acheter · ${tried.cost}`;
    button.disabled = this.save.gold < tried.cost;
    button.onclick = () => buy(tried.id);
  }

  /** Écran des coffres : or, prix, et boutons grisés quand il manque des pièces. */
private refreshChests(): void {
    const gold = this.save.gold;
    const prices = this.handlers.chestPrices();
    el<HTMLButtonElement>('btn-chest-1').disabled = gold < prices.single;
    el<HTMLButtonElement>('btn-chest-3').disabled = gold < prices.bundle;
    el('btn-chest-1').textContent = `{gift} Un coffre · ${prices.single} {coin}`;
    el('btn-chest-3').textContent = `{gift} ${CHEST_BUNDLE.count} coffres · ${prices.bundle} {coin}`;
    // Le bouton Boutique du menu et l'onglet Coffres s'animent et portent un « ! » dès qu'on a de quoi ouvrir un coffre.
    const affordable = gold >= prices.single;
    el('btn-shop').classList.toggle('ready', affordable);
    el('tab-chests').classList.toggle('alert', affordable);
  }

  /** Collection : les amulettes en stock (une équipée) et les apparences par catégorie. */
  private refreshCollection(): void {
    const { save } = this;

    const amulets = el('amulets-body');
    amulets.replaceChildren();
    const stock = AMULETS.filter((a) => (save.amulets[a.id] ?? 0) > 0);
    const equippedBox = make('section', 'collection-section equipped-section');
    equippedBox.append(make('h3', 'section-title', 'Équipée pour la prochaine partie'));
    const reserveBox = make('section', 'collection-section');
    reserveBox.append(make('h3', 'section-title', 'En réserve'));
    for (const a of stock) {
      const count = save.amulets[a.id];
      const equipped = save.amulet === a.id;
      const level = equipped ? Math.min(save.amuletLevel, count, AMULET_MAX_LEVEL) : 1;
      const row = make('div', `amulet-row${equipped ? ' equipped' : ''}`);
      row.dataset.id = a.id;
      const text = make('div', 'amulet-text');
      text.append(make('span', 'amulet-name', `${a.name} ×${count}`), make('span', 'amulet-desc', `Niveau ${level} : ${a.describe(level)}`));
      const actions = make('div', 'amulet-actions');
      if (equipped) {
        // « − » baisse le niveau ; au niveau 1 (un seul exemplaire équipé), il retire l'amulette, comme « Retirer » (décision de
        // l'utilisateur). Il n'est donc jamais grisé.
        const minus = make('button', 'step-btn', '−');
        minus.addEventListener('click', () => (level <= 1 ? this.handlers.onEquipAmulet('', 1) : this.handlers.onEquipAmulet(a.id, level - 1)));
        const plus = make('button', 'step-btn', '+');
        plus.disabled = level >= Math.min(count, AMULET_MAX_LEVEL);
        plus.addEventListener('click', () => this.handlers.onEquipAmulet(a.id, level + 1));
        const remove = make('button', 'amulet-toggle', 'Retirer');
        remove.addEventListener('click', () => this.handlers.onEquipAmulet('', 1));
        actions.append(minus, plus, remove);
      } else {
        const equip = make('button', 'amulet-toggle', 'Équiper');
        equip.addEventListener('click', () => this.handlers.onEquipAmulet(a.id, 1));
        actions.append(equip);
      }
      row.append(iconElement('amulet-icon', a.icon), text, actions);
      (equipped ? equippedBox : reserveBox).append(row);
    }
    if (equippedBox.children.length === 1) equippedBox.append(make('p', 'hint', 'Aucune. Équipez-en une ci-dessous : elle est consommée au lancement de la partie, puis déséquipée.'));
    amulets.append(equippedBox);
    if (stock.length === 0) reserveBox.append(make('p', 'hint', 'Aucune amulette pour l’instant : ouvrez des coffres !'));
    // Quand tout le stock est équipé, la réserve n'a rien à montrer.
    if (reserveBox.children.length > 1) amulets.append(reserveBox);

    const styles = el('styles-body');
    styles.replaceChildren();
    for (const category of CATEGORIES) {
      const box = make('section', 'collection-section');
      box.append(make('h3', 'section-title', CATEGORY_LABELS[category]));
      box.append(make('p', 'hint', CATEGORY_HELP[category]));
      // Armes concernées. Une arme secrète (Mines) ne tire pas : elle n'a donc pas à être nommée ici.
      const names = WEAPONS.filter((w) => w.projectiles).map((w) => w.name);
      const applies = CATEGORY_WEAPONS[category] === 'all' ? 'toutes les armes' : `${names.join(' et ')} uniquement`;
      box.append(make('p', 'hint applies', `Valable pour : ${applies}.`));
      const swatches = make('div', 'swatches');
      for (const c of COSMETICS[category]) {
        const owned = save.cosmetics[category].includes(c.id);
        const button = make('button', `swatch${save.style[category] === c.id ? ' selected' : ''}${owned ? '' : ' locked'}`);
        button.dataset.category = category;
        button.dataset.id = c.id;
        button.disabled = !owned;
        const dot = make('span', 'swatch-dot');
        if (c.color === 'rainbow') dot.classList.add('rainbow');
        else if (c.color !== null) dot.style.background = '#' + c.color.toString(16).padStart(6, '0');
        else dot.classList.add('plain');
        button.append(dot, make('span', 'swatch-name', owned ? c.name : '{lock} ???'));
        button.addEventListener('click', () => this.handlers.onSelectCosmetic(category, c.id));
        swatches.append(button);
      }
      box.append(swatches);
      styles.append(box);
    }
  }

  /** Cache le menu principal tant qu'un écran (boutique, collection, sauvegarde) est ouvert par-dessus : rien ne transparaît. */
  private updateCover(): void {
    const covered = [this.shop, this.saveScreen, this.credits, this.changelog, this.collection, this.challengesUi.screen].some((screen) => !screen.classList.contains('hidden'));
    this.start.classList.toggle('covered', covered);
    this.syncPreview();
  }

  /** Regarde un héros à acheter (null : on revient au héros choisi). */
  private setTryHero(id: string | null): void {
    if (this.tryHero === id) return;
    this.tryHero = id;
    this.handlers.onTryHero(id);
    this.refresh();
    // La fenêtre d'aperçu change de hauteur quand le bouton « Acheter » apparaît ou disparaît.
    this.syncPreview();
  }

  /**
   * Zone libre du menu principal, où le héros se cadre : entre l'en-tête (logo, pastilles) et l'équipement (portrait), ou
   * entre les colonnes d'armes et de pouvoirs et au-dessus de la difficulté (paysage). Null si le menu est caché ou si la
   * zone est trop petite : la caméra reprend alors son cadrage par défaut.
   */
  private menuStage(): { top: number; bottom: number; centerX: number } | null {
    if (this.start.classList.contains('hidden') || this.start.classList.contains('covered')) return null;
    const top = this.start.querySelector<HTMLElement>('.menu-top')?.getBoundingClientRect().bottom ?? 0;
    const loadout = this.start.querySelector<HTMLElement>('.loadout');
    if (!loadout) return null;
    // En paysage, `.loadout` est dissous (display: contents) : le héros a toute la hauteur jusqu'à la difficulté.
    const columns = getComputedStyle(loadout).display === 'contents';
    const below = columns ? el('difficulty').getBoundingClientRect().top : loadout.getBoundingClientRect().top;
    const bottom = below - 4;
    return bottom - top > 60 ? { top: top + 4, bottom, centerX: window.innerWidth / 2 } : null;
  }

  /** Aperçu du héros en entier tant que l'onglet des héros de la collection est ouvert. */
  private syncPreview(): void {
    const showing = !this.collection.classList.contains('hidden') && this.collection.dataset.tab === 'heroes' && !this.start.classList.contains('hidden');
    if (!showing) {
      this.handlers.onPreview(null);
      this.handlers.onFrameHero(this.menuStage());
      // On quitte l'écran des héros : le héros regardé sans être acheté est remis, c'est de nouveau le héros choisi qu'on voit.
      this.setTryHero(null);
      return;
    }
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width > height) {
      // À l'horizontale : le héros occupe la moitié gauche, les cartes sont à droite.
      this.handlers.onPreview({ top: height * 0.1, bottom: height * 0.94, centerX: width * 0.25 });
      return;
    }
    const stage = el('hero-stage').getBoundingClientRect();
    this.handlers.onPreview({ top: stage.top, bottom: stage.bottom, centerX: width / 2 });
  }

  /** Montre un onglet d'un écran (Boutique ou Collection) et cache les autres panneaux. */
  private setTab(screen: HTMLElement, tab: string): void {
    screen.dataset.tab = tab;
    for (const button of screen.querySelectorAll<HTMLElement>('.tab')) {
      const selected = button.dataset.tab === tab;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-selected', String(selected));
    }
    for (const panel of screen.querySelectorAll<HTMLElement>('.tab-panel')) panel.classList.toggle('hidden', panel.id !== `panel-${tab}`);
    screen.scrollTo?.(0, 0);
    this.syncPreview();
  }

  /** Boutons de la Boutique (onglets Améliorations et Coffres) et de la Collection (onglets Héros, Apparences, Amulettes). */
  private bindChestScreens(): void {
    const { handlers } = this;
    const open = (screen: HTMLElement) => {
      handlers.onNavigate();
      this.shop.classList.add('hidden');
      this.saveScreen.classList.add('hidden');
      this.credits.classList.add('hidden');
      this.changelog.classList.add('hidden');
      this.collection.classList.add('hidden');
      screen.classList.remove('hidden');
      this.updateCover();
    };
    // L'écran s'ouvre sur le dernier onglet regardé.
    el('btn-shop').addEventListener('click', () => open(this.shop));
    el('btn-collection').addEventListener('click', () => open(this.collection));
    // La pastille de l'amulette équipée mène directement à l'onglet des amulettes (pour la changer ou la retirer).
    el('btn-amulet').addEventListener('click', () => {
      open(this.collection);
      this.setTab(this.collection, 'amulets');
    });
    for (const screen of [this.shop, this.collection]) {
      for (const tab of screen.querySelectorAll<HTMLElement>('.tab')) {
        tab.addEventListener('click', () => {
          handlers.onNavigate();
          if (tab.dataset.tab === 'chests') el('chest-status').textContent = '';
          this.setTab(screen, tab.dataset.tab!);
        });
      }
    }
    el('btn-collection-back').addEventListener('click', () => {
      handlers.onNavigate();
      this.collection.classList.add('hidden');
      this.updateCover();
    });
    el('btn-chest-1').addEventListener('click', () => this.openChests(1));
    // Plein écran : un toucher ouvre le coffre qui tremble, ou passe à la carte suivante.
    this.reveal.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).closest('button')) return;
      this.tapReveal();
    });
    el('reveal-again').addEventListener('click', () => this.openChests(this.revealRewards.length === CHEST_BUNDLE.count ? CHEST_BUNDLE.count : 1));
    el('reveal-close').addEventListener('click', () => this.closeReveal());
    el('btn-chest-3').addEventListener('click', () => this.openChests(CHEST_BUNDLE.count));
  }

private clearChestTimers(): void {
    for (const timer of this.chestTimers) window.clearTimeout(timer);
    this.chestTimers = [];
  }

  private later(ms: number, action: () => void): void {
    this.chestTimers.push(window.setTimeout(action, ms * this.timeScale));
  }

  /** Tests (`?debug`) : raccourcit les minuteries de l'ouverture des coffres et de la notification des défis (1 : rythme réel). */
  setTimeScale(scale: number): void {
    this.timeScale = scale;
    this.challengesUi.timeScale = scale;
  }

  /** Confettis qui tombent sur tout l'écran (plus il y en a, plus le contenu est rare). */
  private confetti(tier: ChestTier): void {
    const fx = el('reveal-fx');
    const palette = CONFETTI_COLORS[tier];
    const count = CONFETTI_COUNT[tier];
    for (let i = 0; i < count; i++) {
      const piece = make('span', 'confetti');
      piece.style.setProperty('--x', `${Math.random() * 100}%`);
      piece.style.setProperty('--c', palette[i % palette.length]);
      piece.style.setProperty('--d', `${1.6 + Math.random() * 1.8}s`);
      piece.style.setProperty('--delay', `${Math.random() * 0.5}s`);
      fx.append(piece);
      this.later(3800, () => piece.remove());
    }
  }

  /** Étincelles qui jaillissent du centre de l'écran au moment de l'éclat. */
  private burstSparks(tier: ChestTier): void {
    const fx = el('reveal-fx');
    const palette = SPARK_COLORS[tier];
    const count = SPARK_COUNT[tier];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 120 + Math.random() * 220;
      const spark = make('span', 'reveal-spark');
      spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      spark.style.setProperty('--c', palette[i % palette.length]);
      fx.append(spark);
      this.later(1100, () => spark.remove());
    }
  }

  private setRevealPhase(): void {
    this.reveal.dataset.phase = this.revealFlow?.phase ?? 'tension';
  }

  /**
   * Lance l'ouverture plein écran des coffres tirés : pour chacun, tension, éclat, grande carte du contenu ;
   * puis, après plusieurs coffres, un récapitulatif, et l'envie d'en ouvrir d'autres.
   */
  private startReveal(rewards: ChestReward[], free = false): void {
    this.revealFree = free;
    this.clearChestTimers();
    this.reveal.classList.remove('quake', 'rumbling', 'recap-many');
    el('reveal-fx').replaceChildren();
    this.revealRewards = rewards;
    this.revealFlow = new RevealFlow(rewards.length);
    this.reveal.classList.remove('hidden');
    this.handlers.onChestMusic(true);
    el('reveal-actions').classList.add('hidden');
    this.showRevealChest();
  }

  /** Le coffre tombe et tremble de plus en plus, avec un grondement. */
  private showRevealChest(): void {
    const flow = this.revealFlow!;
    this.setRevealPhase();
    delete this.reveal.dataset.tier;
    el('reveal-count').textContent = flow.counter;
    el('reveal-hint').textContent = 'Touchez pour ouvrir';
    const chest = make('div', 'reveal-chest tension');
    chest.innerHTML = CHEST_ART;
    this.revealStage.replaceChildren(chest);
    // Il tombe d'abord en silence, puis touche le sol : impact, poussière, et le grondement commence.
    this.later(REVEAL_TIMING.impact, () => this.chestImpact());
    this.later(REVEAL_TIMING.tension, () => this.burstReveal());
  }

  /**
   * Le coffre touche le sol : choc sourd, onde de choc et poussière à sa base, écran qui tressaute ; puis le grondement
   * commence (tremblement de l'écran, étincelles qui s'échappent du couvercle) et dure jusqu'à l'éclat.
   */
  private chestImpact(): void {
    const chest = this.revealStage.querySelector<HTMLElement>('.reveal-chest');
    const flow = this.revealFlow;
    if (!chest || flow?.phase !== 'tension') return;
    const index = flow.index;
    const rect = chest.getBoundingClientRect();
    const fx = el('reveal-fx');
    const baseX = rect.left + rect.width / 2;
    const baseY = rect.bottom - 10;

    const ring = make('span', 'reveal-impact');
    ring.style.left = `${baseX}px`;
    ring.style.top = `${baseY}px`;
    fx.append(ring);
    this.later(700, () => ring.remove());
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dust = make('span', 'reveal-dust');
      dust.style.left = `${baseX}px`;
      dust.style.top = `${baseY}px`;
      dust.style.setProperty('--dx', `${side * (50 + Math.random() * 130)}px`);
      dust.style.setProperty('--dy', `${-(8 + Math.random() * 34)}px`);
      fx.append(dust);
      this.later(900, () => dust.remove());
    }

    this.handlers.onChestSound('thud');
    this.handlers.onChestSound('rumble');
    // Une secousse franche à l'impact, puis un tremblement continu pendant le grondement.
    this.reveal.classList.add('quake');
    this.later(420, () => {
      // Coffre ouvert au toucher entre-temps : la secousse est désormais celle de l'éclat, qui s'arrête toute seule.
      if (!flow.stillShaking(index)) return;
      this.reveal.classList.remove('quake');
      this.reveal.classList.add('rumbling');
    });
    // Des étincelles s'échappent du couvercle de plus en plus vite.
    for (let k = 0; k < 9; k++) {
      this.later(150 + k * 110, () => {
        const spark = make('span', 'reveal-leak');
        spark.style.left = `${baseX + (Math.random() - 0.5) * rect.width * 0.6}px`;
        spark.style.top = `${rect.top + rect.height * 0.3}px`;
        spark.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}px`);
        fx.append(spark);
        this.later(800, () => spark.remove());
      });
    }
  }

  /** L'éclat : le couvercle saute, flash et secousse d'écran, puis la carte arrive. */
  private burstReveal(): void {
    const flow = this.revealFlow;
    if (!flow || !flow.openNow()) return;
    this.setRevealPhase();
    const reward = this.revealRewards[flow.index];
    const view = rewardView(reward);
    const chest = this.revealStage.querySelector('.reveal-chest');
    chest?.classList.remove('tension');
    chest?.classList.add('open');
    this.reveal.classList.remove('rumbling');
    el('reveal-hint').textContent = '';
    const flash = el('reveal-flash');
    flash.className = view.tier === 'mythic' ? 'go mythic' : view.tier === 'legendary' ? 'go gold' : 'go';
    this.reveal.classList.add('quake');
    this.later(520, () => this.reveal.classList.remove('quake'));
    this.burstSparks(view.tier);
    this.handlers.onChestSound('boom');
    this.later(REVEAL_TIMING.burst, () => this.showRevealCard());
  }

  /** La grande carte du contenu, avec son annonce, ses rayons et ses confettis. */
  private showRevealCard(): void {
    const flow = this.revealFlow;
    if (!flow || !flow.showCard()) return;
    this.setRevealPhase();
    const reward = this.revealRewards[flow.index];
    const view = rewardView(reward);
    this.reveal.dataset.tier = view.tier;

    const card = make('div', `reveal-card ${view.tier}`);
    const title = make('span', 'reveal-title', view.title);
    // Pour des pièces, le montant défile de 0 à sa valeur.
    if (view.amount !== undefined) this.countCoins(title, view.amount);
    card.append(make('span', 'reveal-tier-label', view.label), iconElement('reveal-icon', view.icon), title, make('span', 'reveal-sub', view.subtitle));
    if (reward.type === 'amulet') card.append(make('span', 'reveal-stock', `${this.save.amulets[reward.id] ?? 1} en stock`));
    this.revealStage.replaceChildren(card);

    this.handlers.onChestSound(view.tier);
    this.confetti(view.tier);
    this.later(REVEAL_TIMING.admire, () => this.readyReveal());
  }

  /** Fait défiler le montant d'un trésor de 0 à sa valeur. */
  private countCoins(node: HTMLElement, amount: number): void {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      node.textContent = `${amount} pièces`;
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 900;
      node.textContent = `${countUp(0, amount, t)} pièces`;
      if (t < 1 && node.isConnected) requestAnimationFrame(tick);
    };
    node.textContent = '0 pièces';
    requestAnimationFrame(tick);
  }

  /** On peut maintenant passer la carte (ou, pour un coffre unique, les boutons de fin apparaissent). */
  private readyReveal(): void {
    const flow = this.revealFlow;
    if (!flow || !flow.makeReady()) return;
    this.setRevealPhase();
    if (flow.phase === 'end') {
      el('reveal-hint').textContent = '';
      this.showRevealActions();
    } else {
      el('reveal-hint').textContent = 'Touchez pour continuer';
    }
  }

  /** Un toucher sur le plein écran : ouvre le coffre qui tremble, ou passe à la suite. */
  private tapReveal(): void {
    const flow = this.revealFlow;
    if (!flow) return;
    if (flow.phase === 'tension') {
      this.burstReveal();
      return;
    }
    const next = flow.advance();
    if (next === 'chest') {
      this.handlers.onChestSound('next');
      el('reveal-flash').className = '';
      this.showRevealChest();
    } else if (next === 'recap') {
      this.showRecap();
    }
  }

  /** Récapitulatif après plusieurs coffres : tout le butin d'un coup d'œil. */
  private showRecap(): void {
    const flow = this.revealFlow!;
    flow.finish();
    this.setRevealPhase();
    delete this.reveal.dataset.tier;
    el('reveal-count').textContent = '';
    el('reveal-hint').textContent = '';
    this.revealStage.replaceChildren(this.recapNode(this.revealRewards));
    this.handlers.onChestSound('recap');
    this.confetti('rare');
    this.showRevealActions();
  }

  /** Le récapitulatif : une tuile par coffre, ou (au-delà de trois) les contenus regroupés, en tuiles plus petites. */
  private recapNode(rewards: ChestReward[]): HTMLElement {
    const many = rewards.length > RECAP_GROUP_ABOVE;
    const items = recapItems(rewards);
    const recap = make('div', many ? 'reveal-recap many' : 'reveal-recap');
    // Beaucoup de tuiles différentes : encore plus serrées.
    if (items.length > RECAP_DENSE_ABOVE) recap.classList.add('dense');
    this.reveal.classList.toggle('recap-many', many);
    const head = make('div', 'reveal-recap-head');
    head.append(make('h2', 'reveal-recap-title', 'Butin'));
    if (many) head.append(make('p', 'reveal-recap-count', `${rewards.length} coffres`));
    const grid = make('div', 'reveal-grid');
    for (const item of items) {
      const mini = make('div', `reveal-mini ${item.tier} kind-${item.reward.type}`);
      mini.append(iconElement('reveal-mini-icon', item.icon), make('span', 'reveal-mini-title', item.title), make('span', 'reveal-mini-sub', item.label));
      // Les pièces affichent déjà leur total.
      if (item.count > 1 && item.reward.type !== 'coins') mini.append(make('span', 'reveal-mini-count', `×${item.count}`));
      grid.append(mini);
    }
    recap.append(head, grid);
    return recap;
  }

  /** `?debug` : montre directement le récapitulatif des contenus donnés (mise en page des tests, rien n'est gagné). */
  debugRecap(rewards: ChestReward[]): void {
    this.clearChestTimers();
    this.revealFree = true;
    this.revealRewards = rewards;
    this.revealFlow = new RevealFlow(rewards.length);
    this.revealFlow.phase = 'recap';
    this.reveal.classList.remove('hidden');
    this.showRecap();
  }

  /** Boutons de fin : en ouvrir d'autres (avec le prix), ou terminer. */
  private showRevealActions(): void {
    const again = el<HTMLButtonElement>('reveal-again');
    // Coffres offerts par un défi : on ne propose pas d'en racheter à la suite.
    again.classList.toggle('hidden', this.revealFree);
    const prices = this.handlers.chestPrices();
    const bundle = this.revealRewards.length === CHEST_BUNDLE.count;
    const price = bundle ? prices.bundle : prices.single;
    again.textContent = `{gift} Encore ${bundle ? CHEST_BUNDLE.count + ' coffres' : 'un coffre'} · ${price} {coin}`;
    again.disabled = this.save.gold < price;
    el('reveal-actions').classList.remove('hidden');
  }

  private closeReveal(): void {
    this.clearChestTimers();
    this.reveal.classList.remove('quake', 'rumbling', 'recap-many');
    el('reveal-fx').replaceChildren();
    this.revealFlow = null;
    this.reveal.classList.add('hidden');
    this.handlers.onChestMusic(false);
    this.revealStage.replaceChildren();
    this.refresh();
  }

  /** Ouvre des coffres : débite, tire le contenu, puis lance l'ouverture plein écran. */
  private openChests(count: number): void {
    const rewards = this.handlers.onOpenChests(count);
    const status = el('chest-status');
    if (!rewards) {
      status.textContent = 'Pas assez de pièces.';
      status.classList.add('error');
      // Le plein écran peut être ouvert (bouton « Encore ») : on le ferme pour montrer le message.
      if (!this.reveal.classList.contains('hidden')) this.closeReveal();
      return;
    }
    status.classList.remove('error');
    status.textContent = '';
    this.startReveal(rewards);
  }

  /**
   * Un écran du menu cache la 3D (boutique, sauvegarde, crédits, ouverture des coffres) : inutile de la redessiner à fond.
   * La collection n'en fait pas partie : elle montre le héros en 3D.
   */
  get sceneCovered(): boolean {
    return [this.shop, this.saveScreen, this.credits, this.changelog, this.reveal, this.challengesUi.screen].some((screen) => !screen.classList.contains('hidden'));
  }

  showMenu(): void {
    this.written.clear();
    this.lowHp.classList.remove('active');
    this.refresh();
    for (const node of [this.hud, this.shop, this.saveScreen, this.credits, this.changelog, this.collection, this.levelUp, this.pause, this.gameOver]) node.classList.add('hidden');
    this.challengesUi.hideAll();
    this.challengesUi.clearToast();
    this.start.classList.remove('hidden');
    this.updateCover();
  }

  /** Affiche le HUD ; `amulet` est celle consommée pour cette partie (pastille cachée s'il n'y en a pas). */
  showGame(amulet: { id: string; level: number } | null = null, specialId = ''): void {
    this.written.clear();
    for (const node of [this.start, this.shop, this.saveScreen, this.credits, this.changelog, this.collection, this.levelUp, this.pause, this.gameOver]) node.classList.add('hidden');
    this.challengesUi.hideAll();
    this.challengesUi.clearToast();
    this.hud.classList.remove('hidden');
    this.tryWeapon = null;
    this.trySpecial = null;
    const pill = el('hud-amulet');
    const worn = amulet ? amuletOf(amulet.id) : undefined;
    pill.classList.toggle('hidden', !worn);
    if (worn && amulet) this.fillAmuletPill(pill, worn, amulet.level, 'Amulette de la partie');
    this.showSpecialButton(specialId);
  }

  /** Bouton du pouvoir spécial en partie : icône, couleur de la jauge et texte d'aide du pouvoir choisi. */
  private showSpecialButton(id: string): void {
    const def = specialDef(id) ?? SPECIALS[0];
    const hex = '#' + def.color.toString(16).padStart(6, '0');
    const [r, g, b] = [def.color >> 16, (def.color >> 8) & 255, def.color & 255];
    this.special.style.setProperty('--special-color', hex);
    this.special.style.setProperty('--special-glow', `rgba(${r}, ${g}, ${b}, 0.85)`);
    this.special.setAttribute('aria-label', `Pouvoir spécial : ${def.name}`);
    this.special.title = def.name;
    el('special-icon').replaceChildren(iconElement('special-svg', def.icon));
    this.specialHint.textContent = def.aim === 'none' ? 'Touchez pour déclencher' : 'Touchez la zone à frapper';
  }

  /** La confirmation « Quitter la partie ? » est affichée à la place de la pause. */
  get quitConfirmOpen(): boolean {
    return this.pause.classList.contains('confirming');
  }

  private openQuitConfirm(): void {
    this.handlers.onNavigate();
    this.pause.classList.add('confirming');
  }

  closeQuitConfirm(): void {
    if (!this.quitConfirmOpen) return;
    this.handlers.onNavigate();
    this.pause.classList.remove('confirming');
  }

  setPaused(paused: boolean): void {
    // La confirmation est oubliée dès qu'on sort de la pause (et la pause se rouvre toujours sur son écran normal).
    this.pause.classList.remove('confirming');
    this.pause.classList.toggle('hidden', !paused);
    if (!paused) this.challengesUi.closePause();
  }

  /** Petite notification : un défi vient d'être réussi pendant la partie. */
  showChallengeToast(view: ChallengeView): void {
    this.challengesUi.toast(view);
  }

  /**
   * Change un texte seulement s'il est différent. Évite de réécrire chaque image un texte qui contient un emoji
   * (remplacé par une image) : l'image serait recréée soixante fois par seconde.
   */
  private setText(node: HTMLElement, text: string): void {
    if (this.shownText.get(node) === text) return;
    this.shownText.set(node, text);
    node.textContent = text;
  }

  /** Vrai si la valeur diffère de la dernière écrite pour cet élément et cette propriété (et la retient). */
  private changed(node: HTMLElement, key: string, value: string | boolean): boolean {
    let known = this.written.get(node);
    if (!known) {
      known = new Map();
      this.written.set(node, known);
    }
    if (known.get(key) === value) return false;
    known.set(key, value);
    return true;
  }

  /** Classe ajoutée ou retirée seulement si l'état change : chaque écriture dans le DOM peut forcer un nouveau calcul de mise en page. */
  private setClass(node: HTMLElement, name: string, on: boolean): void {
    if (this.changed(node, `class:${name}`, on)) node.classList.toggle(name, on);
  }

  /** Largeur en pourcentage (ratio de 0 à 1), écrite seulement si elle change (au centième de pourcent : invisible à l'œil). */
  private setWidth(node: HTMLElement, ratio: number): void {
    const width = `${(ratio * 100).toFixed(2)}%`;
    if (this.changed(node, 'width', width)) node.style.width = width;
  }

  updateHud(hp: number, maxHp: number, xpRatio: number, level: number, time: number, kills: number, gold: number, charge: number): void {
    const ready = charge >= 1;
    const charged = `${(Math.min(1, charge) * 360).toFixed(1)}deg`;
    if (this.changed(this.special, 'charge', charged)) this.special.style.setProperty('--charge', charged);
    this.setClass(this.special, 'ready', ready);
    this.setClass(this.specialHint, 'hidden', !ready);
    this.setClass(this.lowHp, 'active', hp / maxHp < 0.3 && hp > 0);
    const hpRatio = Math.max(0, Math.min(1, hp / maxHp));
    this.setWidth(this.hpFill, hpRatio);
    // La traînée claire rattrape la barre avec retard : on voit ce qu'un coup vient de coûter.
    this.setWidth(this.hpGhost, hpRatio);
    this.setClass(this.hpBar, 'low', hpRatio < 0.3);
    this.setText(this.hpLabel, `${Math.ceil(hp)} / ${maxHp}`);
    this.setWidth(this.xpFill, Math.min(1, xpRatio));
    this.setText(this.level, `Niv. ${level}`);
    this.setText(this.timer, formatTime(time));
    this.setText(this.kills, `{skull} ${kills}`);
    this.setText(this.gold, `{coin} ${Math.floor(gold)}`);
  }

  hurtFlash(): void {
    this.flash.animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' });
  }

  showLevelUp(choices: { upgrade: Upgrade; level: number }[], onPick: (upgrade: Upgrade) => void): void {
    this.cards.replaceChildren();
    choices.forEach(({ upgrade, level }, index) => {
      const isWeapon = upgrade.id.startsWith(WEAPON_PREFIX);
      const card = make('button', `card ${isWeapon ? 'weapon' : 'passive'}`);
      // Les cartes arrivent l'une après l'autre.
      card.style.setProperty('--i', String(index));
      card.append(
        make('span', 'card-tag', isWeapon ? 'Arme' : 'Passif'),
        iconElement('card-icon', upgrade.icon),
        make('span', 'card-name', upgrade.name),
        make('span', 'card-desc', upgrade.desc),
        make('span', 'card-level', level === 0 ? 'Nouveau !' : `Niv. ${level} → ${level + 1}`),
      );
      card.addEventListener('click', () => {
        this.levelUp.classList.add('hidden');
        onPick(upgrade);
      });
      this.cards.append(card);
    });
    this.levelUp.classList.remove('hidden');
  }

  /** Compte à rebours du mode Légende (0 ou moins : masqué). */
  setLegend(secondsLeft: number): void {
    const seconds = Math.ceil(secondsLeft);
    if (seconds === this.legendShown) return;
    this.legendShown = seconds;
    this.legendPill.classList.toggle('hidden', seconds <= 0);
    if (seconds > 0) this.legendPill.textContent = `{crown} Légende ${seconds} s`;
  }

  /** Bannière centrale qui s'affiche un instant (arrivée d'un boss). */
  showBanner(text: string, kind: 'boss' | 'legend' = 'boss'): void {
    this.banner.textContent = text;
    this.banner.classList.toggle('legend', kind === 'legend');
    this.banner.classList.remove('hidden', 'show');
    // Relance l'animation même si une bannière précédente est encore affichée.
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
    window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.banner.classList.add('hidden'), 2600);
  }

  /**
   * Barres de vie des boss. `x` et `y` sont en pourcentage de l'écran ; `off` indique un boss hors de l'écran,
   * dont la barre est alors ramenée au bord pour montrer d'où il vient.
   */
  setBossBars(bars: { x: number; y: number; ratio: number; off: boolean }[]): void {
    while (this.bossBars.children.length < bars.length) {
      const bar = make('div', 'boss-bar');
      bar.append(make('span', 'boss-icon', '{devil}'), make('div', 'boss-track'));
      bar.lastElementChild!.append(make('div', 'boss-fill'));
      this.bossBars.append(bar);
    }
    while (this.bossBars.children.length > bars.length) this.bossBars.lastElementChild!.remove();
    bars.forEach((b, i) => {
      const node = this.bossBars.children[i] as HTMLElement;
      node.style.left = `${b.x}%`;
      node.style.top = `${b.y}%`;
      node.classList.toggle('off', b.off);
      (node.querySelector('.boss-fill') as HTMLElement).style.width = `${Math.max(0, Math.min(1, b.ratio)) * 100}%`;
    });
  }

  /** Fait monter l'or gagné de 0 à sa valeur, et le total avec lui. */
  private countReward(node: HTMLElement, info: GameOverInfo): void {
    cancelAnimationFrame(this.rewardFrame);
    const total = this.save.gold;
    // Le texte est en morceaux : seuls les deux nombres changent à chaque image (l'icône de pièce reste en place).
    const earnedNode = make('span', '');
    const totalNode = make('span', '');
    const bonus = info.multiplier !== 1 ? ` (×${info.multiplier})` : '';
    node.replaceChildren(document.createTextNode('{coin} +'), earnedNode, document.createTextNode(`${bonus} (total `), totalNode, document.createTextNode(')'));
    const render = (earned: number) => {
      earnedNode.textContent = String(earned);
      totalNode.textContent = String(total - info.reward + earned);
    };
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (info.reward <= 0 || reduced) {
      render(info.reward);
      return;
    }
    render(0);
    const DURATION = 1000;
    const start = performance.now();
    // Laisse l'écran de fin s'afficher avant de commencer à compter.
    const tick = (now: number) => {
      const t = Math.max(0, (now - start - 350) / DURATION);
      render(countUp(0, info.reward, t));
      if (t < 1) this.rewardFrame = requestAnimationFrame(tick);
    };
    this.rewardFrame = requestAnimationFrame(tick);
  }

  showGameOver(info: GameOverInfo): void {
    // La notification d'un défi ne reste pas derrière le bilan, qui dit lui-même ce qui a été réussi.
    this.challengesUi.clearToast();
    this.written.clear();
    this.lowHp.classList.remove('active');
    const stats = el('gameover-stats');
    const reward = make('span', 'reward');
    const rows: HTMLElement[] = [
      make('span', '', `{stopwatch} ${formatTime(info.time)}`),
      make('span', '', `{skull} ${info.kills} ennemis`),
      make('span', '', `{star} Niveau ${info.level}`),
      make('span', 'stat-boss', `{devil} ${info.bossKills} boss`),
      make('span', 'stat-difficulty', `${info.difficulty.icon} ${info.difficulty.name}`),
    ];
    // Arme et pouvoir jouées, avec leur icône (dessinée), puis l'amulette s'il y en avait une.
    const weapon = weaponDef(info.weapon);
    if (weapon) {
      const row = make('span', 'stat-icon-row stat-weapon');
      row.append(iconElement('pill-icon', weapon.icon), weapon.name);
      rows.push(row);
    }
    const special = specialDef(info.special);
    if (special) {
      const row = make('span', 'stat-icon-row stat-special');
      row.append(iconElement('pill-icon', special.icon), special.name);
      rows.push(row);
    }
    const worn = info.amulet ? amuletOf(info.amulet.id) : undefined;
    if (worn && info.amulet) {
      const row = make('span', 'stat-icon-row stat-amulet');
      row.append(iconElement('pill-icon', worn.icon), `${worn.name} ×${info.amulet.level}`);
      rows.push(row);
    }
    stats.replaceChildren(...rows, reward);
    this.countReward(reward, info);
    el('best-gameover').textContent = info.isRecord
      ? 'Nouveau record !'
      : `Meilleur temps : ${formatTime(this.save.bestTime)}`;
    const done = info.challenges ?? [];
    const line = el('gameover-challenges');
    line.classList.toggle('hidden', done.length === 0);
    line.textContent = done.length === 1 ? `{trophy} Défi réussi : ${done[0]}` : `{trophy} ${done.length} défis réussis`;
    this.gameOver.classList.remove('hidden');
  }
}
