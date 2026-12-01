---
titre: Pouvoirs spéciaux au choix, et menu d'accueil refondu
type: feature
portée: complète
statut: implémentée
date: 2026-11-25
version-cible: 0.10.0 (feature = mineure ; à recalculer au commit, des fonctionnalités non commitées précèdent celle-ci)
---

# Pouvoirs spéciaux au choix, et menu d'accueil refondu

## 1. Demande

> Ajouter un choix de pouvoir spéciaux sur l'écran d'accueil, comme pour les armes. Ces nouveaux pouvoirs spéciaux sont payants et 1 de ces pouvoirs est uniquement dans les coffres avec 1% de chance d'obtention. Propose moi des idées de pouvoirs spéciaux. Fais en sorte que dans l'écran d'accueil, on voit bien le héros, l'arme et le spécial choisi, cela nécessitera certainement une refonte de l'interface.

Décisions prises après la première version de cette spec (2026-11-25) :

> Q1 OK. Q2 On garde Explosion, Foudre en chaîne, Gel, Régénération (soigne uniquement le héros), Ruée (coffres uniquement, 1%), Rayon dévastateur (coffres uniquement, 1%). Q3 OK gratuit / 1 800 / 3 200 / 4 500. Q4 Toujours une visée au point touché sauf pour Régénération. Q5 Oui, afficher le pouvoir et l'arme choisi dans le bilan. Q6 Ruée et Rayon dévastateur sont dans les coffres uniquement avec 1% de chance (0.5 pour Ruée et 0.5 pour Rayon dévastateur). Rareté mythique. Mettre à jour le tableau des probabilités de contenu des coffres et la phrase dans l'onglet coffre pour dire qu'on peut obtenir des pouvoirs spéciaux. Q7 Tout d'un coup.

## 2. Contexte et problème

