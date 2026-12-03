---
titre: Tests de bout en bout plus rapides (défis, animations accélérées, choix des scénarios et des tailles)
type: feature
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: aucune (outillage de test : `test` ne change pas la version)
---

# Tests de bout en bout plus rapides

## 1. Demande

> Les tests (surtout e2e) prennent trop de temps, aurais tu des idées pour diminuer ce temps ?
>
> ok pour les idées 1, 2 et 5, rédige la spec

(Idée 1 : parcours complet des défis sur 2 tailles, mise en page seule sur les 6 autres. Idée 2 : animations accélérées en mode `?debug`. Idée 5 : plusieurs scénarios et une seule taille en une commande, avec un chronométrage.)

## 2. Contexte et problème

- Les tests unitaires durent environ 8 s : rien à changer.
- `tests/e2e/run.mjs` : le scénario `challenges` rejoue **tout son parcours sur 8 tailles** ; l'ensemble a dépassé 10 minutes.
- D'après la lecture du code (non chronométré étape par étape), le temps part surtout dans les **ouvertures de coffres en série** (environ 2 à 3 s par coffre, une vingtaine avec « Tout récupérer »), les **notifications** (3,2 s chacune), l'attente de minuit et le rechargement du jeu. Les pauses fixes comptent pour environ 6 s par taille.
- `--only=` n'accepte qu'un scénario ; `--size=` n'existe que pour `challenges`.
- **Défaut constaté à la lecture** : un nom de scénario ou de taille inconnu ne joue rien et affiche « Tous les tests de bout en bout passent ».
- Rien ne dit combien de temps prend chaque scénario.

## 3. Objectif et hors périmètre

- **Objectif** : scénario des défis **au moins 2 fois plus rapide** sur ses 8 tailles ; pouvoir ne lancer que ce qu'on vient de toucher ; connaître la durée de chaque scénario.
- **Hors périmètre** : les navigateurs en parallèle (idée 3), le remplacement général des pauses fixes (idée 4), les tests sur GitHub (idée 6) ; retirer des tailles d'écran ou des vérifications de mise en page.

## 4. Comportement attendu

### 4.1 Choisir ce qu'on lance
- `--only=fit,challenges` : plusieurs scénarios en un seul lancement.
- `--size=NOM` ou `--size=NOM1,NOM2` : ces tailles seulement, pour **tous** les scénarios à plusieurs tailles (`desktop`, `orientation`, `fit`, `texts`, `platforms`, `challenges`).
- Un **nom inconnu** (scénario ou taille), ou un choix qui ne joue rien, **échoue** avant d'ouvrir le navigateur et liste les noms possibles.

### 4.2 Durées
- En fin de lancement, **réussi ou non**, un tableau : durée de chaque scénario et de chaque taille, puis le total.

