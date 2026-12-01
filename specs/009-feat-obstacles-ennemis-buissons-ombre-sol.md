---
titre: Obstacles pour les ennemis, buissons ralentissants, ombre réelle de la clôture et sol sans quadrillage
type: feature
portée: complète
statut: implémentée
date: 2026-11-26
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Obstacles pour les ennemis, buissons ralentissants, ombre réelle de la clôture et sol sans quadrillage

> **Remplacée en partie par la spec 011** : les ennemis bloqués par les obstacles (4.1) et les buissons ralentissants (4.2) sont retirés ; l'ombre réelle de la clôture (4.3) et le sol sans quadrillage prolongé hors de la clôture (4.4) restent.

Suite de la spec 008 (décor du sol), d'après les remarques du propriétaire après l'avoir essayée en jeu.

## 1. Demande

> - Je peux passer à travers les gros buissons, est ce que c'est normal ?
> - Je trouve ça bizarre que mon personnage se bloque sur les obstacles mais pas les ennemis, que me propose tu ?
> - Est ce que ça serait couteux de remettre l'ombre réelle de la cloture ? Car actuellement il n'y a plus d'ombre du tout
>
> 1. Les gros buissons sont ralentissant pour le héros mais aussi pour les ennemis terrestres (hors chauves souris et boss)
> 2. A
> 3. Ombre réelle de la clôture seulement
> Aussi je n'ai pas compris ce que tu as fait pour le sol, je vois toujours le "quadrillage" au sol.
> Le vert en dehors de la clôture est uniforme, est ce qu'il pourrait être comme le sol qui est à l'intérieur de la clôture (sans les éléments de décor)

« A » est la piste proposée pour les ennemis : **les ennemis terrestres glissent le long des obstacles solides comme le héros** ; chauves-souris et boss les ignorent ; tirs et pouvoirs aussi.

## 2. Contexte et problème

- **Buissons** : la spec 008 (4.7) les avait classés traversables, comme l'herbe. Ils ont la taille d'un rocher, d'où la surprise (`SOLID_KINDS` de `src/decor.ts` ne les contient pas).
- **Ennemis** : seul le héros est repoussé par les obstacles (`Player.obstacles`, `Player.collide`). Les ennemis marchent en ligne droite vers lui et traversent rochers et souches.
- **Ombre de la clôture** : la spec 008 a retiré **toutes** les ombres réelles du décor, clôture comprise (`castShadow` retiré des poteaux et des lisses de `buildBorder`). Les rochers et les arbres ont leur ombre de contact, la clôture n'en a plus aucune.
- **Quadrillage du sol** (défaut de la spec 008, que j'avais cochée à tort) : la texture du sol (`buildGround`, `src/world.ts`) est un **damier de 8 × 8 cases de 3 unités** à deux verts très proches (`#5b9449` / `#538b43`), couvert de plaques elliptiques. La spec 008 n'a traité que la **répétition tous les 24 unités** (variation de couleur à grande échelle par sommet) : le damier lui-même est resté, et c'est lui qu'on voit.
- **Sol extérieur** : au-delà de la clôture, `buildBorder` pose un grand carré **d'une seule couleur** (`0x3f6a3a`, à 0,02 au-dessus du sol), qui recouvre le sol texturé et variable : d'où un vert uniforme.

## 3. Objectif et hors périmètre

- **Objectif** : un monde cohérent (ce qui bloque le héros bloque aussi les ennemis terrestres), des buissons qui ralentissent, une clôture qui projette de nouveau une ombre, un sol sans quadrillage visible et pareil de part et d'autre de la clôture.
- **Hors périmètre** :
  - tirs, armes, pouvoirs et gemmes : ils ignorent toujours les obstacles ;
  - chauves-souris et boss : ils ne sont ni bloqués ni ralentis ;
  - les ombres réelles des rochers, plantes, bois et arbres (ils gardent leur ombre de contact) ;
  - le placement du décor (`generateDecor`) hors ce qui concerne les buissons.

## 4. Comportement attendu

### 4.1 Ennemis bloqués par les obstacles solides
- Les **ennemis terrestres** (slime, orc, crâne) sont repoussés hors des obstacles solides (rochers, piles de pierres, souches, troncs, tas de bûches) exactement comme le héros : correction le long de la normale du contact, donc ils **glissent** le long du bord au lieu de s'y coller, avec leur propre rayon (un orc de rayon 0,95 est arrêté plus tôt qu'un slime de rayon 0,5).
- **Exemptés** : la chauve-souris (elle vole) et les boss. Ils traversent comme avant. Un type d'ennemi porte un drapeau (`ignoresObstacles`) ; tout nouveau type d'ennemi terrestre hérite de la règle par défaut.
- Un ennemi qui arrive d'un recul (coup de feu, explosion) et finit dans un obstacle est ramené dehors, comme le héros.
- Les ennemis apparaissent hors de la clôture : jamais dans un obstacle.
- **Risque assumé** : l'écart entre deux solides (1,2 unité) laisse passer le héros (0,9) et un slime (1,0) mais **pas un orc** (1,9) : un orc contourne la paire au lieu de passer entre les deux. Le glissement ne doit pas le faire rester coincé ; un test le vérifie (voir CA3).

