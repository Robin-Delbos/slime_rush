---
titre: Équilibrage des pouvoirs spéciaux
type: feature
portée: complète
statut: implémentée
date: 2026-11-27
version-cible: 0.10.0 (les pouvoirs au choix ne sont pas encore publiés : même version)
---

# Équilibrage des pouvoirs spéciaux

## 1. Demande

> Avant de publier une nouvelle version (et donc de commit push), je souhaiterais faire une dernière mise à jour : l'équilibrage des armes et des pouvoirs spéciaux. Commençons par les pouvoirs spéciaux.

> Foudre en chaîne : Touche 30 ennemis. Gel : Leur couleur doit être encore plus visible (plus bleu). Ruée : La portée doit être plus grande (couloir de 3 à 12 de long par exemple). Rayon dévastateur : Les dégâts doivent être plus élevés (x20).

Retours sur les propositions (2026-11-27) :

> J'aime bien l'idée que mon pouvoir se recharge quand je tue des ennemis ce qui pousse à prendre des risques. Mais le fait de mettre un délai va à l'opposé de cette idée. Si on enlève le délai, je ne changerais pas les réglages de la régénération. Les pouvoirs ont des fonctions différentes, ce n'est pas grave s'ils ne tuent pas le même nombre d'ennemis par lancer (explosion : dégâts bruts sur ennemis collés, foudre : dégâts bruts sur ennemis dispersés, gel : contrôler la foule, régénération : survivre, ruée : s'échapper en infligeant un peu de dégât, rayon : dégâts très importants concentrés en un point, efficace sur les boss). Donc je ne changerais pas les dégâts et la largeur de ruée. Le héros serait intouchable pendant le temps de la ruée. Pour le rayon, j'augmenterais les dégâts à x40 sans toucher à la largeur, le but est vraiment d'avoir un boss killer. Pour le reste, c'est ok.

> 1. Non (pas de blocage de la recharge pendant le gel). Est-ce qu'on pourrait réduire la durée du gel à 3 secondes par exemple ? 2. Ok pour 5 (rayon de l'Explosion). 3. On peut garder cette marge de 0,15 s après son arrivée. Passe le nombre de cibles pour la foudre à 40.

> 1. Finalement le temps pendant lequel les ennemis sont étourdis ne change pas grand chose. Remets ce temps à 4 secondes et change le rayon à 6. Pour rester cohérent change également le rayon de l'explosion à 4. 2. Garde une portée de 12 et garde le fait que la ruée va jusqu'au point touché.

## 2. Contexte et problème

Valeurs dans `src/specials.ts` ; la jauge (30 ou 40 points d'XP d'ennemis tués) est dans `src/specialData.ts`, remplie par `Run.update`.

- La Foudre est plafonnée à 10 cibles : elle ne profite pas des foules.
- Le Gel couvre une large zone (rayon 8). Sa teinte (multipliée aux couleurs du modèle) laisse un slime verdâtre.
- La Ruée est courte (8 au plus).
- Le Rayon, mythique, ne se distingue pas assez contre les boss.

## 3. Objectif et hors périmètre

- **Objectif** : chaque pouvoir a un rôle net (voir la demande).
- **Hors périmètre** : aucun délai de recharge ni blocage de la jauge ; jauges (30 / 40), prix et chances des coffres inchangés ; durée du Gel (4 s) et Régénération inchangées ; armes (demande suivante).

## 4. Comportement attendu

| Pouvoir | Rôle | Actuel → nouveau |
|---|---|---|
| Explosion | dégâts bruts, ennemis groupés | rayon 5 → **4** (×8 et recul inchangés) |
| Foudre en chaîne | dégâts bruts, ennemis dispersés | cibles 10 → **40** ; dégâts ×7 → **×8** (sauts de 6 inchangés) |
| Gel | contrôler la foule | rayon 8 → **6** ; nouvelle apparence gelée (4 s, ×2, boss à demi-vitesse : inchangés) |
| Régénération | survivre | inchangé (35 %) |
| Ruée | s'échapper en blessant un peu | portée 3–8 → **3–12** ; durée 0,3 s, intouchable 0,45 s au total, ×5 et largeur : inchangés |
| Rayon dévastateur | tueur de boss | dégâts ×10 → **×40** (longueur 14, largeur 2 : inchangées) |

