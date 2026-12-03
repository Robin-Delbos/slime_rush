# Slime Rush

Jeu *survivor-like* en 3D cartoon, jouable dans le navigateur sur PC et sur mobile.
Le héros attaque tout seul : il faut se déplacer, esquiver les ennemis, ramasser les gemmes d'XP et choisir une amélioration à chaque niveau. On choisit son arme de départ et sa difficulté avant la partie ; l'or gagné sert à débloquer de nouvelles armes, à acheter des améliorations permanentes et des apparences.

Technologies : [Three.js](https://threejs.org/), TypeScript, [Vite](https://vite.dev/), [Vitest](https://vitest.dev/).

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus récent (npm est fourni avec)
- Un navigateur récent (Chrome recommandé)

## Installation

À faire une seule fois, à la racine du projet :

```
npm install
```

## Lancer le jeu sur PC

```
npm run dev
```

Ouvrez ensuite l'adresse affichée dans le terminal (par défaut `http://localhost:5173`).
Le jeu se recharge automatiquement à chaque modification du code. `Ctrl+C` arrête le serveur.

## Tester sur téléphone

1. Connectez le téléphone au même réseau Wi-Fi que le PC.
2. Lancez :

   ```
   npm run dev:mobile
   ```

3. Ouvrez sur le téléphone l'adresse `Network` affichée dans le terminal (du type `http://192.168.x.x:5173`).

Si la page ne s'ouvre pas, le pare-feu du PC bloque probablement les connexions entrantes sur ce port.

## Contrôles

| Action | PC | Mobile |
|---|---|---|
| Se déplacer | `ZQSD` ou flèches, ou clic maintenu puis glisser | Poser le doigt n'importe où et glisser (joystick flottant) |
| Attaque spéciale | Clic bref sur la zone à frapper, ou `Espace` (vise l'ennemi le plus proche) | Appui bref sur la zone à frapper, **avec un deuxième doigt** si le premier déplace déjà le héros (jeu à deux mains) |
| Pause | `Échap` ou `P`, ou bouton ⏸ | Bouton ⏸ |

Les armes attaquent toutes seules. Aux montées de niveau, on choisit une carte en cliquant ou en touchant : niveau suivant de votre arme, ou bonus passif. **Rythme des cartes** : une carte à chaque niveau jusqu'au niveau 6, puis **un niveau sur deux** (niveaux pairs). Il y a 27 cartes en tout (22 bonus passifs, 5 niveaux d'arme), épuisées au niveau 50. **Une fois les cartes épuisées, chaque niveau donne +1 % de dégâts de base** (additif, annoncé par un texte flottant « +1 % dégâts ») ; les niveaux sans carte, avant cela, ne donnent que les PV. Chaque passage de niveau rend aussi 10 % des PV max.

**Menu en paysage** : dès qu'un écran est large (téléphone, tablette ou PC en paysage, 560 px de large au moins), le menu est une grille à trois colonnes : le **héros au centre** (la caméra le cadre dans la zone libre, `Ui.menuStage`), **l'arme choisie à gauche** et **le pouvoir spécial choisi à droite**, chacun en cartes sur deux colonnes sous son titre (« Armes », « Pouvoirs spéciaux ») avec la description du choix dessous ; puis les difficultés, les boutons Boutique / Jouer / Collection et le pied de menu (version, crédits, installation). En portrait, tout s'empile (armes sur une seule ligne, pouvoirs en grille de quatre au plus par ligne). **Téléphone à l'horizontale** : la hauteur est rare (320 à 430 px) et la largeur abondante, la mise en page est compacte (CSS en fin de `src/style.css`, pour les écrans de moins de 480 px de haut) : le logo est à gauche des pastilles, les cartes sont basses (20 px d'icône, la ligne « Choisir » est cachée, le nom du choix n'est pas répété dans la description). Le menu fait environ 290 px au lieu de 460 : aucune barre de défilement de 320 à 412 px de haut, même avec tout débloqué (quatre armes, six pouvoirs, amulette équipée), et le héros reste entier entre les deux colonnes. La pause (réglages sur une ligne) et le choix de niveau (trois cartes côte à côte) sont compactés de la même façon. L'onglet **Coffres** de la boutique (le coffre au centre, au-dessus du texte et des deux offres, dans une seule colonne) et l'onglet **Héros** de la collection (titre plus petit, cartes plus basses, jamais plus de trois cartes par rangée) sont compactés de la même façon. Les autres écrans sont compactés par colonnes, avec les mêmes informations : **Améliorations** de la boutique sur deux colonnes (les pièces passent en haut à droite), **Apparences** sur trois colonnes (une par catégorie), **Amulettes** (réserve sur deux colonnes, icône, texte et boutons sur une ligne ; l'amulette équipée est sur la même ligne que son titre, pour qu'équiper ne fasse pas grandir l'écran), **Sauvegarde** avec exporter et importer côte à côte. Ils tiennent sans défiler dès 360 px de haut, amulette équipée ou non, et même sur 320 px sauf les amulettes dans le pire cas (six types en réserve), qui défilent un peu. Les crédits restent une liste qui défile. Une marge apparaît sous le bouton « Retour » (son ombre déborde de sa boîte) : elle grandit avec la hauteur de l'écran, jusqu'à 16 px dès 375 px de haut, et reste minimale en dessous pour ne rien faire déborder. Sur les onglets Coffres et Héros, le titre et les onglets ne bougent jamais d'un onglet à l'autre ; le contenu reste serré juste en dessous (il ne s'étire pas sur la hauteur de l'écran). Le coffre se balance toujours en paysage, et le texte et les cadres de l'onglet Héros commencent après le dégradé qui relie l'aperçu du héros au fond bleu (à 52 % de la largeur), pas dessus.

**Joystick flottant (mobile)** : il ne donne que la **direction** : au-delà d'une petite zone morte (8 px), le héros va toujours à pleine vitesse, sans marche lente au milieu du joystick. Quand le doigt s'éloigne de plus de 50 px, le point de départ du joystick (et son anneau) **suit le doigt** : changer de direction ne demande qu'un petit mouvement, jamais le trajet déjà parcouru.

**Jeu à deux mains (mobile)** : le premier doigt posé est le joystick ; tant qu'il reste posé, tout autre doigt ne déplace rien, mais un appui bref de sa part (moins de 250 ms, presque immobile) déclenche l'attaque spéciale à l'endroit touché. Si le premier doigt se lève, le héros s'arrête et un autre doigt ne reprend pas le joystick : il faut reposer un doigt. Un pouce posé trop longtemps, ou qui glisse, ne frappe pas. Le suivi est dans `src/input.ts` (`Input`).

**Attaque spéciale** : la jauge en bas à droite (à l'icône et à la couleur du pouvoir choisi) se remplit en tuant des ennemis (de 40 à 100 slimes selon le pouvoir ; moins avec de gros ennemis). Quand elle brille, un appui bref sur le terrain déclenche le pouvoir **à l'endroit touché** (la Régénération n'a pas de visée : elle part de n'importe où). Les ennemis tués par un pouvoir ne rechargent pas la jauge.

**Pouvoirs spéciaux** : on choisit son pouvoir sur l'écran d'accueil, comme son arme (carte de gauche à droite). **Toucher une arme ou un pouvoir payant ne l'achète pas** : il se met à l'essai (cadre blanc, description et prix), et seul le bouton « Acheter » dans la zone de description l'achète (grisé sans assez d'or). Le choix reste un élément possédé : on ne peut pas lancer une partie avec un élément non acheté. L'aperçu n'est pas sauvegardé. **L'arme et les pouvoirs des coffres** sont montrés eux aussi dès le départ, comme les héros des coffres (« Coffres ») : on les touche pour lire leur description (« à trouver dans les coffres »), sans bouton « Acheter » (`src/loadout.ts`). Les dégâts sont des multiples d'un tir du héros.

| Pouvoir | Prix | Jauge | Effet |
|---|---|---|---|
| Explosion | gratuit, choisi au départ | 70 | Zone de rayon 5, 8× dégâts, fort recul. |
| Foudre en chaîne | 1 800 | 60 | Frappe l'ennemi le plus proche du point (6 au plus), puis saute d'ennemi en ennemi (30 au plus, sauts de 6), 8× dégâts chacun, jamais deux fois le même. |
| Gel | 3 200 | 100 | Zone de rayon 6 : les ennemis sont gelés 4 s (immobiles et inoffensifs, d’un bleu glace uni avec un disque de givre au sol) et prennent 2× dégâts ; un boss n'est que ralenti de moitié. |
| Régénération | 4 500 | 60 | Rend 35 % des PV max au héros, sans visée. Ne blesse personne. |
| Ruée | coffres | 40 | Le héros fonce vers le point touché (3 à 12 unités en 0,3 s, couloir de 2 de large), **invulnérable** pendant la ruée (et 0,15 s après), et blesse (5× dégâts) ce qu'il traverse. |
| Rayon dévastateur | coffres | 50 | Faisceau de 14 de long et 2 de large vers le point touché, 40× dégâts (le tueur de boss). |

Les valeurs sont dans `src/specials.ts` (effets), `src/specialData.ts` (prix, jauge, couleur) et le bilan de fin de partie rappelle l'arme et le pouvoir joués. L'écran de fin affiche aussi la version du jeu, en petit tout en bas (dans le coin à droite sur un écran bas).

**Ambiance** : la même lumière claire (« Matin clair » : ciel bleu, lumière blanche) dans toutes les difficultés (`src/atmosphere.ts`).

**Pause** : le menu de pause permet de reprendre ou de quitter la partie (bouton rouge, avec **confirmation** « Continuer » / « Quitter » ; Échap, P ou « Continuer » reviennent à la pause), et de couper la **musique** seule ou **tout le son** (réglages conservés). Quand tout le son est coupé, le bouton de la musique est grisé (comme au menu) : on ne peut la remettre qu'avec le son. L'écran de pause floute aussi le niveau et les PV. Quitter affiche le bilan et verse l'or gagné. La partie se met aussi en pause toute seule quand on change d'onglet ou qu'on verrouille le téléphone.

**Plein écran et horizontal (mobile)** : sur téléphone et tablette, un bouton (quatre coins, à côté du son au menu, et « Plein écran » dans le menu pause) masque les barres du navigateur, à la verticale comme à l'horizontale. Sur **Android**, il verrouille aussi l'écran à l'horizontal tant que le plein écran dure (le navigateur n'accepte le verrouillage que dans ce cas) ; sans plein écran, le jeu reste jouable dans les deux sens. Sur **iPhone**, Apple interdit le plein écran et le verrouillage : le bouton explique d'ajouter le jeu à l'écran d'accueil (le manifeste `public/manifest.webmanifest` le lance alors en plein écran, sans barre), et un écran « Tournez votre téléphone » s'affiche à la verticale et met la partie en pause (« Jouer quand même à la verticale » le ferme, pour qui a verrouillé la rotation dans iOS). Un PC n'a pas de bouton (`F11` suffit).

**Installer le jeu comme une application** (mobile) : le lien « Installer l'application » du menu (sous les boutons, à côté des crédits) n'apparaît que sur téléphone et tablette, tant que le jeu n'est pas installé. Sur **Android** (Chrome), il ouvre la fenêtre d'installation du navigateur : c'est une vraie application (WebAPK, icône dédiée, sans barre), pas un simple raccourci. Chrome ne la propose que si le jeu a un manifeste, des icônes PNG 192 et 512 px et un service worker (`public/sw.js`) ; le lien n'apparaît donc qu'une fois que Chrome a jugé le jeu installable. Sur **iPhone et iPad**, Apple ne permet aucune installation par code : le lien explique « Partager → Sur l'écran d'accueil ». Le service worker garde une copie des fichiers du jeu pour jouer hors connexion, en « réseau d'abord » : en ligne on reçoit toujours la dernière version, la copie ne sert qu'hors connexion. Il n'est enregistré que dans la version publiée (pas sous `npm run dev`).

**Économie d'énergie (automatique, sans réglage)** : le jeu ne dessine pas le plus possible, pour que le téléphone ou le PC ne chauffe pas et que la batterie dure. Les choix sont dans `src/quality.ts` : **30 images/s sur mobile, 60 sur PC** (même sur un écran à 90, 120 ou 144 Hz) ; **résolution ajustée automatiquement** selon le temps réellement écoulé entre deux images (trop lent → la résolution baisse par paliers jusqu'à 0,75 ; cadence tenue longtemps → elle remonte prudemment, et si une remontée fait rechuter la patience double, pour ne pas osciller) ; résolution maximale de 1,5 sur mobile et de 2 sur PC ; **ombres allégées** (seul le héros projette une ombre portée, les ennemis gardent leur disque d'ombre au sol ; carte d'ombres de 1024 px sur mobile) ; anticrénelage seulement sur les écrans de densité inférieure à 1,5 ; la puce graphique est choisie par le navigateur (plus de « high-performance », qui forçait la plus gourmande des portables) ; **scène figée** (pause, choix de niveau, et au menu les écrans qui cachent la 3D : boutique, sauvegarde, crédits, ouverture des coffres ; pas la collection, qui montre le héros en 3D) redessinée à 10 images/s ; **menu principal à 30 images/s sur PC et 20 sur mobile** (le héros ne fait que respirer ; la cadence de jeu revient pendant l'aperçu d'un héros dans la collection, et la mesure de la résolution automatique ne se fait qu'à la cadence de jeu) ; **musique qui ne se synthétise plus du tout quand le son ou la musique est coupé** (plus de notes fabriquées pour rien, plus de minuteur toutes les 50 ms ; elle repart du début de la piste au retour du son) ; **HUD qui n'écrit dans le DOM que quand une valeur change** (barres de vie et d'XP, jauge spéciale : une écriture de style peut forcer un nouveau calcul de mise en page) ; **filtrage anisotrope du sol** à 2 sur mobile et 4 sur PC ; sur mobile, plus de flou (`backdrop-filter`) derrière les écrans. La simulation suit le temps réel : à 30 images/s le jeu va à la même vitesse, avec des pas de temps plus grands. **Séparation des ennemis par grille** (`src/grid.ts`) : pour ne pas se superposer, les ennemis se repoussent. Comparer chaque paire coûtait environ 45 000 tests par image à 300 ennemis ; une grille de cases (taille : deux fois le plus grand rayon, plus une marge) limite maintenant les tests aux ennemis des cases voisines, soit moins de 5 % des paires pour une foule répartie dans l'arène. Les paires sont traitées dans le même ordre que l'ancienne méthode (`separateBruteForce`, gardée comme référence de test et comme secours si un rayon dépasse la taille des cases) : les positions sont identiques tant qu'aucun ennemi ne se déplace de plus de ~3,8 unités pendant un passage, ce qui n'arrive pas en jeu puisque la foule est séparée à chaque image. **Recherches des armes par index spatial** (`SpatialIndex`, `src/grid.ts`) : tirs, aura et mines parcouraient les 300 ennemis (un tir le faisait chacun pour soi, à chaque image). Les ennemis sont rangés dans des cases une fois par image (`Enemies.reindex`), puis `Enemies.nearby` ne renvoie que ceux des cases voisines, **dans l'ordre de la liste** : le résultat est exactement celui du parcours complet (un test joue la même partie des deux façons et compare tout). Les reculs infligés pendant l'image déplacent les ennemis après leur rangement : leur somme est suivie, et élargit la recherche, au besoin jusqu'à tous les ennemis. Le compteur du mode `?debug` (voir « Mode debug ») permet de mesurer tout cela.

**Nouvelle version disponible** : une page ou une application laissée ouverte garde l'ancien code jusqu'à son rechargement. Le build écrit donc `version.json` (la version de `package.json`) ; le jeu le lit sans cache au démarrage, au retour au premier plan et toutes les 10 minutes. Si la version du serveur diffère de la sienne, un bandeau « Nouvelle version disponible » avec un bouton **Actualiser** (rechargement de la page) apparaît, **au menu et en fin de partie seulement** : jamais en jeu ni en pause, car recharger ferait perdre la partie en cours. Hors connexion, rien ne s'affiche. Le message dépend du numéro de version : tout changement du jeu doit donc l'augmenter (c'est déjà la règle pour `feat` et `fix`).

## Apparition des ennemis

Les ennemis, boss compris, **apparaissent toujours à l'extérieur de la clôture**, corps entier dehors, puis marchent vers le héros (la clôture est un décor : ils la traversent). Une direction est tirée autour du héros et on suit ce rayon jusqu'à sortir du carré de la clôture (`src/spawn.ts`) : ils arrivent de tous côtés, et plus souvent du côté proche quand le héros longe un bord. Ils n'apparaissent **jamais à moins de 3 unités du héros** (**26 pour les boss**, dont les attaques annoncées demandent le temps de réagir) : collé à un bord, les directions trop proches sont écartées, et si aucune ne convient une direction vers le centre de l'arène prend le relais. Cette distance courte est voulue : un héros qui campe dans un coin voit des ennemis surgir juste derrière la clôture, de côtés variés, au lieu d'attendre une file venue de l'autre bout de l'arène (au centre, la clôture est à plus de 40 unités : rien ne change). Un boss apparu dehors n'est pas ramené d'un coup dans l'arène : sa limite de déplacement (arène + 2) ne l'empêche que de s'éloigner davantage. Conséquence sur le rythme : un ennemi met plus de temps à arriver (environ 20 s pour un slime, 10 s pour une chauve-souris, depuis le centre).

## Ce qu'on ramasse

| Objet | Apparence | Effet |
|---|---|---|
| Gemme d'XP | Losange bleu (rose pour les grosses) avec un halo au sol | Fait monter de niveau pendant la partie |
| Pièce | Disque doré avec un halo au sol | Or conservé après la partie, à dépenser dans le menu |

**Décor du sol** (`src/decor.ts` pour la disposition, `src/decorgeo.ts` pour les formes, `src/decorscene.ts` pour l'assemblage et la libération, `World.newMap`) : quatre formes de rochers (rond, moussu, anguleux, plat, déformés par un bruit fixe, une couleur par rocher), piles de pierres plates, souches à racines (pas de buissons ni de bois couché : trop hauts et confondus avec des rochers verts, ou trop fins pour se lire) ; herbe en bouquets, fougères, herbe haute, fleurs crème, champignons, cailloux, branches ; trois silhouettes d'arbres en forêt autour de l'arène (sapin à deux étages, sapin simple, arbre rond). Le décor reste dans les **verts, gris et bruns** (crème pour fleurs et champignons) : tout ce qui est coloré et lumineux au sol se ramasse. **La carte change à chaque partie** : au lancement de chaque partie (« Jouer » comme « Rejouer », `Game.startRun`), une graine neuve (`freshSeed`, `src/rng.ts`, indépendante de l'aléatoire de la simulation) remplace tout le décor (rochers, souches, plantes, forêt, ombres de contact) et déplace les zones claires, sombres et les plaques de terre du sol ; l'ancienne carte est libérée (`dispose`), rien ne s'accumule. Au menu, la carte est celle de la partie précédente ; en pause et à la fin de partie, elle ne change pas. Remplacer la carte coûte environ 25 ms sur PC et au plus 160 ms sur téléphone émulé (processeur ralenti ×4, plafond de 400 ms vérifié par `npm run test:e2e:decor`). Avec `?debug`, `?seed=NNN` impose la graine (tests et captures reproductibles) ; `__game.setMapSeed(n)`, `__game.newMap([n])` (renvoie la durée en ms) et `__game.state().mapSeed` / `.gpu` aident les tests. Pour une graine donnée, la disposition est **reproductible** (générateur à graine `makeRng`, jamais l'aléatoire de la simulation) et **sans superposition** (vérifié sur 200 graines) : deux gros éléments (rochers, piles de pierres, souches ; environ 146 à pleine densité) gardent 0,3 unité entre eux ; un élément sans place est omis ; les petits éléments ne sont jamais dans l'encombrement d'un gros ; la zone de départ est dégagée. **Le décor est purement décoratif** : rien ne bloque ni ne ralentit le héros ni les ennemis (décision du propriétaire : le héros se retrouvait bloqué sans voir l'obstacle, caché par la horde, ce qui n'était pas amusant ; les tirs, pouvoirs et gemmes ignoraient déjà le décor, donc les obstacles ne servaient pas d'abri). Pour qu'on comprenne qu'on peut passer à travers, les gros éléments sont **bas** (à hauteur de genou du héros au plus) mais **assez larges pour se lire comme des rochers** (plafonds `BIG_LIMITS` dans `src/decor.ts` : rochers 0,5 de haut sur 1,2 à 1,6 de large, pile de pierres 0,5 × 1,1, souche 0,6 × 1,3 ; le héros fait 1,9 × 0,9). Trop petits (spec 011 : rochers 0,4 × 0,9), ils faisaient l'effet de cailloux plus petits qu'une touffe d'herbe. Un test mesure les formes réelles sur 200 graines. **Sol sans répétition ni quadrillage** : la texture de base n'a qu'un seul vert (plus de damier) avec des plaques d'herbe et de terre ; le sol est subdivisé et chaque sommet porte une variation de couleur (zones claires et sombres, clairières, plaques de terre, `groundTint`) qui efface le motif de la texture (24 unités). Il se prolonge au-delà de la clôture, identique mais assombri de 12 % progressivement (`outsideShade`), sans rochers ni plantes. **Seuls le héros et la clôture projettent une ombre réelle** (celle de la clôture ne se voit que près du héros ; rochers, plantes, bois et arbres n'en ont pas) : un disque sombre sous chaque gros élément et chaque arbre, dessiné en un seul appel, les pose au sol. Performances : le décor est assemblé en morceaux statiques de 20 unités (un maillage par morceau, un seul matériau, couleurs par sommet) que le moteur ne dessine que s'ils sont à l'écran ; `Quality.decorDensity` garde 60 % du décor sur mobile (tous les types restent). Mesure (`npm run test:e2e:decor`, compteur `?debug`) : avant 59 appels et 68 000 triangles sur PC, après 54 appels et 68 000 (le sol subdivisé coûte des triangles) ; sur mobile 60 appels et 68 000 avant, 55 appels et 52 000 après.

## Armes

On choisit **une** arme au menu et on la garde pendant toute la partie. Chaque arme a 6 niveaux, avec ses propres améliorations : à chaque montée de niveau, les cartes proposées sont les niveaux suivants de cette arme et des bonus passifs.

| Arme | Style | Prix de déblocage |
|---|---|---|
| Carabine | Tire sur l'ennemi le plus proche (portée 12) : de 1 à 3 balles en éventail qui traversent de 2 à 4 ennemis | gratuite |
| 🔥 Aura ardente | Pulsations de dégâts autour de vous, sans recul : nettoyage de zone, faible contre les boss | 1 200 🪙 |
| 🔱 Trident | De 1 à 3 tridents larges en éventail (portée 10) : balaie les paquets proches, chacun traverse 1 puis 2 ennemis ; recharge lente | 3 000 🪙 |

Les bonus passifs, communs à toutes les armes, sont : Puissance, Agilité, Vitalité, Régénération, Magnétisme (les mêmes noms que les améliorations permanentes de la boutique : Vitalité, Puissance, Agilité, Magnétisme ; Célérité, Avidité et Sagesse n'existent qu'en boutique).

## Difficulté

Quatre niveaux au choix au menu. Plus c'est difficile, plus il y a d'ennemis, résistants et dangereux, et plus l'or rapporté en fin de partie est multiplié.

| Difficulté | Ennemis (nombre / PV / dégâts) | Or |
|---|---|---|
| 🌱 Facile | ×0,8 / ×0,8 / ×0,7 | ×0,6 |
| ⚔️ Normal | ×1 / ×1 / ×1 | ×1 |
| 🔥 Difficile | ×1,25 / ×1,3 / ×1,4 | ×1,5 |
| 💀 Extrême | ×1,5 / ×1,7 / ×1,8 | ×2,2 |

Dans tous les cas, la force des ennemis augmente avec le temps de partie, et plus vite passé 3 minutes.

## Boss

Un boss arrive toutes les **2 minutes**, avec **un boss de plus à chaque vague** (jusqu'à 4 en même temps, apparition espacée de quelques secondes). Un message et un cor d'alarme l'annoncent (à l'horizontale sur téléphone, le message est réduit à un bandeau de 20 px pour ne pas cacher l'arène).

- Il est lent et très résistant, et sa force suit le temps de partie comme celle des autres ennemis (et la difficulté choisie).
- Il s'arrête pour viser : une bande rouge au sol montre la direction de sa charge, qu'il faut esquiver en se décalant.
- Chaque boss a sa barre de vie au-dessus de lui ; hors de l'écran, elle est ramenée au bord pour montrer d'où il vient.
- À sa mort, il lâche une grosse gerbe : 33 gemmes d'XP de 3 (99 XP) et 33 pièces de 3 (99 pièces), quel que soit le moment de la partie.

## Coffres et collection

Dans la **🎁 Boutique** (onglet *Coffres*), on peut ouvrir un coffre pour **1000 pièces**, ou **trois coffres pour 2500 pièces**. L'ouverture se fait en **plein écran** : le coffre tombe et tremble (un toucher l'ouvre tout de suite), éclate dans la lumière, puis révèle une grande carte annoncée selon sa rareté, avec confettis et sons (le téléphone ne vibre pas). Plusieurs coffres s'enchaînent d'un toucher jusqu'à un récapitulatif (au-delà de trois coffres, les pièces y sont totalisées et les amulettes identiques regroupées « ×N », les plus rares en premier : même cent coffres tiennent sur un téléphone à l'horizontale), et le bouton « Encore » permet d'en ouvrir d'autres sans quitter l'écran. Chaque coffre contient, au hasard :

| Contenu | Chance | Détail |
|---|---|---|
| Arme exclusive aux coffres | ~1 % | Introuvable en boutique ; elle est un peu plus forte que les autres armes. Elle sème des mines **en marchant** (rester sur place n'en pose pas). Montrée au menu dès le départ (« Coffres »), choisissable une fois trouvée. |
| Pouvoir spécial exclusif aux coffres | ~1 % | **Ruée** ou **Rayon dévastateur**, tirés au hasard parmi ceux qu'on n'a pas encore (jamais deux fois le même) : le dernier manquant a donc 1 % à lui seul. Une fois les deux trouvés, ce tirage donne des pièces. Ils ne s'achètent pas ; montrés au menu dès le départ (« Coffres »), choisissables une fois trouvés. |
| Amulette | ~38 % | Effet pour **une seule partie** : elle est consommée au lancement, puis **déséquipée** même s'il en reste (il faut la rééquiper pour la partie suivante). Chaque exemplaire en plus la renforce (jusqu'à 3 utilisés d'un coup). |
| Apparence | ~32 % | Couleur des projectiles, traînée derrière eux, poussière sous les pas. Jamais deux fois la même. |
| Héros exclusif aux coffres | 5 % | **Pirate** ou **Lis**, tirés au hasard parmi ceux qu'on n'a pas encore (jamais deux fois le même) ; ils ne s'achètent pas. Une fois les deux trouvés, ce tirage donne des pièces. |
| Pièces | ~23 % | De 200 à 10 000 pièces, les petits montants étant les plus fréquents. |

Pendant l'ouverture en plein écran, la **musique des coffres** (Sol majeur, entraînante : basse « oom-pah », accords à contretemps, charleston) remplace celle du menu, puis le menu la retrouve à la fermeture.

**Probabilités** : dans l'onglet *Coffres* de la boutique, une petite icône « i » (à côté du texte d'accroche) affiche le tableau « Probabilités du contenu » (les stores l'exigent pour un contenu aléatoire). Le tableau donne des chances par type, sans nom : les objets exclusifs se voient au menu (armes, pouvoirs) et dans la collection (héros). Le tableau est calculé à partir des mêmes constantes que le tirage (`CHEST_ODDS`, `COIN_TIERS`) : ce qui est annoncé est toujours ce qui se passe, et un test le vérifie sur des dizaines de milliers de tirages.

**Raretés** : la rareté de la carte décide seule du son, du flash et des confettis (deux contenus de même rareté ont les mêmes). *Commune* : pièces de moins de 1 000. *Rare* : amulettes, apparences, pièces de 1 000 à moins de 3 000. *Légendaire* : héros exclusifs, pièces de 3 000 et plus (jackpot). *Mythique* : l'arme exclusive et les pouvoirs spéciaux exclusifs, les plus rares (~1 % chacun), avec sa fanfare, ses couleurs irisées et le plus de confettis.

**🎒 Collection** (au menu) : trois onglets. *Héros* : on choisit (ou on achète) son personnage. *Apparences* : couleurs des projectiles, traînées et poussière trouvées dans les coffres. *Amulettes* : on équipe l'amulette de la prochaine partie (et son niveau, selon le nombre d'exemplaires). Amulettes : Œil de sage (XP), Cœur de pierre (PV), Bourse sans fond (pièces), Plume de vent (vitesse), Croc de loup (dégâts), Pierre tourbillon (portée de ramassage).

## Défis

Le bouton **Défis** du menu ouvre l'écran des défis, qui poussent à essayer toutes les armes et tous les pouvoirs. Chaque défi a un titre, une consigne, une **barre de progression** et une récompense (pièces, coffres, ou les deux). Quatre familles, dans trois onglets :

| Famille | Combien | Renouvellement | Récompense |
|---|---|---|---|
| **Quotidiens** | 3 : une arme, un pouvoir, un défi « ouvert » | chaque jour à **minuit, heure de Paris** | 200 à 400 pièces |
| **Hebdomadaires** | 3 : une arme, un boss, un cumul | chaque **lundi à minuit, heure de Paris** | 1 000 à 1 500 pièces, ou un coffre (jusqu'à un coffre et 1 000 pièces) |
| **Permanents** | 25 séries de 3 paliers (le suivant apparaît quand le précédent est récupéré) | jamais | pièces, coffres, ou les deux selon la série (profils P, M, C : voir `specs/030-feat-defis.md`, annexe 12) |
| **Secrets** | 3 : tant qu'ils ne sont pas accomplis, chacun n'est qu'une tuile « Défi secret » sans détail dans les permanents (après les défis en cours, avant les terminés ; récupérés, ils passent à la toute fin) ; accomplis (d'après les badges du niveau 100), ils montrent leur carte avec la mention « Secret » | jamais | 3, 8 et 20 coffres |

- **Chronomètre** : à côté des quotidiens et des hebdomadaires, un compte à rebours (« Nouveaux défis dans 5 h 12 min », « 4 j 10 h ») jusqu'au prochain minuit français ; il avance en direct et la liste se renouvelle d'elle-même. Le jour et la semaine se calculent à l'heure de Paris (`Intl`, heures d'été et d'hiver comprises), quel que soit le fuseau de l'appareil, d'après l'horloge de l'appareil (sans serveur on ne peut pas empêcher de la changer ; seule la date qui recule est ignorée).
- **Tirage** : les défis du jour et de la semaine sont tirés d'après la date (même jour, mêmes défis), **mémorisés** dans la sauvegarde (acheter une arme en cours de journée ne les change pas), et ne visent **jamais** une arme ou un pouvoir non possédé. Les permanents peuvent en viser un (cadenas : « À gagner dans les coffres »).
- **Grand souffle** : « Tuez 50 ennemis d'une seule Explosion », une fois dans les quotidiens (400 pièces), 5 fois dans les hebdomadaires (un coffre), 1, 5 et 25 fois dans les permanents.
- **Défis « ouverts »** : sans arme ni pouvoir imposé, mais bien plus faciles avec le bon équipement (par exemple « Tuez 2 boss en moins de 30 s » avec le Rayon dévastateur). Aucun conseil n'est écrit dans la consigne.
- **Comptage** : une partie compte quand elle se termine ou qu'on la quitte ; une partie du mode dev ne compte pas. **Exception** : les défis « jouer N parties jusqu'à la défaite » (hebdomadaire et série « Habitué ») n'avancent qu'à la mort du héros, ni à l'abandon depuis la pause, ni d'avance pendant la partie. Un ennemi est attribué à la dernière arme ou au dernier pouvoir qui l'a touché. « Tuez N ennemis avec… », « Tenez N minutes au total avec… » : cumulé sur la période ; « en une partie », « Atteignez le niveau N » : le meilleur d'une partie.
- **Récupérer** : à la main, dans l'écran. Le bouton Défis et chaque onglet portent le **nombre** de récompenses qui attendent (« 99+ » au-delà). L'or du joueur est en haut à droite (il monte après une récupération) ; sous les onglets, « **Tout récupérer** » ne prend que **l'onglet affiché** (à partir de deux récompenses). Chaque permanent porte son palier dans son titre (**I**, **II**, **III**). **Récupérer ouvre directement le ou les coffres** (même plein écran que la boutique, mais gratuit, et sans « Encore » ni moyen de passer l'ouverture). Une récompense du jour ou de la semaine **non récupérée avant le renouvellement est perdue** ; les permanents et les défis cachés n'expirent pas.
- **Notification** : une petite pastille en haut de l'écran annonce un défi réussi en partie (sans bloquer le jeu ; elle s'efface le temps d'une annonce de boss) ; le bilan de fin de partie dit combien de défis ont été réussis. Depuis la pause, le bouton **Défis** montre les quotidiens et les hebdomadaires en lecture seule, avec la progression de la partie en cours.

## Progression entre les parties

- **Or** : pièces ramassées + 1 pièce par tranche de 10 secondes de survie, multipliées selon la difficulté, versées à la fin de la partie.
- **Armes** : à débloquer avec de l'or (voir ci-dessus).
- **Boutique** (menu principal, onglet *Améliorations* ; l'onglet *Coffres* ouvre les coffres) : sept améliorations permanentes à plusieurs niveaux. Le prix d'un niveau monte de 60 % à chaque niveau (80 % pour Vitalité et Puissance, qui coûtent près de 4 000 à 5 000 pièces au dernier niveau) : environ 24 000 pièces pour tout acheter.
- **Repères d'économie** : un débutant gagne environ 1 000 pièces par partie, un bon joueur environ 10 000. Les prix sont réglés pour que la boutique prenne une vingtaine de parties à un débutant et deux ou trois à un bon joueur, et que les coffres (1 000 pièces) soient le grand puits à pièces de la fin de jeu.
- **Héros** (collection, onglet *Héros*) : Ombre (gratuit, le héros d'origine), Anne (1 000 pièces), Sam (2 500), Bolt (3 000), Matt (3 500) et Pip (4 000), plus Pirate et Lis qu'on ne trouve que dans les coffres (5 % de chances par coffre). Ils changent l'aspect du héros, sans effet sur le jeu.

La sauvegarde est stockée dans le navigateur (`localStorage`). Elle est donc propre à chaque navigateur et à chaque appareil, et disparaît si les données du site sont effacées.

Pour la transporter ailleurs, le bouton 💾 du menu ouvre l'écran **Sauvegarde** : *Exporter* donne un code à copier ou un fichier à télécharger, *Importer* le relit (collé ou choisi comme fichier) et remplace la progression après confirmation. Le réglage du son reste celui de l'appareil.

## Version

La version du jeu (`0.x.y`) est écrite à un seul endroit, le champ `version` de `package.json`, et s'affiche en petit sous les boutons du menu (« v0.2.0 », avec « (dev) » en plus sous `npm run dev`). Toucher ce numéro ouvre le **journal des nouveautés** : un menu déroulant par version (la plus récente ouverte) avec ce qui est nouveau, changé ou corrigé, écrit pour le joueur. Il vit dans `src/changelog.ts` : **chaque nouvelle version y ajoute son entrée en premier** (un test le vérifie). Elle est augmentée à chaque commit qui change le jeu : `feat` → version mineure (0.2.0 → 0.3.0), `fix` → correctif (0.2.0 → 0.2.1), rien pour la documentation, les tests ou la CI. Commande : `npm version minor --no-git-tag-version` (ou `patch`).

Chaque nouvelle version reçoit aussi un tag `vX.Y.Z` et une release GitHub (notes = message du commit), créés automatiquement par `.github/workflows/release.yml` au push sur `main`.

## Mode dev

Avec `npm run dev` uniquement (il n'existe pas dans la version publiée), un bouton **Dev** apparaît en haut à gauche du menu pour gagner du temps pendant les tests :

- **Niveau et temps de départ** : choisir le niveau (1 à 150) et le temps de survie (0 à 60 min) avant de lancer la partie, avec ou sans les améliorations d'un joueur de ce niveau, et trois préréglages (niveau 25, boss ×4, niveau 99). Les records de temps ne sont pas modifiés et l'or de fin de partie ne compte que le temps réellement joué.
- **Coffres à 1 pièce** : un coffre pour 1 pièce, trois pour 2 pièces. Cette option est indépendante de la précédente.
- **Raretés d'abord** : chaque coffre (seul ou dans un lot de trois) donne le **premier objet rare qu'on n'a pas encore**, dans l'ordre : l'arme exclusive (Mines), les pouvoirs exclusifs (Ruée, Rayon dévastateur), puis les héros exclusifs (Pirate, Lis). Une fois les cinq trouvés, les coffres redeviennent aléatoires. Les amulettes, apparences et pièces ne sont pas concernées. Cochée ou non, cette option est indépendante des autres (le prix reste celui choisi) ; décochée, le tirage est exactement le tirage normal.

Les réglages sont conservés d'une session à l'autre, séparément de la sauvegarde du jeu.

## Mode debug (`?debug`)

Ajouter `?debug` à l'adresse du jeu l'active, dans la version publiée comme sous `npm run dev` : `http://localhost:5173/?debug`, ou `https://robin-delbos.github.io/slime_rush/?debug`. Sans ce paramètre, rien de tout cela n'existe. Sur téléphone : lancer `npm run dev:mobile` (voir « Tester sur téléphone ») puis ouvrir l'adresse `Network` suivie de `/?debug`. Une application installée sur l'écran d'accueil s'ouvre sans barre d'adresse : pour le mode debug, ouvrir le jeu dans le navigateur.

**Compteur de performances** : une petite ligne verte en bas à gauche, mise à jour chaque seconde, par exemple `30 i/s · résolution ×1.25 · 42 appels · 18 k triangles` :

| Valeur | Sens | Comment la lire |
|---|---|---|
| `i/s` | Images dessinées par seconde | La cadence plafonnée est de 30 sur mobile et de 60 sur PC en partie ; au menu principal 20 sur mobile et 30 sur PC ; 10 pendant la pause, le choix de niveau et les écrans qui cachent la 3D. Plus bas en pleine partie : l'appareil n'arrive pas à suivre. |
| `résolution ×` | Pixels dessinés par pixel de l'écran | Au maximum 1,5 sur mobile et 2 sur PC. Si elle baisse en jeu, l'ajustement automatique compense un appareil trop lent ; si elle reste au maximum avec la cadence plafonnée, l'appareil est à l'aise. |
| `appels` | Appels de dessin par image | Plus c'est bas, moins le processeur et le GPU travaillent. |
| `k triangles` | Milliers de triangles dessinés par image | Charge géométrique de la scène. |

Pour mesurer avant et après une modification : jouer une partie avancée (beaucoup d'ennemis) et noter ces valeurs. Les raccourcis ci-dessous aident à y arriver vite.

**Raccourcis dans la console** (`F12` sur PC) via `window.__game` : `state()` (état complet de la partie, dont `quality` : cadence, résolution, profil mobile ou PC), `setTime(secondes)` (avancer le temps de survie), `spawn(nombre, distance)` (faire apparaître des ennemis), `bringBosses(distance)` et `killBosses()`, `levelUp()` et `maxUpgrades()`, `fillSpecial()`, `legend()`, `kill()` (tuer le héros), `addGold(montant)` et `chestRandom([tirages])` (truquer le hasard des coffres). Défis : `setNow(ms)` (impose l'heure, qui avance ensuite en temps réel), `challenges()` (les défis affichés), `liveBoost({...})` (ajoute des mesures à la partie en cours pour réussir des défis), `applyReport({...})` (applique une partie fictive) et `fastAnimations()` (raccourcit les minuteries de l'ouverture des coffres et de la notification ; `fastAnimations(false)` revient au rythme réel). Ils servent aussi aux tests de bout en bout.

Pour profiler un vrai téléphone Android depuis le PC : activer le débogage USB, brancher le téléphone, ouvrir `chrome://inspect` dans Chrome sur le PC, puis inspecter la page du jeu (console, onglet Performance).

## Tests

| Commande | Rôle | Durée |
|---|---|---|
| `npm test` | Tests unitaires de la logique de jeu (sans navigateur) | ~5 s |
| `npm run test:watch` | Les mêmes, relancés à chaque modification | continu |
| `npm run test:e2e` | Compile le jeu puis joue **tous** les scénarios dans Chrome sans fenêtre | ~10 min |
| `npm run test:e2e:mobile` | Joue au doigt sur trois tailles de téléphone (une seule à la verticale), à la verticale puis à l'horizontale, et fait pivoter l'appareil en pleine partie | ~2 min 40 |
| `npm run test:e2e:texts` | Sur de petits écrans (320 px et paysage) : aucun texte ne dépasse de son cadre ni de l'écran (armes, héros, amulettes, niveaux, coffres, pause, fin de partie), même avec de très grands nombres ; le cœur de la barre de vie ne recouvre pas les PV ; les cases d'armes et les quatre difficultés sont alignées | ~40 s |
| `npm run test:e2e:fit` | Six téléphones à l'horizontale (de 320 à 412 px de haut, du plus petit au plus grand) : le menu principal (armes et pouvoirs à l'essai, ceux des coffres compris, lien d'installation affiché), l'onglet Coffres de la boutique, l'onglet Héros de la collection (avec un héros à acheter regardé), la pause, le choix de niveau et la fin de partie tiennent dans l'écran **sans barre de défilement** | ~2 min 20 |
| `npm run test:e2e:challenges` | Écran des défis sur sept tailles d'écran (parcours complet sur 568×320 ; mise en page seulement sur cinq autres téléphones à l'horizontale et sur 320 px en portrait) : trois onglets, barres de progression, chronomètres (minuit français, en direct, renouvellement de la liste), récupération des pièces et ouverture directe des coffres (jusqu'au récapitulatif), tuiles des défis secrets puis mention « Secret », butin de 3, 20 coffres et du pire cas (28 tuiles), confirmation pour quitter une partie, notification en partie (pas de chevauchement du HUD ni de l'annonce de boss), vue de la pause, bilan ; sans défiler sur téléphone à l'horizontale pour le menu, les quotidiens, les hebdomadaires, la pause et la fin de partie | ~1 min 40 |
| `npm run test:e2e:decor` | Décor du sol : mesure les appels de dessin et les triangles (PC et téléphone émulé) et vérifie qu'ils restent dans le budget (au plus +12 appels et +30 000 triangles par rapport à l'ancien décor, mesuré à 59 / 68 000) ; captures du menu et de la partie (`--label=avant` pour une référence) ; une carte différente à chaque partie, `?seed=`, aucune fuite de géométries ni de textures, remplacement de la carte en moins de 400 ms processeur ×4 | ~1 min |
| `npm run test:e2e:platforms` | Émule deux iPhone (dont un ancien, sans `AudioContext`) et deux Android : icônes dessinées identiques (pièce jaune, aucun emoji laissé au système, aucun jeton écrit à l'écran), musique qui démarre au premier geste, partie au doigt, boss, coffre. Aussi l'installation (manifeste, icônes servies, service worker actif, lien « Installer l'application » : Android avec une fausse proposition de Chrome, iPhone avec son explication) et le plein écran et l'horizontal : Android verrouille l'horizontal en plein écran et le libère en sortant, iPhone affiche l'invitation à tourner et met la partie en pause (les API sont remplacées par des témoins, Chrome sans fenêtre ne passe pas vraiment en plein écran). Chrome fait tourner le tout : ce n'est pas un essai sur un vrai iPhone | ~1 min |
| `npm run test:all` | Types + tests unitaires + tous les tests de bout en bout | ~10 min |

**Ne lancer que ce qui sert** : après `npx vite build`, `node tests/e2e/run.mjs --only=fit,challenges --size=iphone-se-paysage` joue les scénarios demandés (`desktop`, `orientation`, `weapons`, `trident`, `specials`, `fit`, `texts`, `challenges`, `platforms`, et `decor` sur demande) sur les tailles demandées ; un nom inconnu est une erreur, et la durée de chaque scénario s'affiche à la fin.

À lancer avant de valider une modification : `npm test` pendant le développement, `npm run test:all` avant de considérer une fonctionnalité terminée.

**Tests unitaires** (`tests/*.test.ts`) : ils font tourner la simulation (`src/run.ts`) sans affichage, avec un aléatoire à graine fixe pour être reproductibles. Ils couvrent le héros, les ennemis, les armes, les objets à ramasser, les montées de niveau, la boutique, les armes, les difficultés, les apparences, la sauvegarde et la préparation des modèles 3D.

**Test de bout en bout** (`tests/e2e/run.mjs`) : il vérifie le parcours complet (menu, boutique, achat d'une apparence et d'une arme, choix de la difficulté, partie, montée de niveau, mort, retour au menu, sauvegarde conservée après rechargement) et échoue à la moindre erreur ou au moindre avertissement dans la console. Il pilote le Chrome installé sur le poste (Edge en secours), son coupé, sans dépendance supplémentaire. Les captures d'écran de chaque étape sont écrites dans `tests/e2e/output/`. Pour utiliser un autre navigateur, indiquez son chemin dans la variable d'environnement `BROWSER_PATH`.

Le mode `?debug` (voir « Mode debug ») expose `window.__game` (état, mort immédiate, ajout d'or), utilisé par ce test.

## Autres commandes

| Commande | Rôle |
|---|---|
| `npm run build` | Vérifie les types et génère la version de production dans `dist/` |
| `npm run preview` | Sert le contenu de `dist/` en local pour le vérifier |

Le dossier `dist/` est un site statique aux chemins relatifs : il peut être déposé tel quel sur un hébergeur, à la racine ou dans un sous-dossier.

## Version en ligne

Chaque push sur `main` publie le jeu sur GitHub Pages : https://robin-delbos.github.io/slime_rush/

La publication est faite par `.github/workflows/deploy.yml` : installation, tests unitaires, compilation, mise en ligne. Si un test échoue, la version en ligne n'est pas remplacée. L'avancement se suit dans l'onglet *Actions* du dépôt.

Réglage à faire une seule fois sur GitHub : *Settings → Pages → Source : GitHub Actions* (le dépôt doit être public avec un compte gratuit).

## Organisation du code

| Fichier | Rôle |
|---|---|
| `index.html` | Page, HUD et écrans (menu, boutique, niveau, fin de partie) |
| `src/main.ts` | Point d'entrée |
| `src/game.ts` | Chef d'orchestre : relie simulation, rendu, interface, sons et sauvegarde |
| `src/music.ts` | Musique de fond synthétisée (menu, partie, boss, ouverture des coffres) : notes en données pures + lecteur Web Audio |
| `src/icons.ts` | Les 30 icônes du jeu, des SVG dessinés sur mesure, et leur remplacement dans les textes (jetons `{coin}`, `{heart}`...) |
| `src/run.ts` | Simulation d'une partie, sans affichage (c'est elle que les tests font tourner) |
| `src/player.ts` | État et caractéristiques du héros |
| `src/enemies.ts` | Types d'ennemis et de boss, apparition, déplacement, affichage instancié |
| `src/weapons.ts` | Comportement des armes (projectiles, aura, mines) |
| `src/weaponData.ts` | Catalogue des armes : niveaux et valeurs, sans rendu |
| `src/specialData.ts`, `src/specials.ts` | Pouvoirs spéciaux : catalogue (prix, jauge, visée, couleur, icônes dessinées) et effets de simulation (zone, chaîne, gel, soin, ruée, faisceau), sans rendu |
| `src/challenges.ts` | Défis, sans affichage : catalogue (quotidiens, hebdomadaires, 25 séries permanentes, 3 défis secrets), tirage d'après la date à Paris, progression, récupération (pièces et coffres offerts) |
| `src/challengeSave.ts`, `src/paris.ts`, `src/runstats.ts` | Sauvegarde des défis et son nettoyage ; jour, semaine et temps restant à l'heure de Paris ; mesures d'une partie (ennemis tués par arme ou pouvoir, double boss, lancers...) |
| `src/challengesui.ts` | Écran des défis, vue de la pause, chronomètres et notification de réussite |
| `src/pickups.ts` | Gemmes d'XP et pièces |
| `src/upgrades.ts` | Cartes de montée de niveau : bonus passifs et niveaux d'armes |
| `src/meta.ts` | Sauvegarde, boutique, armes à débloquer, apparences, difficultés |
| `src/loadout.ts` | Cartes des armes et des pouvoirs du menu (choix, aperçu, prix ou « Coffres »), sans affichage |
| `src/chests.ts` | Contenu des coffres : prix, probabilités (et tableau affiché au joueur), tirage et rangement dans la sauvegarde |
| `src/credits.ts` | Ressources tierces et leurs licences, affichées à l'écran « Crédits et licences » |
| `src/amulets.ts` | Amulettes (effet pour une partie) |
| `src/cosmetics.ts` | Apparences à collectionner : projectiles, traînées, poussière |
| `src/assets.ts` | Chargement des modèles 3D |
| `src/bake.ts` | Conversion des animations en images fixes (voir ci-dessous) |
| `src/hero.ts` | Modèle animé du héros |
| `src/effects.ts` | Particules et textes flottants |
| `src/audio.ts` | Bruitages synthétisés (aucun fichier son) |
| `src/world.ts` | Scène, caméra, lumières, sol, clôture et assemblage du décor |
| `src/decor.ts` | Disposition du décor (reproductible, sans superposition), plafonds de taille des gros éléments (`BIG_LIMITS`), variation de couleur du sol ; sans affichage |
| `src/decorgeo.ts` | Formes du décor (rochers, bois, plantes, arbres) et assemblage en morceaux statiques |
| `src/decorscene.ts` | Décor dans la scène (`DecorScene`) : carte d'une graine, ombres de contact ; `rebuild(seed)` libère l'ancienne carte ; sans WebGL, testable sous Node |
| `src/input.ts` | Clavier et joystick tactile |
| `src/screen.ts` | Plein écran et orientation, sans DOM : quel bouton selon l'appareil, entrée/sortie du plein écran, verrouillage de l'horizontal, invitation à tourner (iPhone) |
| `src/screenui.ts` | Relie `screen.ts` à la page : boutons, explication, écran « Tournez votre téléphone » |
| `src/quality.ts` | Économie d'énergie : qualité selon l'appareil, plafond d'images/s (`FrameLimiter`) et résolution automatique (`ResolutionScaler`), sans DOM |
| `src/grid.ts` | Grilles spatiales : séparation des ennemis (`SeparationGrid`, avec la méthode d'origine en référence) et recherches des armes (`SpatialIndex`) |
| `src/changelog.ts` | Journal des nouveautés affiché au menu (une entrée par version, écrite pour le joueur) |
| `src/update.ts`, `src/updateui.ts` | Détection d'une nouvelle version publiée (comparaison avec `version.json`) et bandeau « Actualiser » |
| `src/ui.ts` | Interface HTML |
| `src/rng.ts` | Aléatoire de la simulation, remplaçable par une graine fixe ; `makeRng` (générateur à graine indépendant) et `freshSeed` (graine neuve de la carte) |
| `public/models/` | Modèles 3D (format GLB) |
| `public/manifest.webmanifest`, `sw.js`, `icon*.svg`, `icon-*.png`, `apple-touch-icon.png` | Installation comme application : manifeste (plein écran, horizontal), service worker (copie hors connexion), icônes (dessinées à partir du logo du jeu ; `icon-maskable-512.png` est la variante découpable d'Android). Les PNG se refont à partir des SVG par une capture Chrome sans fenêtre |
| `public/confidentialite.html` | Politique de confidentialité (page autonome, liée depuis l'écran des crédits) : à mettre à jour avant d'ajouter publicité, achats ou toute collecte de données |
| `specs/` | Spécifications de chaque feature ou correction, à valider avant de coder (`specs/_template.md` : modèle et mode d'emploi) |
| `LICENSE` | Licence du dépôt (tous droits réservés, ressources tierces sous leur propre licence) |

### Ajouter du contenu

- **Bonus passif en partie** : une entrée dans `PASSIVES` (`src/upgrades.ts`).
- **Arme** : ses 6 niveaux dans `WEAPONS` (`src/weaponData.ts`) et son comportement dans `src/weapons.ts`. Le test « Données des armes » vérifie que chaque niveau apporte quelque chose.
- **Difficulté** : une entrée dans `DIFFICULTIES` (`src/meta.ts`).
- **Pouvoir spécial** : une entrée dans `SPECIALS` (`src/specialData.ts` : prix, jauge, visée, couleur, icône SVG dessinée), son effet dans `castSpecialEffect` (`src/specials.ts`, une fonction par pouvoir, recherches d'ennemis par `Enemies.nearby`) et son effet visuel dans `Game.showSpecial` (`src/game.ts`). Un pouvoir de coffre : `chest: true` et `chestChance` (la somme donne `CHEST_ODDS.special`).
- **Amulette** : une entrée dans `AMULETS` (`src/amulets.ts`) ; **apparence** : une entrée dans `COSMETICS` (`src/cosmetics.ts`) ; **arme de coffre** : une arme avec `chest: true` dans `WEAPONS`.
- **Boss** : un type avec `boss: true` dans `DEFS` (`src/enemies.ts`) ; la cadence et le plafond sont dans `src/run.ts` (`BOSS_INTERVAL`, `MAX_BOSSES`).
- **Amélioration permanente** : une entrée dans `SHOP_ITEMS` (`src/meta.ts`).
- **Héros** : une entrée dans `CHARACTERS` (`src/meta.ts`) et son modèle dans `public/models/`. Le modèle doit contenir des animations nommées `Idle`, `Run` (ou `Running`) et `Death`. Les modèles doivent avoir le même style que les autres (personnages cartoon, grosse tête). Pour l'alléger et retirer l'arme tenue en main, utiliser `tools/slim-glb.cjs` (usage en tête du fichier). Chaque nouveau héros coûte un peu plus cher que le précédent ; avec `chest: true` (et `cost: 0`), il ne s'achète pas et sort des coffres (`CHEST_ODDS.character` dans `src/chests.ts`).
- **Défi** : un modèle dans `DAILY_TEMPLATES` ou `WEEKLY_TEMPLATES`, ou une série dans `buildSeries` (`src/challenges.ts` : mesure, cible, récompense, texte) ; une nouvelle mesure se compte dans `RunStats` (`src/runstats.ts`) et se lit dans `makeReport`.
- **Ennemi** : une entrée dans `DEFS` (`src/enemies.ts`), et son modèle dans `ENEMY_MODELS` (`src/assets.ts`).

### Comment des centaines d'ennemis animés restent fluides

Three.js ne sait pas afficher en un seul appel des centaines de modèles animés par squelette. Au chargement, `src/bake.ts` calcule donc la forme de chaque ennemi à 12 instants de son animation de marche. Chaque image devient un maillage instancié, et chaque ennemi est rangé à chaque instant dans l'image qui correspond à son avancement. Résultat : au plus 12 appels de dessin par type d'ennemi, quel que soit leur nombre.

Si un modèle ne se charge pas, il est remplacé par une forme simple et le jeu reste jouable.

## Crédits

Le jeu les affiche aussi à l'écran **Crédits et licences** (lien sous les boutons du menu, avec un bouton vers la [politique de confidentialité](public/confidentialite.html), ouverte **dans le jeu**), car les licences (CC BY, MIT pour three.js) exigent que la mention soit visible dans le jeu publié, pas seulement dans ce dépôt. Toute nouvelle ressource tierce (modèle, police, bibliothèque...) s'ajoute à la fois ici et dans `src/credits.ts`.

Modèles 3D de [Quaternius](https://quaternius.com/), sous licence [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (domaine public), récupérés sur [poly.pizza](https://poly.pizza/u/Quaternius) :

| Fichier | Modèle d'origine |
|---|---|
| `hero-pip.glb` | Animated Platformer Character |
| `hero-bolt.glb` | Animated Robot |
| `hero-ombre.glb` | Character Animated |
| `hero-anne.glb` | Anne (arme retirée, allégé : trois animations) |
| `hero-sam.glb` | Characters Sam (arme retirée, allégé : trois animations) |
| `hero-pirate.glb` | Pirate Captain (sabre retiré, allégé : trois animations) |
| `hero-lis.glb` | Lis (pistolet retiré, allégé : trois animations) |
| `hero-matt.glb` | Characters Matt (couteau retiré, allégé : trois animations) |
| `slime.glb` | Slime Enemy |
| `bat.glb` | Bat |
| `orc.glb` | Orc Enemy |
| `skull.glb` | Skull Enemy |

Icônes (pièces, crâne, cadeau, etc.) : **dessinées pour le jeu** en SVG (`src/icons.ts`), aucune ressource tierce. Un texte les écrit avec un jeton (`{coin} 1200`) que le jeu remplace à l'affichage par le dessin, donc identique sur iOS, Android et PC et sans dépendre des emojis du système.
