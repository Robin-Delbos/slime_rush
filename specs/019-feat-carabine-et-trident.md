---
titre: Carabine et Trident, nouvelles valeurs
type: feature
portée: complète
statut: implémentée
date: 2026-11-29
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Carabine et Trident, nouvelles valeurs

## 1. Demande

> Je vais surtout me concentrer sur la Carabine et le Trident pour l'instant. Voici les changements à apporter : la Carabine peut traverser au maximum 4 ennemis, à une portée de 12, et tire 3 balles en éventail au maximum. Le Trident a aussi une perte de dégâts par traversée de 15 % et une portée de 10. Il n'y a pas 3 pointes parallèles mais bien 3 tridents en éventail au niveau maximum, chaque trident a une largeur de 1,6. Chaque trident peut traverser 2 ennemis maximum.

Précision antérieure (2026-11-29) : « les armes doivent être équilibrées même si certaines sont plus chères que d'autres ».

## 2. Contexte et problème

Spec 017 : Carabine (2 balles, traverse 6, portée 10) ; Trident (trois pointes parallèles formant un seul lancer, sans perte de
dégâts, portée 8). Valeurs dans `src/weaponData.ts`, comportement dans `src/weapons.ts`.

## 3. Objectif et hors périmètre

- **Objectif** : appliquer les valeurs demandées au niveau 6, avec une progression cohérente.
- **Hors périmètre** : autres armes, pouvoirs, jauges, prix. Dégâts (sauf Trident au niveau 6) et délais inchangés.

## 4. Comportement attendu

« Ennemis traversés » : ennemis percés en plus du dernier touché (traverser 4 = jusqu'à 5 ennemis touchés par balle).

| Carabine | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Balles (éventail) | 1 | **2** | 2 | 2 | **3** | 3 |
| Ennemis traversés | 2 | 2 | 2 | **3** | 3 | **4** |
| Dégâts | ×1,4 | ×1,4 | **×2** | ×2 | ×2 | ×2 |
| Secondes entre tirs | 0,55 | 0,55 | 0,55 | **0,41** | 0,41 | 0,41 |
| Portée | 12 | 12 | 12 | 12 | 12 | 12 |

| Trident | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Tridents (éventail) | 1 | 1 | 1 | **2** | 2 | **3** |
| Ennemis traversés par trident | 1 | 1 | 1 | 1 | **2** | 2 |
| Dégâts | ×2,4 | **×3,1** | ×3,1 | ×3,1 | ×3,1 | **×5** |
| Secondes entre lancers | 1,3 | 1,3 | **0,98** | 0,98 | 0,98 | **0,8** |
| Largeur d'un trident | 1,6 | 1,6 | 1,6 | 1,6 | 1,6 | 1,6 |
| Portée | 10 | 10 | 10 | 10 | 10 | 10 |

- **Perte de dégâts** : les deux armes perdent 15 % à chaque ennemi traversé (cumulés).
- **Portée** : la visée et le projectile s'arrêtent à la portée.
- **Éventail** : angles actuels des projectiles multiples (Carabine : 0,2 radian entre deux balles) ; entre deux tridents, 0,3.
- **Plusieurs coups** : chaque trident compte à part, un ennemi large peut donc être touché par les trois.
- **Dessin** : chaque projectile du Trident a la forme d'un trident (trois pointes réunies), de 1,6 de large.

Textes : Carabine, niveaux 2 à 6 : « +1 balle », « +43 % de dégâts », « Tire 25 % plus vite, traverse 3 ennemis », « +1 balle »,
« Les tirs traversent 4 ennemis ». Trident : « +30 % de dégâts », « Lance 25 % plus vite », « +1 trident », « Chaque trident
traverse 2 ennemis », « +1 trident, +61 % de dégâts et plus vite ».

## 5. Critères d'acceptation

- [x] CA1 : les deux armes suivent les tableaux, niveau par niveau.
- [x] CA2 : chacune perd 15 % de dégâts par ennemi traversé.
- [x] CA3 : la Carabine ne porte pas au-delà de 12, le Trident au-delà de 10.
- [x] CA4 : le Trident lance 1 à 3 tridents en éventail, de 1,6 de large, chacun comptant ses propres ennemis.
- [x] CA5 : le projectile se voit comme un trident ; les textes tiennent sur petits écrans.
- [x] CA6 : les autres armes ne changent pas.

## 6. Conception

- **Fichiers touchés** : `src/weaponData.ts`, `src/weapons.ts` (portées, éventail, forme du trident ; les Mines gardent leur distance
  de détection actuelle), `README.md`, `CLAUDE.md`.
- **Données et sauvegarde** : rien.
- **Interface** : textes ci-dessus ; icône inchangée.
- **Alternatives écartées** : les trois pointes parallèles de la spec 017.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 à CA4, CA6 | valeurs, dégâts dégressifs, portées, éventail | `tests/systems.test.ts` (écrits avant le code) |
| CA5 | capture du Trident en jeu, textes au menu et sur les cartes | `tests/e2e/run.mjs --only=orbs` (menus) et nouveau `--only=trident` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : les textes restent dans leurs cadres
- [x] Rien de coûteux dans la boucle de jeu (recherches par `Enemies.nearby`, maillages instanciés)
- [x] Le niveau 100 n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

**Équilibre dans une foule dense.** Au niveau 6, la Carabine peut toucher jusqu'à 15 ennemis par tir (environ 37 par seconde), le
Trident 9 (environ 11 par seconde), soit un rapport de 1 à 3,3, avec une portée plus longue pour la Carabine. La largeur aide le
Trident à atteindre son maximum, sans combler l'écart. Non mesuré. Pistes, à choisir : lancer le Trident plus vite ; ralentir la
Carabine ; ou implémenter tel quel et mesurer.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0
- **Journal des nouveautés** (au commit) : les lignes sur la Carabine et le Trident reprennent ces valeurs
- **Docs à mettre à jour** : `README.md`, `CLAUDE.md`

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-29
- **Remarques de l'utilisateur** : « Validé mais pour équilibrer, augmente les dégâts maximums du trident à x5 »
