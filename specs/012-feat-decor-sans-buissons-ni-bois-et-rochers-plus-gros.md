---
titre: Décor sans buissons ni bois, rochers et souches plus gros
type: feature
portée: complète
statut: implémentée
date: 2026-11-26
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Décor sans buissons ni bois, rochers et souches plus gros

Suite de la spec 011 (décor traversable et plus petit), après essai en jeu et lecture de la planche comparative des tailles. Le décor reste purement décoratif (rien ne bloque ni ne ralentit) et la carte change toujours à chaque partie.

## 1. Demande

> Les décors sont trop petits par rapport à la réalité, ça fait bizarre. La solution serait peut être de ne mettre que des petits décors en d'enlever les souches, buissons, arbres coupé, rochers ? Qu'en penses tu ?
>
> (planche comparative : A actuel, B petits décors seulement, C gros décors bas et larges, D comme C sans buissons)
>
> D et en plus enlève les bûches en plus des buissons.

## 2. Contexte et problème

- La spec 011 a réduit les gros éléments à hauteur de genou du héros et pas plus larges que lui. Résultat jugé « bizarre » : un rocher de 0,4 de haut est plus petit qu'une touffe d'herbe (0,5 à 0,7) et se lit comme un caillou. Les plafonds trop stricts portaient surtout sur la **largeur**.
- Les **buissons** sont les seuls éléments hauts (donc ceux qui masquent le plus) et ressemblent à des rochers verts (confusion). Les **bûches** (troncs couchés et tas de bûches) sont des formes allongées et fines, peu lisibles à cette taille.
- Aujourd'hui (spec 011), neuf types de gros éléments : rochers ronds, moussus, anguleux et plats, piles de pierres, souches, troncs couchés, tas de bûches, buissons (186 éléments à pleine densité, dont 74 de buissons et de bois).

## 3. Objectif et hors périmètre

- **Objectif** : un décor aux proportions crédibles (rochers et souches qui se lisent comme tels), sans les éléments qui prêtent à confusion ou masquent, avec le relief d'un sol varié.
- **Hors périmètre** : le caractère décoratif (rien ne bloque, rien ne ralentit), la carte différente à chaque partie, les petits éléments (herbe, fougères, fleurs, champignons, cailloux, **branches** au sol), la forêt hors de la clôture, les ombres, le sol.

## 4. Comportement attendu

### 4.1 Types supprimés
- **Supprimés** : **buisson**, **tronc couché**, **tas de bûches**. Ils disparaissent du décor et leur code (types, formes, nombres, plafonds, ombres propres) est retiré, pas seulement mis à zéro.
- **Gardés** : rocher rond, rocher moussu, rocher anguleux, rocher plat, pile de pierres, souche. Les **branches** au sol (petit élément) restent.

### 4.2 Rochers et souches plus gros, toujours bas
- Mêmes formes et mêmes couleurs, **plus larges et plus plats** (valeurs de la variante C de la planche), avec de nouveaux plafonds de taille réelle à l'écran (le héros : 1,9 de haut, 0,9 de large) :

| Élément | Hauteur max | Largeur max | Avant (spec 011) |
|---|---|---|---|
| Rocher rond, rocher moussu | 0,5 | 1,4 | 0,4 × 0,9 |
| Rocher anguleux | 0,5 | 1,2 | 0,4 × 0,9 |
| Rocher plat | 0,5 | 1,6 | 0,3 × 1,0 |
| Pile de pierres | 0,5 | 1,1 | 0,3 × 0,8 |
| Souche | 0,6 | 1,3 | 0,4 × 0,8 |

- Ils restent **bas** (au plus à hauteur de genou, 0,6 pour la souche) : ils ne masquent ni les ennemis ni les gemmes depuis la caméra.

### 4.3 Quantités
- La disparition des buissons et du bois retire 74 des 186 gros éléments (40 %). Pour que le sol ne se vide pas, les **rochers, piles de pierres et souches passent d'environ ×1,3** (de 112 à environ 145 éléments à pleine densité, soit la densité de la variante D de la planche). Densité mobile (60 %) inchangée. Voir Q2.
- Les règles de placement restent : aucune superposition (marge de 0,3), zone de départ dégagée, palette verts, gris, bruns.

## 5. Critères d'acceptation

- [x] **CA1** : sur 200 graines et les deux densités, aucun buisson, tronc couché ni tas de bûches n'est généré ; ces types et leurs formes n'existent plus dans le code (`BigKind`, gabarits, nombres, plafonds, couleurs, ombres).
- [x] **CA2** : les rochers (quatre formes), piles de pierres et souches sont toujours présents sur chaque carte ; leur taille réelle (hauteur et largeur mesurées sur les formes, 200 graines) respecte les plafonds du tableau de 4.2.
- [x] **CA3** : le nombre de gros éléments à pleine densité est d'au moins 130 (sol aussi garni que la variante D), et le nombre d'éléments omis faute de place reste faible.
- [x] **CA4** : les autres règles du décor tiennent sur 200 graines et les deux densités : aucune superposition, zone de départ dégagée, palette, bornes, arbres derrière la clôture ; rien ne bloque ni ne ralentit le héros ni les ennemis (spec 011, tests conservés).
- [x] **CA5** : budget de dessin et remplacement de la carte inchangés ou meilleurs (`--only=decor`) ; aucune erreur dans la console.
- [ ] **CA6** : revue visuelle du propriétaire : les rochers et souches paraissent à la bonne échelle, sans éléments confus.

