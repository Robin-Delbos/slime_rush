/**
 * Source d'aléatoire de la simulation. Les tests la remplacent par un générateur
 * à graine fixe pour obtenir des parties reproductibles.
 */
let source: () => number = Math.random;

export function random(): number {
  return source();
}

export function rand(min: number, max: number): number {
  return min + source() * (max - min);
}

/** Générateur déterministe indépendant (mulberry32) : même graine, même suite, sans toucher à l'aléatoire de la simulation. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Graine neuve (entier sur 32 bits) pour la carte d'une partie. Tirée de `Math.random` directement, sans passer par la source de la
 * simulation : elle ne consomme rien de la suite seedée par `seedRandom` et n'en dépend pas non plus.
 */
export function freshSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

/** Remplace l'aléatoire de la simulation par un générateur déterministe. */
export function seedRandom(seed: number): void {
  source = makeRng(seed);
}

export function resetRandom(): void {
  source = Math.random;
}
