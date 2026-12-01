---
titre: Jauges de l'Explosion, du Gel et de la Régénération
type: feature
portée: mineure
statut: implémentée
date: 2026-11-30
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Jauges de l'Explosion, du Gel et de la Régénération

## 1. Demande

> - augmente la jauge de l'explosion à 70.
> - augmente la jauge du gel à 80
> - augmente la jauge de la régénération à 60
> Refais des mesures avec ces valeurs. Dis moi si tu me conseilles de nerfer les armes ou les pouvoirs ?

## 4. Comportement attendu

| Pouvoir | Jauge aujourd'hui | Validée |
|---|---|---|
| Explosion | 60 | **70** |
| Gel | 70 | **90** |
| Régénération | 50 | **60** |

Rien d'autre ne change.

**Seuil d’acceptation** (utilisateur) : une combinaison arme et pouvoir est acceptée si **moins de 6 parties sur 24** tiennent la
minute.

**Rayon du Gel** : la question « peut-on le repasser à 7 ? » reste ouverte ; il reste à 6 dans cette spec. Mesure, parties sur 24
(Aura, le cas le plus difficile) :

| Rayon | Jauge 90 | Jauge 100 | Jauge 120 |
|---|---|---|---|
| 6 | 6 | 0 | 0 |
| 7 | 10 | 5 | 1 |

**Mesure par robot** (héros niveau 60, améliorations au maximum, mode Difficile, immobile de 5 à 6 minutes, sans boss) : parties
sur 24 qui tiennent la minute, avec les valeurs validées.

| Arme | Explosion | Gel | Foudre | Régénération |
|---|---|---|---|---|
| Aura | 3 | **6** | 1 | 0 |
| Mines, va-et-vient courts | 0 | 0 | 0 | 1 |
| Mines, va-et-vient longs | 0 | 0 | 0 | 1 |
| Carabine, Trident, Mines immobiles | 0 | 0 | 0 | 0 |

Sans pouvoir, et avec le Rayon dévastateur : 0 pour toutes les armes. Seule l'Aura avec le Gel dépasse le seuil, d'une partie.

## 5. Critères d'acceptation

- [x] CA1 : les jauges prennent les valeurs validées.
- [x] CA2 : les autres jauges, les effets et les armes ne changent pas.
- [x] CA3 : `README.md` est à jour.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-30
- **Remarques de l'utilisateur** : « Validé avec les valeurs 70 pour explosion, 90 pour gel, 60 pour régénération. Pour
  compenser, est qu'on peut repasser le rayon du gel à 7 ? »
