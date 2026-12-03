---
titre: Retours sur les défis (parties jouées, fin de partie sur petit écran, compteurs, or, fond, récupération)
type: fix
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: 0.12.0 (les défis ne sont pas encore commités : la version reste 0.12.0)
---

# Retours sur les défis

## 1. Demande

> -> Le défi sur le nombre de partie jouée ne s'incrémente que quand on meurt et pas quand on quitte la partie.
> -> BUG: sur un téléphone de 320px de large, le nombre de défi terminé en fin de partie disparaît en bas de l'écran
> -> au lieu d'afficher un "!" sur le bouton "Défis", afficher le nombre de défi à récupérer. Pareil sur les onglets Quotidiens/Hebdomadaires/Permanents
> -> afficher le nombre total de pièce dans l'écran des défis (pour voir le nombre augmenter quand on récupère des pièces)
> -> l'opacité de l'écran des défis n'est pas la même que l'écran de la boutique par exemple et du coup on voit le héros à 10fps derrière et on a l'impression que le jeu rame.
> -> Quand on clique sur tout récupérer, ça ne devrait récupèrer que les défis de l'onglet sur lequel on se trouve (Quotidiens/Hebdomadaires/Permanents)
> -> Précise "I", "II", "III", ... quand le défi est une suite d'un défi précédent (exemple geler 500 / 2 500 / 10 000 ennemis)
> -> Mettre le bouton pour tout récupérer en haut des écrans plutôt qu'en bas

## 2. Contexte et problème

Suite de la spec 030 (implémentée, non commitée).

### R1. « Jouez N parties » et l'abandon
- **Observé** (utilisateur) : le compteur n'avance qu'à la mort, pas quand on quitte.
- **Reproduit dans Chrome** (320×568 et 568×320) : pause puis « Quitter la partie » **enregistre bien** la partie (compteur à 1, écrit dans la sauvegarde).
- **Défaut réel trouvé dans le code** : la partie **en cours** est comptée d'avance. La vue de la pause affiche « N + 1 » dès le début ; après avoir quitté, le menu affiche ce même « N + 1 » : on a l'impression que quitter n'a rien ajouté. De même, un défi « jouer N parties » auquel il manque une partie s'annonce **réussi dès la première seconde**.
- **Autre cas possible, non couvert** : fermer ou recharger l'application en pleine partie n'enregistre rien (ni défis, ni or). Voir question 1.

### R2. Fin de partie : la ligne des défis disparaît
- **Reproduit** à 320 px de haut (568×320) : la ligne « N défis réussis » est **écrasée à 2 px de haut**, donc invisible ; les boutons touchent le bas de l'écran et la version.
- **Cause (vérifiée)** : le bilan est trop haut pour l'écran ; la ligne, seul élément qui accepte de rétrécir (`overflow: hidden`), est écrasée. À 320×568 en portrait elle s'affiche ; sur un téléphone de 320 px de large dont la barre du navigateur réduit la hauteur, le même mécanisme s'applique.
- **Mon test de la spec 030 ne l'a pas vu** : il vérifiait la présence du texte et l'absence de barre de défilement, pas que la ligne soit visible.
- **Constaté sur la même capture** : la notification d'un défi reste visible en transparence derrière « Partie terminée ».

### R3 à R8. Écran des défis
- La pastille du bouton Défis et des onglets est un « ! » : on ne sait pas combien de récompenses attendent.
- L'or du joueur n'est pas affiché : on ne voit pas l'effet d'une récupération.
- Le fond de l'écran est celui par défaut (opacité 0,6) alors que Boutique et Collection sont à 0,92 : le héros, redessiné à 10 images/s derrière un écran, se voit et donne l'impression que le jeu rame.
- « Tout récupérer » récupère tous les onglets à la fois, et se trouve en bas.
- Rien ne dit qu'un défi permanent est le palier 1, 2 ou 3 de sa série.

## 3. Objectif et hors périmètre

