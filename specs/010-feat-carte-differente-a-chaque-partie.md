---
titre: Une carte différente à chaque nouvelle partie
type: feature
portée: complète
statut: implémentée
date: 2026-11-26
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Une carte différente à chaque nouvelle partie

## 1. Demande

> La map est toujours la même avec les mêmes décors au mêmes endroits à chaque partie ? Peux tu générer une map différentes (les décors sont à des endroits différents à chaque nouvelle partie) ?

## 2. Contexte et problème

- **Oui, la carte est toujours la même**, à chaque partie et à chaque lancement du jeu : `World.buildDecor` appelle `generateDecor` avec la graine fixe `DECOR_SEED` (`src/decor.ts`), une seule fois, à la construction du monde. Rochers, souches, bois, plantes, arbres et obstacles solides sont donc toujours aux mêmes endroits. C'était voulu par la spec 008 (disposition reproductible, donc testable), pas une contrainte de fond : le générateur accepte n'importe quelle graine.
- La texture du sol (plaques d'herbe et de terre) est déjà tirée au hasard à chaque lancement (`Math.random` dans `buildGround`), mais pas à chaque partie ; la variation de couleur par sommet (`groundTint`) a des graines de bruit fixes.
- **Ce que garantit déjà le générateur, quelle que soit la graine** (testé sur 30 graines) : aucune superposition des gros éléments, zone de départ dégagée, écarts de passage entre solides, palette verts, gris et bruns, arbres hors de la clôture.
- **Coût mesuré** (Node, PC) d'une nouvelle disposition : environ 2 à 4 ms pour la disposition, 35 à 50 ms pour l'assemblage des morceaux (15 à 28 ms à densité mobile), plus 25 ms pour les gabarits de formes si on les recrée (inutile : ils se gardent). Sur un téléphone, compter plusieurs fois plus : de l'ordre de 100 à 300 ms, soit quelques images perdues à un seul instant.

## 3. Objectif et hors périmètre

- **Objectif** : chaque nouvelle partie se joue sur une carte différente (décors à d'autres endroits), sans rien perdre des garanties du décor (pas de superposition, départ dégagé, passages) ni des performances **pendant** la partie.
- **Hors périmètre** :
  - choisir ou rejouer une carte précise (graine affichée, partage de carte) ;
  - changer les types ou les quantités de décor, la taille de l'arène ou son thème ;
  - sauvegarder la carte (elle n'a pas à survivre à la partie).

## 4. Comportement attendu

### 4.1 Quand la carte change
- **Au lancement de chaque partie** (bouton « Jouer » et bouton « Rejouer » de la fin de partie : tous deux passent par `Game.startRun`) : une nouvelle graine est tirée, le décor précédent est remplacé et la partie démarre dessus. Le joueur voit donc la bonne carte dès la première image de la partie.
- **Au menu** : la carte affichée derrière le héros est celle de la dernière partie (ou une carte tirée au lancement du jeu). Elle change au lancement de la partie suivante. Pas de recalcul au retour au menu.
- **En pause, au choix de niveau, à la fin de partie** : la carte ne change pas.

### 4.2 Ce qui change à chaque partie
- Les **gros éléments** (rochers, piles de pierres, souches, troncs, tas de bûches, buissons), donc aussi les **obstacles solides** et les **buissons ralentissants** ; les **petits éléments** (herbe, fougères, fleurs, champignons, cailloux, branches) ; les **arbres de la forêt** ; **les ombres de contact**.
- **La variation de couleur du sol** (zones claires et sombres, clairières, plaques de terre) : ses graines de bruit suivent la graine de la partie, pour que les clairières bougent aussi (calcul sur 6 500 sommets, négligeable). La texture de base et ses plaques restent tirées une fois par lancement, comme aujourd'hui.

### 4.3 Ce qui ne change pas
- Les règles du décor : aucune superposition des gros éléments, zone de départ dégagée, écarts de 1,2 entre solides, buissons ralentissants, palette, densité mobile (60 %).
- Le nombre d'appels de dessin (la carte est toujours assemblée en morceaux statiques) : le budget de la spec 009 reste le plafond.

### 4.4 Tests et débogage
- Le **tirage** passe par `src/rng.ts` (une fonction `freshSeed()` qui ne dépend pas de `seedRandom` : la graine de la carte ne perturbe jamais l'aléatoire de la simulation ni les tests à graine fixe).
- Avec `?debug` : `?seed=NNN` dans l'URL (ou `__game.setMapSeed(n)`) impose la graine, pour que les tests de bout en bout et les captures restent reproductibles. Sans `?debug`, le paramètre est ignoré.
- Le mode dev et les tests unitaires gardent `DECOR_SEED` par défaut quand ils appellent `generateDecor` sans graine.

### 4.5 Performances (garde-fous)
- Le remplacement ne doit **rien laisser en mémoire** : géométries, matériaux et maillages du décor précédent sont libérés (`dispose`) ; les gabarits de formes sont créés une fois et gardés.
- **Coût au lancement d'une partie** : ajouté à un lancement qui remet déjà la scène à zéro. Plafond fixé par la mesure sur téléphone émulé avec processeur ralenti ×4 : **au plus 400 ms** pour le remplacement. Si ce plafond est dépassé, on baisse le coût (assemblage par morceaux répartis sur plusieurs images, ou décor assemblé à l'avance pendant l'écran de fin de partie) avant de s'en accommoder.
- Aucun coût **pendant** la partie.

## 5. Critères d'acceptation

- [x] **CA1** : deux parties successives n'ont pas la même carte : deux graines tirées par `freshSeed()` donnent deux dispositions différentes, et `Game.startRun` tire une graine et remplace le décor à chaque lancement (« Jouer » comme « Rejouer »).
- [x] **CA2** : toutes les garanties du décor tiennent pour des graines quelconques : sur au moins 200 graines et les deux densités, aucune superposition des gros éléments, zone de départ dégagée, écarts de 1,2 entre solides, palette, arbres derrière la clôture, buissons non solides.
- [x] **CA3** : le décor précédent est entièrement libéré à chaque remplacement : après N remplacements, le nombre de géométries, de matériaux et de maillages décor de la scène est le même qu'après un seul (pas de fuite).
- [x] **CA4** : les obstacles solides et les zones de ralentissement suivent la nouvelle carte : le héros et les ennemis terrestres sont bloqués par les rochers de la **nouvelle** disposition, pas de l'ancienne (les grilles gardées par `Player` et `Enemies` sont remises à jour).
- [x] **CA5** : la variation de couleur du sol suit la graine (deux graines donnent deux sols différents, la même graine le même sol), et le sol extérieur reste assombri.
- [x] **CA6** : `?seed=NNN` (avec `?debug`) donne exactement la même carte à chaque fois ; sans `?debug`, il est ignoré.
- [x] **CA7** : coût du remplacement mesuré sur téléphone émulé, processeur ralenti ×4 : au plus 400 ms ; budget de dessin (spec 009) inchangé ; la carte ne change ni en pause, ni au retour au menu.
- [x] **CA8** : la graine de la carte ne perturbe pas la simulation : une partie à graine fixe (`seedRandom`) se déroule de la même façon avant et après la fonctionnalité.

## 6. Conception

- **`src/rng.ts`** : `freshSeed()` (entier sur 32 bits tiré de `Math.random`, sans passer par la source remplaçable de `seedRandom`).
- **`src/decor.ts`** : `groundTint(x, z, seed?)` (graines de bruit dérivées de la graine ; sans graine, comportement actuel) ; `ObstacleGrid.set(circles)` pour remplacer les cercles sans changer l'objet.
- **`src/decorgeo.ts`** : `DecorBuilder.build` inchangé ; gabarits créés une fois par `World`.
- **`src/world.ts`** : `buildDecor` devient `rebuildDecor(seed)` : libère les maillages décor précédents (`dispose` des géométries, des matériaux et de l'`InstancedMesh` d'ombres), regénère la disposition, réassemble, met à jour `obstacles` et `slows` **en place** (`ObstacleGrid.set`, donc les références de `Player` et d'`Enemies` restent valides), recalcule les couleurs de sommets du sol. Appelée une fois à la construction (graine tirée) puis par `Game`.
- **`src/game.ts`** : `startRun` appelle `world.rebuildDecor(seed)` avant de démarrer la partie ; la graine vient de `freshSeed()`, ou de `?seed=` en mode `?debug` (`__game.setMapSeed`, `__game.state().mapSeed`).
- **Tests** : `tests/decor.test.ts` (200 graines, sol selon la graine, `freshSeed`), un test de libération des ressources (scène Three.js sans rendu), `tests/obstacles.test.ts` (nouvelle carte, grilles remises à jour), `tests/e2e/run.mjs` `--only=decor` (deux parties, cartes différentes, `?seed=`, plafond de 400 ms processeur ×4, budget de dessin).
- **Alternatives écartées** : graine différente à chaque lancement du jeu seulement (la carte resterait la même de partie en partie) ; changer de carte au retour au menu (les « Rejouer » ne passent pas par le menu) ; plusieurs cartes dessinées à la main (long à produire, et le générateur sait déjà en faire une infinité).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | `freshSeed` ; une partie lancée remplace la carte (graine différente) | `tests/decor.test.ts`, `--only=decor` |
| CA2 | 200 graines, deux densités : toutes les règles du décor | `tests/decor.test.ts` |
| CA3 | pas de fuite de géométries, matériaux et maillages après N remplacements | `tests/decor.test.ts` (scène sans rendu) |
| CA4 | obstacles et buissons de la nouvelle carte : héros et ennemis bloqués ou ralentis au bon endroit | `tests/obstacles.test.ts` |
| CA5 | `groundTint` selon la graine, sol extérieur assombri | `tests/decor.test.ts` |
| CA6 | `?seed=` : même carte ; ignoré hors `?debug` | `--only=decor` |
| CA7 | remplacement ≤ 400 ms processeur ×4 ; budget de dessin ; carte fixe en pause et au menu | `--only=decor` |
| CA8 | partie à graine fixe identique avant et après | `tests/run.test.ts` (ou test dédié) |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : aucun écran ne change
- [ ] Sauvegarde : rien (la carte n'est pas sauvegardée)
- [x] Aléatoire uniquement via `src/rng.ts` (`freshSeed`) ; rien de coûteux **pendant** la partie ; coût de lancement mesuré
- [ ] Icône : aucune
- [ ] Confidentialité : rien de collecté
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Performances : ressources libérées à chaque remplacement ; budget de dessin de la spec 009 conservé

## 9. Questions ouvertes

- **Q1 — Quand la carte change-t-elle ?** Je recommande **au lancement de chaque partie** (4.1) : elle couvre « Jouer » et « Rejouer », et le joueur voit la bonne carte dès la première image. Contrepartie : la carte du menu n'est pas celle de la partie qui va démarrer (c'est celle de la précédente). Autre choix : préparer la carte suivante pendant l'écran de fin de partie, pour que le menu montre déjà la carte à venir et que le lancement soit instantané ; plus complexe, utile seulement si la mesure sur mobile dépasse 400 ms.
- **Q2 — La forêt change-t-elle aussi ?** Je recommande **oui** (tout le décor, 4.2). Autre choix : seule l'arène change et la forêt autour reste fixe (un peu moins de travail à recalculer, mais un horizon identique à chaque partie).
- **Q3 — Le sol change-t-il aussi ?** Je recommande **oui** pour la variation de couleur (clairières, plaques de terre ; coût négligeable) ; la texture de base reste tirée par lancement. Autre choix : sol identique à chaque partie.
- **Q4 — Plafond de 400 ms** sur téléphone ralenti ×4 : acceptable ? En dessous, on ne fait rien de plus ; au-dessus, on répartit le travail sur plusieurs images.

Sans réponse contraire, je pars sur mes recommandations pour Q1, Q2 et Q3, et sur 400 ms pour Q4.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit
- **Journal des nouveautés** : « Nouveau : la carte est différente à chaque partie (rochers, souches, bois, plantes, arbres et clairières à d'autres endroits). » (sans le niveau 100)
- **Docs à mettre à jour** : README (décor : carte tirée à chaque partie, `?seed=`), CLAUDE.md (la graine du décor n'est plus fixe : `freshSeed`, `rebuildDecor`, libération des ressources, `?seed=` en debug ; tests et captures passent par `?seed=`)

## 10 bis. Écarts à la conception

- **Nouveau fichier `src/decorscene.ts`** (`DecorScene`) : la construction du décor sort de `world.ts` pour être testable sous Node (comptage des libérations de géométries, grilles d'obstacles) ; `World.newMap(seed)` s'appuie dessus. Le matériau est passé en paramètre (pas d'import circulaire avec `world.ts`).
- **Sol** : le calcul des couleurs de sommets porte sur environ 4 200 sommets (et non 6 500 : le sol de 160 unités est découpé en cases de 2,5).
- **Débogage** : en plus de `?seed=` et `__game.setMapSeed`, `__game.newMap([seed])` (renvoie la durée en ms), `__game.state().mapSeed` et `.gpu` (géométries et textures vivantes) pour les tests de bout en bout.
- **Mesures** (`npm run test:e2e:decor`) : remplacement de la carte 23 ms sur PC, au plus 158 ms sur téléphone émulé (processeur ×4, plafond 400 ms) ; 11 remplacements successifs ne font grandir ni les géométries ni les textures ; budget de dessin de la spec 009 inchangé (mesures à graine imposée).
- **Test de la fin de partie** : en e2e, la carte reste la même à l'écran de fin de partie ; la pause et le retour au menu sont couverts par un test de source (seul `startRun` appelle `newMap`, avec les raccourcis `?debug`).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-26 (« validé » ; Q1 à Q4 : recommandations retenues)
- **Remarques de l'utilisateur** : voir la citation de la section 1.