## 6. Conception

- **`src/decor.ts`** : retirer `bush`, `log`, `logPile` de `BigKind`, `BIG_COUNTS`, `BIG_ORDER`, `FOOT`, `BIG_LIMITS` et `bigColor` ; remplacer les échelles et l'étirement vertical des rochers, piles de pierres et souches par ceux de la variante C ; monter les nombres (×1,3) ; plafonds `BIG_LIMITS` du tableau 4.2.
- **`src/decorgeo.ts`** : retirer les gabarits du buisson, du tronc et du tas de bûches (et `logTemplate` s'il n'est plus utilisé).
- **`src/decorscene.ts`** : retirer le cas particulier de l'ombre d'un tronc couché.
- **Tests** : `tests/decor.test.ts` : types attendus (plus de bois ni de buisson), tailles mesurées (nouveaux plafonds), densité minimale, 200 graines ; les tests de passage libre et de code retiré (spec 011) qui citent des types supprimés (`log`, `bush`, `logPile`) sont adaptés ; `tests/e2e/run.mjs` (`--only=decor`) : budget et captures.
- **Documentation** : README et CLAUDE.md listent aujourd'hui les types supprimés et les plafonds de la spec 011 : à réécrire ; note « remplacée en partie par la spec 012 » dans la spec 011.
- **Alternatives écartées** : options A (garder les tailles actuelles : « bizarre »), B (petits décors seulement : sol monotone), C (garde les buissons : ambigus avec des rochers verts) de la planche ; garder les bûches (écartées par le propriétaire).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | aucun type supprimé sur 200 graines ; absence dans les sources | `tests/decor.test.ts` |
| CA2 | types présents ; tailles mesurées sur les formes réelles | `tests/decor.test.ts` |
| CA3 | nombre minimal de gros éléments, omissions faibles | `tests/decor.test.ts` |
| CA4 | règles du décor, passage libre | `tests/decor.test.ts` (existants adaptés) |
| CA5 | budget de dessin, remplacement de la carte, console | `tests/e2e/run.mjs` (`--only=decor`) |
| CA6 | revue visuelle de la capture | validation du propriétaire |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : aucun écran ne change
- [ ] Sauvegarde : rien
- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (le décor est construit au lancement de la partie)
- [ ] Icône : aucune
- [ ] Confidentialité : rien
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Performances : budget de dessin conservé (le retrait de types le soulage plutôt)

## 9. Questions ouvertes

- **Q1 — « Les bûches » : lesquelles ?** J'ai compris **les deux** : les troncs couchés et les tas de bûches. Les **souches** (arbres coupés) restent, de même que les **branches** au sol (de petites tiges, un petit élément). Si vous vouliez garder les tas de bûches ou enlever aussi les branches, dites-le.
- **Q2 — Quantités.** Retirer buissons et bois vide 40 % des gros éléments ; je recommande de monter les rochers et souches de ×1,3 pour garder un sol aussi garni que sur la planche (variante D). Si vous préférez un sol plus aéré, on garde les nombres actuels.
- **Q3 — Plafonds de taille** (tableau de 4.2, ceux de la variante C de la planche) : à relever ou baisser après avoir vu la capture.

Sans réponse contraire, je pars sur « les deux » pour Q1, ×1,3 pour Q2 et les valeurs du tableau pour Q3.

## 10. Livraison

- **Type de commit** : `feat` (regroupé avec les specs 008 à 011, non commitées)
- **Version** : à fixer au commit
- **Journal des nouveautés** : inchangé (le lot dit déjà « un décor du sol plus riche et plus varié, qui change à chaque partie ») ; sans le niveau 100.
- **Docs à mettre à jour** : README, CLAUDE.md, note dans la spec 011

## 10 bis. Écarts à la conception

- **Étirement vertical** : pour tenir 0,5 de haut, les rochers moussu et anguleux sont plus aplatis que dans la variante C de la planche (étirement 0,45 à 0,7 et 0,35 à 0,55) ; le rocher rond tient à 0,55 à 0,78. Les échelles et nombres (×1,3 : 146 gros éléments à pleine densité) sont ceux de la spec.
- **Mesures** (`npm run test:e2e:decor`) : budget de dessin conservé (PC 62 appels / 70 000 triangles, mobile 63 / 52 000), remplacement de la carte 33 ms sur PC et au plus 145 ms sur téléphone émulé (processeur ×4), pas de fuite.
- **CA6 (revue visuelle)** : en attente du regard du propriétaire.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-26 (« validé » ; Q1 : les deux sortes de bûches ; Q2 : ×1,3 ; Q3 : plafonds du tableau)
- **Remarques de l'utilisateur** : voir la citation de la section 1.
