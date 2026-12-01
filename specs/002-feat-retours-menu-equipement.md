---
titre: Retours sur le menu d'équipement (icônes, aperçu avant achat, étiquettes)
type: feature
portée: complète
statut: implémentée
date: 2026-11-25
version-cible: 0.10.0 (retours sur la fonctionnalité 001, pas encore commitée : même version, même entrée de journal)
---

# Retours sur le menu d'équipement (icônes, aperçu avant achat, étiquettes)

## 1. Demande

> 3 commentaires à régler :
> - Uniformiser la taille des icônes : par exemple l'icône de l'aura et celui de la lance sont trop gros et dépassent de la tuile de l'arme en mode horizontal sur mobile.
> - Il doit être possible de sélectionner une arme ou un pouvoir seulement pour voir sa description mais sans l'acheter directement même si on à l'or nécessaire.
> - Dans l'écran d'accueil préciser que le menu de gauche concerne les armes et celui de droite les pouvoirs spéciaux.

## 2. Contexte et problème

1. **Icônes** : les cartes d'armes et de pouvoirs réservent à l'icône un carré `--icon` (20 px sur téléphone en paysage, 34 px sur grand écran en paysage, jusqu'à 48 px en portrait). La carabine, les Gardiens, les Mines et tous les pouvoirs sont des **SVG** dessinés qui remplissent ce carré. L'**Aura ardente (🔥)** et la **Lance (🔱)** sont des **emojis** remplacés par des images Twemoji (`src/emoji.ts`) dont la taille est `1,15 em` de la police de la carte (22 px), soit 25 px : elles dépassent du carré de 20 px (constaté sur les captures du menu à 320–412 px de haut). En portrait et sur PC, elles sont aussi plus petites que les SVG (25 px contre 36 à 48 px).
2. **Achat** : toucher une carte verrouillée l'achète aussitôt (`chooseWeapon`, `chooseSpecial`, appelés par `onSelectWeapon` et `onSelectSpecial`). On ne peut donc pas lire la description d'une arme ou d'un pouvoir qu'on peut s'offrir sans le payer. Pour les héros, il existe déjà un aperçu avant achat (`tryHero`, bouton « Acheter X · prix »).
3. **Étiquettes** : rien n'indique que la colonne de gauche est celle des armes et celle de droite celle des pouvoirs spéciaux ; il faut le deviner d'après les icônes.

## 3. Objectif et hors périmètre

- **Objectif** : des icônes de même taille dans toutes les cartes ; pouvoir regarder la description d'une arme ou d'un pouvoir payant sans l'acheter ; des colonnes clairement nommées.
- **Dans le périmètre, en plus** (demande du 2026-11-25) : la **règle « chaque icône est un SVG dessiné sur mesure, jamais un emoji »**, inscrite dans CLAUDE.md et dans le template des specs, un **audit** des icônes du jeu (résultat ci-dessous), et un test qui empêche d'ajouter de nouveaux emojis.
- **Hors périmètre** :
  - l'écran des héros (son aperçu avant achat existe déjà) ;
  - les prix, les effets des pouvoirs et la sauvegarde (inchangés : l'aperçu n'est pas enregistré) ;
  - **remplacer les autres emojis du jeu** par des SVG : l'audit en trouve 30 différents, c'est le sujet d'une spec à part (003, à valider).

### Résultat de l'audit des icônes

Une icône est « conforme » si c'est un SVG dessiné sur mesure. **Conformes** : armes Carabine, Gardiens, Mines ; les 6 amulettes ; les 6 pouvoirs ; le logo ; le bouton plein écran ; (après cette spec) Aura ardente et Lance. **Non conformes : 30 emojis différents encore utilisés** (hors fichier des emojis) : 🪙 (25 emplacements), 🎁, 🏆, 👑, 💥, 🔊, 🎵, 💀, ❤, 🔥, 🛠 (mode dev), ⚠, 🧲, 👟, ⚡, 📘, 🌱, 🌿, ⚔, 🔇, 🔒, ⏱, ⭐, 👹, ⏸, 💾, 🎒, 🧿, 🎨, 🔱 (celui-ci disparaît avec cette spec, comme le 🔥 de l'Aura). Ils se trouvent dans la boutique et les améliorations (`src/meta.ts`, `src/upgrades.ts`), les difficultés, le HUD et les boutons du menu (`index.html`, `src/ui.ts`), les coffres (`src/chests.ts`) et le bilan. Tous ces emojis sont déjà rendus par des images Twemoji (identiques sur tous les OS) ; ils ne sont pas « personnalisés ». Les remplacer demande une trentaine de dessins : **spec 003**.

