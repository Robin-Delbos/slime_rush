---
titre: Remplacer tous les emojis par des icônes SVG dessinées sur mesure
type: feature
portée: complète
statut: implémentée
date: 2026-11-25
version-cible: à fixer au commit (changement visible pour le joueur : feature = mineure)
---

# Remplacer tous les emojis par des icônes SVG dessinées sur mesure

## 1. Demande

> Ajouter la règle que pour chaque icône, il faudra faire un svg personnalisé plutôt qu'un emoji. Vérifie que c'est le cas pour tous les icônes. [...] Oui écris la spec 003

(La règle est déjà inscrite dans `CLAUDE.md` et dans le test `tests/icons.test.ts` depuis la spec 002 ; l'audit de la spec 002 a trouvé 29 emojis encore utilisés. Cette spec les remplace.)

## 2. Contexte et problème

- Le jeu affiche aujourd'hui des **emojis rendus par des images Twemoji** (`public/emoji/`, `src/emoji.ts`). Elles sont identiques sur tous les OS, mais ce sont des images génériques : leur style (aplats sans contour) ne ressemble pas aux icônes dessinées du jeu (armes, amulettes, pouvoirs : contour sombre arrondi), et elles obligent à créditer Twemoji (CC BY 4.0).
- **Inventaire** (`tests/icons.test.ts` en garde la liste, 29 emojis, 79 emplacements) :

| Icône à dessiner | Emoji actuel | Où |
|---|---|---|
| Pièce | 🪙 (25) | prix des cartes, boutique, coffres, or du menu, du HUD et du bilan, multiplicateur de difficulté, sauvegarde |
| Cadeau / coffre | 🎁 (10) | bouton Boutique, onglet Coffres, boutons d'ouverture, carte de coffre inconnue |
| Sac à dos | 🎒 | bouton Collection |
| Musique | 🎵 (3) | menu, pause |
| Son activé / coupé | 🔊 (4), 🔇 (2) | menu, pause |
| Disquette | 💾 | bouton Sauvegarde |
| Pause | ⏸ | HUD |
| Cadenas | 🔒 | apparence non trouvée |
| Crâne | 💀 (4) | ennemis tués (HUD et bilan), barre de vie des boss |
| Cœur | ❤ (3) | barre de vie, amélioration Vitalité |
| Chronomètre | ⏱ | bilan |
| Étoile | ⭐ | niveau (bilan) |
| Coupe | 🏆 (6) | meilleur temps, badge du niveau 100, sauvegarde |
| Couronne | 👑 (4) | pastille Légende, annonce, carte de héros de coffre |
| Ogre | 👹 | boss tués (bilan) |
| Avertissement | ⚠ (2) | annonce de boss |
| Graine | 🌱 | difficulté Facile |
| Épées croisées | ⚔ | difficulté Normal |
| Flamme | 🔥 | difficulté Difficile |
| Éclatement | 💥 (4) | difficulté Extrême, amélioration Puissance, carte « Force », bouton de la jauge par défaut |
| Éclair | ⚡ | amélioration Célérité |
| Bottes | 👟 (2) | amélioration Agilité, carte « Bottes » |
| Aimant | 🧲 (2) | amélioration Magnétisme, carte |
| Livre | 📘 | amélioration Sagesse |
| Feuille | 🌿 | carte « Régénération » (passif) |
| Palette | 🎨 | carte de coffre « Nouvelle apparence » |
| Œil (secours) | 🧿 | carte d'amulette inconnue (déjà couverte par les SVG des amulettes : le repli devient le premier SVG) |
| Outils | 🛠 (3) | mode dev seulement (`npm run dev`, jamais publié) |

  Soit **27 icônes à dessiner** (la pièce sert de partout ; 💥 et ❤ sont partagés ; 🧿 n'a plus besoin de repli emoji ; 🛠 devient un texte « Dev »).
- Le caractère « © » du texte des crédits est classé pictogramme (`a9.svg`) : c'est un symbole de texte, pas une icône, il reste un caractère normal.

## 3. Objectif et hors périmètre

- **Objectif** : **plus aucun emoji dans le jeu**. Chaque icône est un SVG dessiné sur mesure, dans le style des icônes existantes ; Twemoji disparaît du jeu, des crédits et du dépôt.
- **Hors périmètre** :
  - changer le sens, l'emplacement ou la taille des icônes (une icône remplace son emoji, au même endroit) ;
  - refaire le logo, l'icône d'application, les icônes d'armes, d'amulettes et de pouvoirs (déjà conformes) ;
  - nouvelles icônes sans équivalent actuel.

## 4. Comportement attendu

### 4.1 Style des icônes

- Un cadre commun : `viewBox="0 0 64 64"`, aucune taille fixe, `aria-hidden`.
- Contour sombre arrondi (`#2a1f14`, 2,5) et aplats colorés avec un reflet clair, comme les amulettes. Les couleurs reprennent celles de l'emoji d'origine pour qu'on reconnaisse l'icône (pièce dorée, cœur rouge, crâne blanc…).
- Lisibles à petite taille : l'icône de texte (HUD, prix) mesure environ 17 px ; les dessins évitent donc les détails fins (traits d'au moins 2 unités sur 64, formes simples).
- Une **planche** (page de galerie, capture) présente les 27 icônes à 3 tailles (17, 34 et 48 px) pour validation par l'utilisateur **avant** de les brancher dans le jeu (voir 9).

### 4.2 Icônes dans les textes

Aujourd'hui, un emoji s'écrit dans un texte (`🪙 ${prix}`) et un observateur le remplace par une image (`src/emoji.ts`). Le même principe est gardé, avec des **jetons** à la place des emojis : un texte s'écrit `{coin} 1200` (accolades, nom de l'icône) et l'observateur remplace le jeton par l'icône SVG en ligne (classe `icon`, 1,15 em de haut, alignée sur le texte, non sélectionnable). Les textes dynamiques (HUD, prix, bilan) continuent de fonctionner sans appel particulier. Un jeton inconnu reste affiché tel quel (visible, donc repéré par les tests). Les icônes seules (boutons, cartes) sont créées par les fonctions existantes (`iconElement`) ou par un petit assistant `icon(name)`.

