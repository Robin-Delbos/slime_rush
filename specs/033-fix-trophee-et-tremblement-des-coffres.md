---
titre: Trophée au coin haut droit et tremblement des coffres sans laisser voir l'écran derrière
type: fix
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: 0.12.0 (les défis ne sont pas encore commités : la version reste 0.12.0)
---

# Trophée au coin haut droit et tremblement des coffres

## 1. Demande

> - met le trophée dans le coin haut à droite pour ne pas qu'il morde sur l'icône tout en restant dans la tuile.
> - Quand on ouvre un coffre via l'écran des défis par exemple, quand il y a le tremblement, on peut voir très brièveemnt l'écran qui est derrière l'ouverture du coffre ce qui fait bizarre, comment pourrait on régler ce problème ?

## 2. Contexte et problème

- **Trophée** (spec 032) : à l'horizontale, il est au coin haut **gauche** de la tuile et mord sur l'icône de l'arme.
- **Tremblement** :
  - **Pour reproduire** : ouvrir un coffre (depuis les défis ou la boutique).
  - **Observé** : pendant la secousse, une fine bande de l'écran situé derrière apparaît sur les bords.
  - **Attendu** : le plein écran d'ouverture couvre toujours tout.
  - **Cause** (lue dans `src/style.css`) : la secousse déplace **le plein écran entier, fond compris** (`#overlay-reveal.quake`, jusqu'à 9 px ; `.rumbling`, 1,5 px). En se décalant, il découvre le bord opposé. Le défaut existe aussi à la boutique, dans la version publiée.

## 3. Objectif et hors périmètre

- **Objectif** : déplacer le trophée et supprimer la bande visible pendant la secousse, sans affaiblir l'effet.
- **Hors périmètre** : le rythme, les sons et les durées de l'ouverture.

## 4. Comportement attendu

### 4.1 Trophée (à l'horizontale)
- Au **coin haut droit**, entièrement dans la tuile ; il ne recouvre ni l'icône, ni le nom, ni l'état de l'arme. La place nécessaire est réservée à droite du texte.

### 4.2 Secousse des coffres : trois solutions possibles

| Solution | Principe | Avantages / inconvénients |
|---|---|---|
| **A (recommandée)** | Le **fond reste immobile** ; seul le contenu tremble (coffre, carte, textes, boutons) | Aucune bande possible, quelle que soit l'ampleur de la secousse ; l'effet reste net, car c'est le coffre qu'on regarde. Le dégradé du fond ne bouge plus (à peine perceptible) |
| B | Tout continue de trembler, mais le plein écran **déborde de l'écran** d'une vingtaine de pixels de chaque côté | Effet identique à aujourd'hui ; il faut recaler les particules et la poussière, placées d'après l'écran : plus fragile |
| C | Une large **ombre de la couleur du bord** autour du plein écran | Une ligne de style, mais sur téléphone à la verticale le bord du dégradé est teinté : une bande plus sombre resterait devinable |

## 5. Critères d'acceptation

- [x] CA1 : à l'horizontale, chaque trophée est au coin haut droit de sa tuile, sans recouvrir l'icône, le nom, l'état, le titre « Armes » ni une autre tuile ; aucun nom n'est coupé au milieu d'un mot et le menu tient toujours sans défiler (320 à 412 px de haut).
- [x] CA2 : pendant les deux secousses, le plein écran d'ouverture couvre tout l'écran à chaque instant.
- [x] CA3 : le coffre tremble toujours (même amplitude et même durée qu'aujourd'hui).
- [x] CA4 : avec « moins d'animations » demandé au système, rien ne tremble (comme aujourd'hui).

## 6. Conception

- **Fichiers touchés** : `src/style.css` (et au besoin `index.html`, un conteneur autour du contenu du plein écran, pour la solution A).
- **Données et sauvegarde** : rien.
- **Interface** : aucune nouvelle icône.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | rectangles du trophée, de la tuile, de l'icône et des textes | `tests/e2e/run.mjs` (`--only=fit`) |
| CA2, CA3 | secousse figée à plusieurs instants : le fond couvre l'écran et le coffre est déplacé | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA4 | règle existante inchangée, vérifiée à la lecture | — |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : le menu tient sans défiler et les noms restent entiers (test `fit`)
- [ ] ~~Sauvegarde, aléatoire~~
- [x] Performances : seules des transformations sont animées, comme aujourd'hui
- [x] Icône : aucune nouvelle ; aucun emoji
- [x] Journal des nouveautés : jamais un mot sur le trophée ni le niveau 100
- [x] Pas d'ombre de texte

## 9. Questions ouvertes

1. **Secousse** : solution **A** recommandée. D'accord ?
2. **Tests e2e** : **recommandé** comme la dernière fois : `--only=fit` et `--only=challenges` sur 568×320 et 320×568.

## 10. Livraison

- **Type de commit** : inclus dans le `feat` des défis, pas encore commité (les corrections cités dans le corps du message)
- **Version** : reste 0.12.0
- **Journal des nouveautés** : *Corrigé* : « Pendant l'ouverture d'un coffre, la secousse ne laisse plus entrevoir l'écran derrière. » Rien sur le trophée.
- **Docs à mettre à jour** : CLAUDE.md (place du trophée ; le fond du plein écran d'ouverture ne bouge jamais)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : solution A pour la secousse ; tests `fit` et défis sur deux tailles.
