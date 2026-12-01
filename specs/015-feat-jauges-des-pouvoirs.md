---
titre: Jauges des pouvoirs plus longues, rayons de l'Explosion et du Gel rétablis
type: feature
portée: mineure
statut: implémentée
date: 2026-11-27
version-cible: 0.10.0 (les pouvoirs au choix ne sont pas encore publiés : même version)
---

# Jauges des pouvoirs plus longues, rayons de l'Explosion et du Gel rétablis

## 1. Demande

> Il y a un souci avec Explosion, Foudre et Gel car ils se rechargent trop vite et permettent de spammer l'attaque sans bouger, ce qui n'est pas un gameplay intéressant. Il faudrait augmenter leur jauge de rechargement. En faisant ça, on peut repasser le rayon de l'Explosion à 5 et celui du Gel à 8. Pour équilibrer, est-ce qu'il faudrait changer la jauge des autres pouvoirs ou pas ?

> Jauge fixe, jauge de 60 pour Explosion, Gel et Foudre, 50 pour Rayon et Régénération et 40 pour Ruée.

## 4. Comportement attendu

Jauge = points d'XP d'ennemis à tuer (un slime vaut 1), fixe pendant toute la partie, remplie seulement par les ennemis tués.

| Pouvoir | Jauge | Rayon |
|---|---|---|
| Explosion | 30 → **60** | 4 → **5** |
| Foudre en chaîne | 30 → **60** | |
| Gel | 40 → **60** | 6 → **8** |
| Régénération | 40 → **50** | |
| Ruée | 30 → **40** | |
| Rayon dévastateur | 40 → **50** | |

Le reste (dégâts, durées, portées, prix) ne change pas. Cette spec remplace, pour les jauges et les deux rayons, les valeurs de la
spec 013.

- **Code** : `charge` de chaque pouvoir (`src/specialData.ts`), `SPECIAL_COST`, `SPECIAL_RADIUS` et `FREEZE_RADIUS`
  (`src/specials.ts`) ; `README.md` (tableau et texte de l'attaque spéciale).
- **Journal des nouveautés** (au commit, entrée 0.10.0, « changé ») : « L’explosion demande deux fois plus d’ennemis tués pour se
  recharger. » Cette ligne remplace celle prévue par la spec 013 (l'Explosion retrouve la taille publiée).

**Mesures en simulation avec ces valeurs** (robot, héros très ou moyennement amélioré, sans les Mines) :

| Pouvoir | 1er lancer en début de partie | Recharge à 6 min, héros immobile | Tient 90 s immobile à 6 min |
|---|---|---|---|
| Explosion | 47 → 78 s | 3,3 → 5,5 s | 3/8 → 1/8 |
| Foudre | 47 → 78 s | 3,8 → 5,9 s | 3/8 → 1/8 |
| Gel | 54 → 78 s | 4,3 → 5,6 s | 5/8 → **4/8** |

(Valeurs « avant » : les jauges actuelles, avec les rayons déjà remis à 5 et 8.)

- **Gel** : avec un rayon de 8 et une jauge de 60, il reste presque aussi possible de tenir sans bouger. À 80 : 2/8.
- **Régénération** : en mouvement à 6 min, le héros tient 90 s dans 14 parties sur 24 avec 50 (15 avec 40, 1 à 3 avec les autres
  pouvoirs). À 80 : 11 sur 24.

## 5. Critères d'acceptation

- [x] CA1 : les jauges valent 60 (Explosion, Foudre, Gel), 50 (Régénération, Rayon) et 40 (Ruée) ; la jauge se remplit en
  proportion (`tests/specials.test.ts`).
- [x] CA2 : l'Explosion a un rayon de 5 et le Gel un rayon de 8 (`tests/specials.test.ts`).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-27
- **Remarques de l'utilisateur** : « validé avec mes valeurs » (jauge du Gel gardée à 60, Régénération à 50)