Le texte lu par un lecteur d'écran ne contient pas le jeton : l'icône est décorative (`aria-hidden`), les boutons gardent leur `aria-label` (déjà présent pour son, musique, sauvegarde, pause).

### 4.3 Suppression de Twemoji

`public/emoji/` (31 fichiers), la liste `EMOJI_CODES` et le chargement d'images disparaissent ; l'entrée Twemoji de `CREDITS` (`src/credits.ts`), du README et de l'écran « Crédits et licences » est retirée, ainsi que la mention CC BY 4.0 si Twemoji était la seule ressource concernée (les modèles Quaternius restent en CC0, three.js en MIT).

### 4.4 Ce que voit le joueur

Les mêmes icônes aux mêmes endroits, mais dessinées dans le style du jeu et nettes à toutes les tailles (vectorielles). Aucun changement de mise en page. Les écrans qui doivent tenir sans défiler à l'horizontale sur téléphone continuent de le faire.

## 5. Critères d'acceptation

- [x] **CA1** : plus aucun emoji dans `src/*.ts` et `index.html` (hors commentaires) ; `LEGACY_EMOJIS` de `tests/icons.test.ts` est vide et le test échoue pour tout emoji.
- [x] **CA2** : les 27 icônes existent dans un catalogue (`src/icons.ts`), toutes au cadre commun (viewBox 64, sans taille fixe, `aria-hidden`), et chaque jeton utilisé dans le code ou la page a son icône (test).
- [x] **CA3** : à l'écran, aucun jeton `{...}` ni emoji n'apparaît ; les pièces, crânes, cœurs, etc. s'affichent en SVG à la même taille et au même endroit qu'avant (HUD, prix, bilan, boutons, difficultés, améliorations, coffres).
- [x] **CA4** : les textes qui contiennent des nombres restent lisibles par les outils et les tests (l'or `🪙 1280` reste « 1280 » une fois les icônes retirées du texte) ; le HUD n'écrit toujours dans le DOM que par `setText` / `setClass` / `setWidth` (pas de reconstruction d'icônes à chaque image).
- [x] **CA5** : les écrans contraints (menu et bilan à l'horizontale de 320 à 412 px de haut, textes à 320 px de large) tiennent toujours sans défiler ni déborder.
- [x] **CA6** : Twemoji a disparu : `public/emoji/` supprimé, `src/emoji.ts` retiré ou réduit au remplacement des jetons, plus de Twemoji dans les crédits, le README ni les tests ; le test des crédits est mis à jour.
- [x] **CA7** : sur les plateformes émulées (iPhone, Android), aucun pictogramme n'est écrit par la police du système : le texte visible ne contient aucun caractère emoji.
- [x] **CA8** : l'utilisateur a validé la planche d'icônes avant leur branchement.

## 6. Conception

- **Nouveau catalogue** `src/icons.ts` : `ICONS: Record<IconName, string>` (les SVG), `icon(name)` qui crée l'élément, `iconTokens` (`{coin}`…). Il remplace `src/emoji.ts`, dont la logique d'observation (`MutationObserver`, texte dynamique, éléments ignorés) est conservée, mais pour les jetons.
- **Remplacements** (une icône à la place de chaque emoji) : `index.html`, `src/ui.ts`, `src/game.ts`, `src/chests.ts`, `src/meta.ts` (améliorations, difficultés), `src/upgrades.ts`, `src/dev.ts`. Les champs `icon` des améliorations, difficultés et cartes deviennent des SVG (comme ceux des armes) ou des noms d'icône ; `iconElement` les gère déjà.
- **CSS** : `.emoji` (1,15 em) devient `.icon` ; l'icône de texte hérite de la couleur du texte seulement si elle est monochrome (pause, son) ; sinon elle garde ses couleurs.
- **Tests à adapter** : `tests/emoji.test.ts` (devient un test des jetons et du catalogue), `tests/icons.test.ts` (liste vide), `tests/credits.test.ts` (plus de Twemoji), les contrôles e2e qui comptaient les images d'emojis (scénario `platforms`, « icônes identiques »).
- **Données de sauvegarde, effets, mise en page** : inchangés.
- **Alternatives écartées** :
  - garder Twemoji pour les icônes « secondaires » : contraire à la règle, et la dette resterait (crédit, style) ;
  - une police d'icônes : une dépendance de plus, les SVG en ligne suffisent ;
  - un sprite SVG unique : plus complexe, sans gain mesurable pour 27 petites icônes.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | aucun emoji dans le code ni la page | `tests/icons.test.ts` (liste vide) |
| CA2 | catalogue complet et conforme ; chaque jeton du code a son icône ; un jeton inconnu n'est pas remplacé | `tests/icons.test.ts`, `tests/emoji.test.ts` (devenu test des jetons) |
| CA3, CA4 | aucun jeton ni emoji visible ; l'or du menu et du HUD reste un nombre lisible ; icônes de même taille et dans leur cadre | `tests/e2e/run.mjs` (`desktop`, `specials`) |
| CA5 | menu, bilan, textes sans défilement ni débordement | `--only=fit`, `--only=texts` |
| CA6 | crédits sans Twemoji ; plus de fichiers d'emojis | `tests/credits.test.ts`, `tests/privacy.test.ts` si concerné |
| CA7 | texte visible sans caractère emoji sur les deux plateformes émulées | `--only=platforms` |
| CA8 | planche validée avant branchement | validation de l'utilisateur |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [x] Sauvegarde : aucune donnée nouvelle
- [x] Performances : le HUD ne reconstruit pas ses icônes à chaque image (`setText` ne réécrit un texte que s'il change ; les jetons sont remplacés une fois par changement de texte)
- [x] Icône : SVG dessiné sur mesure, jamais un emoji (c'est l'objet de la spec) ; ressource tierce : Twemoji est retiré des `CREDITS` et du README
- [ ] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés (l'icône de la coupe 🏆 et de la couronne 👑 restent liées à lui sans que le journal en parle)

## 9. Questions ouvertes

Réponses de l'utilisateur (2026-11-25) : **Q1** : en deux temps, "montre-moi les emojis avant pour que je les valide" (la planche est montrée avant tout branchement dans le jeu) ; **Q2, Q3, Q4, Q5 : OK**.

- **Q1 (résolue : deux temps) — Livraison** : tout d'un coup (27 icônes + remplacement), ou en deux temps ? Je recommande **deux temps dans le même commit** : (1) dessiner la planche des 27 icônes et vous la montrer ; (2) après votre accord, les brancher. Un seul commit, une seule version.
- **Q2 (résolue : OK) — Style** : même style que les amulettes (aplats colorés, contour sombre arrondi, reflet clair), couleurs proches des emojis actuels. Convient-il, ou voulez-vous une variante (par exemple icônes de boutons monochromes blanches pour pause, son, musique et sauvegarde, plus sobres sur les pastilles sombres) ? Ma proposition : **monochrome blanc pour les 4 boutons du menu et du HUD** (pause, son, musique, sauvegarde), **colorées partout ailleurs**.
- **Q3 (résolue : OK) — Mode dev** : le texte « 🛠 Dev » (affiché seulement avec `npm run dev`) devient simplement « Dev », sans icône. D'accord ?
- **Q4 (résolue : OK) — Crédits** : une fois Twemoji retiré, il ne reste que Quaternius (CC0) et three.js (MIT) à créditer. D'accord pour retirer Twemoji et la licence CC BY 4.0 de l'écran des crédits ?
- **Q5 (résolue : OK) — « © »** : le symbole de droit d'auteur du texte des crédits reste un caractère de texte ordinaire (il n'a plus d'image). D'accord ?

### Écarts constatés à l'implémentation

- **Planche validée avant branchement** (CA8) : 27 icônes montrées en capture (`node tools/planche-icones.mjs`), validées par l'utilisateur, puis branchées. Un seul retrait avant validation : le symbole « $ » au centre de la pièce.
- **Attribut `data-icon`** sur chaque icône de texte (nom de l'icône), pour les tests et le débogage.
- **« © »** : le texte de la licence MIT de three.js, dans les crédits, contient ce symbole ; il reste un caractère ordinaire (Q5). Le contrôle e2e des plateformes l'exempte.
- **Tests e2e lancés** : `desktop`, `fit`, `specials`, `platforms` (écrits ou modifiés). `orientation` et `texts` n'ont pas été relancés à la demande de l'utilisateur.

## 10. Livraison

- **Type de commit** : `feat` (changement visible : des icônes dessinées partout)
- **Version** : à fixer au commit selon ce qui est commité avant (les fonctionnalités 001 et 002 ne sont pas commitées : un seul commit ou plusieurs, à décider)
- **Journal des nouveautés** : « Changé : toutes les icônes du jeu (pièces, cœur, crâne, boutons…) sont maintenant dessinées pour le jeu, nettes sur tous les écrans. » (sans le niveau 100)
- **Docs à mettre à jour** : README (icônes, structure : `src/icons.ts`, crédits), CLAUDE.md (règle « Icônes » : plus de dette, jetons `{nom}`, test), `specs/_template.md` si la liste de points d'attention change

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-25 (réponses aux questions) ; **le branchement des icônes dans le jeu reste conditionné à la validation de la planche** (CA8).
- **Remarques de l'utilisateur** : « Q1 En deux temps, montre moi les emojis avant pour que je les valide. Q2 OK, Q3 OK, Q4 OK, Q5 OK »
