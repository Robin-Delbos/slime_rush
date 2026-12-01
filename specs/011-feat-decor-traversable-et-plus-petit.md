---
titre: Décor traversable (plus d'obstacles) et gros éléments plus petits
type: feature
portée: complète
statut: implémentée
date: 2026-11-26
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Décor traversable (plus d'obstacles) et gros éléments plus petits

> **Remplacée en partie par la spec 012** : les plafonds de taille de 4.2 sont relevés (rochers plus larges) et les buissons, troncs couchés et tas de bûches sont supprimés ; le décor reste purement décoratif.

Revient sur une partie des specs 008 et 009 (solidité des obstacles, buissons ralentissants), à la demande du propriétaire après essai en jeu. La carte qui change à chaque partie (spec 010) est conservée.

## 1. Demande

> Je me suis déjà retrouvé bloqué et je n'ai pas trouvé ça amusant car je ne voyais pas l'obstacle avec tous les ennemis autour. Je pense que l'on peut rendre tous les obstacles décoratif. Par contre, il faudrait que les gros obstacles (rochers, souches, buissons, arbres coupé) soient prennent moins de place à l'écran pour qu'on comprenne qu'on peut passer à travers.
> On garde le fait que le décors change à chaque partie.

## 2. Contexte et problème

- **Blocage** : depuis les specs 008 et 009, rochers, piles de pierres, souches, troncs et tas de bûches sont solides pour le héros (`Player.obstacles`, `Player.collide`, `Dash.step`) et pour les ennemis terrestres (`Enemies.obstacles`, `keepOutOfObstacles`, contournement `detour`, plafond `OBSTACLE_RADIUS_MAX`). Les buissons ralentissent de moitié (`BUSH_SLOW`, `Player.slows`, `Enemies.slows`).
- **Observé par le propriétaire** : le héros se retrouve bloqué sans voir l'obstacle, caché par la horde ; ce n'est pas amusant. C'est le risque que j'avais signalé (mourir à cause du terrain) : les tirs et pouvoirs ignorent les obstacles, ils ne servent donc pas d'abri, et leur seul apport était visuel.
- **Taille actuelle des gros éléments** (mesure sur la carte de graine 7340211, taille réelle des formes ; le héros mesure 1,9 de haut et 0,9 de large) :

| Élément | Hauteur | Largeur (ou longueur) |
|---|---|---|
| **Buisson** | 0,83 à **1,98** | 1,79 à **3,27** |
| Tronc couché | 0,39 à 0,67 | 1,46 à 2,26 |
| Tas de bûches | 0,40 à 0,67 | 1,07 à 1,46 |
| Souche | 0,34 à 0,64 | 0,98 à 1,57 |
| Rocher plat | 0,23 à 0,50 | 0,86 à 1,70 |
| Rocher rond | 0,27 à 0,67 | 0,65 à 1,33 |
| Rocher moussu | 0,33 à 0,75 | 0,71 à 1,20 |
| Rocher anguleux | 0,37 à 0,81 | 0,52 à 1,07 |
| Pile de pierres | 0,25 à 0,38 | 0,66 à 1,04 |

  Les **buissons** sont de loin les plus grands : jusqu'à la hauteur du héros et plus de trois fois sa largeur, d'où l'impression d'obstacle massif qui masque ce qui se passe derrière.

## 3. Objectif et hors périmètre

- **Objectif** : le héros et les ennemis se déplacent librement partout ; les gros éléments sont **purement décoratifs** et assez petits pour qu'on comprenne tout de suite qu'on peut passer à travers.
- **Hors périmètre** :
  - la carte différente à chaque partie (spec 010), conservée telle quelle ;
  - les arbres de la forêt (derrière la clôture, hors de portée : inchangés), les petits éléments (herbe, fougères, fleurs, champignons, cailloux, branches) ;
  - les types, les quantités et la palette du décor ; l'ombre de la clôture ; le sol.

## 4. Comportement attendu

### 4.1 Plus aucun obstacle
- **Le héros** traverse tous les éléments du décor, sans être arrêté ni ralenti, à la marche comme pendant la Ruée.
- **Les ennemis** (terrestres, chauves-souris, boss) aussi : plus de glissement le long des rochers, plus de contournement, plus de rayon plafonné contre les obstacles.
- **Les buissons ne ralentissent plus** personne (le raisonnement est le même : un ralentissement invisible dans la horde est un piège ; voir Q1).
- Tirs, pouvoirs et gemmes : inchangés (ils ignoraient déjà le décor).
- Le code correspondant est **retiré**, pas seulement désactivé : `ObstacleGrid`, `Player.obstacles`/`slows`/`collide`, `Enemies.obstacles`/`slows`/`keepOutOfObstacles`/`detour`/`side`, `OBSTACLE_RADIUS_MAX`, `EnemyType.ignoresObstacles`, `BUSH_SLOW`, les cercles d'obstacle et de ralentissement de `generateDecor`, la notion d'élément « solide » et l'écart de 1,2 entre solides.

### 4.2 Gros éléments plus petits
- **Cibles de taille** (taille réelle à l'écran, hauteur × largeur ; le héros : 1,9 × 0,9). Tous les gros éléments sont **à hauteur de genou du héros ou moins** et **pas plus larges que lui** (sauf les troncs couchés, longs mais fins) :

| Élément | Hauteur max | Largeur max |
|---|---|---|
| Buisson | 0,5 | 1,0 |
| Rochers (rond, moussu, anguleux) | 0,4 | 0,9 |
| Rocher plat | 0,3 | 1,0 |
| Souche | 0,4 | 0,8 |
| Pile de pierres | 0,3 | 0,8 |
| Tronc couché | 0,3 | longueur 1,6, largeur 0,5 |
| Tas de bûches | 0,4 | 0,9 |

  C'est environ **40 % de moins** pour les rochers, souches et bûches, et **60 à 70 % de moins** pour les buissons (de 3,3 à 1,0 de large, de 2,0 à 0,5 de haut).
- **Mêmes formes et mêmes couleurs** : seule l'échelle change (et un buisson plus aplati). Les ombres de contact suivent la taille (un disque plus petit sous chaque élément).
- **Mêmes quantités** : les éléments plus petits laissent simplement plus de sol visible. Le cercle d'encombrement (qui sert encore à ne pas superposer deux gros éléments, marge de 0,3) suit la nouvelle taille.
- **Zone de départ** dégagée : conservée (le héros ne démarre pas sur un élément).

## 5. Critères d'acceptation

- [x] **CA1** : le héros marche à travers n'importe quel élément du décor, à pleine vitesse, sans être repoussé, à la marche comme à la Ruée (test sur une carte réelle : un trajet droit au travers de la position de chaque gros élément n'est ni dévié ni ralenti).
- [x] **CA2** : les ennemis ordinaires, chauves-souris et boss marchent en ligne droite à travers le décor (aucune déviation, aucun ralentissement) ; les buissons ne ralentissent plus personne.
- [x] **CA3** : taille mesurée sur les formes réelles (hauteur et largeur après échelle, sur 200 graines) : aucun gros élément ne dépasse les cibles du tableau de 4.2, aucun n'est plus haut que le genou du héros.
- [x] **CA4** : aucune superposition des gros éléments (marge de 0,3), zone de départ dégagée, palette, nombre d'éléments omis faible : les règles du décor qui restent valables tiennent sur 200 graines et les deux densités.
- [x] **CA5** : le code d'obstacles est retiré : plus de `ObstacleGrid`, `collide`, `slows`, `keepOutOfObstacles`, `ignoresObstacles`, `BUSH_SLOW` dans `src/` ; la carte reste différente à chaque partie (spec 010 : `freshSeed`, `newMap`, libération de l'ancienne carte).
- [x] **CA6** : budget de dessin inchangé ou meilleur (mesure `--only=decor`) ; remplacement de la carte toujours sous 400 ms processeur ×4 ; aucune erreur dans la console.
- [ ] **CA7** : revue visuelle du propriétaire sur la capture : on comprend qu'on peut passer à travers (CA de lisibilité, comme CA7 de la spec 008).

## 6. Conception

- **`src/decor.ts`** : retirer `ObstacleGrid`, `Circle` (s'il n'est plus utilisé), `BUSH_SLOW`, `GAP_SOLID`, `SOLID_KINDS`, `BigItem.solid`, `DecorLayout.obstacles`/`slows` ; garder `GAP_BIG` (0,3, anti-superposition visuelle). Les intervalles d'échelle (`FOOT`) sont réduits d'après le tableau de 4.2 (je les ajuste en mesurant, pas à l'œil : le test de CA3 fait foi) ; le buisson reçoit aussi un étirement vertical plus faible.
- **`src/decorgeo.ts`** : formes inchangées ; le buisson est un peu aplati si les échelles seules ne suffisent pas.
- **`src/decorscene.ts`, `src/world.ts`** : plus de grilles d'obstacles (`obstacles`, `slows`) ; `newMap` et la libération restent.
- **`src/player.ts`, `src/specials.ts`, `src/enemies.ts`, `src/game.ts`** : retrait du câblage (voir 4.1).
- **Tests** : supprimer `tests/obstacles.test.ts` et les tests de `tests/decor.test.ts` qui portent sur les obstacles, `ObstacleGrid` et le héros bloqué ; ajouter les tests de CA1 à CA5 (passage libre du héros, de la Ruée et des ennemis à travers les positions réelles du décor ; tailles mesurées sur les formes réelles) ; adapter `tests/e2e/run.mjs` (`--only=decor`) : captures avant/après de la taille des éléments, budget de dessin, plafond de remplacement de la carte.
- **Documentation** : README et CLAUDE.md décrivent aujourd'hui des obstacles solides et des buissons ralentissants : ces passages sont **réécrits** (décor purement décoratif, avec la raison : bloqué sans voir l'obstacle dans la horde, décision du propriétaire) ; les specs 008 et 009 reçoivent une note « remplacée en partie par la spec 011 ».
- **Alternatives écartées** :
  - garder la solidité pour les ennemis seulement (proposée, non retenue : sans effet sur le jeu, et la complexité reste) ;
  - garder des obstacles mais mieux les montrer (contour, couleur) : le problème est qu'on est bloqué, pas seulement qu'on ne voit pas ;
  - réduire seulement les buissons : les rochers, souches et bûches restent des « choses sur lesquelles on pense buter » ; le propriétaire demande de réduire tous les gros éléments.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | héros (marche et Ruée) traversant les positions de gros éléments d'une carte réelle : trajet identique à celui sans décor | `tests/decor.test.ts` (ou `tests/run.test.ts`) |
| CA2 | ennemis de tout type en ligne droite à travers le décor ; plus de ralentissement dans un buisson | `tests/decor.test.ts` |
| CA3 | hauteur et largeur mesurées sur les formes réelles, 200 graines | `tests/decor.test.ts` |
| CA4 | règles du décor restantes sur 200 graines, deux densités | `tests/decor.test.ts` |
| CA5 | absence du code d'obstacles dans `src/` ; carte différente à chaque partie (tests de la spec 010 conservés) | `tests/decor.test.ts` (lecture des sources) |
| CA6 | budget de dessin, remplacement de la carte, console | `tests/e2e/run.mjs` (`--only=decor`) |
| CA7 | revue visuelle de la capture | validation du propriétaire |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : aucun écran ne change
- [ ] Sauvegarde : rien
- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (le retrait du code d'obstacles la **soulage** : une recherche en grille de moins par ennemi et par image)
- [ ] Icône : aucune
- [ ] Confidentialité : rien
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Performances : budget de dessin conservé

## 9. Questions ouvertes

- **Q1 — Les buissons ne ralentissent plus du tout ?** J'ai compris « tous les obstacles décoratifs » comme incluant le ralentissement des buissons (décidé en spec 009), pour la même raison : un ralentissement qu'on ne voit pas, au milieu de la horde, est un piège. Si vous préférez garder un ralentissement **pour les ennemis seulement** (un petit avantage tactique : ils ralentissent en traversant un buisson), dites-le ; sinon je retire tout.
- **Q2 — Les cibles de taille** (tableau de 4.2) : trop petit, pas assez ? Les valeurs sont des plafonds mesurés, faciles à relever ou à baisser après la capture.

Sans réponse contraire, je pars sur « retirer tout » pour Q1 et sur les tailles du tableau pour Q2.

## 10. Livraison

- **Type de commit** : `feat` (regroupé avec les specs 008 à 010, non commitées)
- **Version** : à fixer au commit
- **Journal des nouveautés** : les obstacles solides et les buissons ralentissants n'ayant jamais été publiés, ils ne figurent pas au journal ; l'entrée du lot dit seulement : « Changé : un décor du sol plus riche et plus varié (rochers, plantes, bois, arbres), qui change à chaque partie, des ombres plus nettes et un sol sans quadrillage. » (sans le niveau 100)
- **Docs à mettre à jour** : README, CLAUDE.md (règle « décor purement décoratif, jamais d'obstacle : le propriétaire s'est retrouvé bloqué sans voir l'obstacle »), notes dans les specs 008 et 009

## 10 bis. Écarts à la conception

- **Tailles** : mesurées sur les formes réelles (`BIG_LIMITS` + test sur 200 graines). Pour tenir les plafonds, le **tronc couché** est un peu plus fin (rayon 0,19 au lieu de 0,25, sans la petite bosse de branche) et le **buisson** est plus plat (trois boules aplaties) ; les échelles (`FOOT`) et l'étirement vertical par type (tronc : 0,85 à 0,95) sont réglés pour cela. Les rayons d'encombrement suivent la forme (le test vérifie qu'ils la couvrent).
- **Mesures** (`npm run test:e2e:decor`) : budget de dessin inchangé (PC 63 appels / 70 000 triangles, mobile 63 / 54 000), remplacement de la carte 20 ms sur PC et au plus 113 ms sur téléphone émulé (processeur ×4), pas de fuite.
- **CA7 (lisibilité)** : en attente de la revue du propriétaire sur la capture.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-26 (« validé » ; Q1 : tout retirer ; Q2 : tailles du tableau de 4.2)
- **Remarques de l'utilisateur** : voir la citation de la section 1.
