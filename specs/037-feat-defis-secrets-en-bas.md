---
titre: Défis secrets en bas de la liste des permanents
type: feature
portée: mineure
statut: implémentée
date: 2026-12-03
version-cible: 0.13.0 (la spec 036 n'est pas encore commitée : la version reste 0.13.0)
---

# Défis secrets en bas de la liste des permanents

## 1. Demande

> Peux tu passer les défis secrets en bas de la liste des défis permanents

## 4. Comportement attendu

Aujourd'hui (spec 036), les tuiles secrètes sont en tête des permanents, après les récompenses à récupérer. Nouvel ordre :

1. les récompenses à récupérer, **y compris celle d'un défi secret accompli** ;
2. les autres défis en cours ;
3. les défis secrets en cours (tuiles « Défi secret ») ;
4. les défis terminés et récupérés ;
5. les défis secrets déjà récupérés (mention « Secret »), tout à la fin.

Rien d'autre ne change (tuiles, textes, pastilles, récompenses). La mention du journal des nouveautés reste valable.

## 5. Critères d'acceptation

- [x] CA1 : les tuiles secrètes sont après tous les défis en cours et avant les défis récupérés (test : `tests/challenges.test.ts`).
- [x] CA2 : un défi secret à récupérer est en tête de liste, avec les autres récompenses ; une fois récupéré, il est le dernier de la liste (même test).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03 (en demandant de ne lancer que les tests unitaires : scénario navigateur `challenges` rejoué avec la suite complète avant le commit, tout passe)
- **Remarques de l'utilisateur** : ordre corrigé le 2026-12-03 (les secrets en cours avant les défis récupérés, les secrets récupérés à la toute fin).
