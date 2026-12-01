---
titre: Décor du sol plus riche (rochers, plantes, bois, arbres, sol) à coût de performances maîtrisé
type: feature
portée: complète
statut: implémentée
date: 2026-11-26
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Décor du sol plus riche (rochers, plantes, bois, arbres, sol) à coût de performances maîtrisé

> **Remplacée en partie par la spec 011** : la solidité des obstacles (4.7) et les écarts de 1,2 unité entre solides sont retirés (le décor est purement décoratif), et les gros éléments sont plus petits.

## 1. Demande

> Est ce que c'est possible d'améliorer le graphisme des éléments sur le sol : plantes, rochers, bois etc.. sans trop impacter les performances ? Fais moi des propositions
>
> A + B + ombres de contact (on supprime les ombres réelles des décors) + sol sans répétition + arbres plus variés
> Est ce qu'il faudrait faire en sorte qu'on ne puisse pas passer à travers un rocher ou un tronc d'arbre par exemple ? Est ce que ça serait couteux surtout sur mobile ?
>
> Q1 a. Q2 Oui, à voir ce que ça donne en jeu. Q3 Oui. Q4 Si ça ne surcharge pas trop le mobile, ok. Q5 OK.
> Il faut aussi vérifier que les gros élements (souches, rochers, etc..) ne peuvent pas être au même endroit (et donc ne se superpose pas), ça peut arriver actuellement

