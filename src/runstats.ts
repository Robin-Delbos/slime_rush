/**
 * Mesures d'une partie pour les défis (sans affichage, testable sous Node) : ennemis tués par arme ou par pouvoir, boss,
 * lancers de pouvoir, double boss, blessures... Alimentées par `Run` ; lues par `src/challenges.ts` (`makeReport`).
 * Aucune allocation par image : tout se met à jour par événement (une mort, un lancer, une blessure).
 */

/** Deux boss tués en autant de secondes (ou moins) font un « double boss ». */
export const DOUBLE_BOSS_WINDOW = 30;
/** Fenêtre glissante des « N ennemis en 2 minutes ». */
export const KILL_WINDOW = 120;
/** « Être touché 10 fois au plus » : à la 11e blessure, le temps « sans être touché de trop » s'arrête. */
export const HURT_LIMIT = 10;
/** « Grand souffle » : ennemis qu'un seul lancer d'Explosion doit tuer. */
export const BIG_BLAST_KILLS = 50;

export class RunStats {
  kills = 0;
  bossKills = 0;
  /** Ennemis tués par la dernière source qui les a touchés (identifiant d'arme ou de pouvoir). */
  killsBy: Record<string, number> = {};
  bossKillsBy: Record<string, number> = {};
  /** Lancers de pouvoir, au total et par pouvoir. */
  casts = 0;
  castsBy: Record<string, number> = {};
  /** Meilleur nombre d'ennemis touchés par un seul lancer, par pouvoir. */
  maxHits: Record<string, number> = {};
  /** Lancers d'Explosion qui ont tué au moins `BIG_BLAST_KILLS` ennemis. */
  bigBlasts = 0;
  /** Ennemis gelés par le Gel (au total). */
  frozen = 0;
  /** PV réellement rendus par la Régénération. */
  healed = 0;
  /** Deux boss tués à `DOUBLE_BOSS_WINDOW` secondes ou moins l'un de l'autre. */
  doubleBoss = 0;
  /** Plus grand nombre d'ennemis tués sur `KILL_WINDOW` secondes glissantes. */
  bestWindow = 0;
  hurts = 0;
  /** Temps de jeu de la 11e blessure (Infinity tant qu'elle n'est pas arrivée). */
  hurtLimitAt = Infinity;

  /** Boss tué qui attend un second boss dans la fenêtre (null : aucun). */
  private pendingBossAt: number | null = null;
  /** Instants des morts dans la fenêtre glissante (file : on lit depuis `head`). */
  private times: number[] = [];
  private head = 0;

  reset(): void {
    this.kills = 0;
    this.bossKills = 0;
    this.killsBy = {};
    this.bossKillsBy = {};
    this.casts = 0;
    this.castsBy = {};
    this.maxHits = {};
    this.bigBlasts = 0;
    this.frozen = 0;
    this.healed = 0;
    this.doubleBoss = 0;
    this.bestWindow = 0;
    this.hurts = 0;
    this.hurtLimitAt = Infinity;
    this.pendingBossAt = null;
    this.times.length = 0;
    this.head = 0;
  }

  /** Un ennemi vient de mourir (`source` : dernière arme ou pouvoir qui l'a touché, vide si inconnue) à `time` secondes de jeu. */
  noteKill(source: string, boss: boolean, time: number): void {
    this.kills++;
    if (source) this.killsBy[source] = (this.killsBy[source] ?? 0) + 1;
    if (boss) {
      this.bossKills++;
      if (source) this.bossKillsBy[source] = (this.bossKillsBy[source] ?? 0) + 1;
      // Le boss en attente fait équipe avec celui-ci s'il est assez proche ; sinon celui-ci prend sa place.
      if (this.pendingBossAt !== null && time - this.pendingBossAt <= DOUBLE_BOSS_WINDOW) {
        this.doubleBoss++;
        this.pendingBossAt = null;
      } else {
        this.pendingBossAt = time;
      }
    }
    this.times.push(time);
    while (time - this.times[this.head] >= KILL_WINDOW) this.head++;
    const inWindow = this.times.length - this.head;
    if (inWindow > this.bestWindow) this.bestWindow = inWindow;
    // On referme la file de temps en temps pour qu'elle ne grossisse pas toute la partie.
    if (this.head > 2048) {
      this.times = this.times.slice(this.head);
      this.head = 0;
    }
  }

  /**
   * Un pouvoir vient d'être lancé : `hits` ennemis touchés (gelés pour le Gel), `healed` PV rendus, `kills` ennemis tués sur
   * le coup (Explosion). La Ruée compte ses touchés à son arrivée.
   */
  noteCast(id: string, hits: number, healed: number, kills = 0): void {
    this.casts++;
    if (id === 'blast' && kills >= BIG_BLAST_KILLS) this.bigBlasts++;
    this.castsBy[id] = (this.castsBy[id] ?? 0) + 1;
    if (hits > (this.maxHits[id] ?? 0)) this.maxHits[id] = hits;
    if (id === 'freeze') this.frozen += hits;
    this.healed += healed;
  }

  /** La Ruée vient de s'achever : les ennemis qu'elle a traversés. */
  noteDashHits(hits: number): void {
    if (hits > (this.maxHits.dash ?? 0)) this.maxHits.dash = hits;
  }

  /** Le héros vient d'être touché, `time` secondes après le début de sa partie. */
  noteHurt(time: number): void {
    this.hurts++;
    if (this.hurts > HURT_LIMIT && this.hurtLimitAt === Infinity) this.hurtLimitAt = time;
  }
}
