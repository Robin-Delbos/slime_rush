---
titre: Coffres, tirage des pouvoirs exclusifs
type: feature
portée: mineure
statut: implémentée
date: 2026-12-01
version-cible: 0.11.0
---

# Coffres, tirage des pouvoirs exclusifs

## 1. Demande

> Revoir les tirages dans les coffres : 2 pouvoirs dans les coffres à 1% -> 1% d'avoir un des deux pouvoirs puis 1% d'avoir le manquant.

## 4. Comportement attendu

Aujourd'hui, chaque pouvoir de coffre (Ruée, Rayon dévastateur) a sa tranche fixe de 0,5 %. Une fois l'un trouvé, sa tranche donne des pièces et l'autre reste à 0,5 % (décision de la spec 001, remplacée ici).

| Pouvoirs de coffre possédés | Aujourd'hui | Demandé |
|---|---|---|
| aucun | 1 % (0,5 % chacun) | 1 % (0,5 % chacun) |
| un | 0,5 % pour le manquant | **1 % pour le manquant** |
| les deux | 0 % (pièces) | 0 % (pièces) |

- La tranche « pouvoir » reste de 1 % et ne bouge pas dans le tirage ; le pouvoir est choisi au hasard **parmi les manquants**, comme pour les héros exclusifs.
- Un pouvoir déjà obtenu ne ressort jamais ; avec les deux, la tranche donne des pièces.
- Les autres chances ne changent pas (arme, héros, amulette, apparence, pièces). Le tableau affiché dans le jeu (« Pouvoir spécial exclusif · 1 % ») et sa note restent tels quels.
- Technique : la chance par pouvoir (`chestChance`, `CHEST_SPECIAL_CHANCE`) disparaît au profit d'une seule valeur `CHEST_ODDS.special = 0.01` (`src/chests.ts`, `src/specialData.ts`).
- Docs : `README.md` (tableaux des pouvoirs et des coffres).
- Journal des nouveautés (0.11.0), « changé » : « Coffres : après avoir trouvé un des deux pouvoirs exclusifs, la chance d'obtenir l'autre passe de 0,5 % à 1 %. »
- Commit `feat`, version 0.10.0 → 0.11.0.

## 5. Critères d'acceptation

- [x] CA1 : sans aucun pouvoir de coffre, un coffre en donne un avec 1 % de chances, la Ruée et le Rayon avec la même probabilité.
- [x] CA2 : avec un des deux, un coffre donne le manquant avec 1 % de chances, et jamais celui déjà possédé.
- [x] CA3 : avec les deux, la tranche des pouvoirs donne des pièces.
- [x] CA4 : les autres chances et le tableau affiché sont inchangés.
- [x] CA5 : le journal des nouveautés annonce le changement.

Tests : `tests/chests.test.ts` (CA1 à CA4, les tests des tranches fixes sont réécrits), `tests/specials.test.ts` (champ `chestChance` retiré), `tests/changelog.test.ts` (CA5). Pas de nouveau scénario navigateur : rien ne change à l'écran.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-01
- **Remarques de l'utilisateur** : aucune (« validé »).