### 4.3 Scénario des défis
| Tailles | Ce qui est vérifié |
|---|---|
| **568×320** (la plus petite à l'horizontale) | **Tout le parcours** actuel : chronomètres et passage de minuit, récupérations, coffres et secousses, défis cachés, abandon et mort, notifications en file, pause, bilan |
| Les 5 autres tailles à l'horizontale et **320×568** à la verticale (390×844 sort de ce scénario : le jeu est très rarement joué à la verticale sur téléphone) | **La mise en page seulement** : menu, trois onglets (rien ne défile, titre et onglets immobiles, textes dans leurs cadres), or et « Tout récupérer » à leur place, une notification sans recouvrir le HUD ni l'annonce de boss, pause et vue des défis de la pause, ligne des défis au bilan |

### 4.4 Animations accélérées (mode `?debug` seulement)
- `window.__game.fastAnimations()` raccourcit les **minuteries** de l'ouverture des coffres et de la notification des défis. Les animations visibles (secousse, arrivée) ne changent pas.
- Sans cet appel, **rien ne change**, y compris avec `?debug`.
- Le scénario des défis garde **au moins une ouverture de coffre et une notification au rythme réel**, puis accélère le reste. Les autres scénarios restent au rythme réel.

## 5. Critères d'acceptation

- [x] CA1 : `--only=` accepte plusieurs scénarios ; `--size=` vaut pour tous les scénarios à plusieurs tailles, et se combine avec lui.
- [x] CA2 : un nom inconnu, ou un choix qui ne joue rien, termine en erreur, sans ouvrir le navigateur, avec la liste des noms.
- [x] CA3 : la durée de chaque scénario et de chaque taille, puis le total, s'affichent en fin de lancement, même après un échec.
- [x] CA4 : sur 568×320, aucune vérification actuelle du scénario des défis n'est perdue ; les 6 autres tailles (dont une seule à la verticale) gardent les vérifications de mise en page du tableau 4.3.
- [x] CA5 : l'accélération n'agit qu'après l'appel en mode `?debug` ; sans lui, les durées sont celles d'aujourd'hui.
- [x] CA6 : le scénario des défis vérifie au moins une ouverture de coffre et une notification au rythme réel.
- [x] CA7 : le scénario des défis complet dure au plus 5 minutes (il dépassait 10 minutes, constaté ; pas de nouvelle mesure « avant », décision de l'utilisateur) ; durée mesurée et reportée dans le compte rendu.

## 6. Conception

- **Fichiers touchés** : `tests/e2e/run.mjs` (choix, durées, parcours complet ou mise en page) ; `src/ui.ts`, `src/challengesui.ts`, `src/game.ts` (un facteur de durée appliqué aux minuteries du plein écran et de la notification, réglé seulement par `__game`).
- **Données et sauvegarde** : rien.
- **Interface** : rien pour le joueur.
- **Alternatives écartées** : retirer des tailles (des défauts récents n'apparaissaient qu'à 320 px de haut) ; accélérer tout le temps en `?debug` (les autres tests et les mesures perdraient le rythme réel).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2 | lancements avec liste, taille, nom inconnu : code de sortie et message | `node tests/e2e/run.mjs …` (vérifié à la main, les cas d'erreur ne lancent pas de navigateur) |
| CA3 | tableau présent après réussite et après échec | idem |
| CA4 | comparaison de la liste des vérifications avant et après, par taille | sorties des deux lancements |
| CA5, CA6 | durée d'une ouverture mesurée sans puis avec l'accélération | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA7 | tableau des durées de la suite complète | `npm run test:all` |

## 8. Points d'attention du projet

- [x] Performances : rien dans la boucle de jeu ; le facteur de durée ne vaut que pour des minuteries
- [x] Confidentialité : inchangée
- [x] Journal des nouveautés : rien (rien de visible pour le joueur)
- [x] Processus de test : viser seulement les processus lancés par les tests
- [ ] ~~Sauvegarde, icônes, aléatoire~~

## 9. Questions ouvertes

1. **Mesures** : CA7 demande de jouer le scénario des défis complet **une fois avant** (plus de 10 minutes, en arrière-plan) puis une fois après. **Recommandé** : oui, sans cela le gain n'est pas vérifiable.
2. **Suite complète à la fin** : **recommandé** : lancer `npm run test:all` une fois après le travail. Elle n'a pas tourné depuis l'ajout des défis (le menu a changé), elle est nécessaire avant le commit, et son tableau des durées dira si l'idée 3 (navigateurs en parallèle) vaut la peine. Elle sera longue ; dites non pour la reporter au moment du commit.

## 10. Livraison

- **Type de commit** : `test` (avec le commit des défis tant qu'ils ne sont pas commités, car les mêmes fichiers sont touchés)
- **Version** : inchangée (0.12.0)
- **Journal des nouveautés** : rien
- **Docs à mettre à jour** : README (tableau des tests, avec les durées mesurées ; `__game.fastAnimations`), CLAUDE.md (`--only=` en liste, `--size=`, parcours complet ou mise en page du scénario des défis)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : pas de mesure « avant » ; suite complète à la fin ; le jeu est très rarement joué à la verticale sur téléphone, ne pas consacrer trop de temps à tester ce format.

## 12. Avancement (2026-12-03)

- CA1, CA2, CA3, CA5, CA6 vérifiés (erreurs d'arguments ; tableau des durées affiché après un échec ; ouverture d'un coffre : 2,9 s au rythme réel, 0,4 s en accéléré).
- CA4 et CA7 restent à vérifier : la suite complète s'est arrêtée sur la deuxième taille du scénario des défis, à cause d'un défaut des défis révélé par le nouveau parcours « mise en page » (spec 035). Sur 568×320, le parcours complet passe en 33 à 36 s sans vérification perdue.
- Durées de la suite : desktop 124 s, orientation 210 s, fit 142 s, texts 60 s, platforms 59 s, specials 20 s, weapons 8 s, trident 1 s ; challenges : non mesuré en entier.

## 13. Ajout à revalider (2026-12-03) : formats verticaux des autres scénarios

> Oui garde qu'un seul format à la verticale pour le scénario orientation. Est ce qu'il y a la même chose dans les scénario desktop et fit ?

| Scénario | Formats verticaux sur téléphone | Proposition | Gain mesuré sur la dernière suite |
|---|---|---|---|
| `orientation` | 2 sur 4 : 390×844 et 360×640 | **garder 390×844**, retirer 360×640 (demandé) | environ 52 s |
| `desktop` | 1 sur 2 : `mobile` 390×844 (l'autre est le PC) | question A | environ 60 s |
| `fit` | aucun (six tailles à l'horizontale) | rien à changer | — |
| `texts` | 2 sur 3 : 320×568 et 360×640 | question B | environ 20 s |
| `challenges` | 1 sur 7 : 320×568 | inchangé | — |
| `platforms` | les 4 téléphones (identité iPhone ou Android, invitation à tourner) | inchangé : c'est leur objet | — |

- [x] CA8 : le scénario `orientation` ne garde qu'un téléphone qui commence à la verticale (390×844) ; les vérifications propres à 360×640, s'il y en a, sont reportées sur lui ou signalées.

**Décisions (2026-12-03)** :
- **A.** Retirer le format `mobile` (390×844) de `desktop` : d'accord. Correction avant codage : le contrôle « le héros se voit en entier » **à la verticale** (390×844) ne tournait que dans ce format ; il est reporté sur le téléphone vertical d'`orientation`.
- **B.** `texts` : retirer 360×640, garder 320×568 : d'accord.

- [x] CA9 : `desktop` ne se joue qu'au format PC, `texts` garde 320×568 et le format à l'horizontale ; `orientation` garde 390×844, 844×390 et 667×375.

## 14. Résultat (2026-12-03)

Suite complète `npm run test:all` réussie : types, 727 tests unitaires, tous les scénarios en **9 min 56 s**. Durées : desktop 65 s, orientation 159 s, fit 142 s, texts 41 s, challenges **102 s** (il dépassait 10 minutes), platforms 57 s, specials 20 s, weapons 8 s, trident 1 s.
