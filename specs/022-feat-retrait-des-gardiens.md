---
titre: Retrait des Gardiens, Carabine, Aura et Mines affaiblies
type: feature
portée: complète
statut: implémentée
date: 2026-11-30
version-cible: 0.10.0 (avec les fonctionnalités non commitées)
---

# Retrait des Gardiens, Carabine, Aura et Mines affaiblies

## 1. Demande

> - Je ne vois pas comment faire 2 gameplay différents entre les gardiens et l'aura, les 2 se jouent au corps à corps. As tu des idées ? sinon je ne garderai que l'aura et supprimerai les gardiens.
> - Il faudrait aussi ralentir légérement la cadence ou les dégâts de la carabine
> - Il faudrait aussi ralentir la cadence et les dégâts de l'aura
> - Il faudrait aussi réduire le rayon de l'explosion des mines

Réponse aux propositions : « Option C pour les Gardiens, et ok pour les réglages en gras sauf pour les mines où tu peux prendre la
dernière option (rayon 1,8 → 2,4) ».

## 2. Contexte et problème

- Les Gardiens (orbes autour du héros, 400 pièces) et l'Aura ardente se jouent toutes les deux au contact, sans différence
  nette. Les Gardiens sont publiés (0.9.1) : des joueurs les ont peut-être achetés.
- La Carabine, l'Aura et les Mines sont jugées trop fortes. Valeurs dans `src/weaponData.ts`.

## 3. Objectif et hors périmètre

- **Objectif** : quatre armes aux rôles distincts (Carabine, Aura ardente, Trident, Mines), avec les trois réglages choisis.
- **Hors périmètre** : le Trident, les pouvoirs spéciaux, les prix, une nouvelle arme de remplacement, un message dans le jeu
  annonçant le remboursement (le journal des nouveautés le dira).

## 4. Comportement attendu

### Les Gardiens

- L'arme disparaît partout : menu, achat, cartes de niveau, mode dev.
- **Sauvegarde** qui les possède (y compris une ancienne sauvegarde importée) :
  - **400 pièces rendues**, une seule fois ;
  - si les Gardiens étaient l'arme choisie, la **Carabine** est choisie ;
  - les trophées du mode Légende obtenus avec eux disparaissent ;
  - le reste de la progression ne change pas.
- Les anciennes entrées du journal des nouveautés restent telles quelles.

### Réglages (niveau 1 à 6)

| Arme | Valeur | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Carabine | Secondes entre tirs | 0,60 | 0,60 | 0,60 | 0,45 | 0,45 | 0,45 |
| Aura | Secondes entre pulsations | 0,90 | 0,90 | 0,68 | 0,68 | 0,68 | 0,45 |
| Aura | Dégâts | ×1,1 | ×1,1 | ×1,1 | ×1,7 | ×1,7 | ×1,7 |
| Mines | Rayon de l'explosion | 1,8 | 1,8 | 1,8 | 2,4 | 2,4 | 2,4 |

Un seul texte de carte change : Aura niveau 4, « +55 % de dégâts » (au lieu de « +58 % »). Les autres valeurs de ces armes ne
changent pas.

Mesure par robot, 8 parties (ennemis tués par minute ; début, 6 min, 10 min) :

| Arme | Aujourd'hui | Après |
|---|---|---|
| Carabine | 88 / 430 / 396 | 84 / 393 / 371 |
| Aura ardente | 68 / 359 / 429 | 62 / 312 / 360 |
| Mines | 53 / 749 / 706 | 46 / 444 / 494 |

Avec les Mines, le robot survit moins longtemps qu'aujourd'hui (à 10 min : 23 s au lieu de 59, sur 120 s) : à juger en jouant.

## 5. Critères d'acceptation

- [x] CA1 : il y a quatre armes ; les Gardiens n'apparaissent plus au menu, à l'achat, sur les cartes ni en mode dev.
- [x] CA2 : une sauvegarde qui possède les Gardiens récupère 400 pièces une seule fois, perd l'arme et ses trophées, et choisit la
  Carabine si les Gardiens étaient choisis.
- [x] CA3 : une sauvegarde sans les Gardiens garde exactement son or, ses armes et ses trophées.
- [x] CA4 : la Carabine, l'Aura et les Mines suivent le tableau, texte compris.
- [x] CA5 : le menu à quatre armes et les textes tiennent dans leurs cadres sur petits écrans.
- [x] CA6 : il ne reste aucun code propre aux Gardiens ; `README.md` et `CLAUDE.md` sont à jour.

## 6. Conception

- **Fichiers touchés** :
  - `src/weaponData.ts` : entrée et icône des Gardiens retirées, nouvelles valeurs ;
  - `src/weapons.ts` : orbes (dessin et comportement) retirées ;
  - `src/enemies.ts` : délai de contact des orbes (`orbCooldown`) retiré ;
  - `src/player.ts`, `src/specials.ts` : `displaced` (héros qui se déplace vraiment) ne servait qu'aux orbes, retiré ;
  - `src/meta.ts` : remboursement dans `sanitizeSave` ;
  - `README.md`, `CLAUDE.md`, tests.
- **Données et sauvegarde** : pas de nouveau champ. Le remboursement se déclenche quand la sauvegarde lue contient `orbs` dans ses
  armes ; l'identifiant n'y est plus ensuite, donc il ne se répète pas.
- **Interface** : les cartes d'armes du menu passent de cinq à quatre.
- **Alternatives écartées** : « orbes chargeuses » et « orbes chasseuses » (options A et B) ; retirer l'arme sans rembourser.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA4 | liste des armes, valeurs et textes niveau par niveau | `tests/systems.test.ts` (écrits avant le code) |
| CA2, CA3 | sauvegardes avec et sans Gardiens, relecture, arme choisie | `tests/meta.test.ts` (écrits avant le code) |
| CA5 | menus et cartes de niveau sur petits écrans | `tests/e2e/run.mjs` : scénario `orbs` renommé `weapons`, sans les contrôles des orbes ; `desktop` et `orientation` : nombre d’armes |
| CA6 | types, recherche dans le code et la doc | `npx tsc --noEmit`, recherche |

Les tests propres aux Gardiens sont supprimés avec l'arme.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler et les textes restent dans leurs cadres
- [x] Sauvegarde : l'identifiant retiré est ignoré et remboursé dans `sanitizeSave`
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

**Prix de l'Aura.** Elle devient la première arme payante, à 1 200 pièces (environ une partie d'un débutant). Sans réponse, le prix
reste 1 200.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0
- **Journal des nouveautés** (au commit) : retrait des Gardiens avec remboursement de 400 pièces ; Carabine, Aura ardente et Mines
  affaiblies
- **Docs à mettre à jour** : `README.md`, `CLAUDE.md`

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-30
- **Remarques de l'utilisateur** : « validé » (le prix de l'Aura reste 1 200)