- **Apparence gelée** : l'ennemi gelé (boss compris) est d'un **bleu glace uni** (ses couleurs ne transparaissent plus), avec un **disque bleu au sol** ; touché, il s'éclaire en bleu clair et non en blanc. Il retrouve ses couleurs au dégel.
- **Ruée** : elle va toujours jusqu'au point touché, borné entre 3 et 12. Tout ennemi sur le trajet est touché, quelle que soit la cadence d'images (elle est plus rapide : 40 unités/s).
- **Foudre** : l'éclair se voit jusqu'à la dernière des 40 cibles.

## 5. Critères d'acceptation

- [x] CA1 : la Foudre frappe jusqu'à 40 ennemis distincts, à ×8 les dégâts du héros.
- [x] CA2 : le Gel a un rayon de 6 et dure 4 s ; les ennemis repartent ensuite.
- [x] CA3 : un ennemi gelé, boss compris, est dessiné en bleu glace uni avec un disque bleu, y compris quand il est touché, puis normalement après le dégel.
- [x] CA4 : la Ruée parcourt 12 au plus et 3 au moins ; le héros est intouchable 0,45 s.
- [x] CA5 : la Ruée touche chaque ennemi de son couloir, une seule fois, même avec des images de 0,05 s.
- [x] CA6 : le Rayon inflige ×40 les dégâts du héros, sur la même zone qu'avant.
- [x] CA7 : l'effet de la Foudre est visible sur les 40 cibles.
- [x] CA8 : l'Explosion a un rayon de 4.
- [x] CA9 : la Régénération, les jauges et les prix ne changent pas.

## 6. Conception

- **Fichiers touchés** :
  - `src/specials.ts` : `CHAIN_MAX`, `CHAIN_DAMAGE`, `FREEZE_RADIUS`, `SPECIAL_RADIUS`, `DASH_DISTANCE`, `BEAM_DAMAGE` ; `Dash.step` teste le **segment parcouru** pendant l'image et non la seule position d'arrivée.
  - `src/enemies.ts` : couleur d'instance négative pour un gelé, que le matériau (retouche d'une ligne du shader) prend à la place des couleurs du modèle ; disques au sol instanciés, dessinés seulement pendant un gel.
  - `src/effects.ts` (`lightning`) : moins de particules par cible, et des places réservées à la Foudre au-delà du plafond de 400.
  - `src/game.ts` : `showSpecial` appelle `lightning` ; le débogage donne la position à l'écran des ennemis et des PV au choix à ceux qu'il fait apparaître.
- **Données et sauvegarde** : rien.
- **Interface** : aucun texte ni icône à changer.
- **Alternatives écartées** : délai minimal entre deux lancers ; pas de recharge pendant le gel (refusés) ; Gel plus court ou jauge plus grande (écartés : peu d'effet) ; teinte plus forte (reste multipliée à la couleur du modèle) ; second jeu de maillages pour les gelés (jusqu'à 48 appels de dessin en plus, contre 1 retenu).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2, CA6, CA8, CA9 | valeurs et effets | `tests/specials.test.ts` |
| CA3 | un ennemi gelé prend la couleur glace et son disque, puis revient | `tests/specials.test.ts` |
| CA3 | couleur relevée sur la capture avant, pendant et après un Gel | `tests/e2e/run.mjs --only=specials` |
| CA4, CA5 | distances, bouclier, grandes images | `tests/specials.test.ts` |
| CA7 | particules sur chacune des 40 cibles, effets saturés | `tests/specials.test.ts` |
| CA1, CA7 | 40 ennemis tués d'un éclair, capture | `tests/e2e/run.mjs --only=specials` |

## 8. Points d'attention du projet

- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (un seul appel de dessin en plus, pendant un gel seulement)
- [x] Le niveau 100 n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

Aucune.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0 (avec les fonctionnalités non commitées)
- **Journal des nouveautés** : dans l'entrée 0.10.0, « changé » : « L’explosion couvre une zone un peu plus petite. » (les autres pouvoirs sont nouveaux dans cette version)
- **Docs à mettre à jour** : tableau des pouvoirs du `README.md` (fait)
- **Reste à faire au commit** : version 0.10.0 et sa ligne dans le journal des nouveautés

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-27
- **Remarques de l'utilisateur** : « validé »
