---
titre: Jauge du Gel à 100
type: feature
portée: mineure
statut: implémentée
date: 2026-11-30
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Jauge du Gel à 100

## 1. Demande

> ok pour la jauge à 100 avec le rayon 6 pour le gel
> Ne pas toucher au reste

## 4. Comportement attendu

| Gel | Aujourd'hui | Après |
|---|---|---|
| Jauge | 90 | **100** |
| Rayon | 6 | 6 (inchangé) |

Rien d'autre ne change : ni les armes, ni les autres pouvoirs, ni la durée et les dégâts du Gel.

Mesure par robot (héros niveau 60, améliorations au maximum, mode Difficile, immobile de 5 à 6 minutes, sans boss) : avec un
rayon de 6 et une jauge de 100, aucune des quatre armes ne tient la minute avec le Gel (0 partie sur 24).

## 5. Critères d'acceptation

- [x] CA1 : la jauge du Gel vaut 100.
- [x] CA2 : rien d'autre ne change.
- [x] CA3 : `README.md` est à jour.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-30
- **Remarques de l'utilisateur** : « validé »
