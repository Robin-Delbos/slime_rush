---
titre: Trois retours d'affichage (en-tête des défis, boutons du menu à l'horizontale, trophée des armes)
type: fix
portée: complète
statut: implémentée
date: 2026-12-03
version-cible: 0.12.0 (les défis ne sont pas encore commités : la version reste 0.12.0)
---

# Trois retours d'affichage

## 1. Demande

> - Dans l'écran des défis, mettre le nombre de pièce à droite et le bouton tout récupérer (si il est présent) en dessous des onglets Quotidiens/hebdomadaires/permanents (sinon on a l'impression que l'on va récupérer les récompenses de tous les onglets d'un coup)
> - Recentrer le contenu des boutons boutique, défis et collection en mode horizontale sur mobile. Si il y a une pastille "!" (ou un nombre de défi à récupérer pour le bouton défis), le contenu du bouton ne doit pas être plus bas, la pastille doit être par dessus (en haut à droite) sans cacher le texte du bouton ni un autre bouton adjacent.
> - BUG: Le trophée sur la tuile des armes quand on a fait le niveau 100 peut dépasser sur les autres tuiles et sur le texte "ARMES" sur mobile à l'horizontale -> ça ne doit pas être le cas

## 2. Contexte et problème

- **En-tête des défis** (spec 031) : l'or est à gauche et « Tout récupérer » est au-dessus des onglets, ce qui laisse croire qu'il récupère tout. Il ne prend que l'onglet affiché.
- **Boutons latéraux du menu à l'horizontale** : leur contenu est volontairement abaissé (`src/style.css`, `.main-actions .side-btn { padding: 6px 10px 0; }`, « le badge « ! » tient au-dessus du nom »). Il n'est donc pas centré, avec ou sans pastille.
- **Trophée des armes** :
  - **Pour reproduire** : avoir atteint le niveau 100 avec des armes, menu sur un téléphone à l'horizontale.
  - **Observé** : le trophée dépasse de sa tuile, sur la tuile voisine et sur le titre « Armes ».
  - **Attendu** : le trophée reste dans sa tuile.
  - **Cause** : le badge est placé à cheval sur le coin de la tuile (`#weapons .legend-badge { top: -8px; right: -7px; }`), alors qu'à l'horizontale les tuiles sont en deux colonnes serrées, juste sous le titre.

## 3. Objectif et hors périmètre

- **Objectif** : les trois corrections ci-dessus.
- **Hors périmètre** : le menu en portrait (ses boutons gardent leur disposition en colonne) ; le comportement de « Tout récupérer ».

## 4. Comportement attendu

### 4.1 Écran des défis
```
                     Défis                    {coin} 1 250
      [Quotidiens ③]  [Hebdomadaires ①]  [Permanents ⑫]
                     [Tout récupérer]
           {stopwatch} Nouveaux défis dans 5 h 12 min
   cartes
                        [Retour]
```
- L'or est **en haut à droite**, sur la rangée du titre, à l'horizontale comme en portrait.
- « Tout récupérer » est sur **sa propre rangée, sous les onglets**. Il n'apparaît toujours qu'à partir de deux récompenses dans l'onglet ; sa place reste réservée pour que le chronomètre et les cartes ne sautent pas d'un onglet à l'autre.