- **Objectif** : corriger R1 et R2, et appliquer les six retours d'ergonomie.
- **Hors périmètre** : le catalogue (cibles, récompenses), le tirage, la sauvegarde (aucun nouveau champ), la Boutique (elle garde son « ! »).

## 4. Comportement attendu

### R1. Compter les parties (décision de l'utilisateur à la validation)
- Les défis qui comptent des **parties jouées** (hebdomadaire « 10 parties », série « Habitué ») avancent **uniquement quand le héros meurt**. **Quitter la partie depuis la pause ne les fait pas avancer** (sinon le défi est trop facile).
- Leur consigne le dit, pour qu'un abandon sans effet ne passe pas pour un bug : « Jouez 10 parties jusqu'à la défaite ».
- Pendant la partie, la vue de la pause montre la valeur **enregistrée** (sans la partie en cours) et aucune notification ne les annonce ; s'ils sont réussis, le bilan de fin de partie le dit.
- Les autres défis ne changent pas : une partie quittée compte toujours pour eux (y compris « niveau 80 dans 5 parties », acquis dès le niveau 80 atteint).

### R2. Fin de partie
- La ligne des défis réussis est **toujours visible en entier**, sans défiler, de 320 à 412 px de haut à l'horizontale et à 320×568 en portrait. Pour gagner de la place à l'horizontale, elle peut partager la ligne du meilleur temps.
- La notification en cours et sa file d'attente sont **effacées à la fin de la partie**.

### R3. Compteurs à la place du « ! »
- Bouton **Défis** : une pastille avec le **nombre total** de défis à récupérer (périodes passées et défis cachés compris).
- Chaque **onglet** : le nombre à récupérer dans cet onglet (les cachés comptent dans Permanents).
- Au-delà de 99 : « 99+ ». À zéro : pas de pastille.

### R4. L'or dans l'écran des défis
- Une pastille `{coin} N` en haut de l'écran ; après une récupération, le nombre **monte de l'ancienne à la nouvelle valeur** en une courte animation (environ 0,6 s ; immédiat si le système demande moins d'animations). Les pièces trouvées dans les coffres y apparaissent aussi.

### R5. Fond
- Même fond que la Boutique (`rgba(20, 24, 64, 0.92)`).

### R6. « Tout récupérer » par onglet
- Il ne récupère que **les défis de l'onglet affiché** : Quotidiens (ceux du jour et ceux des jours passés), Hebdomadaires (idem), Permanents (défis cachés et paliers compris, y compris le palier suivant s'il est déjà atteint).

### R7. Paliers
- Chaque défi permanent porte son palier dans son titre : « Pouvoir : Gel **I** », puis **II**, puis **III** ; le même titre sert dans la notification et le bilan. Une série terminée reste affichée « III ».
- Pas de chiffre sur les quotidiens, hebdomadaires ni défis cachés.

### R8. Bouton en haut
```
 ┌───────────────────────────────────────────────┐
 │ {coin} 1 250        Défis      [Tout récupérer]│   ← à l'horizontale
 │ [Quotidiens ③]  [Hebdomadaires ①]  [Permanents ⑫]│
 │            {stopwatch} Nouveaux défis dans …   │
 │  cartes                                        │
 │                    [Retour]                    │
 └───────────────────────────────────────────────┘
```
- En portrait : sous le titre, une rangée avec l'or à gauche et « Tout récupérer » à droite.
- Le bouton n'apparaît, comme aujourd'hui, que si l'onglet a **au moins deux** récompenses ; sa place reste réservée pour que rien ne bouge.

## 5. Critères d'acceptation