- **Aujourd'hui il n'existe qu'un seul spécial**, codé en dur : une explosion de zone (`Run.castSpecial`, `src/run.ts` : rayon `SPECIAL_RADIUS` = 5, dégâts `SPECIAL_DAMAGE` = 8 × un tir, jauge `SPECIAL_COST` = 30 points d'XP d'ennemis tués). Le bouton du HUD (`#special`, `index.html`) a l'icône 💥 en dur, et l'effet visuel est dans `Game` (`onSpecial`).
- **Les armes** se choisissent sur l'écran d'accueil : rangée de cartes `#weapons`, achat au premier clic (`chooseWeapon`, `src/meta.ts` : sans assez d'or, refus et son `deny`), une arme exclusive aux coffres (`chest: true`, Mines) invisible tant qu'elle n'est pas trouvée.
- **Les coffres** (`src/chests.ts`) donnent déjà : arme exclusive 1 %, amulette 38 %, apparence 32 %, héros exclusif 5 %, pièces 24 %. Le texte de l'onglet Coffres (`index.html`) dit « Amulettes, apparences, pièces… et peut-être un héros ou une arme secrète ».
- **L'écran d'accueil à l'horizontale sur téléphone est plein** : à 320 px de haut, logo 54 + pastilles 57 + armes 83 + texte 15 + difficultés 35 + boutons 38 + pied 22 = tout l'écran. Le héros (3D, en fond) n'a de place visible que si l'écran est assez haut. Ajouter une rangée de spéciaux sous les armes ne tient pas.
- **Aucun ennemi n'a d'état « gelé »** aujourd'hui, et le héros ne sait pas se déplacer de force (la Ruée en a besoin). `Player.invincible` existe (mode Légende).

## 3. Objectif et hors périmètre

- **Objectif** : le joueur choisit son pouvoir spécial avant la partie, depuis l'écran d'accueil, comme il choisit son arme. L'écran d'accueil montre clairement et en même temps le héros, l'arme et le spécial choisis. Le bilan de fin de partie rappelle l'arme et le pouvoir joués.
- **Hors périmètre** :
  - pouvoirs qui s'améliorent de niveau en niveau, ou plusieurs spéciaux en même temps en partie ;
  - changer la façon de remplir la jauge ou de déclencher le spécial (appui bref, deuxième doigt, barre d'espace) ;
  - nouveaux sons par pouvoir (le son `special` existant est réutilisé) ;
  - choix du héros depuis l'écran d'accueil (il reste dans la Collection) ;
  - Séisme, Pluie de météores, Trou noir, Supernova, Barrière, Pluie d'or : écartés (idées possibles pour plus tard) ;
  - le niveau 100 (mode Légende) : badges et règles inchangés, et jamais cité dans le journal.

## 4. Comportement attendu

### 4.1 Les six pouvoirs

Même déclenchement qu'aujourd'hui : jauge pleine, puis appui bref sur le terrain (ou `Espace`, qui vise l'ennemi le plus proche, ou devant le héros s'il n'y en a pas). **Visée : toujours au point touché**, sauf la Régénération qui n'a pas de visée (n'importe où sur le terrain). Dégâts en multiple des dégâts d'un tir du héros (comme `SPECIAL_DAMAGE`). Les chiffres sont des points de départ à régler en jeu.

| # | Nom | Visée | Effet | Jauge | Prix |
|---|---|---|---|---|---|
| 1 | **Explosion** (existante) | point | zone de rayon 5, 8× dégâts, fort recul | 30 | gratuit, par défaut |
| 2 | **Foudre en chaîne** | point | frappe l'ennemi le plus proche du point, puis saute d'ennemi en ennemi (jusqu'à 10 ; saut de 6 au plus), 7× dégâts chacun, sans toucher deux fois le même | 30 | 1 800 |
| 3 | **Gel** | point | zone de rayon 8 : les ennemis touchés sont gelés 4 s (immobiles et inoffensifs) et prennent 2× dégâts ; les boss sont seulement ralentis de moitié | 40 | 3 200 |
| 4 | **Régénération** | aucune | rend 35 % des PV max au héros (jamais au-delà du maximum) ; ne blesse personne | 40 | 4 500 |
| 5 | **Ruée** | point | le héros fonce en ligne droite vers le point touché (jusqu'à 8 unités, en 0,3 s), invulnérable pendant la ruée, et blesse (5× dégâts, recul) les ennemis qu'il traverse | 30 | coffres uniquement, 0,5 % |
| 6 | **Rayon dévastateur** | point | faisceau depuis le héros vers le point touché : 14 de long, 2 de large, 10× dégâts à tout ce qu'il traverse | 40 | coffres uniquement, 0,5 % |

### 4.2 Choix, achat et coffres

- **Choix et achat** comme pour les armes : une carte par pouvoir sur l'écran d'accueil. Un pouvoir non acheté affiche son prix ; le toucher l'achète (si l'or suffit : or débité, pouvoir débloqué et sélectionné) ; le toucher ensuite le sélectionne. Sans assez d'or : rien n'est débité ni sélectionné, son de refus (`deny`).
- **Explosion** est gratuite, débloquée dès le départ et sélectionnée par défaut : une sauvegarde existante ne change pas de comportement.
- **Ruée et Rayon dévastateur** n'ont pas de prix : ils sont invisibles au menu tant qu'ils ne sont pas trouvés (comme les Mines), et un toucher sur eux ne les achète jamais.
- **Coffres** : chaque coffre donne Ruée avec **0,5 %** de chance et Rayon dévastateur avec **0,5 %**, soit **1 %** de pouvoir spécial au total, pris sur la part des pièces (24 % → 23 %). Un pouvoir déjà obtenu ne ressort jamais : sa tranche de 0,5 % donne alors des pièces (l'autre pouvoir ne voit pas sa chance doubler). Rareté **mythique** (même fête que l'arme exclusive : son, flash, confettis).
- **Écran d'ouverture du coffre** : carte à part (annonce « Nouveau pouvoir spécial ! », sous-titre « Pouvoir exclusif aux coffres », icône du pouvoir).
- **Tableau des probabilités** (onglet Coffres, bouton « i ») : nouvelle ligne « Pouvoir spécial exclusif — 1 % », sans nommer les pouvoirs (comme pour l'arme et le héros) ; la ligne « Pièces » passe de 24 % à 23 % et ses tranches se recalculent. La note sous le tableau cite les pouvoirs : « Un contenu déjà obtenu (arme, héros, apparence, pouvoir) ne ressort jamais… ».
- **Phrase de l'onglet Coffres** : « Amulettes, apparences, pièces… et peut-être un héros, une arme secrète ou un pouvoir spécial ».
- Le pouvoir choisi se mémorise d'une partie à l'autre (sauvegarde).

### 4.3 En partie

- Le bouton `#special` du HUD affiche l'icône du pouvoir choisi (au lieu de 💥) et la couleur de sa jauge ; le coût de la jauge est celui du pouvoir.
- Le texte d'aide « Touchez la zone à frapper » devient « Touchez pour déclencher » pour la Régénération (qui n'a pas de visée), et reste tel quel pour les autres.
- Effets visuels propres à chaque pouvoir, avec les effets existants (onde, anneau, gerbe, fumée) ; un éclair et de la glace demandent peut-être de petites additions dans `src/effects.ts`.
- L'amulette et les autres systèmes (légende, boss, mines) ne sont pas modifiés. La Ruée ne doit pas annuler l'invincibilité du mode Légende en finissant (compteurs distincts).

### 4.4 Bilan de fin de partie

Le bilan ajoute **l'arme** et **le pouvoir spécial** de la partie jouée (retenus au lancement, comme l'amulette : même s'ils changent ensuite au menu), avec leur icône. Ordre : temps, ennemis, niveau, boss, difficulté, arme, pouvoir, amulette (s'il y en a une), puis la récompense. À l'horizontale, les statistiques restent sur deux colonnes et tiennent sans défiler (4 rangées au plus + la récompense).

### 4.5 Écran d'accueil refondu

Principe : **le héros au centre, bien visible, avec son arme à gauche et son pouvoir à droite** ; difficulté et boutons dessous. Les cartes choisies sont mises en valeur (cadre jaune, comme aujourd'hui), et une courte description sous chaque colonne dit ce que font l'arme et le pouvoir choisis.

**À l'horizontale sur téléphone (le plus contraint, moins de 480 px de haut)** : la largeur est abondante, la hauteur rare. Trois colonnes (les armes en colonnes de 2 : la règle « armes sur une seule ligne » est levée à l'horizontale seulement, décision Q1) :

```
 ┌──────────────────────────────────────────────────────────────┐
 │ [logo]                      🪙 1280  🏆 05:10  🎵 🔊 💾 ⛶     │
 │ ┌──────┬──────┐                       ┌──────┬──────┐         │
 │ │ Cara.│Orbes │        (héros 3D,     │Explo.│Foudre│         │
 │ ├──────┼──────┤         grand et      ├──────┼──────┤         │
 │ │ Aura │Lance │         centré)       │ Gel  │Régén.│         │
 │ ├──────┴──────┤                       ├──────┴──────┤         │
 │ │ Mines (secr.)│                      │ Ruée, Rayon  │        │
 │ │ desc. arme   │                      │ desc. pouvoir│        │
 │ └──────────────┘                      └──────────────┘        │
 │    🌱 Facile   ⚔️ Normal   🔥 Difficile   💥 Extrême          │
 │       [ Boutique ]  [  JOUER  ]  [ Collection ]               │
 │               version · crédits · installer                   │
 └──────────────────────────────────────────────────────────────┘
```

(Maquette : le nombre de tuiles et leur taille s'adaptent ; les icônes réelles sont dessinées, sans emoji pour les pouvoirs.)

**En portrait (téléphone vertical, tablette, PC)** : la hauteur est abondante. De haut en bas : logo et pastilles, héros (grand), rangée des armes (une seule ligne, inchangée), grille des pouvoirs (jusqu'à 4 par ligne), difficultés, boutons, pied de menu.

## 5. Critères d'acceptation

- [x] **CA1** : au premier lancement (ou avec une ancienne sauvegarde), le pouvoir choisi est « Explosion » et son comportement est identique à aujourd'hui (mêmes dégâts, rayon, coût de jauge).
- [x] **CA2** : chacun des six pouvoirs a l'effet décrit en 4.1 (dégâts, rayon, durée, états, soin, Ruée invulnérable), vérifié en simulation.
- [x] **CA3** : la Régénération se déclenche partout sur le terrain, ne dépasse jamais les PV max et ne blesse personne ; les autres pouvoirs visent bien le point touché.
- [x] **CA4** : Foudre, Gel et Explosion s'achètent au premier clic si l'or suffit (or débité, pouvoir débloqué et sélectionné) ; sans assez d'or rien n'est débité ni sélectionné. Ruée et Rayon dévastateur ne s'achètent jamais.
- [x] **CA5** : le pouvoir choisi et ceux débloqués survivent au rechargement, à l'export et à l'import de la sauvegarde. Une sauvegarde ancienne, corrompue ou contenant un pouvoir inconnu ou non possédé est nettoyée (`sanitizeSave`) : retour à Explosion.
- [x] **CA6** : Ruée et Rayon dévastateur sont absents du menu tant qu'ils ne sont pas trouvés ; chaque coffre donne chacun avec 0,5 % de chance (1 % au total), rareté mythique ; déjà obtenu, un pouvoir ne ressort pas (la tranche donne des pièces) ; les pièces passent de 24 % à 23 %.
- [x] **CA7** : le tableau des probabilités du coffre contient la ligne « Pouvoir spécial exclusif — 1 % » et ses pourcentages somment à 100 % ; la note et la phrase de l'onglet Coffres parlent des pouvoirs spéciaux.
- [x] **CA8** : en partie, le bouton du spécial montre l'icône du pouvoir choisi ; la jauge se remplit selon le coût du pouvoir.
- [x] **CA9** : le bilan de fin de partie montre l'arme et le pouvoir de la partie jouée (pas ceux choisis ensuite), avec leur icône, et tient sans défiler à l'horizontale.
- [x] **CA10** : à l'horizontale sur téléphone (320 à 412 px de haut), le menu tient sans défiler, le héros est visible en entier (pas caché par les cartes) et le héros, l'arme choisie et le pouvoir choisi sont identifiables d'un coup d'œil.
- [x] **CA11** : en portrait, le héros, les armes (sur une ligne), les pouvoirs, les difficultés et les boutons sont tous visibles et atteignables au doigt ; les textes ne débordent pas de leurs cadres (320 px de large).
- [x] **CA12** : aucun pouvoir ne ralentit le jeu : pas de parcours de toute la liste d'ennemis à chaque image (`Enemies.nearby` pour la chaîne, la zone et le faisceau) ; l'état « gelé » est une simple minuterie.

## 6. Conception

- **Données** : nouveau `src/specialData.ts` (comme `weaponData.ts`) : `SpecialDef { id, icon (SVG dessiné, comme les amulettes), name, desc, cost (prix), chest? + chestChance? (0,005 chacun), charge (coût de jauge), aim: 'point' | 'none', color }` et la liste `SPECIALS`. Les effets sont dans un module de simulation sans affichage (testable sous Node), une fonction par pouvoir.
- **Simulation** (`src/run.ts`, `src/enemies.ts`, `src/player.ts`) : `Run.castSpecial(x, z)` délègue au pouvoir choisi (`setup.special` dans `Run.reset`) ; `SPECIAL_COST` devient le coût du pouvoir. Nouvel état `frozen` (secondes) sur `Enemy`, lu par `Enemies.update` (immobile, sans dégâts de contact ni tir ; les boss : vitesse ×0,5). Ruée : déplacement forcé du héros pendant 0,3 s avec invulnérabilité dans un compteur à part (distinct de `Player.invincible` du mode Légende, ou combiné sans l'écraser). Événement `onSpecial(id, x, z, radius)`.
- **Rendu** (`src/game.ts`, `src/effects.ts`) : effets visuels par pouvoir.
- **Sauvegarde** (`src/meta.ts`) : `specials: string[]` (débloqués, `['blast']` par défaut) et `special: string` (choisi) ; `chooseSpecial` sur le modèle de `chooseWeapon` (refus si `chest` non trouvé ou or insuffisant) ; nettoyage dans `sanitizeSave`.
- **Coffres** (`src/chests.ts`) : `CHEST_ODDS.special = 0.01` (somme des `chestChance`), `missingChestSpecials`, récompense `{ type: 'special', id }` dans `rollChest` (tranches de 0,5 % par pouvoir, déjà possédé → pièces), `applyReward`, `rewardView` (mythique), `chestOddsTable` (une ligne « Pouvoir spécial exclusif »), `CHEST_ODDS_NOTE`. Phrase de l'onglet dans `index.html`. README : tableau des contenus (~ ligne 125) et raretés (~ ligne 135).
- **Interface** (`index.html`, `src/ui.ts`, `src/style.css`) : nouvelle zone d'équipement au menu ; carte de pouvoir sur le modèle de `.weapon-card` ; le bloc « Menu à l'horizontale » de `style.css` est réécrit (grille à trois colonnes, `grid-template-rows` à jour, budget de hauteur) ; `#special` du HUD prend l'icône du pouvoir ; bilan : `GameOverInfo` gagne `weapon` et `special` (retenus au lancement dans `Game`, comme `runAmulet`).
- **Débogage** (`?debug`, `installDebug`) : `unlockAll` débloque aussi les pouvoirs, l'état expose le pouvoir choisi, et un raccourci permet d'en choisir un (utilisé par les tests e2e).
- **Alternatives écartées** :
  - une rangée de pouvoirs sous celle des armes : ne tient pas à l'horizontale (voir 2) ;
  - un choix dans la Collection plutôt que sur l'écran d'accueil : contraire à la demande ;
  - trois pastilles « Héros / Arme / Spécial » qui ouvrent chacune une liste : un toucher de plus pour changer, moins « comme pour les armes » ;
  - un tirage unique parmi les pouvoirs manquants (comme pour l'arme exclusive) : écarté, les 0,5 % par pouvoir sont fixes (décision Q6).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | l'explosion par défaut garde les valeurs actuelles ; une ancienne sauvegarde sans `special` choisit Explosion | `tests/run.test.ts`, `tests/meta.test.ts` |
| CA2, CA3 | un test par pouvoir (dégâts, rayon, chaîne sans doublon, gel et boss ralentis, soin plafonné, Ruée : trajectoire, invulnérabilité, dégâts, faisceau : longueur et largeur), graine fixe | nouveau `tests/specials.test.ts` |
| CA4 | achat, or insuffisant, sélection, refus d'acheter un pouvoir de coffre | `tests/meta.test.ts` |
| CA5 | sauvegarde, export / import, nettoyage des données invalides | `tests/meta.test.ts` |
| CA6 | 0,5 % chacun, rareté mythique, pas de doublon, la tranche d'un pouvoir possédé donne des pièces | `tests/chests.test.ts` |
| CA7 | ligne du tableau, somme à 100 %, note ; phrase de l'onglet (e2e) | `tests/chests.test.ts`, `tests/e2e/run.mjs` |
| CA8 | icône et coût du bouton, remplissage de la jauge | `tests/run.test.ts`, e2e |
| CA9 | bilan : arme et pouvoir de la partie jouée, tient sans défiler | `tests/e2e/run.mjs --only=fit`, `--only=desktop` |
| CA10 | menu sans défilement de 320 à 412 px de haut, héros visible en entier, trois choix identifiables | `--only=fit` (étendu) |
| CA11 | portrait : tout atteignable, textes dans leurs cadres | `--only=orientation`, `--only=texts` |
| CA12 | relecture : pas de parcours complet de la liste d'ennemis par image ; mesure `?debug` `#perf` pendant le Gel | revue de code, e2e |

Les anciens tests e2e du menu (armes sur une ligne, alignement des armes, pastilles, `fit`) sont adaptés à la nouvelle disposition. Avant les e2e : `npx vite build`.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [x] Sauvegarde : `specials` et `special` nettoyés dans `sanitizeSave`
- [x] Aléatoire uniquement via `src/rng.ts` ; rien de coûteux dans la boucle de jeu (`Enemies.nearby`, jamais `for (const e of enemies.list)` par image)
- [x] Emoji ou ressource tierce : les icônes des pouvoirs sont **dessinées en SVG dans le code** (comme les amulettes), donc ni fichier Twemoji ni crédit supplémentaire ; tout emoji ajouté dans un texte aurait son fichier SVG et sa ligne dans `src/emoji.ts`
- [x] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Menu à l'horizontale : toute nouvelle ligne a sa place dans `grid-template-rows` et le budget de hauteur (CLAUDE.md, à mettre à jour avec la nouvelle disposition)
- [x] Règle « les armes sur une seule ligne » : levée à l'horizontale sur téléphone (décision Q1), conservée en portrait ; à reporter dans CLAUDE.md

## 9. Questions ouvertes

Aucune bloquante. Réglages à ajuster en jeu après essai : rayons, dégâts, durée du gel, part de soin de la Régénération, longueur de la Ruée et du faisceau.

### Écarts constatés à l'implémentation (à relire)

- **Trois colonnes sur tous les écrans larges en paysage (560 px de large au moins), pas seulement sur téléphone.** Sur un PC en 1280×720, empiler une rangée de pouvoirs sous les armes ne laissait presque plus de place au héros ; en colonnes il est grand et au centre. En portrait, la disposition empilée prévue est conservée (armes sur une seule ligne, pouvoirs en grille de quatre au plus).
- **Le héros est cadré dans la zone libre du menu** (`Ui.menuStage`, nouveau gestionnaire `onFrameHero`), par le même mécanisme que l'aperçu des héros, sans rotation : c'est ce qui garantit qu'il reste entier entre les deux colonnes.
- **Cartes basses sur téléphone** : la ligne « Choisir » (carte possédée mais non choisie) y est cachée, et le nom du choix n'est pas répété dans la description (il est dans la carte jaune), pour tenir dans les 135 px disponibles à 320 px de haut.
- **Foudre en chaîne sans ennemi à moins de 6 unités du point touché** : le pouvoir est tiré quand même (jauge consommée, éclair sans dégâts), comme l'Explosion sur un terrain vide.
- **Correctif d'un bogue existant** : l'index spatial des ennemis (`SpatialIndex`) bouclait indéfiniment si on l'interrogeait avant son premier rangement avec une liste vide ; la Ruée le déclenchait. Cases initialisées à vide, avec un test.
- **Texte des descriptions raccourci** (« Zone qui blesse et repousse tout »…) pour tenir sur deux lignes.

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.9.1 → 0.10.0 (à recalculer au commit, selon ce qui est commité avant)
- **Journal des nouveautés** : « Nouveau : choisissez votre pouvoir spécial avant la partie (Foudre en chaîne, Gel, Régénération), à acheter comme les armes ; deux pouvoirs secrets se cachent dans les coffres. L'écran d'accueil montre maintenant le héros, son arme et son pouvoir. Le bilan de fin de partie rappelle l'arme et le pouvoir joués. » (sans le niveau 100)
- **Docs à mettre à jour** : README (jeu, coffres, tableau des probabilités, « Ajouter du contenu » : un pouvoir), CLAUDE.md (« Menu à l'horizontale », règle des armes sur une ligne)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-25
- **Remarques de l'utilisateur** : « validé » (sans remarque supplémentaire).
