---
titre: Équilibrage des armes
type: feature
portée: complète
statut: implémentée
date: 2026-11-27
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Équilibrage des armes

## 1. Demande

> Contrairement aux pouvoirs, chaque arme doit être un minimum efficace contre les ennemis classiques, c'est la base du gameplay. Contre les boss, ça peut varier car on pourra compléter avec un pouvoir spécial pour les boss. Les armes de corps à corps comme l'aura ou les mines sont désavantagées car elles demandent d'être au contact des ennemis et boss pour les tuer, ce qui est risqué. De plus, même pour les armes, je ne veux pas récompenser les gameplays immobiles. Est-ce qu'il faudrait modifier les Gardiens pour qu'ils puissent tout le temps toucher une cible collée au héros ? Le fait que la Lance soit si forte est surtout grâce à son pouvoir pénétrant et comme les ennemis s'alignent facilement, ça simplifie les choses.

Retours sur la proposition (2026-11-27) :

> Rédige la spec mais ne change pas le comportement des armes Aura et Gardiens quand le héros est immobile, le joueur ne comprendrait pas pourquoi son arme est moins efficace, ce n'est pas intuitif.

> Si on veut mettre des pénalités à l'arrêt, il faut que le joueur en soit clairement conscient, que ce soit logique et intuitif.

Rôles validés : Carabine polyvalente à distance ; Gardiens bouclier rapproché ; Aura nettoyage de zone, faible sur les boss ; Lance
perce des lignes ; Mines pièges en se déplaçant.

## 2. Contexte et problème

Valeurs dans `src/weaponData.ts`, comportements dans `src/weapons.ts`.

- La **Lance** traverse tous les ennemis : environ 4 fois plus de morts que la Carabine en fin de partie.
- Les **Gardiens** ne touchent jamais un slime collé au héros (il est à l'intérieur de l'orbite), et l'« Orbite plus large » agrandit
  cette zone morte.
- La **Carabine** et l'**Aura** tuent peu d'ennemis passé 3 minutes.

## 3. Objectif et hors périmètre

- **Objectif** : les cinq armes tuent assez d'ennemis ordinaires ; leur force contre les boss peut différer ; aucune arme ne rend
  rentable le fait de rester immobile.
- **Hors périmètre** : Mines (inchangées : elles exposent le plus le héros) ; prix ; améliorations permanentes ; pouvoirs.

## 4. Comportement attendu

Dégâts en multiples d'un tir du héros. Niveaux 1 à 6.

| Arme | Valeur | Actuel | Nouveau |
|---|---|---|---|
| Carabine | dégâts | 1 · 1 · 1,35 · 1,35 · 1,35 · 1,35 | **1,4 · 1,4 · 2 · 2 · 2 · 2** |
| | ennemis traversés | 0 · 0 · 0 · 0 · 1 · 1 | **0 · 0 · 0 · 1 · 2 · 3** |
| Gardiens | orbes | 2 · 3 · 3 · 3 · 4 · 5 | **4 · 5 · 5 · 5 · 6 · 7** |
| | dégâts | 0,8 · 0,8 · 1,05… | **3 · 3 · 4 · 4 · 4 · 4** |
| Aura | rayon | 3 · 3,6 · 3,6 · 3,6 · 4,5 · 4,5 | **3,5 · 4,2 · 4,2 · 4,2 · 5,2 · 5,2** |
| | dégâts | 0,7 · 0,7 · 0,7 · 1 · 1 · 1 | **1,2 · 1,2 · 1,2 · 1,9 · 1,9 · 1,9** |
| | secondes entre pulsations | 0,9 · 0,9 · 0,68 · 0,68 · 0,68 · 0,41 | **0,8 · 0,8 · 0,6 · 0,6 · 0,6 · 0,4** |
| Lance | ennemis traversés | tous | **3 · 3 · 3 · 3 · 5 · 5** |