- [x] CA1 : les défis « parties jouées » avancent de 1 à la mort du héros, et **pas** quand on quitte depuis la pause ; pendant la partie, ni la pause ni une notification ne la comptent d'avance ; les autres défis comptent toujours une partie quittée.
- [x] CA2 : en fin de partie, la ligne des défis réussis est visible en entier (hauteur normale, dans l'écran, sans recouvrir les boutons ni la version), sans défiler, de 320 à 412 px de haut à l'horizontale et à 320×568.
- [x] CA3 : la notification disparaît à la fin de la partie.
- [x] CA4 : le bouton Défis et chaque onglet affichent le nombre exact à récupérer, qui diminue à chaque récupération ; aucune pastille à zéro ; « 99+ » au-delà.
- [x] CA5 : l'écran des défis affiche l'or du joueur, mis à jour après une récupération (pièces et coffres).
- [x] CA6 : le fond de l'écran des défis est identique à celui de la Boutique.
- [x] CA7 : « Tout récupérer » ne touche pas aux défis des autres onglets.
- [x] CA8 : les permanents affichent I, II, III selon le palier (écran, notification, bilan).
- [x] CA9 : « Tout récupérer » et l'or sont en haut de l'écran, au-dessus des onglets ou à côté du titre ; les quotidiens et hebdomadaires tiennent toujours sans défiler ; titre et onglets ne bougent pas d'un onglet à l'autre ; les textes restent dans leurs cadres de 320 px à large.

## 6. Conception

- **Fichiers touchés** : `src/challenges.ts` (les mesures « parties » marquées pour être ignorées en cours de partie ; `claimAll` et le nombre à récupérer par onglet ; chiffres romains), `src/challengesui.ts` (compteurs, or animé avec `countUp` de `src/anim.ts`, bouton en haut, notification effacée), `src/game.ts` (récupération par onglet, notification effacée en fin de partie), `src/ui.ts`, `index.html`, `src/style.css` (pastilles chiffrées, fond, en-tête, ligne du bilan).
- **Données et sauvegarde** : aucun nouveau champ.
- **Interface** : aucune nouvelle icône.
- **Alternative écartée** : réduire la police de tout le bilan pour loger la ligne ; partager la ligne du meilleur temps est moins pénalisant.

## 7. Plan de test

TDD : tests unitaires écrits et vus échouer avant le code.

| Critère | Test | Où |
|---|---|---|
| CA1 | parties : comptées à la mort seulement, ni en direct ni à l'abandon ; le reste compte à l'abandon | `tests/challenges.test.ts` ; abandon puis mort dans `--only=challenges` |
| CA2 | hauteur et position de la ligne, sans recouvrement | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA3 | notification absente au bilan | `--only=challenges` |
| CA4 | nombre par onglet (unitaire) ; pastilles lues à l'écran | `tests/challenges.test.ts`, `--only=challenges` |
| CA5, CA6, CA9 | or affiché et mis à jour, couleur de fond égale à celle de la Boutique, positions | `--only=challenges` |
| CA7 | récupération limitée à une famille | `tests/challenges.test.ts`, `--only=challenges` |
| CA8 | titres des paliers | `tests/challenges.test.ts` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler et les textes restent dans leurs cadres
- [ ] ~~Sauvegarde : nouveau champ~~
- [ ] ~~Aléatoire, performances~~ (rien dans la boucle de jeu)
- [x] Icône : aucune nouvelle ; aucun emoji
- [x] Confidentialité : inchangée
- [x] Journal des nouveautés : l'entrée 0.12.0 reste suffisante (la fonctionnalité n'a jamais été publiée) ; jamais de niveau 100
- [x] Pas d'ombre de texte

## 9. Questions ouvertes

Aucune. Tranché à la validation : « quitter la partie » désigne le bouton de la pause ; les défis « parties jouées » ne comptent **que les morts** (R1). Fermer ou recharger l'application en pleine partie reste sans effet.

## 10. Livraison

- **Type de commit** : inclus dans le `feat` des défis (spec 030), pas encore commité
- **Version** : reste 0.12.0
- **Journal des nouveautés** : inchangé
- **Docs à mettre à jour** : README (section Défis), CLAUDE.md (parties jouées non comptées en direct, « Tout récupérer » par onglet, pastilles chiffrées ; piège de test : vérifier la **hauteur** d'une ligne, pas seulement sa présence)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : « quitter la partie » = bouton de la pause ; quitter ne doit pas faire avancer le défi sur le nombre de parties jouées (trop facile sinon), qui n'avance que quand le héros meurt.
