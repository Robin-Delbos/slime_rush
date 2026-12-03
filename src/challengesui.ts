/**
 * Écran des défis (menu), vue en lecture seule de la pause et petite notification de réussite en partie.
 * La logique est dans `src/challenges.ts` ; ici seulement l'affichage et les boutons. Les défis du jour et de la semaine
 * ont leur chronomètre de renouvellement (minuit, heure de Paris), qui avance chaque seconde tant qu'un écran les montre.
 */
import { countUp } from './anim';
import {
  badgeText,
  claimableCount,
  dailyViews,
  fmt,
  permanentList,
  refreshPeriods,
  rewardLabel,
  weeklyViews,
  type ChallengeView,
  type ClaimResult,
  type ClaimTab,
  type RunReport,
} from './challenges';
import type { ChestReward } from './chests';
import { icon as drawIcon, splitIcons } from './icons';
import type { SaveData } from './meta';
import { formatRemaining, msToNextDay, msToNextWeek } from './paris';

/** Durée de la montée du nombre de pièces après une récupération (ms). */
const GOLD_COUNT_TIME = 600;

export interface ChallengesHooks {
  save: SaveData;
  /** Heure de l'appareil (ms) : remplaçable pour les tests. */
  now(): number;
  /** Ouverture / fermeture d'un écran (pour le son de clic). */
  onNavigate(): void;
  /** Récupère un défi réussi (null : tout ce qui est réussi dans l'onglet `tab`). Renvoie ce qui a été versé et ouvert, ou null s'il n'y avait rien. */
  onClaim(id: string | null, tab: ClaimTab): ClaimResult | null;
  /** Lance l'ouverture plein écran des coffres gagnés. */
  showChests(rewards: ChestReward[]): void;
  /** Mesures de la partie en cours (null hors partie), pour la vue de la pause. */
  liveReport(): RunReport | null;
  /** Un écran des défis s'est ouvert ou fermé (le menu dessous se cache). */
  onVisibility(): void;
}

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Élément #${id} introuvable`);
  return node as T;
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/** Icône d'un défi : un dessin SVG complet, ou un jeton du catalogue (voir src/icons.ts). */
function iconNode(className: string, icon: string): HTMLSpanElement {
  const node = make('span', className);
  node.setAttribute('aria-hidden', 'true');
  if (icon.startsWith('<svg')) node.innerHTML = icon;
  else for (const part of splitIcons(icon)) node.append(typeof part === 'string' ? part : drawIcon(part.icon));
  return node;
}

/** « 420 / 600 », « 3 / 8 min » : la progression écrite (jamais au-delà de la cible). */
function countText(view: ChallengeView): string {
  const shown = Math.min(view.progress, view.target);
  const value = view.unit === 'min' ? String(Math.floor(shown)) : fmt(shown);
  return view.unit === 'min' ? `${value} / ${fmt(view.target)} min` : `${value} / ${fmt(view.target)}`;
}

const TOAST_TIME = 3200;

export class ChallengesUi {
  private tab: ClaimTab = 'daily';
  /** Or affiché (il monte jusqu'à l'or réel après une récupération) et animation en cours. */
  private shownGold = 0;
  private goldFrame = 0;
  private goldTarget = -1;
  /** Une récupération est en cours : l'or n'est mis à jour qu'après, une fois la révélation des coffres lancée. */
  private holdGold = false;
  private timer = 0;
  private toastQueue: ChallengeView[] = [];
  private toastBusy = false;
  private toastTimer = 0;
  /** Facteur de la durée de la notification (voir `Ui.setTimeScale`). */
  timeScale = 1;
  /** Surveille l'annonce de boss pendant qu'une pastille est affichée. */
  private toastWatch = 0;
  private toastCurrent: ChallengeView | null = null;
  readonly screen = el('overlay-challenges');
  readonly pauseScreen = el('overlay-pause-challenges');
  private list = el('challenges-list');
  private status = el('challenges-status');
  private claimAll = el<HTMLButtonElement>('btn-claim-all');
  private toastNode = el('challenge-toast');

