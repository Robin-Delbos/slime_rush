---
titre: Ruée plus large
type: feature
portée: mineure
statut: implémentée
date: 2026-11-27
version-cible: 0.10.0 (les pouvoirs au choix ne sont pas encore publiés : même version)
---

# Ruée plus large

## 1. Demande

> Avant de passer aux armes, mets la largeur de Ruée à 2.

## 4. Comportement attendu

Le couloir de la Ruée passe de **1,6 à 2** de large (comme le Rayon dévastateur) : `DASH_HALF_WIDTH` passe de 0,8 à 1 dans
`src/specials.ts`. Les ennemis sont touchés un peu plus loin de part et d'autre du trajet (environ 10 % de portée en plus pour
un slime, rayon du héros et de l'ennemi compris).

Portée (3 à 12), durée, dégâts (×5) et invulnérabilité (0,45 s) ne changent pas. Cette spec remplace, pour la largeur seule,
le « inchangée » de la spec 013. Rien à ajouter au journal des nouveautés (la Ruée est nouvelle dans la 0.10.0).

## 5. Critères d'acceptation

- [x] CA1 : la Ruée a un couloir de 2 de large ; elle touche un ennemi au nouveau bord et épargne celui juste au-delà
  (`tests/specials.test.ts`, valeur et test du couloir existants).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-27
- **Remarques de l'utilisateur** : « validé »
