---
titre: Perforation sans perte de dégâts, Trident à ×6
type: feature
portée: mineure
statut: implémentée
date: 2026-11-29
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Perforation sans perte de dégâts, Trident à ×6

## 1. Demande

> Fais la spec avec le x6 pour le trident qui sera utile en fin de partie

Précédée de : « Si on enlève la pénalité des -15% par ennemi transpercé pour la carabine et le trident et qu'on passe les dégâts
max du trident à x6, fais moi un tableau récapitulatif de combien d'ennemis sont tués au bout de 6min ».

## 4. Comportement attendu

- **Carabine et Trident** : chaque ennemi traversé reçoit les dégâts complets (fin de la perte de 15 %, spec 019).
- **Trident, niveau 6** : dégâts **×6** au lieu de ×5. Texte de la carte : « +94 % de dégâts et lance plus vite ».
- **Inchangés** : nombre de balles et de tridents, ennemis traversés, délais, portées, largeur ; autres armes ; prix.

Mesure par robot à la 6e minute, arme au niveau 6, moyenne de 12 parties :

| | Ennemis tués en 1 minute | Boss seul : PV enlevés en 20 s |
|---|---|---|
| Carabine actuelle | 390 | 162 % |
| Carabine sans perte | 424 | 162 % |
| Trident actuel | 303 | 200 % |
| Trident sans perte, ×6 | 349 | 240 % |

À 6 minutes, ×6 ne tue presque pas plus d'ennemis ordinaires que ×5 (349 contre 346) ; l'apport en fin de partie n'a pas été
mesuré au-delà de ce moment, il sera jugé en jouant.

## 5. Critères d'acceptation

- [x] CA1 : la Carabine et le Trident infligent les mêmes dégâts à tous les ennemis qu'un projectile traverse.
- [x] CA2 : au niveau 6, le Trident inflige ×6 ; les niveaux 1 à 5 sont inchangés.
- [x] CA3 : le nombre d'ennemis traversés par projectile reste celui de la spec 020 et de la spec 019.
- [x] CA4 : le nouveau texte tient dans son cadre sur petits écrans.
- [x] CA5 : les autres armes ne changent pas ; `README.md` et `CLAUDE.md` ne mentionnent plus la perte de dégâts.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-29
- **Remarques de l'utilisateur** : « validé »