### 4.2 Boutique, Défis, Collection (menu à l'horizontale sur téléphone)
- Icône et nom **centrés** dans le bouton, en hauteur comme en largeur, qu'il y ait une pastille ou non.
- La pastille (« ! » ou nombre, jusqu'à « 99+ ») est posée **par-dessus, au coin haut droit** : elle ne recouvre ni l'icône ni le nom de son bouton, ni aucun autre bouton (voisins et difficultés au-dessus), et reste dans l'écran.

### 4.3 Trophée des armes (à l'horizontale)
- Le trophée est **entièrement dans sa tuile** : il ne dépasse ni sur une autre tuile ni sur le titre « Armes », et ne recouvre ni le nom de l'arme ni son état. Il peut mordre légèrement sur le coin de l'icône de l'arme.

## 5. Critères d'acceptation

- [x] CA1 : l'or est en haut à droite de l'écran des défis, sur la rangée du titre, sans le recouvrir.
- [x] CA2 : « Tout récupérer » est sous les onglets et au-dessus des cartes ; le titre, les onglets, le chronomètre et les cartes ne bougent pas qu'il soit affiché ou non.
- [x] CA3 : les quotidiens et hebdomadaires tiennent toujours sans défiler de 320 à 412 px de haut ; à 320×568, « Retour » reste visible sans défiler ; les textes restent dans leurs cadres.
- [x] CA4 : à l'horizontale, le contenu des boutons Boutique, Défis et Collection est centré (à 1,5 px près), avec et sans pastille.
- [x] CA5 : aucune pastille (« ! », « 3 », « 99+ ») ne recouvre l'icône ou le nom de son bouton, ni un autre bouton, ni ne sort de l'écran.
- [x] CA6 : avec le niveau 100 sur toutes les armes, chaque trophée est dans sa tuile, sans recouvrir le nom, l'état, le titre « Armes » ni une autre tuile, de 320 à 412 px de haut.

## 6. Conception

- **Fichiers touchés** : `index.html` (en-tête et rangée de « Tout récupérer »), `src/style.css`. `src/challengesui.ts` ne change pas.
- **Données et sauvegarde** : rien.
- **Interface** : aucune nouvelle icône.
- **Alternatives écartées** : « Tout récupérer » sur la même rangée que le chronomètre (moins clairement rattaché à l'onglet) ; libellé « Tout récupérer (cet onglet) » (plus long, inutile une fois le bouton sous les onglets).

## 7. Plan de test

Défauts d'affichage : ils ne se vérifient que dans le navigateur (scénarios e2e, écrits avec le code).

| Critère | Test | Où |
|---|---|---|
| CA1, CA2, CA3 | positions de l'or et du bouton, rien ne bouge entre onglets | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA4, CA5 | centre du contenu et du bouton ; rectangles de la pastille, du texte et des boutons voisins, avec « ! », « 3 » et « 99+ » | `tests/e2e/run.mjs` (`--only=fit`) |
| CA6 | rectangles des trophées, tuiles, noms et titre après déblocage complet | `tests/e2e/run.mjs` (`--only=fit`) |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres
- [ ] ~~Sauvegarde, aléatoire, performances~~
- [x] Icône : aucune nouvelle ; aucun emoji
- [x] Confidentialité : inchangée
- [x] Journal des nouveautés : l'entrée 0.12.0 suffit ; jamais de niveau 100
- [x] Pas d'ombre de texte

## 9. Questions ouvertes

1. **Tests e2e** : vous m'avez demandé de les arrêter. Après ce correctif, ces trois points ne se vérifient que dans le navigateur. **Recommandé** : lancer seulement `--only=fit` (environ 1 min) et `--only=challenges` sur deux tailles (568×320 et 320×568, environ 3 min). Sinon, aucun e2e jusqu'à votre demande (je vérifie alors seulement la compilation et les tests unitaires, et les critères restent décochés).

## 10. Livraison

- **Type de commit** : inclus dans le `feat` des défis, pas encore commité (le correctif du trophée sera cité dans le corps du message)
- **Version** : reste 0.12.0
- **Journal des nouveautés** : ajouter seulement « Changé : à l'horizontale sur téléphone, le contenu des boutons Boutique et Collection est recentré. » **Rien sur le trophée** (il appartient à l'easter egg du niveau 100, jamais cité dans le journal)
- **Docs à mettre à jour** : CLAUDE.md (place de l'or et de « Tout récupérer », contenu des boutons latéraux centré, trophée dans la tuile)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-03
- **Remarques de l'utilisateur** : « lance seulement les tests e2e fit et défis sur deux tailles »