  constructor(private hooks: ChallengesHooks) {
    el('btn-challenges').addEventListener('click', () => this.open());
    el('btn-challenges-back').addEventListener('click', () => this.close());
    el('btn-pause-challenges').addEventListener('click', () => this.openPause());
    el('btn-pause-challenges-back').addEventListener('click', () => this.closePause());
    for (const button of this.screen.querySelectorAll<HTMLElement>('.tab')) {
      button.addEventListener('click', () => {
        this.hooks.onNavigate();
        this.setTab(button.dataset.tab as ClaimTab);
      });
    }
    this.claimAll.addEventListener('click', () => this.claim(null));
  }

  get visible(): boolean {
    return !this.screen.classList.contains('hidden') || !this.pauseScreen.classList.contains('hidden');
  }

  /** Remet à jour ce qui dépend de la sauvegarde : périodes, pastilles du menu, écran ouvert. */
  refresh(): void {
    const { save } = this.hooks;
    refreshPeriods(save, this.hooks.now());
    this.setBadge(el('btn-challenges'), 'ready', claimableCount(save));
    if (!this.screen.classList.contains('hidden')) this.render();
    if (!this.pauseScreen.classList.contains('hidden')) this.renderPause();
  }

  /** Pastille chiffrée d'un bouton ou d'un onglet (aucune à zéro). */
  private setBadge(node: HTMLElement, className: string, count: number): void {
    node.classList.toggle(className, count > 0);
    node.dataset.count = badgeText(count);
  }

  /* ---------- Or ---------- */

  private writeGold(value: number): void {
    this.shownGold = value;
    this.setText(el('challenges-gold'), `{coin} ${value}`);
  }

