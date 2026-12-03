---
titre: Les récompenses des défis du jour et de la semaine non récupérées sont perdues au renouvellement
type: fix
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: 0.12.0 (les défis ne sont pas encore commités : la version reste 0.12.0)
---

# Récompenses non récupérées : perdues au renouvellement

## 1. Demande

> Est ce que c'est un comportement classqie de garder des récompenses de défis quotidien / hebdomadaire si elles ne sont pas récupérés. Est ce qu'on ne pourrait pas tout simplement les perdre ?

## 2. Contexte et problème

- **Aujourd'hui** (spec 030) : un défi du jour ou de la semaine réussi mais non récupéré passe dans une liste `pending` et reste récupérable sans limite.
- **Conséquences** : la liste grossit à chaque période oubliée ; la **vue de la pause** montre ces anciens défis en plus des trois en cours et finit par défiler (défaut trouvé par la suite complète : `✗ petit-paysage : la pause montre les 3 quotidiens et les 3 hebdomadaires`) ; les onglets Quotidiens et Hebdomadaires défilent aussi sur téléphone.

## 3. Objectif et hors périmètre

- **Objectif** : une récompense du jour ou de la semaine non récupérée avant le renouvellement est **perdue**. La liste ne contient jamais que les 3 défis en cours.
- **Hors périmètre** : les permanents et les défis cachés, qui n'expirent jamais.

## 4. Comportement attendu

- Au renouvellement (minuit, heure de Paris ; lundi pour la semaine), les anciens défis disparaissent avec leurs récompenses non récupérées.
- Aucun message supplémentaire (décision de l'utilisateur) : le chronomètre « Nouveaux défis dans … » donne déjà l'échéance. La notification en partie et les pastilles ne changent pas.
- **Partie à cheval sur minuit** : un défi annoncé réussi à 23 h 58 dans une partie qui finit à 0 h 02 est perdu, comme les autres (c'est déjà le cas aujourd'hui : la partie compte pour les nouveaux défis). Rien de particulier (décision de l'utilisateur).

## 5. Critères d'acceptation

- [x] CA1 : après le renouvellement, un défi réussi non récupéré n'apparaît plus, n'est plus récupérable et n'est plus compté dans les pastilles.
- [x] CA2 : les quotidiens et les hebdomadaires affichent toujours exactement 3 défis, dans l'écran comme dans la pause, qui tiennent sans défiler de 320 à 412 px de haut.
- [x] CA3 : les permanents et les défis cachés non récupérés restent récupérables.
- [x] CA4 : une sauvegarde qui contient l'ancienne liste `pending` se charge sans erreur ; la liste est abandonnée.

## 6. Conception

- **Fichiers touchés** : `src/challenges.ts` (plus de `pending` ni de défis « passés »), `src/challengeSave.ts` (champ retiré).
- **Données et sauvegarde** : champ `challenges.pending` supprimé (jamais publié : rien à rembourser).
- **Alternatives écartées** :
  - **Garder** (comportement actuel) : rien n'est perdu, mais listes qui grossissent et écrans qui défilent.
  - **Créditer automatiquement** au renouvellement : rien n'est perdu, mais les coffres s'ouvriraient sans le joueur, et récupérer à la main n'aurait plus d'intérêt.

## 7. Plan de test

TDD : tests unitaires modifiés et vus échouer avant le code.

| Critère | Test | Où |
|---|---|---|
| CA1, CA3 | passage de jour et de semaine avec récompenses en attente ; permanents conservés | `tests/challenges.test.ts` |
| CA4 | ancienne sauvegarde avec `pending` | `tests/challengesave.test.ts` |
| CA2 | renouvellement avec récompense en attente : 3 cartes | `tests/e2e/run.mjs` (`--only=challenges`) |

Le scénario `challenges` est rejoué sur toutes ses tailles, ce qui termine aussi la vérification de la spec 034.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler ; les textes restent dans leurs cadres
- [x] Sauvegarde : champ retiré de `sanitizeSave`
- [x] Journal des nouveautés : préciser dans l'entrée 0.12.0 que les récompenses du jour et de la semaine se récupèrent avant le renouvellement
- [x] Pas d'ombre de texte, aucun emoji

## 9. Questions ouvertes

Aucune. Tranché le 2026-12-03 : pas de message « À récupérer avant … » (le chronomètre suffit) ; rien de particulier pour une partie à cheval sur minuit.

## 10. Livraison

- **Type de commit** : inclus dans le `feat` des défis, pas encore commité
- **Version** : reste 0.12.0
- **Journal des nouveautés** : l'entrée 0.12.0 précise : « Les récompenses des défis du jour et de la semaine sont à récupérer avant leur renouvellement. » (le seul endroit où le joueur l'apprend)
- **Docs à mettre à jour** : README, CLAUDE.md (plus de récompenses conservées), spec 030 (renvoi vers cette spec)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : récompenses perdues au renouvellement, sans message supplémentaire ; rien de particulier à minuit.
