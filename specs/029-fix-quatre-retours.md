---
titre: Tremblement après un coffre, version en fin de partie, badge Boutique, reflet de la Foudre
type: fix
portée: complète
statut: implémentée
date: 2026-12-01
version-cible: 0.11.0 (non commitée, avec les specs 027 et 028)
---

# Quatre retours : coffre, fin de partie, badge, icône

## 1. Demande

> - Bug: Parfois après avoir ouvert un coffre, l'écran continue de trembler.
> - Affiche la version du jeu en petit quelque part dans le menu de fin de partie
> - Le "!" dans le coin en haut à droite de la tuile "Boutique" est par dessus le "e" à la fin de boutique, il devrait être au dessus tout en ayant suffisamment de marge pour ne pas empiéter sur la tuile "Facile" juste au dessus.
> - Enlever/déplacer légèrement le petit reflet en haut à gauche sur l'icône de l'éclair du pouvoir foudre en chaîne.

## 2. Contexte et problème

**Tremblement**
- **Pour reproduire** : ouvrir un coffre et toucher l'écran juste après qu'il a touché le sol (entre 0,5 et 0,9 s après le début).
- **Observé** : l'écran tremble sans fin (jusqu'à « Terminer » ou au coffre suivant).
- **Attendu** : le tremblement s'arrête quand le coffre éclate.
- **Cause** (lue dans le code, à reproduire par le test) : à l'impact, `chestImpact` (`src/ui.ts`) programme le passage au tremblement continu 0,42 s plus tard. Si le coffre est ouvert entre-temps, `burstReveal` retire un tremblement pas encore posé, puis la minuterie le pose quand même, en boucle.

**Version** : affichée au menu, absente de l'écran de fin de partie.

**Badge** : sur téléphone à l'horizontale, l'icône et le mot « Boutique » sont côte à côte dans une tuile basse ; le « ! » posé au coin recouvre le « e ». Il reste très peu de place sous les difficultés (4 px entre les deux rangées).

**Reflet** : le trait clair du haut de l'éclair (`CHAIN_ICON`, `src/specialData.ts`) commence exactement sur le contour et semble en dépasser.

## 3. Objectif et hors périmètre

- **Objectif** : régler ces quatre points.
- **Hors périmètre** : l'animation d'ouverture elle-même, la disposition du reste du menu et de la fin de partie.

## 4. Comportement attendu

1. Toucher l'écran à n'importe quel moment de l'ouverture : plus aucun tremblement une fois la carte affichée. Sans toucher, l'animation ne change pas.
2. Écran de fin de partie : la version (comme au menu, « (dev) » compris), petite et discrète, centrée tout en bas ; sur écran bas (480 px de haut au plus), dans le coin en bas à droite, pour ne jamais recouvrir les boutons. Elle ne se touche pas.
3. Le « ! » est au-dessus du mot « Boutique », sans recouvrir de lettre, avec un écart d'au moins 2 px sous les tuiles de difficulté. La rangée des boutons peut descendre de quelques pixels, tant que le menu tient sans défiler.
4. Le reflet est déplacé vers l'intérieur de l'éclair, sans toucher le contour (déplacé plutôt qu'enlevé : l'icône garde son relief). Même retouche pour l'éclair de la Célérité (`ICONS.bolt`).

## 5. Critères d'acceptation

- [x] CA1 : un coffre ouvert au toucher pendant l'impact ne laisse aucun tremblement, pour un coffre seul comme dans un lot de trois.
- [x] CA2 : sans toucher, l'écran tremble toujours à l'impact puis jusqu'à l'éclat.
- [x] CA3 : l'écran de fin de partie affiche la version en petit, sans recouvrir de texte ni de bouton, et tient sans défiler à l'horizontale sur téléphone.
- [x] CA4 : le « ! » ne recouvre aucune lettre de « Boutique » et reste à 2 px au moins des difficultés, sur tous les formats testés ; le menu tient toujours sans défiler (320 à 412 px de haut).
- [x] CA5 : le reflet du haut des deux éclairs (Foudre en chaîne, Célérité) est entièrement à l'intérieur de l'éclair, hors du contour.
- [x] CA6 : le journal des nouveautés annonce ces changements.

## 6. Conception

- **Fichiers touchés** : `src/reveal.ts` (`stillShaking` : ce coffre tremble-t-il encore ?), `src/ui.ts` (la minuterie de l'impact ne fait plus rien si le coffre est déjà ouvert ; version en fin de partie), `index.html`, `src/style.css` (version, badge, espacement), `src/specialData.ts` (reflet), `src/changelog.ts`.
- **Données et sauvegarde** : rien.
- **Interface** : aucune nouvelle icône.
- **Alternatives écartées** : mettre le « ! » à côté du mot (la demande est de le mettre au-dessus).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2 | toucher pendant l'impact, puis aucune animation sur le plein écran | `tests/e2e/run.mjs` (`--only=orientation`) |
| CA3 | version présente, sans recouvrement, sans défilement | `tests/e2e/run.mjs` (`--only=desktop`, `--only=fit`, `--only=texts`) |
| CA4 | badge mesuré contre le texte et les difficultés (`checkShopBadge` complété) | `tests/e2e/run.mjs` (`--only=desktop`, `--only=fit`) |
| CA5 | distance du reflet au contour de l'éclair | `tests/icons.test.ts` |
| CA6 | entrée de la version | `tests/changelog.test.ts` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tests `fit` et `texts` (CA3, CA4)
- [ ] ~~Sauvegarde~~
- [ ] ~~Aléatoire~~
- [x] Icône : le SVG reste conforme (aucun emoji)
- [ ] ~~Confidentialité~~
- [x] Le niveau 100 n'est pas mentionné dans le journal

## 9. Questions ouvertes

Aucune.

## 10. Livraison

- **Type de commit** : `feat` (avec les specs 027 et 028)
- **Version** : 0.10.0 → 0.11.0
- **Journal des nouveautés** : « La version du jeu est aussi affichée en fin de partie. » ; « Après l’ouverture d’un coffre, l’écran ne reste plus à trembler. » ; « Le « ! » de la Boutique ne cache plus son nom. » ; « Icônes de la Foudre en chaîne et de la Célérité retouchées. »
- **Docs à mettre à jour** : `README.md` (fin de partie).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-01
- **Remarques de l'utilisateur** : « Lance seulement les tests unitaires comme d'habitude, on lancera les tests e2e après ». Retours ajoutés ensuite : « Sur tout petit écran (320 px), la version sur l'écran de fin de partie se chevauche avec les bouton menu et retour » et « la même modification […] sur l'éclair de l'amélioration célérité ». Scénarios navigateur modifiés lancés et réussis à sa demande.
