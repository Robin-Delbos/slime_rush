---
titre: Textes sans ombre, et « raretés d'abord » dans le mode dev
type: feature
portée: complète
statut: implémentée
date: 2026-11-25
version-cible: à fixer au commit (le premier point est visible pour le joueur ; le second n'existe qu'en développement)
---

# Textes sans ombre, et « raretés d'abord » dans le mode dev

## 1. Demande

> Nouvelles propositions :
> - Certains textes ont une ombre derrière aux (Armes, Pouvoirs spéciaux, Collection) et d'autres non. Uniformise les textes pour ne pas avoir d'ombre derrière.
> - Ajoute une fonctionnalité activable/désactivable au mode dev pour avoir très facilement les objets rares du coffres en premier (héros, armes, pouvoir spéciaux)

## 2. Contexte et problème

1. **Ombres de texte** : `src/style.css` contient 19 déclarations `text-shadow`. Une ombre portée plate (`0 2px 0 rgba(0, 0, 0, 0.4)`) est posée sur certains textes (les titres « Armes » et « Pouvoirs spéciaux », la description sous les cartes, « Boutique » et « Collection », les noms de cartes et de héros, les titres de section, des textes de boutons…) et pas sur d'autres (pastilles, difficultés, barres du HUD, boutons de la pause…), d'où un rendu inégal. Cinq règles posent déjà `text-shadow: none` pour la retirer là où elle gênait. Quelques textes ont une **ombre en contour** (plusieurs ombres de 1 px dans les quatre directions) pour rester lisibles sur la scène 3D : nombres flottants des dégâts, annonce de boss, pastille Légende.
2. **Coffres en développement** : tester les objets rares demande d'ouvrir des coffres jusqu'à tomber, au hasard, sur l'arme exclusive (1 %), les deux pouvoirs exclusifs (0,5 % chacun) et les deux héros exclusifs (5 % en tout). Le mode dev propose déjà « coffres à 1 pièce » (`cheapChests`), mais pas de moyen d'obtenir ces objets rapidement.

## 3. Objectif et hors périmètre

- **Objectif** : (1) aucun texte du jeu n'a d'ombre portée ; (2) un réglage du mode dev, activable et désactivable, fait sortir les objets rares des coffres en premier.
- **Hors périmètre** :
  - les amulettes, apparences et pièces : elles restent tirées au hasard (ce ne sont pas des « objets rares ») ;
  - les chances des coffres en version publiée : inchangées, le réglage n'existe qu'avec `npm run dev` ;
  - les ombres des éléments qui ne sont pas du texte (cartes, boutons, boîtes : `box-shadow`).

## 4. Comportement attendu

### 4.1 Textes sans ombre

- Plus aucune ombre portée derrière les textes de l'interface : titres de colonnes, descriptions, boutons, pastilles, noms de cartes et de héros, titres de section et d'écran, boutons Boutique, Collection et Jouer, bilan, journal des nouveautés, crédits.
- **Textes lisibles sur la scène 3D** (nombres flottants des dégâts, annonce de boss, pastille Légende, texte de l'invitation à frapper) : voir la question Q1.
- La lisibilité reste bonne sur tous les fonds : les textes clairs gardent leur contraste sur les panneaux sombres (aucun texte n'était lisible *grâce* à l'ombre sur un panneau).

### 4.2 Raretés d'abord (mode dev)

- Un nouveau réglage du mode dev, **« Raretés d'abord »**, se coche et se décoche comme « Coffres à 1 pièce » : il est sauvegardé avec les réglages du mode dev et vaut pour toutes les ouvertures tant qu'il est coché.
- **Coché** : chaque coffre ouvert (seul ou par lot de trois) donne le **premier objet rare qu'on n'a pas encore**, dans cet ordre : l'arme exclusive (Mines), puis les pouvoirs exclusifs (Ruée, Rayon dévastateur), puis les héros exclusifs (Pirate, Lis). Quand tout est trouvé, les coffres reviennent au tirage normal.
- **Décoché** : tirage normal, comme en version publiée.
- Les prix restent ceux choisis (normal, ou 1 et 2 pièces avec « Coffres à 1 pièce ») ; l'écran d'ouverture, les raretés, les sons et le rangement dans la sauvegarde sont ceux de l'objet reçu.
- Le réglage n'existe pas dans la version publiée (le module du mode dev n'y est pas chargé).

## 5. Critères d'acceptation

- [x] **CA1** : plus aucune règle `text-shadow` posant une ombre sur du texte de l'interface n'est active (hors exception décidée en Q1) ; le test e2e relève l'ombre calculée de chaque texte visible du menu, de la boutique, de la collection et du bilan : aucune.
- [x] **CA2** : les titres « Armes » et « Pouvoirs spéciaux », les descriptions, « Collection » et « Boutique » n'ont plus d'ombre ; les textes sont lisibles (contraste suffisant) sur leurs fonds.
- [x] **CA3** : le menu, le bilan et les textes tiennent toujours dans leurs cadres, sans défiler à l'horizontale de 320 à 412 px de haut (aucune mise en page ne change).
- [x] **CA4** : avec « Raretés d'abord » coché, cinq coffres ouverts (avec « Coffres à 1 pièce ») donnent exactement Mines, Ruée, Rayon dévastateur, Pirate, Lis, dans cet ordre ; un lot de trois donne les trois suivants ; un objet déjà trouvé est sauté ; une fois les cinq trouvés, le tirage redevient normal.
- [x] **CA5** : décoché, le tirage est strictement le tirage normal (mêmes résultats avec les mêmes dés).
- [x] **CA6** : le réglage se sauvegarde, se restaure, est nettoyé si la valeur stockée est invalide (`sanitizeDevSettings`) et vaut `false` par défaut.
- [x] **CA7** : la version publiée ne contient ni le réglage ni la logique « raretés d'abord » (le mode dev n'y est pas chargé).