Ce qui n'est pas cité ne change pas (cadences de la Carabine, de la Lance et des Gardiens, dégâts et largeur de la Lance, distances
d'orbite).

### Gardiens : va-et-vient

- Chaque orbe **oscille entre 1 du héros et le rayon d'orbite** (2,4 puis 3,2) : un ennemi collé au héros est touché.
- Orbes plus rapides (vitesse de rotation 2,6 → 5) et plus grosses (rayon 0,32 → 0,8), lueur réduite en proportion.

### Gardiens : éteints à l'arrêt (pénalité visible)

- Quand le héros ne se déplace pas, les orbes **deviennent grises et perdent leur lueur** (fondu de 0,3 s) et retouchent un même
  ennemi **4 fois moins souvent**. Elles se rallument dès qu'il bouge.
- « Immobile » = le héros ne change pas de place : pousser contre la clôture compte comme immobile.
- La description de l'arme (menu et cartes) l'annonce : **« Orbes tournantes, éteintes à l'arrêt »**.
- **L'Aura n'a aucune pénalité** et se comporte pareil à l'arrêt et en mouvement.

### Aura : sans recul

L'Aura **ne repousse plus** les ennemis (à l'arrêt comme en mouvement) : sans cela, un héros immobile les tient à distance.

### Textes des niveaux

| Arme | Niveau : nouveau texte |
|---|---|
| Carabine | 3 : « +43 % de dégâts » ; 4 : « Tire 25 % plus vite et traverse 1 ennemi » ; 5 : « Les tirs traversent 2 ennemis » ; 6 : « +1 projectile, traverse 3 ennemis » |
| Gardiens | 3 : « +33 % de dégâts » |
| Aura | 4 : « +58 % de dégâts » ; 6 : « Pulse 33 % plus vite » |
| Lance | arme et niveau 1 : « Transperce une file d'ennemis » ; 5 : « Lances plus larges, traversent 2 ennemis de plus » |

## 5. Critères d'acceptation

- [x] CA1 : les valeurs des niveaux sont celles du tableau ; les Mines, les prix et le reste ne changent pas.
- [x] CA2 : une lance touche au plus 4 ennemis (6 à partir du niveau 5).
- [x] CA3 : les Gardiens touchent un ennemi collé au héros, à tous les niveaux.
- [x] CA4 : héros immobile (y compris contre la clôture), les orbes sont grises, sans lueur, et retouchent un ennemi 4 fois moins
  souvent ; en mouvement, elles retrouvent couleur et cadence.
- [x] CA5 : l'Aura inflige ses dégâts sans déplacer les ennemis, de la même façon à l'arrêt et en mouvement.
- [x] CA6 : les textes disent ce que fait chaque niveau et tiennent dans leurs cadres (320 et 360 px, paysage).

## 6. Conception

