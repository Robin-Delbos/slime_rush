---
titre: Progression du Trident avancée
type: feature
portée: mineure
statut: implémentée
date: 2026-11-29
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Progression du Trident avancée

## 1. Demande

> Pour le trident passe les 2 tridents au niveau 2, les 30 de dégâts au niveau 3, les 0,98s + traverse 2 au niveau 4, le 3ème trident au niveau 5, et le x4 et 0,8s au niveau 6

## 4. Comportement attendu

Remplace le tableau du Trident de la spec 019 (en gras : ce qui change à ce niveau).

| Trident | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Tridents (éventail) | 1 | **2** | 2 | 2 | **3** | 3 |
| Ennemis traversés par trident | 1 | 1 | 1 | **2** | 2 | 2 |
| Dégâts | ×2,4 | ×2,4 | **×3,1** | ×3,1 | ×3,1 | **×5** |
| Secondes entre lancers | 1,3 | 1,3 | 1,3 | **0,98** | 0,98 | **0,8** |

Largeur (1,6), portée (10), éventail et perte de 15 % par ennemi traversé : inchangés. Carabine et autres armes : inchangées.

Textes des niveaux 2 à 6 : « +1 trident », « +30 % de dégâts », « Lance 25 % plus vite, traverse 2 ennemis », « +1 trident »,
« +61 % de dégâts et lance plus vite ».

**Choix de ×5 au niveau 6** (confirmé à la validation, la demande disait ×4). Mesure par robot avec la
nouvelle progression (ennemis tués par minute ; PV d'un boss seul enlevés en 20 s) :

| | Début (niv. 1) | 3 min (niv. 4) | 6 min (niv. 6) | 10 min (niv. 6) |
|---|---|---|---|---|
| Trident actuel | 52 | 145 | 337 | 378 |
| Nouveau, ×4 | 52 | 181 | 341 | 295 |
| Nouveau, ×5 | 52 | 181 | 337 | 378 |
| Carabine | 88 | 340 | 379 | 451 |
| Boss, ×4 | 56 % | 114 % | 163 % | 94 % |
| Boss, ×5 | 56 % | 114 % | 204 % | 118 % |
| Boss, Carabine | 76 % | 173 % | 166 % | 99 % |

À ×4, le Trident tue 35 % d'ennemis en moins que la Carabine à 10 minutes (16 % à ×5).

## 5. Critères d'acceptation

- [x] CA1 : le Trident suit le tableau niveau par niveau, textes compris.
- [x] CA2 : les textes tiennent dans leurs cadres sur petits écrans.
- [x] CA3 : les autres armes ne changent pas.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-29
- **Remarques de l'utilisateur** : « validé avec ×5 »
