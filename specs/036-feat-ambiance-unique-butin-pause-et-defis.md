---
titre: Ambiance unique, butin qui tient à l'écran, pause protégée, défi « 50 ennemis d'une Explosion » et défis secrets annoncés
type: feature
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: 0.13.0
---

# Cinq retours : ambiance, butin, pause, défi Explosion, défis secrets

## 1. Demande

> - Ne pas changer la couleur du fond du jeu lorsque l'on change la difficulté car elle est des fois trop sombre. Ne garder qu'une seule couleur, laquelle selon toi ?
> - L'écran butin après avoir ouvert les coffres dans l'onglet défi ne rentre pas entièrement sur téléphone à l'horizontale. Gérer ce cas même lorsqu'il y a beaucoup de coffres ouvert à la suite (20 coffres avec le défi caché par exemple)
> - Est ce qu'il ne faudrait pas changer la couleur du bouton "Quitter la partie" lorsque l'on fait pause ? Ou alors ajouter une sécurité pour ne pas quitter sans faire exprès ?
> - Ajouter un défi qui consite à tuer 50 ennemis avec le pouvoir spécial explosion. L'ajouter dans les défis quotidiens (1 fois), hebdomadaire (5 fois) et permanents (trois niveau pour ce défis (1 fois, 5 fois et 25 fois))
> - Pour les défis secrets, ils doivent avoir une tuile spéciale pour dire qu'il y a des défis secrets à réaliser sans donner de détails. Une fois réalisé, il doit y avoir un icône ou une mention précisant que ce défi était un défi secret

## 2. Contexte et problème

- **Ambiance** (`src/atmosphere.ts`) : chaque difficulté a son ciel, sa brume et ses lumières ; en Difficile et Extrême la lumière rougit et baisse, la scène devient sombre.
- **Butin** (`Ui.showRecap`) : une tuile par coffre ; le plein écran ne défile pas, donc au-delà de quelques coffres le haut et le bouton « Terminer » sortent de l'écran. « Tout récupérer » sur les permanents peut ouvrir bien plus de 20 coffres d'un coup (une centaine au maximum).
- **Pause** : « Quitter la partie » est un bouton bleu ordinaire ; un seul toucher termine la partie, sans retour possible.
- **Défis** : aucun ne demande un très gros coup d'Explosion (le plus proche : toucher 30 ennemis d'un seul lancer).
- **Défis cachés** : rien ne dit qu'ils existent ; une fois atteints, rien ne les distingue (icône couronne seulement). L'utilisateur change ici la décision précédente (« ils n'existent pas à l'écran avant d'être atteints »).

## 3. Objectif et hors périmètre

- **Objectif** : les cinq retours.
- **Hors périmètre** : l'équilibrage des difficultés et de l'Explosion ; les cibles et récompenses des défis existants ; les conditions des trois défis secrets ; le déroulé de l'ouverture coffre par coffre (toujours impossible à passer).

## 4. Comportement attendu

### 4.1 Une seule ambiance : « Matin clair » (celle de Facile)

Ciel bleu, brume claire, lumière blanche, pour les quatre difficultés, au menu comme en partie. C'est la plus lumineuse et la seule qui ne teinte pas les couleurs : ennemis, héros, décor et pouvoirs restent les plus lisibles, y compris sur un téléphone dehors. En partie, la caméra ne voit presque pas le ciel : c'est surtout la lumière qui change tout.

### 4.2 Butin

- Jusqu'à 3 coffres (boutique) : écran inchangé.
- Au-delà : les contenus identiques sont **regroupés** : une seule tuile « pièces » avec le total, une tuile par amulette avec « ×N » ; armes, pouvoirs, héros et apparences ont chacun leur tuile. Les plus rares en premier.
- Sous le titre « Butin » : le nombre de coffres ouverts (« 20 coffres »).
- Les tuiles rapetissent quand elles sont nombreuses (icône à côté du nom). Titre, **toutes** les tuiles et « Terminer » tiennent **sans barre de défilement**, jusqu'au pire cas (28 tuiles différentes) à partir de 320 px de haut.

### 4.3 Quitter la partie : bouton rouge et confirmation

- « Quitter la partie » devient **rouge**.
- Le toucher ne quitte plus : l'écran de pause affiche à la place :

```
            Quitter la partie ?
   Vous gardez l'or gagné, mais la partie est finie.
      [ Continuer ]  (vert)     [ Quitter ]  (rouge)
```

- « Continuer » revient à l'écran de pause (le jeu reste en pause). « Quitter » termine la partie, comme aujourd'hui.
- « Quitter » n'est **pas à l'endroit** du bouton « Quitter la partie » : un double toucher ne suffit pas.
- Échap ou P pendant la confirmation : retour à la pause. La confirmation est oubliée dès qu'on sort de la pause.

La couleur seule n'empêcherait pas un toucher accidentel : c'est la confirmation qui protège.

### 4.4 Nouveau défi « Grand souffle » : 50 ennemis tués d'une seule Explosion

Un « exploit » = **un lancer** d'Explosion qui **tue** au moins 50 ennemis (en cumulé, ce serait bien trop facile : on demande déjà de tuer 500 ennemis par jour avec l'Explosion).

