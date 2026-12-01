---
titre: Crâne cracheur, Carabine perforante, Trident et orbes plus petites
type: feature
portée: complète
statut: implémentée
date: 2026-11-29
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Crâne cracheur, Carabine perforante, Trident et orbes plus petites

## 1. Demande

> Il est encore trop facile de rester immobile avec une arme (de distance ou non) et de spammer son pouvoir spécial, il n'y a que quand un boss arrive qu'on doit bouger. Les orbes des Gardiens sont trop grosses et cachent le héros. Même remarque entre la Carabine et la Lance, comment leur donner un gameplay propre à chacune tout en faisant en sorte que le jeu soit équilibré ?

Après échange d'idées (2026-11-29) :

> Ok pour l'ajout d'un nouvel ennemi qui reste à distance et tire sur le héros (boule, flèche ou peu importe). Pas de flaque toxique. Pour l'Aura et les Gardiens on verra plus tard. Pour la Carabine et la Lance, je spécialiserais la Carabine dans le nombre d'ennemis que les balles peuvent traverser (c'est plus logique que ce soit la Carabine que la Lance qui traverse plus d'ennemis) avec une grande portée. Pour la Lance, je la renommerais bien en « Trident » pour la spécialiser en une arme qui peut éliminer plusieurs ennemis collés grâce à sa largeur, avec une portée plus réduite et qui traverse moins d'ennemis.

> 1. Oui (dégâts dégressifs de la Carabine, trois pointes du Trident). 2. Oui (le cracheur tire hors de portée des armes) mais 16 est trop loin du joueur : portée de la Carabine à 10 et portée de 11 au cracheur. 3. Oui (orbes plus petites).

## 2. Contexte et problème

- Tous les ennemis foncent au contact : un héros immobile les voit venir et les tue. Seuls les boss obligent à bouger.
- Carabine (`rifle`) et Lance (`spear`) tirent toutes deux des projectiles qui traversent : leurs rôles se confondent. Elles choisissent
  leur cible à 10 et 14, mais leurs projectiles volent jusqu'à environ 21 et 20.
- Les orbes des Gardiens (rayon 0,8) sont aussi grosses que le héros.

## 3. Objectif et hors périmètre

- **Objectif** : obliger à bouger hors des combats de boss ; deux armes à distance nettement différentes ; un héros bien visible.
- **Hors périmètre** : différence Aura / Gardiens (plus tard) ; pouvoirs et jauges ; boss ; Mines ; prix.

## 4. Comportement attendu

### Nouvel ennemi : le Crâne cracheur

Le modèle du crâne, teinté d'orange vif, pour être reconnu de loin.

| Réglage | Valeur |
|---|---|
| Apparaît à partir de | 1 min |
| En même temps au plus | 2, puis 1 de plus par minute, jusqu'à 8 |
| PV / vitesse | comme le crâne (22, évolue avec le temps) / 2,4 |
| Butin | 3 XP, pièces comme le crâne |
| Distance de tir | **11** |
| Cadence | un tir toutes les 3 s |
| Tir | une boule en cloche vers **la position du héros au moment du tir**, qui retombe 1,1 s plus tard |
| Alerte | un cercle au sol (rayon 1,8) dès le tir, jusqu'à l'impact |
| Dégâts | 10, augmentés avec le temps et la difficulté comme les autres |

- Il avance jusqu'à 11 du héros, s'arrête et tire. **Il ne recule pas** : on peut aller le chercher.
- Aucune flaque ; une boule ne blesse que le héros, à l'impact.
- Gelé, il ne tire plus ; une boule déjà partie retombe. La Ruée et le mode Légende protègent.
- Il apparaît hors de la clôture, comme les autres ennemis.
- Aucune arme ne l'atteint depuis sa distance de tir (voir ci-dessous) ; les pouvoirs spéciaux le peuvent.

### Carabine : percer des files