## 4. Comportement attendu

### 4.1 Icônes de même taille

Toute icône d'une carte d'arme ou de pouvoir occupe le même carré `--icon`, centrée, sans dépasser de la carte, sur téléphone, tablette et PC, en paysage comme en portrait. **Décision (Q1 = A) : l'Aura ardente et la Lance reçoivent chacune une icône SVG dessinée sur mesure**, dans le style des autres armes (viewBox 64, contour sombre arrondi), à la place de leurs emojis 🔥 et 🔱. Toutes les armes et tous les pouvoirs ont alors une icône SVG. Les SVG dessinés sont déjà à cette taille ; leur taille *visuelle* peut varier un peu selon la marge de leur dessin, ce qui est hors du champ de cette demande.

### 4.2 Aperçu avant achat

- **Carte déjà possédée** (ou arme / pouvoir de départ) : un toucher la choisit tout de suite, comme aujourd'hui.
- **Carte verrouillée (payante)** : un toucher **ne l'achète pas**. Il la met « à l'essai » :
  - la carte est entourée d'un cadre d'aperçu (blanc, distinct du cadre jaune du choix) ;
  - la description du bas de colonne devient celle de la carte regardée, avec son prix ;
  - un bouton **« Acheter · 1200 »** (le prix reste aussi sur la carte, avec sa pièce ; pas de nouvel emoji dans le bouton, conformément à la nouvelle règle) apparaît dans cette zone de description ; **seul ce bouton achète**. Il est grisé si l'or manque (le prix reste lisible) ;
  - le choix actuel (cadre jaune) **ne change pas** : c'est toujours lui qui sera joué ;
  - l'achat réussi choisit l'élément (comme aujourd'hui), efface l'aperçu et joue le son d'achat ; un achat impossible garde le son de refus.
- **L'aperçu s'efface** quand on touche une carte possédée, quand on lance la partie ou qu'on quitte le menu, et à chaque nouveau chargement. Il n'est jamais sauvegardé. Une carte regardée dans la colonne des armes n'efface pas l'aperçu de la colonne des pouvoirs (une carte à l'essai par colonne).
- **À l'horizontale sur téléphone**, le bouton prend la place du bas de la description (texte à gauche sur deux lignes, bouton à droite) : la hauteur des colonnes ne change pas, le menu continue de tenir sans défiler de 320 à 412 px de haut. En portrait et sur grand écran, le bouton est sous la description.
- Les pouvoirs et armes **de coffre** non trouvés restent invisibles (aucun aperçu possible).

### 4.3 Étiquettes des colonnes

Un petit titre en haut de chaque colonne : **« Armes »** à gauche, **« Pouvoirs spéciaux »** à droite (texte seul, en majuscules discrètes, couleur jaune du reste des titres). En portrait, les mêmes titres au-dessus de la rangée des armes et de la grille des pouvoirs. Ils tiennent dans les colonnes à 320 px de haut (le test `fit` le vérifie) ; si la place manque à 320 px, l'espace entre les cartes se resserre avant de retirer un titre.

## 5. Critères d'acceptation

- [x] **CA1** : dans toutes les cartes d'armes et de pouvoirs, l'icône tient dans la carte et a la même taille (carré `--icon`), à 320, 360 et 412 px de haut en paysage, sur PC et en portrait ; l'icône de chaque arme, amulette et pouvoir est un SVG dessiné (aucun emoji).
- [x] **CA9** : la règle « SVG dessiné plutôt qu'emoji » est dans CLAUDE.md et dans le template des specs, et un test échoue si l'on ajoute un emoji de plus dans le code ou dans la page (la dette existante est listée, elle ne peut que diminuer).
- [x] **CA2** : toucher une arme ou un pouvoir payant ne débite rien, ne change pas le choix, et affiche sa description, son prix et un bouton « Acheter », même avec assez d'or.
- [x] **CA3** : le bouton « Acheter » achète et choisit l'élément (or débité du prix exact) ; grisé sans assez d'or, il ne débite rien.
- [x] **CA4** : toucher une carte déjà possédée la choisit immédiatement et efface l'aperçu ; l'aperçu ne survit ni au lancement d'une partie, ni au retour au menu, ni à un rechargement.
- [x] **CA5** : l'aperçu de la colonne des armes et celui de la colonne des pouvoirs sont indépendants.
- [x] **CA6** : à l'horizontale sur téléphone (320 à 412 px de haut), le menu tient toujours sans défiler avec un aperçu affiché (pire cas : tout débloqué sauf un élément, amulette équipée), le héros reste entier entre les colonnes.
- [x] **CA8** : on ne peut jamais lancer une partie avec une arme ou un pouvoir non acheté : l'aperçu n'est qu'un affichage, le choix enregistré (`save.weapon`, `save.special`) reste toujours un élément possédé, et « Jouer » (y compris « Rejouer ») utilise ce choix, même quand une carte payante est à l'essai.
- [x] **CA7** : les titres « Armes » et « Pouvoirs spéciaux » sont visibles en haut des deux colonnes (paysage) et au-dessus des deux blocs (portrait), sans défilement ni débordement.

## 6. Conception

- **Icônes** (`src/weaponData.ts`) : deux SVG dessinés (`AURA_ICON`, `SPEAR_ICON`) remplacent les emojis de `aura` et `spear`, comme `RIFLE_ICON`, `ORBS_ICON` et `MINES_ICON`. Les cartes les dimensionnent déjà par `--icon` : aucune règle CSS à ajouter. Les icônes sont aussi celles des cartes d'amélioration en partie (même donnée).
- **Aperçu** (`src/ui.ts`) : deux états d'interface, `tryWeapon` et `trySpecial` (identifiant ou `null`), sur le modèle de `tryHero`, jamais sauvegardés. Le clic d'une carte appelle `onSelectWeapon` / `onSelectSpecial` seulement si elle est possédée ; sinon il pose l'aperçu et redessine. Le bouton « Acheter » appelle un gestionnaire d'achat (nouvelle entrée de `UiHandlers`, ou les gestionnaires actuels réservés à ce bouton) ; `chooseWeapon` et `chooseSpecial` (`src/meta.ts`) restent la seule règle d'achat et ne changent pas. Le cadre d'aperçu est une classe `.previewing` sur la carte. `Game` n'a rien à savoir de l'aperçu.
- **Description** : la zone `#weapon-desc` / `#special-desc` affiche l'élément à l'essai quand il y en a un, avec le bouton `#btn-buy-weapon` / `#btn-buy-special`.
- **Étiquettes** (`index.html`, `src/style.css`) : un titre `.loadout-title` dans chaque `.loadout-box`, avant les cartes ; texte « Armes » / « Pouvoirs spéciaux » (identifiants `aria` déjà présents).
- **Tests e2e à adapter** : les parcours qui achètent une arme ou un pouvoir en touchant sa carte (`scenario`, `specialsScenario`) touchent désormais la carte puis le bouton « Acheter » ; la vérification de hauteur `fit` couvre l'aperçu et les titres.
- **Alternatives écartées** :
  - un second toucher sur la carte pour acheter : trop facile à faire sans le vouloir, c'est ce que la demande veut éviter ;
  - une fenêtre de confirmation : un toucher de plus pour chaque achat, alors qu'un aperçu suffit ;
  - redessiner l'Aura et la Lance en SVG : voir Q1.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | rectangle de chaque icône contenu dans sa carte, et de même taille d'une carte à l'autre ; l'icône de chaque arme, amulette et pouvoir commence par `<svg` | `tests/e2e/run.mjs` : `checkWeaponAlignment` ; `tests/icons.test.ts` |
| CA9 | aucun emoji nouveau dans `src/*.ts` et `index.html` (dette plafonnée) | `tests/icons.test.ts` |
| CA2, CA3 | toucher une carte payante : or inchangé, choix inchangé, description et bouton affichés ; bouton : or débité, choix changé, grisé sans or | `specialsScenario` (pouvoirs) et `scenario` (armes) |
| CA4 | toucher une carte possédée choisit et efface l'aperçu ; lancer une partie puis revenir au menu : plus d'aperçu | `specialsScenario` |
| CA5 | un aperçu par colonne, indépendants | `specialsScenario` |
| CA6 | menu avec aperçu, de 320 à 412 px : sans défilement, héros entier | `--only=fit` (étendu) |
| CA8 | une carte payante à l'essai, puis « Jouer » : la partie démarre avec l'arme et le pouvoir possédés choisis (jamais celui à l'essai), or inchangé | `specialsScenario`, `scenario` |
| CA7 | titres visibles, dans la colonne, sans débordement | `--only=fit`, `--only=texts`, `--only=desktop` |

Aucun test unitaire nouveau : l'achat (`chooseWeapon`, `chooseSpecial`) ne change pas et reste couvert par `tests/meta.test.ts`.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [x] Sauvegarde : rien de nouveau (l'aperçu n'est pas enregistré)
- [ ] Aléatoire / performances : sans objet
- [x] Icône : SVG dessiné sur mesure, jamais un emoji (deux nouvelles icônes d'armes ; aucune ressource tierce, donc ni crédit ni fichier Twemoji)
- [ ] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Menu à l'horizontale : la hauteur des colonnes ne grandit pas (budget d'environ 135 px à 320 px) ; CLAUDE.md et README à mettre à jour

## 9. Questions ouvertes

Réponses de l'utilisateur (2026-11-25) : **Q2 : oui** (« on ne peut pas commencer une partie avec une arme/pouvoir spécial non acheté ») ; **Q3 : oui**. **Q1 : A, redessiner en SVG** (l'utilisateur a demandé si les emojis ont le même style sur tous les supports : oui, ce sont des images Twemoji fournies avec le jeu, identiques partout ; leur *style* (aplats sans contour) diffère en revanche des icônes dessinées. Recommandation : SVG).

- **Q1 (résolue : A) — Icônes de l'Aura et de la Lance** : deux options. **(A, recommandée) Redessiner en SVG**, dans le style des autres armes (carabine, Gardiens, Mines) et des pouvoirs (contour sombre arrondi) : rendu homogène, taille réglée comme celle des autres SVG, plus de dépendance au 🔥 partagé avec la difficulté « Difficile » ; coût : deux dessins à valider (je les montre en capture avant de continuer). **(B) Garder les emojis** et les ramener à la taille des autres par une règle CSS : aucun dessin, mais leur style (aplats sans contour) reste différent. Les deux rendent la même chose sur tous les supports (images Twemoji fournies avec le jeu). Quel choix ?
- **Q2 (résolue : oui) — Aperçu** : un bouton « Acheter » dans la zone de description (texte à gauche, bouton à droite à l'horizontale) vous convient-il ? Voulez-vous aussi que le prix reste affiché sur la carte à l'essai (je propose oui) ?
- **Q3 (résolue : oui) — Titres** : « Armes » et « Pouvoirs spéciaux », en texte seul, vous conviennent-ils ? (Je ne mets pas d'icône : à 320 px de haut la place est comptée.)

### Écarts constatés à l'implémentation

- Les scénarios e2e lancés sont ceux écrits ou modifiés (`fit`, `specials`, `desktop`), à la demande de l'utilisateur ; `orientation`, `texts` et `platforms` n'ont pas été relancés (leur code n'a pas changé, mais ils utilisent `checkWeaponAlignment`, étendue ici).
- Test `tests/icons.test.ts` : en plus de plafonner les emojis, il vérifie que chaque arme, amulette et pouvoir est un SVG au cadre commun (viewBox 64, sans width/height).
- Audit : 29 emojis restent (30 avant, moins le 🔱 de la Lance) ; ils feront l'objet d'une spec 003 (à écrire et à valider).

## 10. Livraison

- **Type de commit** : `feat` (avec la fonctionnalité 001, non commitée : un seul commit, une seule version)
- **Version** : 0.9.1 → 0.10.0 (inchangé par rapport à la spec 001, à recalculer au commit)
- **Journal des nouveautés** : rien à ajouter à l'entrée prévue pour la 001, sauf une phrase : « Les armes et les pouvoirs payants se regardent avant de s'acheter. » (sans le niveau 100)
- **Docs à mettre à jour** : README (menu, achat avec aperçu, règle des icônes), CLAUDE.md (« Menu en paysage » : titres, aperçu avant achat, budget de hauteur ; règle « Icônes » réécrite : SVG dessiné) et `specs/_template.md` (liste de points d'attention)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-25
- **Remarques de l'utilisateur** : « A, validé. Peux tu aussi ajouter la règle que pour chaque icône, il faudra faire un svg personnalisé plutôt qu'un emoji. Vérifie que c'est le cas pour tous les icônes. »