| Liste | Consigne | Cible | Récompense proposée |
|---|---|---|---|
| Quotidiens | Tuez 50 ennemis d'une seule Explosion | 1 | 400 pièces |
| Hebdomadaires | Tuez 50 ennemis d'une seule Explosion, 5 fois | 5 | 1 coffre |
| Permanents I | … 1 fois | 1 | 500 pièces |
| Permanents II | … 5 fois | 5 | 1 coffre |
| Permanents III | … 25 fois | 25 | 1 coffre + 2 000 pièces |

- Quotidiens et hebdomadaires : le défi **entre dans le tirage** (famille « pouvoir » le jour, « cumul » la semaine) ; les listes gardent 3 défis et celles déjà tirées ne changent pas.
- Permanents : une 25ᵉ série. Les parties passées ne comptent pas.
- L'Explosion étant gratuite, le défi n'est jamais verrouillé.

### 4.5 Défis secrets

- Onglet Permanents : **une tuile spéciale par défi secret non accompli**, donc **trois** aujourd'hui (cadre distinct, nouvelle icône SVG « secret ») : **« Défi secret »**, « Un défi secret reste à accomplir. » Ni nom, ni consigne, ni numéro, ni récompense, ni barre : les tuiles sont identiques.
- Elles se placent en tête de liste, après les défis à récupérer. Quand un défi secret est accompli, sa carte remplace l'une de ces tuiles. Elles ne comptent pas dans les pastilles.
- Un défi secret accompli garde sa carte habituelle, avec le même cadre et une mention **« Secret »** accompagnée de l'icône, y compris après récupération.
- La pause ne change pas. Le niveau 100 n'est écrit nulle part avant d'être atteint, ni dans le journal.

## 5. Critères d'acceptation

- [x] CA1 : les quatre difficultés donnent exactement la même ambiance (ciel, brume, lumières), celle du « Matin clair ».
- [x] CA2 : au-delà de 3 coffres, les pièces sont totalisées sur une tuile, les amulettes identiques regroupées avec « ×N », les plus rares en premier ; aucun contenu n'est perdu à l'affichage.
- [x] CA3 : avec 3 coffres, 20 coffres et le pire cas (28 tuiles différentes), titre, tuiles et « Terminer » sont entièrement visibles, sans défilement, à l'horizontale de 320 à 412 px de haut, sans texte coupé.
- [x] CA4 : « Quitter la partie » est rouge et ouvre la confirmation sans terminer la partie ; « Continuer », Échap et P reviennent à la pause ; « Quitter » termine la partie ; deux touchers au même endroit ne quittent pas.
- [x] CA5 : la pause et sa confirmation tiennent sans défiler sur téléphone à l'horizontale.
- [x] CA6 : un lancer d'Explosion qui tue 50 ennemis compte un exploit ; 49, ou 50 répartis sur deux lancers, n'en comptent aucun ; les morts dues aux armes ne comptent pas.
- [x] CA7 : le défi existe dans les trois listes avec les cibles et récompenses du tableau ; les listes déjà tirées ne changent pas ; le mode dev ne compte pas.
- [x] CA8 : les Permanents montrent autant de tuiles secrètes que de défis secrets non accomplis (3, 2, 1 puis aucune), sans aucun détail ; elles ne changent aucune pastille.
- [x] CA9 : un défi secret accompli porte la mention « Secret » et son icône, avant et après récupération.

## 6. Conception

