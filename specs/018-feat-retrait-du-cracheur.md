---
titre: Retrait du Crâne cracheur
type: feature
portée: mineure
statut: implémentée
date: 2026-11-29
version-cible: 0.10.0 (le cracheur n'a jamais été publié)
---

# Retrait du Crâne cracheur

## 1. Demande

> Je ne suis pas très fan des cracheurs finalement, ça impose au joueur de toujours être en mouvement. Je préférerais un gameplay où le joueur doit courir, puis faire une pause de 5 secondes puis recourir, etc.

> Supprime simplement les cracheurs du jeu, comme avant.

## 4. Comportement attendu

- Le Crâne cracheur disparaît entièrement : ennemi, boules, cercles d'alerte, sons et effets, raccourci de débogage.
- Les ennemis sont de nouveau ceux d'avant la spec 017.
- Ses tests (`tests/spitter.test.ts`, scénario `--only=spitter`) sont supprimés avec lui, et les textes du `README.md` et du
  `CLAUDE.md` sont retirés.
- **Le reste de la spec 017 est conservé** : Carabine perforante, Trident, orbes plus petites. Les projectiles continuent de s'arrêter
  à la portée de leur arme (10 et 8) ; cette règle sera revue avec les valeurs des armes.
- Journal des nouveautés : aucune mention du cracheur.

## 5. Critères d'acceptation

- [x] CA1 : aucun cracheur n'apparaît, à aucun moment d'une partie, et son type n'existe plus (`tests/systems.test.ts`).
- [x] CA2 : il ne reste aucune trace du cracheur dans le code, les tests et les textes.
- [x] CA3 : les armes de la spec 017 se comportent comme avant ce retrait (tests unitaires inchangés).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-29
- **Remarques de l'utilisateur** : « validé pour supprimer les cracheurs »
