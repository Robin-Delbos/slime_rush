---
titre: Anti-immobilité, Aura, Trident, Mines, Foudre et Gel affaiblis
type: feature
portée: mineure
statut: implémentée
date: 2026-11-30
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Anti-immobilité : Aura, Trident, Mines, Foudre et Gel affaiblis

## 1. Demande

> Le but est que aucune arme ne permette de tenir 1 minute sans bouger à partir de 5 minutes. Même en la combinant avec des
> pouvoirs spéciaux comme explosion que l'on spamm sur notre héros

> B avec dégâts max x1.6 et rayon 3,3 → 4,8. Foudre : 30 cibles max. Gel : Rayon 6 jauge 70. Explosion et régénration : on ne
> touche pas. Pour les mines : rayon de 1,6 → 2,1 (pour les tester, je fais des vas et vients de droite à gauche pour que le
> héros puisse poser des mines)

Demandes précédentes reprises : « Ok pour le trident » (lancers plus espacés).

Conditions de test de l'utilisateur : héros niveau 60 à 5 minutes, améliorations permanentes au maximum, mode Difficile, entre
5 et 6 minutes, les boss précédents éliminés.

## 4. Comportement attendu

| Arme | Valeur (niveau 1 à 6) | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Aura | Dégâts | ×1,1 | ×1,1 | ×1,1 | **×1,6** | **×1,6** | **×1,6** |
| Aura | Rayon | **3,3** | **4,0** | **4,0** | **4,0** | **4,8** | **4,8** |
| Trident | Secondes entre lancers | **1,4** | **1,4** | **1,4** | **1,05** | **1,05** | **0,88** |
| Mines | Rayon de l'explosion | **1,6** | **1,6** | **1,6** | **2,0** | **2,0** | **2,0** |

| Pouvoir | Valeur | Aujourd'hui | Après |
|---|---|---|---|
| Foudre en chaîne | Cibles au maximum | 40 | **30** |
| Gel | Rayon | 8 | **6** |
| Gel | Jauge | 60 | **70** |

- Textes des cartes de l'Aura : niveau 4 « +45 % de dégâts » (au lieu de « +55 % ») ; niveau 5 « +20 % de rayon » (au lieu de
  « +25 % »).
- Tout le reste est inchangé (Carabine, Explosion, Régénération, Ruée, Rayon dévastateur, délais de l'Aura).

## 5. Critères d'acceptation

- [x] CA1 : l'Aura, le Trident et les Mines suivent le premier tableau, niveau par niveau, textes compris.
- [x] CA2 : la Foudre touche au plus 30 ennemis.
- [x] CA3 : le Gel agit dans un rayon de 6 et sa jauge vaut 70.
- [x] CA4 : les textes modifiés tiennent dans leurs cadres sur petits écrans.
- [x] CA5 : rien d'autre ne change ; `README.md` est à jour.

## 9. Questions ouvertes

Aucune. Les valeurs demandées sont appliquées sans nouvelle mesure ; l'utilisateur les teste en jeu.

**Point de vigilance.** Avec des valeurs proches (Mines à 2,1), la mesure par robot montrait que l'objectif des 1 minute sans
bouger n'était pas atteint, surtout avec le Gel (Aura, Carabine), l'Explosion (Aura) et, avec des va-et-vient courts, la
Régénération (Mines). Un ajustement qui l'atteignait (Aura ×1,5, rayon 4,4, délai 0,55 s au niveau 6 ; Gel à jauge 90 ; Mines
1,4 → 1,8) a été écarté, car il réduisait fortement le nombre d'ennemis tués.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-30
- **Remarques de l'utilisateur** : « applique mes réglages tels quels sauf pour le rayon des mines où tu peux prendre 1,6 → 2
  comme rayon. Ne refais pas de simulation, je testerai moi même en jeu. »