- **Fichiers touchés** : `src/weaponData.ts` (valeurs, textes) ; `src/weapons.ts` (va-et-vient, état éteint, recul de l'Aura) ;
  `src/player.ts` (savoir si le héros a réellement changé de place) ; `README.md` (tableau des armes) ; `CLAUDE.md` (règle
  d'équilibrage des armes).
- **Données et sauvegarde** : rien.
- **Interface** : textes ci-dessus ; aucune icône nouvelle.
- **Test remplacé** : « l'arme de coffre est 10 à 20 % plus forte que la carabine et la lance » (`tests/systems.test.ts`) mesurait
  dégâts × nombre / délai, sur une cible. Cette règle ne décrit plus l'équilibre voulu (et échouerait avec les nouveaux dégâts de la
  Carabine) : il est remplacé par un test des valeurs de ce tableau.
- **Alternatives écartées** : pénalité à l'arrêt pour l'Aura (inutile sans recul) ; Gardiens sans pénalité (un héros immobile
  survit 74 à 120 s sur 120 en simulation) ; orbes seulement ralenties à l'arrêt (55 à 110 s : effet insuffisant) ; Gardiens plus
  faibles sans pénalité (deux fois moins de morts que les autres armes).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2 | valeurs, nombre d'ennemis traversés | `tests/systems.test.ts` |
| CA3, CA4, CA5 | contact, cadence et couleur à l'arrêt, clôture, positions après une pulsation | `tests/systems.test.ts` |
| CA4 | couleur des orbes relevée sur la capture, en mouvement puis à l'arrêt | `tests/e2e/run.mjs` (nouveau scénario `--only=orbs`) |
| CA6 | menu et cartes de niveau à 320 px, 360 px et à l'horizontale | `tests/e2e/run.mjs --only=orbs` ; `--only=texts` avant le commit |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : la description plus longue des Gardiens tient dans la colonne des armes (tests `fit` et `texts`)
- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (recherches par `Enemies.nearby`)
- [x] Le niveau 100 n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

**Q1. Pénalité visible des Gardiens : d'accord ?** C'est la seule pénalité à l'arrêt de cette spec. Les orbes grises et éteintes se
voient, et la description l'annonce.

**Q2. Taille des orbes.** À 0,8 de rayon, elles sont presque aussi grosses qu'un slime : à juger en jouant. Des orbes de 0,65 tuent
environ un quart d'ennemis en moins.

### Mesures en simulation

Robot qui se déplace au contact de la foule, niveau d'arme fixé (1 au début, 4 à 3 min, 6 ensuite), sans pouvoir spécial.

| Ennemis tués par minute (actuel → nouveau) | Début | 3 min | 6 min | 10 min |
|---|---|---|---|---|
| Carabine | 55 → 71 | 99 → 273 | 207 → 432 | 249 → 452 |
| Gardiens | 22 → 50 | 85 → 245 | 99 → 406 | 62 → 443 |
| Aura | 17 → 68 | 123 → 257 | 182 → 337 | 179 → 475 |
| Lance | 69 → 67 | 551 → 250 | 806 → 463 | 836 → 568 |
| Mines (inchangées) | 69 | 507 | 819 | 931 |

| Survie d'un héros immobile, en secondes (actuel → nouveau) | Début | 3 min | 6 min | 10 min |
|---|---|---|---|---|
| Carabine | 47 → 49 | 19 → 21 | 17 → 18 | 15 → 17 |
| Gardiens | 25 → 91 | 16 → 22 | 12 → 28 | 11 → 27 |
| Aura | 49 → 89 | 19 → 29 | 18 → 27 | 28 → 27 |
| Lance | 41 → 41 | 19 → 19 | 17 → 17 | 16 → 16 |
| Mines (inchangées) | 25 | 14 | 12 | 11 |

Gardiens et Aura tiennent donc plus longtemps à l'arrêt que les armes à distance, surtout dans la première minute et demie
(environ 90 s contre 40 à 50), sans permettre de survivre sans bouger ensuite.

| PV d'un boss seul enlevés en 20 s, à 6 min | Carabine | Gardiens | Aura | Lance | Mines |
|---|---|---|---|---|---|
| actuel → nouveau | 103 → 152 % | 19 → 79 % | 17 → 38 % | 152 % | 113 % |

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0
- **Journal des nouveautés** (au commit, « changé ») : « Armes rééquilibrées : la Carabine, les Gardiens et l'Aura sont plus
  efficaces, la Lance traverse moins d'ennemis. » ; « Les Gardiens vont et viennent autour de vous, et s'éteignent quand vous vous
  arrêtez. » ; « L'Aura ne repousse plus les ennemis. »
- **Docs à mettre à jour** : `README.md`, `CLAUDE.md` (fait)
- **Reste à faire au commit** : version 0.10.0 et ses lignes dans le journal des nouveautés

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-27
- **Remarques de l'utilisateur** : « validé, je testerai en jeu »
