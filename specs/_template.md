---
titre: <titre court>
type: feature | fix
portée: complète | mineure
statut: brouillon | à valider | validée | implémentée | reportée | abandonnée
date: AAAA-MM-JJ
version-cible: <ex. 0.12.0 : feature = mineure, fix = correctif, rien pour docs/test/chore/ci>
---

<!--
MODE D'EMPLOI (à supprimer de la spec une fois copiée)

1. Copier ce fichier en `specs/NNN-type-slug.md` (NNN : numéro suivant ; type : `feat` ou `fix` ; slug : quelques mots),
   par exemple `specs/001-feat-amulette-hud.md`.
2. Remplir la spec, la passer en `à valider` et S'ARRÊTER : aucun code (ni source, ni test) avant la validation.
3. L'utilisateur relit et corrige. Quand il dit « validé » : renseigner la section « Validation », passer en `validée`, puis coder.
4. En fin de travail : cocher les critères d'acceptation, passer en `implémentée` et le dire dans le compte rendu.
   `reportée` : mise de côté volontairement (par exemple en attente d'une action de l'utilisateur) ; la raison et ce qui
   reste à faire sont écrits en section 9 ; on la reprend sans la réécrire, en la passant en `à valider` ou `validée`.
   Si la demande change en cours de route, mettre la spec à jour et la faire revalider avant de continuer.

PORTÉE
- `complète` : toutes les sections.
- `mineure` (changer une icône, un texte, une valeur, une faute de frappe) : seulement les sections 1, 4, 5 et 11 ;
  supprimer les autres. Les points d'attention (section 8) restent à vérifier mentalement.

Les specs se commitent avec le code qu'elles décrivent (commit `docs` pour une spec seule).
-->

# <Titre>

## 1. Demande

> Citation de la demande de l'utilisateur, telle quelle.

## 2. Contexte et problème

Ce qui existe aujourd'hui (fichiers, comportement) et pourquoi ce n'est pas satisfaisant.

*Fix uniquement :*
- **Pour reproduire** : étapes.
- **Observé** : …
- **Attendu** : …
- **Cause** : seulement si elle est connue et vérifiée.

## 3. Objectif et hors périmètre

- **Objectif** : …
- **Hors périmètre** : ce qu'on ne fait volontairement pas.

## 4. Comportement attendu

Règles de fonctionnement, écran par écran si besoin (une maquette ASCII est bienvenue).

## 5. Critères d'acceptation

Numérotés et vérifiables ; chacun est relié à un test en section 7.

- [ ] CA1 : …
- [ ] CA2 : …

## 6. Conception

- **Fichiers touchés** : …
- **Données et sauvegarde** : nouveau champ ? (alors nettoyage dans `sanitizeSave`, `src/meta.ts`)
- **Interface** : écrans, textes, icônes (un SVG dessiné à ajouter à `src/icons.ts` ?)
- **Alternatives écartées** : …

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | … | `tests/*.test.ts` ou `tests/e2e/run.mjs` (`--only=…`) |

## 8. Points d'attention du projet

Cocher ce qui s'applique, barrer le reste.

- [ ] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [ ] Sauvegarde : tout nouveau champ nettoyé dans `sanitizeSave` ; identifiant renommé dans `RENAMED_CHARACTERS`
- [ ] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (voir « Performances » du CLAUDE.md)
- [ ] Icône : un **SVG dessiné sur mesure** (viewBox 64, contour sombre arrondi, sans width/height), **jamais un emoji** (le test `tests/icons.test.ts` refuse tout emoji ; dans un texte, un jeton `{nom}`) ; ressource tierce : `CREDITS` (`src/credits.ts`) et README
- [ ] Confidentialité : le jeu ne collecte toujours rien (sinon, mettre à jour `public/confidentialite.html`)
- [ ] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

Ce qui doit être tranché avant de coder (sinon : « aucune »).

## 10. Livraison

- **Type de commit** : `feat` | `fix` | `docs` | `test` | `chore` | `ci`
- **Version** : ancienne → nouvelle
- **Journal des nouveautés** : texte pour le joueur (nouveau / changé / corrigé), sans refonte du code, test ni outil
- **Docs à mettre à jour** : README, CLAUDE.md…

## 11. Validation

- **Validée par l'utilisateur le** : AAAA-MM-JJ
- **Remarques de l'utilisateur** : …
