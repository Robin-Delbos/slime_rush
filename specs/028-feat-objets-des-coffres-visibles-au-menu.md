---
titre: Armes et pouvoirs des coffres visibles au menu
type: feature
portée: complète
statut: implémentée
date: 2026-12-01
version-cible: 0.11.0 (avec la spec 027)
---

# Armes et pouvoirs des coffres visibles au menu

## 1. Demande

> Afficher les armes / pouvoirs qu'il est possible d'avoir dans les coffres (on peut cliquer dessus pour avoir un aperçu et voir la description (comme pour les héros))

## 2. Contexte et problème

Les héros de coffre (Pirate, Lis) figurent dans la collection dès le départ, marqués « Coffres » ; on peut les toucher pour les voir et lire leur description, sans bouton d'achat.

Les Mines, la Ruée et le Rayon dévastateur sont au contraire **cachés** du menu tant qu'ils ne sont pas trouvés (`src/ui.ts`, décision de la spec 001, remplacée ici) : le joueur ne sait pas ce qu'il peut gagner.

## 3. Objectif et hors périmètre

- **Objectif** : montrer au menu les armes et les pouvoirs des coffres, consultables comme les héros.
- **Hors périmètre** : chances des coffres, tableau des probabilités (toujours sans noms), héros et collection, démonstration animée d'une arme ou d'un pouvoir.

## 4. Comportement attendu

Les objets de coffre sont dans les colonnes « Armes » et « Pouvoirs spéciaux » du menu, à leur place habituelle (en dernier) : 4 armes et 6 pouvoirs dès la première partie.

| Carte d'un objet de coffre | État affiché | Au toucher |
|---|---|---|
| pas trouvé | verrouillée, icône « coffre » + « Coffres » | aperçu |
| en aperçu | cadre blanc, « Aperçu » | (reste en aperçu) |
| trouvé | « Choisir » / « Choisi(e) », comme aujourd'hui | le choisit |

- En aperçu, la description montre « Nom : description (à trouver dans les coffres) » (sur téléphone à l'horizontale, sans le nom, comme aujourd'hui). **Aucun bouton « Acheter ».**
- Un aperçu ne change ni le choix, ni l'or, ni la sauvegarde. Comme pour les objets payants : un par colonne, effacé quand on choisit un objet possédé, quand on lance une partie ou quand l'objet est trouvé.
- Les armes et les pouvoirs payants ne changent pas.
- « Arme secrète » devient « arme exclusive » : annonce de la carte du coffre (« Nouvelle arme exclusive ! ») et phrase de l'onglet Coffres.
- Le journal des nouveautés dit lui aussi « exclusif » pour les armes et les pouvoirs, y compris dans les anciennes versions (0.10.0 et 0.6.0).

## 5. Critères d'acceptation

- [x] CA1 : avec une sauvegarde neuve, le menu montre 4 armes et 6 pouvoirs ; les Mines, la Ruée et le Rayon sont verrouillés et marqués « Coffres ».
- [x] CA2 : toucher un objet de coffre non trouvé le met en aperçu (cadre blanc, « Aperçu », description avec « à trouver dans les coffres ») sans bouton « Acheter », sans rien choisir, débiter ni sauvegarder.
- [x] CA3 : lancer une partie pendant un aperçu utilise l'arme et le pouvoir choisis, et efface l'aperçu.
- [x] CA4 : une fois trouvé, l'objet se choisit comme les autres, sans mention des coffres.
- [x] CA5 : les armes et pouvoirs payants (prix, aperçu, achat) sont inchangés.
- [x] CA6 : à l'horizontale sur téléphone (320 à 412 px de haut), le menu tient sans défiler, y compris avec deux objets de coffre en aperçu ; les textes restent dans leurs cadres et le héros reste visible, en portrait aussi.
- [x] CA7 : le journal des nouveautés annonce le changement.
- [x] CA8 : la carte du coffre, l'onglet Coffres et le journal des nouveautés disent « exclusif », plus « secret ».

## 6. Conception

- **Fichiers touchés** : nouveau `src/loadout.ts` (état d'une carte d'arme ou de pouvoir : statut, mention, achetable ou non ; sans affichage, donc testable sous Node), `src/ui.ts` (l'utilise, ne saute plus les objets de coffre), `src/style.css` seulement si un texte ne tient pas, `src/changelog.ts`, commentaires de `src/weaponData.ts` et `src/specialData.ts`.
- **Données et sauvegarde** : aucun nouveau champ ; l'aperçu reste un état d'interface (`tryWeapon`, `trySpecial`).
- **Interface** : icône `{gift}` existante. En portrait, les pouvoirs passent sur deux rangées dès le début (déjà le cas quand tout est trouvé).
- **Place prise par les nouvelles cartes** (révélée par les tests navigateur) : à l'horizontale, jusqu'à 360 px de haut, logo de 120 px et cartes un peu plus serrées ; à la verticale sur téléphone (520 px de large au plus), logo plus petit et cartes plus basses pour que le héros reste visible.
- **Alternatives écartées** : une liste dans l'onglet Coffres de la boutique (un deuxième endroit à tenir, et différent des héros).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA2, CA4, CA5 | état de chaque carte selon la sauvegarde et l'aperçu | `tests/loadout.test.ts` |
| CA1 à CA4 | menu réel : cartes, aperçu, partie lancée, objet trouvé | `tests/e2e/run.mjs` (`--only=desktop`, `--only=specials`, vérifications « secrets » réécrites) |
| CA6 | sauvegarde neuve avec deux objets de coffre en aperçu | `tests/e2e/run.mjs` (`--only=fit`, `--only=texts`) |
| CA7 | entrée de la version | `tests/changelog.test.ts` |
| CA8 | annonce de la carte, phrase de l'onglet | `tests/chests.test.ts`, `tests/e2e/run.mjs` (`--only=desktop`, `--only=orientation`) |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tests `fit` et `texts` (CA6)
- [ ] ~~Sauvegarde~~ : aucun nouveau champ
- [ ] ~~Aléatoire~~ : rien de nouveau
- [x] Icône : jeton `{gift}` existant, aucun emoji
- [ ] ~~Confidentialité~~ : inchangée
- [x] Le niveau 100 n'est pas mentionné dans le journal

## 9. Questions ouvertes

Aucune. Tranché à la validation : emplacement au menu ; aperçu par l'icône et la description ; « arme exclusive » à la place de « arme secrète ».

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.10.0 → 0.11.0, un seul commit avec la spec 027.
- **Journal des nouveautés** (« changé ») : « Les armes et les pouvoirs des coffres apparaissent au menu : touchez-les pour lire ce qu’ils font. »
- **Docs à mettre à jour** : `README.md` et `CLAUDE.md` (ils disent ces objets invisibles tant qu'ils ne sont pas trouvés).

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-01
- **Remarques de l'utilisateur** : « validé pour tout » (les trois propositions de la section 9). Ajout demandé le même jour : « Enlève le mot secret pour l'arme dans la description des coffres + dans le changelog pour les armes/pouvoirs », remplacé par « exclusif » / « exclusive ». Tests navigateur arrêtés à sa demande, puis scénarios modifiés lancés et réussis le même jour.