## 6. Conception

- **Ombres** (`src/style.css`) : retirer les `text-shadow` qui ombrent du texte d'interface (14 règles actives) ; supprimer les `text-shadow: none` devenus inutiles (5 règles). Le sort des ombres en contour (nombres flottants, annonce, Légende) dépend de Q1.
- **Mode dev** (`src/dev.ts`, `src/game.ts`, `src/chests.ts`) :
  - `DevSettings.rareFirst: boolean` (défaut `false`), lu et nettoyé par `sanitizeDevSettings`, sauvegardé avec les autres réglages ; une case à cocher dans le panneau du mode dev, à côté de « Coffres à 1 pièce » ;
  - `chests.ts` : une fonction `nextRareReward(save)` (premier objet rare manquant, ou `null`) et un paramètre optionnel de `openChests` (`options?: { rareFirst?: boolean }`) : pour chaque coffre, si l'option est active et qu'il reste un objet rare, la récompense est cet objet, sinon le tirage normal (`rollChest`) ; rien ne change quand l'option est absente ;
  - `game.ts` : le gestionnaire d'ouverture passe l'option `rareFirst` du mode dev (comme il passe déjà les prix), seulement quand `this.dev` existe.
- **Alternatives écartées** :
  - une option « garantir tous les objets rares d'un coup » (donner les cinq d'un seul coffre) : un coffre ne contient qu'une seule chose, et l'écran d'ouverture est fait pour une carte à la fois ;
  - agir sur les probabilités (par exemple 100 % de rareté) : plus fragile que d'ordonner les objets manquants, et le tirage reste aléatoire ;
  - un raccourci de débogage (`?debug`) : le mode dev est l'endroit prévu pour ce genre de réglage.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2 | aucun texte visible n'a d'ombre calculée (`getComputedStyle(...).textShadow === 'none'`) sur le menu, la boutique, la collection, le bilan | `tests/e2e/run.mjs` (`desktop`) |
| CA3 | menu, bilan et textes tiennent sans défiler | `--only=fit` (déjà en place) |
| CA4 | ordre des objets rares, lot de trois, objet déjà trouvé sauté, retour au tirage normal | `tests/chests.test.ts` |
| CA5 | sans l'option, mêmes résultats que `rollChest` avec les mêmes dés | `tests/chests.test.ts` |
| CA6 | valeur par défaut, sauvegarde, restauration, nettoyage | `tests/dev.test.ts` |
| CA7 | `src/dev.ts` n'est chargé que si `import.meta.env.DEV` est vrai ; aucune référence à `rareFirst` hors de `dev.ts`, du gestionnaire d'ouverture et de `chests.ts` | `tests/dev.test.ts` (lecture du code source) |

Le mode dev n'existe pas dans la version publiée : il n'a donc pas de test de bout en bout.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [x] Sauvegarde : aucun champ de la sauvegarde du jeu ; seul le réglage du mode dev (clé `slime-rush.dev`) gagne un champ, nettoyé dans `sanitizeDevSettings`
- [x] Aléatoire uniquement via `src/rng.ts` (le tirage normal inchangé reste seul à tirer au hasard)
- [x] Icône : aucune nouvelle icône
- [x] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

- **Q1 — Portée du retrait des ombres.** Je propose de retirer l'ombre de **tous les textes d'interface** (menu, boutique, collection, pause, bilan, crédits, journal, titres, pastilles, boutons). Les trois textes posés **sur la scène 3D en mouvement** (nombres flottants des dégâts, annonce de boss, pastille Légende) risquent de devenir illisibles sans leur contour clair-obscur. Deux choix : **(A, recommandé)** les garder avec leur contour, car ce n'est pas la même chose qu'une ombre derrière un titre : il n'y a pas de panneau derrière eux, la scène change de couleur à chaque instant ; **(B)** les retirer aussi, au risque de lisibilité (à vérifier en capture sur les décors clairs). Quel choix ?
- **Q2 — Ordre et périmètre des objets rares.** Je propose : arme exclusive, puis pouvoirs exclusifs, puis héros exclusifs, un objet par coffre (y compris dans un lot de trois), sans les amulettes ni les apparences. Cela vous convient-il, ou voulez-vous un autre ordre (par exemple les héros d'abord) ?
- **Q3 — Libellé.** La case s'appellerait « Raretés d'abord ». Vous convient-il ?

### Écarts constatés à l'implémentation

- **Q1 = A** : 14 règles retirées (11 ombres et 3 `text-shadow: none` devenus inutiles) ; restent le contour des nombres flottants (`.floater`), l'annonce de boss (`#banner`, 2 règles) et les deux `none` qui protègent la pastille Légende et son annonce.
- **Contrôle e2e** `checkNoTextShadow` : menu, boutique, collection et bilan (`desktop`), bilan avec arme et pouvoir (`specials`).
- **Test de lenteur** : le test « garde un état cohérent pendant toute une partie » (`tests/run.test.ts`, plus d'un million de vérifications) dépassait le délai par défaut de 5 s quand plusieurs fichiers de tests tournent en parallèle ; il a un délai de 30 s.
- Tests e2e lancés : `desktop`, `specials`, `fit`.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit (voir les specs 001 à 003, non commitées)
- **Journal des nouveautés** : « Changé : les textes n'ont plus d'ombre derrière eux, pour un rendu plus net. » (le mode dev n'est pas mentionné ; sans le niveau 100)
- **Docs à mettre à jour** : README (mode dev : « Raretés d'abord »), CLAUDE.md si Q1 fixe une règle sur les ombres de texte

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-25
- **Remarques de l'utilisateur** : « Q1 A, Q2 et Q3 OK, validé »