  /**
   * Met à jour l'or de l'écran. Il monte de l'ancienne à la nouvelle valeur ; tant que la révélation des coffres couvre
   * l'écran, il attend sa fermeture pour que la montée se voie.
   */
  private updateGold(animate: boolean): void {
    const gold = this.hooks.save.gold;
    if (this.holdGold || !el('overlay-reveal').classList.contains('hidden')) return;
    if (gold === this.goldTarget && animate) return;
    window.cancelAnimationFrame(this.goldFrame);
    this.goldTarget = gold;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduced || gold <= this.shownGold) {
      this.writeGold(gold);
      return;
    }
    const from = this.shownGold;
    const start = performance.now();
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / GOLD_COUNT_TIME);
      this.writeGold(countUp(from, gold, t));
      if (t < 1) this.goldFrame = window.requestAnimationFrame(step);
    };
    this.goldFrame = window.requestAnimationFrame(step);
  }

  /* ---------- Écran du menu ---------- */

  private open(): void {
    this.hooks.onNavigate();
    this.status.textContent = '';
    this.screen.classList.remove('hidden');
    this.updateGold(false);
    this.render();
    this.startClock();
    this.hooks.onVisibility();
  }

  private close(): void {
    this.hooks.onNavigate();
    this.screen.classList.add('hidden');
    this.stopClock();
    this.hooks.onVisibility();
  }

  /** Cache les écrans (retour au menu ou lancement d'une partie). */
  hideAll(): void {
    this.screen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.stopClock();
  }

  private setTab(tab: ClaimTab): void {
    this.tab = tab;
    this.status.textContent = '';
    this.render();
  }

  /** Les tuiles d'un onglet, dans l'ordre ; `null` : un défi secret pas encore accompli. */
  private entriesOf(tab: ClaimTab): (ChallengeView | null)[] {
    const { save } = this.hooks;
    if (tab === 'daily') return dailyViews(save);
    if (tab === 'weekly') return weeklyViews(save);
    return permanentList(save);
  }

  private render(): void {
    for (const button of this.screen.querySelectorAll<HTMLElement>('.tab')) {
      const tab = button.dataset.tab as ClaimTab;
      const selected = tab === this.tab;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-selected', String(selected));
      this.setBadge(button, 'alert', claimableCount(this.hooks.save, tab));
    }
    this.screen.dataset.tab = this.tab;
    this.list.replaceChildren(...this.entriesOf(this.tab).map((view) => (view ? this.card(view, true) : this.secretSlot())));
    // Sa place reste réservée quand il ne sert pas : rien ne bouge d'un onglet à l'autre.
    this.claimAll.classList.toggle('invisible', claimableCount(this.hooks.save, this.tab) < 2);
    this.updateGold(true);
    this.updateTimers();
  }

  /** La tuile d'un défi secret pas encore accompli : elles sont toutes identiques et ne disent rien du défi. */
  private secretSlot(): HTMLElement {
    const box = make('div', 'challenge secret secret-slot');
    const body = make('div', 'challenge-body');
    body.append(make('strong', 'challenge-title', 'Défi secret'), make('span', 'challenge-text', 'Un défi secret reste à accomplir.'));
    const head = make('div', 'challenge-head');
    head.append(iconNode('challenge-icon', '{secret}'), body);
    box.append(head);
    return box;
  }

  /** La mention « Secret » d'un défi secret accompli. */
  private secretMark(): HTMLElement {
    const mark = make('span', 'challenge-secret');
    mark.append(iconNode('challenge-secret-icon', '{secret}'), make('span', '', 'Secret'));
    return mark;
  }

  /** Une carte de défi : icône, titre, consigne, barre de progression, récompense et bouton Récupérer. */
  private card(view: ChallengeView, interactive: boolean): HTMLElement {
    const box = make('div', 'challenge');
    box.dataset.id = view.id;
    if (view.done) box.classList.add('done');
    if (view.claimed) box.classList.add('claimed');
    if (view.locked) box.classList.add('locked');
    const body = make('div', 'challenge-body');
    const name = make('strong', 'challenge-title', view.title);
    const text = make('span', 'challenge-text', view.text);
    const bar = make('div', 'challenge-bar');
    const fill = make('div', 'challenge-fill');
    fill.style.width = `${(Math.min(1, view.progress / view.target) * 100).toFixed(1)}%`;
    bar.append(fill, make('span', 'challenge-count', countText(view)));
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(view.target));
    bar.setAttribute('aria-valuenow', String(Math.min(view.progress, view.target)));
    body.append(name, text, bar);
    if (view.family === 'hidden') {
      box.classList.add('secret');
      body.prepend(this.secretMark());
    }
    const side = make('div', 'challenge-side');
    side.append(make('span', 'challenge-reward', rewardLabel(view.reward)));
    if (view.claimed) {
      side.append(make('span', 'challenge-state', 'Récupéré'));
    } else if (view.done && interactive) {
      const button = make('button', 'btn btn-small challenge-claim', 'Récupérer');
      button.addEventListener('click', () => this.claim(view.id));
      side.append(button);
    } else if (view.locked) {
      side.append(iconNode('challenge-lock', '{lock}'), make('span', 'challenge-state', view.locked));
    }
    const head = make('div', 'challenge-head');
    head.append(iconNode('challenge-icon', view.icon), body);
    box.append(head, side);
    return box;
  }

  private claim(id: string | null): void {
    this.holdGold = true;
    const got = this.hooks.onClaim(id, this.tab);
    this.holdGold = false;
    if (!got) return;
    this.status.textContent = got.coins > 0 ? `+${fmt(got.coins)} pièces` : '';
    // Les coffres d'abord : tant qu'ils couvrent l'écran, l'or attend, puis monte à leur fermeture.
    if (got.rewards.length > 0) this.hooks.showChests(got.rewards);
    this.refresh();
  }

  /* ---------- Chronomètres ---------- */

  private startClock(): void {
    this.stopClock();
    this.timer = window.setInterval(() => this.tickClock(), 1000);
  }

  private stopClock(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
  }

  /** Une fois par seconde : met à jour les compte à rebours et renouvelle les listes quand minuit passe. */
  private tickClock(): void {
    const { save } = this.hooks;
    const before = `${save.challenges.daily.key}|${save.challenges.weekly.key}`;
    refreshPeriods(save, this.hooks.now());
    if (before !== `${save.challenges.daily.key}|${save.challenges.weekly.key}`) this.refresh();
    else this.updateTimers();
  }

  private updateTimers(): void {
    const now = this.hooks.now();
    const day = `{stopwatch} Nouveaux défis dans ${formatRemaining(msToNextDay(now))}`;
    const week = `{stopwatch} Nouveaux défis dans ${formatRemaining(msToNextWeek(now))}`;
    const timer = el('challenges-timer');
    timer.classList.toggle('hidden', this.tab === 'permanent');
    this.setText(timer, this.tab === 'weekly' ? week : day);
    this.setText(el('pc-daily-timer'), day);
    this.setText(el('pc-weekly-timer'), week);
  }

  /** Écrit un texte seulement s'il change (le jeton d'icône est remplacé par un dessin : ne pas le recréer sans raison). */
  private setText(node: HTMLElement, text: string): void {
    if (node.dataset.raw === text) return;
    node.dataset.raw = text;
    node.replaceChildren();
    for (const part of splitIcons(text)) node.append(typeof part === 'string' ? part : drawIcon(part.icon));
  }

  /* ---------- Vue de la pause ---------- */

  private openPause(): void {
    this.hooks.onNavigate();
    this.pauseScreen.classList.remove('hidden');
    this.renderPause();
    this.startClock();
  }

  closePause(): void {
    if (this.pauseScreen.classList.contains('hidden')) return;
    this.pauseScreen.classList.add('hidden');
    if (this.screen.classList.contains('hidden')) this.stopClock();
  }

  /** Quotidiens et hebdomadaires en lecture seule, avec la progression de la partie en cours. */
  private renderPause(): void {
    const { save } = this.hooks;
    const live = this.hooks.liveReport() ?? undefined;
    el('pc-daily-list').replaceChildren(...dailyViews(save, live).map((v) => this.card(v, false)));
    el('pc-weekly-list').replaceChildren(...weeklyViews(save, live).map((v) => this.card(v, false)));
    this.updateTimers();
  }

  /* ---------- Notification en partie ---------- */

  /** Une petite pastille en haut de l'écran, le temps de la lire ; les suivantes attendent leur tour. */
  toast(view: ChallengeView): void {
    this.toastQueue.push(view);
    if (!this.toastBusy) this.nextToast();
  }

  /** L'annonce de boss est affichée : elle passe avant la pastille, qui attend sa disparition pour ne rien recouvrir. */
  private bannerShown(): boolean {
    const banner = document.getElementById('banner');
    return !!banner && !banner.classList.contains('hidden');
  }

  private nextToast(): void {
    window.clearInterval(this.toastWatch);
    const view = this.toastQueue.shift();
    if (!view) {
      this.toastBusy = false;
      this.toastCurrent = null;
      this.toastNode.classList.remove('show');
      return;
    }
    this.toastBusy = true;
    if (this.bannerShown()) {
      this.toastQueue.unshift(view);
      this.toastNode.classList.remove('show');
      this.toastTimer = window.setTimeout(() => this.nextToast(), 250);
      return;
    }
    this.toastCurrent = view;
    this.toastNode.replaceChildren(iconNode('toast-icon', '{trophy}'));
    const text = make('span', 'toast-text');
    text.append(make('strong', '', 'Défi réussi'), document.createTextNode(` : ${view.title}`));
    this.toastNode.append(text, make('span', 'toast-hint', 'À récupérer au menu'));
    // Redémarre l'animation d'arrivée.
    this.toastNode.classList.remove('show');
    void this.toastNode.offsetWidth;
    this.toastNode.classList.add('show');
    this.toastTimer = window.setTimeout(() => this.nextToast(), TOAST_TIME * this.timeScale);
    // Une annonce de boss arrive pendant que la pastille est là : la pastille s'efface et reviendra après l'annonce.
    this.toastWatch = window.setInterval(() => {
      if (!this.toastCurrent || !this.bannerShown()) return;
      window.clearTimeout(this.toastTimer);
      this.toastQueue.unshift(this.toastCurrent);
      this.nextToast();
    }, 150);
  }

  /** Efface la notification et la file d'attente (nouvelle partie, retour au menu). */
  clearToast(): void {
    window.clearTimeout(this.toastTimer);
    window.clearInterval(this.toastWatch);
    this.toastCurrent = null;
    this.toastQueue = [];
    this.toastBusy = false;
    this.toastNode.classList.remove('show');
  }
}