- Portée **10**, y compris la balle (elle s'arrête à 10).
- Chaque ennemi traversé retire **15 %** des dégâts de la balle au suivant (cumulés).

| Niveau | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Balles | 1 | 1 | 1 | 1 | **2** | 2 |
| Ennemis traversés | 2 | 3 | 3 | 4 | 5 | **6** |
| Dégâts | ×1,4 | ×1,4 | ×2 | ×2 | ×2 | ×2 |
| Secondes entre tirs | 0,55 | 0,55 | 0,55 | 0,41 | 0,41 | 0,41 |

### Trident (ancienne Lance) : balayer un paquet

- **Nom et icône nouveaux** ; l'identifiant interne reste `spear` : achats, choix et trophées sont conservés.
- Trois pointes côte à côte, parallèles. Portée **8**, y compris le projectile.
- Chaque pointe a sa propre pénétration. **Un ennemi peut être touché plusieurs fois par lancer**, une fois par pointe (un boss,
  large, peut recevoir les trois).

| Niveau | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Largeur totale | 2,6 | 2,6 | 2,6 | **3,2** | 3,2 | 3,2 |
| Ennemis traversés par pointe | 1 | 1 | 1 | 1 | **2** | 2 |
| Dégâts | ×2,4 | **×3,1** | ×3,1 | ×3,1 | ×3,1 | **×4** |
| Secondes entre lancers | 1,3 | 1,3 | **0,98** | 0,98 | 0,98 | **0,8** |

Textes : « Balaie les paquets d'ennemis proches » (arme et niveau 1), puis « +30 % de dégâts », « Lance 25 % plus vite », « Trident
plus large », « Chaque pointe traverse 2 ennemis », « +30 % de dégâts et lance plus vite ». Carabine : « Les tirs traversent
plusieurs ennemis » (arme et niveau 1), puis chaque niveau dit son apport.

### Gardiens : orbes plus petites à l'écran

Le cœur de l'orbe est dessiné avec un rayon de **0,45** au lieu de 0,8, entouré d'une lueur transparente qui montre la zone de
contact. **La zone de contact reste 0,8** : l'équilibrage ne change pas.

## 5. Critères d'acceptation

- [x] CA1 : le cracheur apparaît à partir d'une minute, sans dépasser le nombre prévu.
- [x] CA2 : il s'arrête à 11, tire toutes les 3 s à la position du héros, et ne recule pas quand on s'approche.
- [x] CA3 : le cercle d'alerte s'affiche ; l'impact blesse un héros resté dedans, pas un héros sorti ; gelé, il ne tire pas.
- [x] CA4 : aucune arme ne blesse un cracheur situé à 11 quand le héros ne bouge pas.
- [x] CA5 : la Carabine suit le tableau, perd 15 % de dégâts par ennemi traversé et ne porte pas au-delà de 10.
- [x] CA6 : le Trident suit le tableau, touche un ennemi une fois par pointe qui l'atteint et ne porte pas au-delà de 8.
- [x] CA7 : une sauvegarde qui possède ou a choisi la Lance retrouve le Trident, avec ses trophées.
- [x] CA8 : les orbes sont dessinées plus petites, sans changement de leur zone de contact.
- [x] CA9 : les textes tiennent sur petits écrans.

## 6. Conception

- **Fichiers touchés** : `src/enemies.ts` (type, tir, alertes, boules), `src/assets.ts` (modèle teinté), `src/weaponData.ts`,
  `src/weapons.ts`, `src/game.ts` (sons, effets), `src/icons.ts` ou `src/weaponData.ts` (icône du Trident), `README.md`,
  `CLAUDE.md`.
- **Données et sauvegarde** : aucun nouveau champ.
- **Interface** : icône du Trident dessinée en SVG ; aucun emoji.
- **Alternatives écartées** : flaques toxiques ; portée de 16 pour le cracheur ; trident à large zone unique et faible pénétration
  (la largeur ne servirait à rien).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 à CA4 | apparition, tir, alerte, impact, gel, portées | `tests/spitter.test.ts` |
| CA5, CA6, CA8 | valeurs, dégâts dégressifs, pointes, portées, zone de contact | `tests/systems.test.ts` |
| CA7 | sauvegarde existante | `tests/meta.test.ts` |
| CA3, CA8, CA9 | cracheur et alerte à l'écran, orbes, textes | `tests/e2e/run.mjs` (`--only=spitter`, `--only=orbs`) |

## 8. Points d'attention du projet

- [ ] Mobile à l'horizontale : tout tient sans défiler et les textes restent dans leurs cadres
- [ ] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (appels de dessin du nouvel ennemi à mesurer)
- [ ] Icône : SVG dessiné sur mesure, jamais un emoji
- [ ] Apparition hors de la clôture (`src/spawn.ts`)
- [ ] Le niveau 100 n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

Les chiffres sont **des valeurs de départ, non mesurées**. Après validation, je mesure les deux armes (le Trident, plus cher et plus
risqué, doit tuer nettement plus que la Carabine) et le danger du cracheur ; **tout écart nécessaire te sera proposé avant d'être
appliqué**.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0
- **Journal des nouveautés** (au commit) : nouvel ennemi, « Crâne cracheur » ; la Carabine traverse les ennemis ; la Lance devient
  le Trident. Les lignes sur les armes prévues par la spec 016 sont revues en conséquence.
- **Docs à mettre à jour** : `README.md`, `CLAUDE.md`

## Suite donnée (2026-11-29)

- Le **Crâne cracheur a été retiré** à la demande de l'utilisateur (spec 018) : CA1 à CA4 et ses tests n'ont plus d'objet.
- L'idée de la section 9 (le Trident doit tuer plus que la Carabine) est abandonnée : « les armes doivent être équilibrées même si
  certaines sont plus chères que d'autres ». Les valeurs des armes sont revues dans une prochaine spec.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-29
- **Remarques de l'utilisateur** : « Validé sauf pour le trident : un ennemi peut être touché plusieurs fois par lancer de trident » (spec corrigée en ce sens)