Les propositions A, B et C étaient :
- **A** (gratuit) : rochers irréguliers avec une couleur par rocher et un peu de mousse ; souches et buissons variés en couleur, taille et inclinaison.
- **B** (variété d'objets) : herbe en bouquets, fougères, herbe haute, troncs couchés, tas de bûches, souches à racines, branches, champignons, cailloux groupés, pierres plates empilées, plusieurs formes de rochers.
- **C** (ambiance, retenu en partie) : ombres de contact ; sol sans répétition visible ; arbres plus variés. **Écartée : l'herbe qui ondule.**

## 2. Contexte et problème

- Le décor (`src/world.ts`, `buildBorder`) est fait de formes élémentaires **instanciées** : 500 touffes d'herbe (un cône à 4 faces), 70 rochers (un dodécaèdre aplati, tous gris pareil), 48 buissons, 26 souches, 240 fleurs crèmes, 320 arbres (cône vert sur un tronc) en forêt autour de l'arène, et une clôture. Une seule forme par type d'objet, d'où un rendu répétitif.
- Le sol est une texture générée de 512 px qui couvre 24 unités et se répète : le motif revient visiblement.
- Les décors, la clôture et les arbres **projettent des ombres réelles** (`castShadow`) : cela coûte une passe de plus (carte d'ombres de 1 024 px sur mobile, 2 048 sur PC).
- Le placement est aléatoire à chaque lancement (`rand` local de `world.ts`, qui utilise `Math.random`), donc non reproductible ni testable.
- **Contrainte de lisibilité** (décision antérieure) : le décor reste dans les **verts, gris et bruns** ; rien de bleu, rose ou jaune vif, qui se confondrait avec une gemme ou une pièce.
- **Les gros éléments peuvent se superposer** : rochers, buissons et souches sont placés au hasard sans vérifier ce qui se trouve déjà au même endroit (`spot()` ne contrôle que la distance au centre), donc deux d'entre eux peuvent occuper la même place.
- **Rien n'est solide aujourd'hui** : le héros et les ennemis passent à travers rochers et souches. Les arbres sont dans une bande **hors de l'arène** (de `ARENA + 2` à `ARENA + 16`), derrière la clôture (`FENCE = ARENA + 1.5`) : le héros ne peut déjà pas les atteindre.
- **Budget de performances actuel** (compteur `?debug`) : environ 56 à 69 appels de dessin et 62 000 triangles ; 30 images par seconde sur mobile, 60 sur PC.

## 3. Objectif et hors périmètre

- **Objectif** : un sol plus riche et plus varié (rochers, plantes, bois, arbres, terrain), plus « posé » grâce aux ombres de contact, **sans dégrader la fluidité**, en gardant la palette verts, gris et bruns.
- **Hors périmètre** :
  - l'herbe qui ondule (écartée) ;
  - de nouvelles ombres réelles, d'autres couleurs vives, des éléments animés ;
  - le héros, les ennemis, les gemmes et les pièces (leur lisibilité prime) ;
  - la **solidité des obstacles** : traitée à part, voir 4.7 et la question Q1 (le propriétaire n'a pas encore tranché).

## 4. Comportement attendu

### 4.1 Rochers (A + B)
- **Trois formes** : rond, anguleux, plat. Chacune est une sphère facettée dont les sommets sont déformés par un bruit **fixe** (donc identique d'un lancement à l'autre), puis aplatie.
- **Couleur par rocher** (gris chauds et froids), variation de taille et d'orientation. Sur environ un rocher sur quatre, un **petit chapeau de mousse verte**.
- Quelques **groupes de petits cailloux** et quelques **piles de pierres plates** (deux ou trois pierres empilées).

### 4.2 Plantes (B)
- **Herbe en bouquets** : chaque touffe est un petit éventail de 3 à 5 lames fines inclinées (à la place du cône unique), avec variation de teinte verte.
- **Fougères** (feuilles plates en éventail) et **herbe haute** (lames plus longues, plus rares).
- **Champignons** crème ou brun clair, en petits groupes. **Fleurs** crèmes conservées.
- **Buissons** : variation de forme (deux géométries), de couleur (verts) et d'échelle.

### 4.3 Bois (A + B)
- **Souches** variées (hauteur, inclinaison, quelques-unes à racines), **troncs couchés** (cylindre brun allongé, parfois fendu), **tas de bûches**, **branches** au sol. Couleurs brunes variées.

### 4.4 Arbres plus variés (C)
- **Trois silhouettes** dans la forêt autour de l'arène : sapin à deux étages, sapin simple, arbre rond (feuillu). Teintes de vert variées, tailles variées, quelques troncs plus épais.

### 4.5 Sol sans répétition (C)
- Le sol garde sa texture, mais reçoit une **variation à grande échelle** : des zones plus claires ou plus sombres, des **clairières** et quelques **plaques de terre brune**, obtenues par des **couleurs de sommets** sur un sol subdivisé (aucune texture de plus). Le motif de 24 unités n'est plus perceptible.

### 4.6 Ombres de contact (C) et suppression des ombres réelles
- **Décision (Q2)** : oui, à voir ce que ça donne en jeu ; si le résultat est trop plat, on pourra remettre l'ombre réelle des arbres seulement (autre demande). Les **ombres réelles des décors disparaissent** : rochers, plantes, souches, bois, **arbres et clôture** ne projettent plus d'ombre (`castShadow` retiré). Seul le héros garde son ombre réelle.
- À la place, **une ombre de contact** : un disque sombre et transparent sous chaque rocher, buisson, souche, tronc couché et pied d'arbre (même rendu que les ombres sous les ennemis), tous dessinés **en un seul appel**. Elle rend les objets « posés » sans carte d'ombres.

### 4.7 Solidité des obstacles (décidée : Q1 a, le héros seulement)
- **Réponse à la question du propriétaire** : oui, c'est faisable et **très peu coûteux, même sur mobile** : environ 100 obstacles ronds rangés dans une grille ; un test du héros contre les cases voisines coûte quelques microsecondes par image. Même avec les 300 ennemis, cela reste un coût négligeable devant le reste. Le vrai coût est dans la **mise au point du ressenti** (glisser le long d'un rocher au lieu de s'y coller) et dans les tests.
- **Décision (Q1 a)** :
  - **solides** : rochers, souches, troncs couchés, piles de pierres ; **traversables** : herbe, fougères, buissons, champignons, cailloux, branches, fleurs ;
  - **le héros** est bloqué et **glisse** le long de l'obstacle (le joystick garde sa direction, le mouvement est projeté le long de la surface) ;
  - **les ennemis ordinaires et les boss ne sont pas bloqués** dans cette version (ils traversent les rochers, comme dans la plupart des jeux du genre) ; les projectiles, les armes, les pouvoirs et les gemmes ignorent les obstacles ;
  - **les troncs d'arbre** de la forêt ne sont pas concernés : ils sont derrière la clôture, hors de portée ;
  - l'**implantation** est reproductible (graine) et **n'obstrue jamais** le point de départ ni ne ferme un passage : distance minimale entre deux obstacles solides supérieure au diamètre du héros.
- **Passage garanti** : l'écart libre entre deux obstacles solides est d'au moins **1,2 unité** (plus que le diamètre du héros, 0,9), pour qu'on ne puisse jamais rester coincé entre deux rochers.

### 4.7 bis Aucune superposition des gros éléments (demande du propriétaire)
- **Gros éléments** : rochers, piles de pierres plates, souches, troncs couchés, tas de bûches, buissons. Chacun occupe un **cercle d'encombrement** (rayon d'après sa taille réelle).
- **Règle** : deux gros éléments ne se chevauchent **jamais** : la distance entre leurs centres vaut au moins la somme de leurs rayons plus une marge de **0,3** unité ; entre deux éléments **solides** la marge est de **1,2** unité (4.7). Le tirage essaie une position, la refuse si elle chevauche un élément déjà posé, et en essaie une autre (nombre d'essais borné) ; si l'espace manque, l'élément est omis plutôt que superposé.
- **Petits éléments** (herbe, fougères, herbe haute, fleurs, champignons, cailloux groupés, branches) : ils peuvent se mêler entre eux, mais **jamais dans l'encombrement d'un gros élément** (rien qui traverse un rocher ou une souche), à l'exception de la mousse, qui fait partie du rocher.
- **Forêt** : les arbres restent dans leur bande, hors de l'arène et derrière la clôture ; leur disposition n'a pas de règle de superposition entre eux (une forêt est dense) mais aucun tronc n'est posé sur un poteau de la clôture.
- Cette règle vaut pour le **tirage reproductible** : mêmes graines, mêmes résultats, et la **densité mobile** (60 %) la respecte aussi.

### 4.8 Performances (garde-fous)
- **Budget** : au plus **+12 appels de dessin** et **+30 000 triangles** par rapport à aujourd'hui, **aucune texture de plus**, aucune image par seconde perdue sur PC (60) ni sur mobile (30). **Décision (Q4)** : ces chiffres sont acceptés « si ça ne surcharge pas trop le mobile » : la mesure sur téléphone émulé fait foi ; si le mobile est trop chargé, c'est la densité mobile qui baisse (puis le nombre de variantes), pas le budget qui monte.
- **Mobile** : un **facteur de densité du décor** (`Quality`, automatique, sans réglage) réduit le nombre d'objets sur téléphone (par exemple 60 %), sans supprimer de type d'objet.
- **Moyen** : instanciation (`InstancedMesh`), ou `BatchedMesh` (plusieurs formes dans un seul appel) si la mesure l'exige ; le choix se fait à la mesure.
- **Mesure avant et après** avec le compteur `?debug` : appels de dessin, triangles, images par seconde, sur PC et téléphone émulé.

### 4.9 Reproductibilité
- La disposition du décor est produite par un module **sans affichage** (`src/decor.ts`) avec le générateur à graine du projet (`src/rng.ts`), puis dessinée par `World`. La même graine donne le même décor (utile aux tests, aux captures et à la solidité).

## 5. Critères d'acceptation

- [x] **CA1** : le décor contient au moins trois formes de rochers, des bouquets d'herbe, des fougères, de l'herbe haute, des champignons, des cailloux groupés, des piles de pierres plates, des souches variées, des troncs couchés, des tas de bûches et trois silhouettes d'arbres.
- [x] **CA2** : la palette du décor reste dans les verts, gris et bruns (et crème pour fleurs et champignons) : un test vérifie la teinte de chaque couleur produite par le générateur (aucune teinte bleue, rose, jaune vif ni violette).
- [x] **CA3** : le générateur de décor est reproductible (même graine : mêmes objets, mêmes positions), place les objets dans l'arène ou la forêt prévue, laisse la zone de départ dégagée et respecte les distances minimales entre objets solides.
- [x] **CA4** : plus aucun décor, arbre ni élément de clôture ne projette d'ombre réelle ; seul le héros le fait ; une ombre de contact est dessinée sous les rochers, buissons, souches, troncs couchés et arbres, en un seul appel de dessin.
- [ ] **CA5** *(non atteint : le damier de la texture est resté visible ; corrigé par la spec 009)* : le sol ne montre plus de motif qui se répète (variation à grande échelle, clairières, plaques de terre) sans texture de plus.
- [x] **CA6** : budget respecté : au plus +12 appels de dessin et +30 000 triangles ; la fluidité est conservée sur PC (60 images par seconde) et sur téléphone émulé (30) ; le facteur de densité réduit le nombre d'objets sur mobile.
- [ ] **CA7** : le décor ne gêne pas la lecture du jeu : les gemmes, pièces, ennemis et héros restent aussi visibles qu'avant (revue sur captures du décor sous la lumière du jeu).
- [x] **CA8** : le héros ne traverse ni rocher, ni souche, ni tronc couché, ni pile de pierres, et glisse le long de leur bord sans s'y coller ; il ne reste jamais bloqué dans un coin ; les ennemis, projectiles et pouvoirs ne sont pas affectés ; le départ du héros est dégagé.
- [x] **CA10** : **aucune superposition des gros éléments** : sur plusieurs graines et avec la densité PC et la densité mobile, deux gros éléments sont toujours à au moins la somme de leurs rayons plus 0,3 unité (1,2 unité entre deux éléments solides) ; aucun petit élément ne se trouve dans l'encombrement d'un gros ; si l'espace manque, un élément est omis plutôt que superposé ; l'écart de 1,2 unité entre solides garantit le passage du héros.
- [x] **CA9** : l'accueil, le jeu et les scénarios à tenir sans défiler ne sont pas modifiés ; aucune erreur dans la console.

## 6. Conception

- **`src/decor.ts`** (nouveau, sans affichage) : types d'objets, tirage des positions, tailles, orientations et couleurs avec `src/rng.ts` (graine fixe), contraintes (zone de départ, distances minimales, bornes de l'arène et de la forêt), facteur de densité. Les formes elles-mêmes (rochers déformés, bouquets d'herbe, fougères, bûches, champignons, pierres plates) sont construites dans `World`, à partir de géométries de base fusionnées (`mergeGeometries` de `three/examples/jsm`, déjà fournie par Three.js : aucune dépendance de plus) et de déformations par bruit **déterministes**.
- **`src/world.ts`** : `buildBorder` est découpé en construction de la clôture, de la forêt, du sol et du décor ; le décor est instancié depuis la disposition de `decor.ts` ; `castShadow` retiré partout sauf le héros (réglage côté `Game`/`Hero`) ; un `InstancedMesh` de disques sombres pour les ombres de contact (mêmes réglages que les ombres sous les ennemis) ; sol subdivisé (`PlaneGeometry` découpée, environ 60 × 60) avec **couleurs de sommets** calculées par un bruit à grande échelle et quelques plaques de terre.
- **`src/quality.ts`** : un champ `decorDensity` (1 sur PC, environ 0,6 sur mobile).
- **Tests** : `tests/decor.test.ts` (reproductibilité, palette, zone de départ, distances, densité) ; mesure de budget par le compteur `?debug` dans `tests/e2e/run.mjs` (scénario `--only=decor` : nombre d'appels de dessin et de triangles dans une fenêtre, comparés à des plafonds) ; captures de contrôle (menu et partie).
- **Planche avant/après** : des captures du même instant, avant et après, pour validation visuelle par le propriétaire (CA7) **avant** de considérer le travail terminé.
- **Solidité** (si Q1 est oui) : les obstacles solides sont fournis par `decor.ts` à la simulation ; `Player.update` résout la collision contre les cases voisines d'une grille (cercles), avec glissement le long de la surface ; `src/grid.ts` (grille de séparation) sert de modèle.
- **Alternatives écartées** :
  - une vraie 3D riche (modèles importés, arbres modélisés) : taille de téléchargement et crédits de ressources tierces, hors de proportion pour le gain ;
  - des textures de décor (sprites) : plus de textures, donc plus de mémoire ;
  - l'herbe qui ondule : écartée par le propriétaire (coût sur mobile) ;
  - garder les ombres réelles du décor : plus coûteux et moins net que des ombres de contact.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA3 | disposition du décor : types présents, reproductibilité, bornes, zone de départ, distances | `tests/decor.test.ts` |
| CA2 | teinte de chaque couleur produite : verts, gris, bruns, crème | `tests/decor.test.ts` |
| CA4 | aucun `castShadow` hors héros ; un seul appel pour les ombres de contact | `tests/decor.test.ts` (lecture de la scène construite) |
| CA5 | variation à grande échelle des couleurs du sol (écart d'une cellule à l'autre, pas de période de 24 unités) | `tests/decor.test.ts` |
| CA6 | plafonds d'appels de dessin et de triangles mesurés dans le jeu ; densité mobile | `tests/e2e/run.mjs` (`--only=decor`), `tests/quality.test.ts` |
| CA7 | revue des captures avant/après | validation du propriétaire |
| CA8 | collision du héros : glissement, aucun blocage, départ dégagé, passage entre solides | `tests/run.test.ts` / `tests/decor.test.ts` |
| CA10 | pas de superposition : pour 30 graines, densités PC et mobile, toutes les paires de gros éléments respectent les distances ; aucun petit élément dans un gros ; les nombres visés sont atteints (ou l'omission est comptée) | `tests/decor.test.ts` |
| CA9 | scénarios existants inchangés, console sans erreur | `--only=desktop`, `--only=fit` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : le menu et les écrans ne changent pas (test `fit`)
- [x] Sauvegarde : rien de nouveau
- [x] Aléatoire uniquement via `src/rng.ts` (graine fixe pour le décor) ; rien de coûteux dans la boucle de jeu (le décor est construit une fois)
- [ ] Icône : aucune nouvelle icône
- [ ] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Performances : budget d'appels et de triangles, facteur de densité mobile, ombres réelles retirées ; ne pas remettre d'ombres portées pour les ennemis sans mesurer

## 9. Questions ouvertes

Toutes les questions sont résolues (réponses ci-dessous). La spec a été validée (« validé »). Exigence ajoutée par le propriétaire : aucune superposition des gros éléments (4.7 bis, CA10).

- **Q1 (résolue : a, le héros seulement) — Solidité des obstacles.** Je recommande **oui, pour le héros seulement** : rochers, souches, troncs couchés et piles de pierres sont solides, le héros glisse le long ; les ennemis les traversent (pas de blocage ni de comportement étrange derrière un rocher). Coût sur mobile : négligeable. Les troncs de la forêt sont hors de portée de toute façon. Voulez-vous :
  - **(a)** héros bloqué, ennemis non (ma recommandation) ;
  - **(b)** héros et ennemis ordinaires bloqués (les ennemis glissent aussi) : plus fidèle, mais plus de risques (ennemis qui s'agglutinent derrière un rocher, ce qui fausse la difficulté) et plus de tests ;
  - **(c)** rien n'est solide ?
- **Q2 (résolue : oui, à voir en jeu) — Ombres.** Les ombres réelles disparaissent pour **tous** les décors, y compris les arbres et la clôture. Les arbres sans ombre peuvent paraître un peu « plats » : l'ombre de contact au pied compense. D'accord ?
- **Q3 (résolue : oui) — Densité sur mobile.** Environ 60 % des objets de décor sur téléphone, tous les types conservés. D'accord, ou voulez-vous le même décor partout ?
- **Q4 (résolue : oui si le mobile n'est pas trop chargé) — Budget.** Au plus +12 appels de dessin et +30 000 triangles. Les chiffres vous conviennent-ils ?
- **Q5 (résolue : OK) — Validation visuelle.** Une planche de captures avant/après vous est présentée avant de clore le travail. D'accord ?

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit
- **Journal des nouveautés** : « Changé : un décor plus riche et plus varié (rochers, plantes, bois, arbres), des ombres plus nettes sous les objets et un sol sans motif répété. » (et, si Q1 est oui : « Les rochers et les souches sont maintenant solides : le héros glisse le long. ») (sans le niveau 100)
- **Docs à mettre à jour** : README (décor et performances), CLAUDE.md (règle du décor : palette, ombres de contact, plafonds de performances, solidité si Q1 est oui)

## 10 bis. Écarts à la conception

- **Formes** : pas de `mergeGeometries` ni d'`InstancedMesh` par type : chaque forme est un gabarit facetté (`src/decorgeo.ts`) copié, déjà placé et coloré par sommet, dans un maillage par morceau de 20 unités (le moteur n'en dessine que les morceaux visibles). Résultat mesuré : moins d'appels de dessin qu'avant.
- **Sol (CA5)** : seule la répétition tous les 24 unités a été traitée (variation de couleur par sommet) ; le **damier de 3 unités** de la texture et le **grand carré uni** hors clôture sont restés : spec 009.
- **Sol (taille)** : agrandi à 160 unités (au lieu de 240) et subdivisé en cases de 2,5 unités ; il couvre toute la forêt.
- **Tests** : la densité mobile et les obstacles sont dans `tests/decor.test.ts` (pas de `tests/quality.test.ts` ni de `tests/run.test.ts`).
- **Mesures** (`npm run test:e2e:decor`) : PC avant 59 appels / 68 000 triangles, après 54 / 68 000 ; mobile émulé avant 60 / 68 000, après 55 / 52 000.
- **CA7 (lisibilité) : en attente de la revue du propriétaire** sur la planche avant/après (captures PC du menu et de la partie ; l'« avant » mobile n'a pas pu être regénéré).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-26
- **Remarques de l'utilisateur** : « A + B + ombres de contact (on supprime les ombres réelles des décors) + sol sans répétition + arbres plus variés » ; puis « Q1 a, Q2 Oui, à voir ce que ça donne en jeu, Q3 Oui, Q4 Si ça ne surcharge pas trop le mobile, ok, Q5 OK. Il faut aussi vérifier que les gros élements (souches, rochers, etc..) ne peuvent pas être au même endroit (et donc ne se superpose pas), ça peut arriver actuellement ». **Validation explicite : « validé ».**