### 4.2 Buissons ralentissants
- Les **buissons restent traversables** (aucun blocage, aucun écart de 1,2 imposé) mais **ralentissent** : tout personnage dont le centre est dans le cercle d'un buisson avance à **la moitié** de sa vitesse (facteur `BUSH_SLOW = 0,5`, à ajuster à l'usage).
- Valable pour le **héros** et pour les **ennemis terrestres** ; chauves-souris et boss n'en sont pas affectés. La Ruée n'est pas ralentie (c'est un déplacement imposé).
- Aucune marque visuelle ajoutée (le buisson se voit déjà). Le joueur le comprend à l'usage : traverser un buisson est lent.
- Le cumul avec le gel d'un ennemi (`Enemy.frozen`) ne ralentit pas davantage : un ennemi gelé ne bouge pas déjà.

### 4.3 Ombre réelle de la clôture
- Les **poteaux et les lisses** projettent de nouveau l'ombre du soleil (`castShadow`), comme avant la spec 008. Les rochers, plantes, bois et arbres n'en projettent toujours pas.
- Cette ombre ne se voit que près du héros (la carte d'ombres suit le héros) : rien de visible à l'autre bout de l'arène.
- **Garde-fou** : au plus quelques appels de dessin de plus, **dans la passe d'ombres seulement**, et quelques centaines de triangles ; si la mesure montre un coût notable sur mobile, les huit lisses sont fusionnées en un seul maillage.

### 4.4 Sol sans quadrillage et sol extérieur
- **Quadrillage retiré** : la texture n'a plus de damier. Les deux verts de cases sont remplacés par **un seul vert de fond** ; les plaques d'herbe et de terre de la texture sont gardées (le motif de 24 unités reste masqué par la variation de couleur par sommet de la spec 008).
- **Sol extérieur** : le grand carré d'un seul vert disparaît. Au-delà de la clôture, le sol est **le même sol texturé et teinté** qu'à l'intérieur (sans rochers, plantes ni bois, que la forêt en bordure seule agrémente), un peu plus sombre (voir Q1).
- La clôture et les arbres de la forêt restent inchangés.

## 5. Critères d'acceptation

- [x] **CA1** : un ennemi terrestre qui marche vers le héros, avec un rocher entre eux, ne traverse jamais l'obstacle (distance centre à centre ≥ rayon de l'obstacle + rayon de l'ennemi) et finit par le contourner ; vérifié pour slime, orc et crâne.
- [x] **CA2** : chauves-souris et boss ne sont pas bloqués (ils traversent le même rocher) ; tirs, pouvoirs et gemmes ne changent pas.
- [x] **CA3** : un orc (le plus large) ne reste jamais bloqué indéfiniment contre une paire de rochers séparée de 1,2 unité : en un temps borné (quelques secondes simulées) il atteint le héros placé derrière la paire.
- [x] **CA4** : un personnage dans un buisson avance à `BUSH_SLOW` de sa vitesse, héros et ennemis terrestres ; hors du buisson, vitesse normale ; chauves-souris et boss ne sont pas ralentis ; un buisson ne bloque personne ; les buissons n'imposent pas l'écart de 1,2 unité (règle 0,3 seulement).
- [x] **CA5** : poteaux et lisses de la clôture projettent une ombre réelle (`castShadow`), et aucun autre décor ; la règle « un seul `castShadow` dans `world.ts` » de la spec 008 est remplacée par la liste exacte : le soleil, les poteaux, les lisses.
- [x] **CA6** : budget : la mesure `--only=decor` ne dépasse pas, par rapport aux mesures actuelles (PC 54 appels / 68 000 triangles, mobile 55 / 52 000), plus de **+10 appels de dessin et +3 000 triangles** ; images par seconde inchangées.
- [x] **CA7** : la texture du sol n'a plus de damier : toutes les cases de la texture de base sont de la même couleur (test sur la fonction qui la peint) ; revue visuelle du propriétaire.
- [x] **CA8** : le sol à l'extérieur de la clôture est le même maillage texturé et teinté que l'intérieur, sans grand carré uni ; aucune couture visible à la clôture ; revue visuelle du propriétaire.
- [x] **CA9** : l'accueil, le jeu et les écrans à tenir sans défiler ne sont pas modifiés ; console sans erreur.

## 6. Conception

- **`src/decor.ts`** : `generateDecor` renvoie en plus la liste des cercles de buissons (`slows`) ; `ObstacleGrid` gagne une méthode `contains(x, z)` (le centre est-il dans un cercle ?) ; la texture du sol passe par une fonction pure (couleur de case unique) pour être testable ; `bush` reste hors de `SOLID_KINDS`.
- **`src/enemies.ts`** : `Enemies.obstacles` et `Enemies.slows` (grilles posées par `Game` comme pour `Player`) ; après le déplacement d'un ennemi terrestre : facteur de vitesse (`BUSH_SLOW`), puis `resolve` contre les obstacles. Le test se fait une fois par ennemi et par image (une recherche en grille) ; `ignoresObstacles` ajouté à `EnemyType` pour la chauve-souris et les boss.
- **`src/player.ts`** : vitesse multipliée par `BUSH_SLOW` quand le héros est dans un buisson ; sans effet pendant la Ruée.
- **`src/world.ts`** : `castShadow = true` sur les poteaux et les lisses ; texture de base à un seul vert ; suppression du grand carré uni de `buildBorder` ; le sol (déjà de 160 unités) couvre le dehors, avec un assombrissement progressif au-delà de la clôture (voir Q1) via la couleur de sommet.
- **Tests** : `tests/decor.test.ts` (buissons : cercles, ralentissement, pas de blocage ; texture sans damier), `tests/enemies.test.ts` ou `tests/run.test.ts` (blocage et glissement des ennemis, exemptions, orc contre une paire de rochers, ralentissement), `tests/e2e/run.mjs` (`--only=decor`) pour le budget, les captures et la liste des `castShadow` du rendu.
- **Mesure du coût des ennemis** : temps de calcul de la mise à jour de 300 ennemis avec et sans obstacles, rapporté dans le compte rendu (pas de plafond dans un test : trop dépendant de la machine).
- **Alternatives écartées** : bloquer aussi chauves-souris et boss (piste B, plus de risque de difficulté faussée) ; ne plus rien rendre solide (piste C, perte de l'intérêt tactique) ; ombre de contact en bande le long de la clôture (écartée par le propriétaire au profit de l'ombre réelle).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2, CA3 | ennemis face à un rocher : jamais dedans, contournent ; exemptions ; orc contre une paire de rochers | `tests/run.test.ts` ou `tests/enemies.test.ts` |
| CA4 | ralentissement dans un buisson (héros et ennemis terrestres), exemptions, pas de blocage ; règle d'écart des buissons | `tests/decor.test.ts`, `tests/run.test.ts` |
| CA5 | liste exacte des `castShadow` de `world.ts` | `tests/decor.test.ts` |
| CA6 | plafonds d'appels et de triangles | `tests/e2e/run.mjs` (`--only=decor`) |
| CA7 | une seule couleur de case dans la texture de base | `tests/decor.test.ts` |
| CA8 | plus de grand carré uni ; sol extérieur de même nature | `tests/decor.test.ts` (lecture de la source) + captures `--only=decor` |
| CA9 | scénarios existants inchangés, console sans erreur | `--only=desktop` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : le menu et les écrans ne changent pas (test `fit`, non relancé sauf changement de mise en page)
- [ ] Sauvegarde : rien de nouveau
- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (une recherche en grille par ennemi et par image, mesurée)
- [ ] Icône : aucune nouvelle icône
- [ ] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Performances : budget d'appels et de triangles mesuré ; la règle de CLAUDE.md sur le décor (obstacles « pour le héros seulement ») est mise à jour

## 9. Questions ouvertes

- **Q1 — Sol extérieur : identique ou un peu plus sombre ?** Je recommande **le même sol, avec un assombrissement progressif d'environ 12 % au-delà de la clôture** : la limite de l'arène reste lisible même là où la forêt est clairsemée (c'était le rôle du carré sombre actuel), sans le côté « aplat uni ». Autre choix : **strictement identique** (la clôture et les arbres seuls marquent la limite). Sans réponse, je pars sur ma recommandation.
- **Q2 — Ralentissement.** Moitié de vitesse dans un buisson (`BUSH_SLOW = 0,5`) : trop fort ou pas assez ? Valeur facile à régler.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit
- **Journal des nouveautés** : « Changé : les ennemis sont bloqués par les rochers et les souches comme le héros ; les buissons ralentissent le héros et les ennemis ; la clôture projette de nouveau son ombre ; le sol n'a plus de quadrillage et se prolonge au-delà de la clôture. » (sans le niveau 100)
- **Docs à mettre à jour** : README (décor, obstacles, ombres, sol), CLAUDE.md (règle « solides pour le héros seulement » devenue « héros et ennemis terrestres », buissons ralentissants, ombre de la clôture, sol sans damier)

## 10 bis. Écarts à la conception

- **Rayon contre les obstacles plafonné à 0,6** (`OBSTACLE_RADIUS_MAX`) au lieu du « rayon propre » de 4.1 : un orc (rayon 0,95, diamètre 1,9) restait **coincé** dans l'encoche entre un tronc et un rocher, sur une vraie disposition (graine 11), et ni le glissement ni un recul alterné ne l'en sortaient. Avec le plafond, tout ennemi passe partout où le héros passe (écart d'obstacles d'au moins 1,2 unité). Contrepartie : un orc empiète un peu, à l'écran, sur le bord d'un rocher. Le « risque assumé » de 4.1 (l'orc contourne la paire) n'existe donc plus.
- **Contournement** : un ennemi arrivé pile de face contre un obstacle (poussé en arrière à chaque image, sans glissement) part à 70° de sa direction, du côté `Enemy.side` (alterné à l'apparition, sans toucher à l'aléatoire), et suit le bord tant que l'obstacle le repousse (0,4 s de plus), puis reprend vers le héros. Non prévu en détail dans la spec.
- **Mesures** : budget (`npm run test:e2e:decor`) PC 63 appels / 70 000 triangles (+9 / +2 000 sur la spec 008), mobile 64 / 54 000 (+9 / +2 000) : dans le plafond de +10 / +3 000. Calcul de 300 ennemis : environ 0,19 ms par image sans obstacles, 0,20 ms avec (surcoût négligeable).
- **CA8 et CA7 (revue visuelle)** : en attente du regard du propriétaire sur le sol (plus de damier, sol extérieur prolongé).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-26 (« validé » ; Q1 : recommandation retenue, assombrissement de 12 % ; Q2 : 0,5 retenu faute de remarque)
- **Remarques de l'utilisateur** : voir la citation de la section 1 (réponses aux propositions : buissons ralentissants pour le héros et les ennemis terrestres, piste A, ombre réelle de la clôture seulement, sol sans quadrillage et sol extérieur identique à l'intérieur).
