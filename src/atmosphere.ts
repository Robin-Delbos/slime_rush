/**
 * Ambiance du ciel et de la lumière : une seule, le « Matin clair », quelle que soit la difficulté (les ambiances plus sombres
 * gênaient la lecture du jeu). Données pures (couleurs en 0xRRGGBB) ; `World` les applique à la scène.
 */
export interface Atmosphere {
  /** Haut et bas du dégradé de ciel. */
  skyTop: number;
  skyBottom: number;
  /** Brume lointaine (proche de la couleur de l'horizon). */
  fog: number;
  /** Soleil : couleur et intensité. */
  sun: number;
  sunIntensity: number;
  /** Lumière ambiante : ciel, sol et intensité. */
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
}

export const ATMOSPHERE: Atmosphere = {
  skyTop: 0x4ea8ff,
  skyBottom: 0xd2f0ff,
  fog: 0xd2f0ff,
  sun: 0xfff6e0,
  sunIntensity: 2.0,
  hemiSky: 0xffffff,
  hemiGround: 0x8ad063,
  hemiIntensity: 1.2,
};