- **Fichiers touchés** : `src/atmosphere.ts`, `src/world.ts`, `src/game.ts` (ambiance, confirmation) ; `src/chests.ts` (regroupement, sans affichage), `src/ui.ts`, `index.html`, `src/style.css` ; `src/runstats.ts`, `src/run.ts`, `src/challenges.ts`, `src/challengesui.ts` ; `src/icons.ts` ; `src/changelog.ts`.
- **Données et sauvegarde** : aucun nouveau champ (la nouvelle série utilise la progression existante) ; vérifier que `sanitizeSave` l'accepte.
- **Mesure** : l'exploit se compte au lancer (ennemis tués par l'Explosion avant et après), rien de plus par image.
- **Interface** : une icône SVG `secret` ; jeton à ajouter au catalogue.
- **Alternatives écartées** : butin défilant (la fin de la liste serait cachée, et le projet évite les barres sur téléphone) ; bouton à maintenir appuyé pour quitter (peu compréhensible) ; couleur rouge sans confirmation (ne protège pas).

## 7. Plan de test

TDD : tests unitaires écrits et vus échouer avant le code.

| Critère | Test | Où |
|---|---|---|
| CA1 | même ambiance pour les quatre difficultés et un identifiant inconnu | `tests/misc.test.ts` (ou le test d'ambiance existant) |
| CA2 | regroupement : total des pièces, « ×N », ordre, rien de perdu | `tests/chests.test.ts` |
| CA3 | 3, 20 coffres et pire cas à plusieurs tailles | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA4, CA5 | confirmation, boutons, clavier, mise en page | `tests/e2e/run.mjs` (scénario concerné, à adapter là où « Quitter » est utilisé) |
| CA6 | 49, 50, deux lancers, morts d'armes | `tests/challenges.test.ts` |
| CA6 | mesure par robot que 50 morts en un lancer sont atteignables en jeu (sinon, je vous le signale avant de livrer) | script ponctuel, non conservé |
| CA7 | catalogue, tirage, paliers, ancienne sauvegarde | `tests/challenges.test.ts`, `tests/challengesave.test.ts` |
| CA8, CA9 | nombre de tuiles secrètes et mention | `tests/challenges.test.ts`, `tests/e2e/run.mjs` (`--only=challenges`) |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler et les textes restent dans leurs cadres
- [x] Sauvegarde : pas de nouveau champ
- [x] Rien de coûteux dans la boucle de jeu
- [x] Icône : un SVG dessiné sur mesure, jamais un emoji
- [x] Pas d'ombre de texte
- [x] Le niveau 100 n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

Aucune. Tranché le 2026-12-03 :

1. **Ambiance** : « Matin clair ».
2. **« 50 ennemis avec l'Explosion »** : en un seul lancer.
3. **Quotidiens et hebdomadaires** : le défi entre dans le tirage au hasard.
4. **Récompenses** du tableau 4.4 : acceptées.
5. **Tuiles secrètes** : sans nombre, une tuile par défi secret (trois aujourd'hui).

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.12.0 → 0.13.0
- **Journal des nouveautés** :
  - Nouveau : le défi « Grand souffle » (jour, semaine, permanents) ; les défis secrets sont annoncés dans les Permanents.
  - Changé : même lumière claire dans toutes les difficultés ; quitter une partie demande une confirmation.
  - Corrigé : le butin de nombreux coffres tient à l'écran sur téléphone.
- **Docs à mettre à jour** : README, CLAUDE.md (défis cachés désormais annoncés, 25 séries permanentes, ambiance unique)

## Réalisation

- **Mesure par robot** (script non conservé ; héros courant en cercle, Explosion lancée sur le plus gros paquet) : 50 ennemis tués en un lancer sont atteints dès les deux premières minutes d'une partie neuve (jusqu'à 105 tués) comme au niveau 60 en Difficile (jusqu'à 104), avec les quatre armes.
- **Corrigé en plus** : sur téléphone à l'horizontale, « Récupérer » sortait d'une carte à longue récompense (« 1 coffre + 2 000 ») ; il passe maintenant à la ligne.
- **Test adapté** : le journal des nouveautés n'interdit le mot « secret » que hors « défis secrets ».
- Dans le butin très chargé sur petit écran, seules les apparences gardent leur mot sous le nom (leur catégorie).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : réponses aux cinq questions le 2026-12-03 (section 9) ; trois tuiles secrètes distinctes au lieu d'une seule.
