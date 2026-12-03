---
titre: Écran des défis (quotidiens, hebdomadaires, permanents, cachés) avec récompenses
type: feature
portée: complète
statut: implémentée
date: 2026-12-01
version-cible: 0.12.0 (feature = mineure ; version actuelle 0.11.0)
---

# Écran des défis (quotidiens, hebdomadaires, permanents, cachés) avec récompenses

## 1. Demande

> Ajouter un nouvel écran avec des défis qui force à utiliser différentes armes / pouvoir. Donner des récompenses pour ces défis : pièces ou coffres seraient le mieux je pense, et toi ?
> Il y aurait un/des défis quotidiens + un/des défis hebdomadaires + des défis globaux sans durée de temps.
> Chaque défi aurait une barre de progression.
> Quand on réussi un défi, une petite notification apparaît à l'écran.
> Est ce qu'il vaut mieux gagner la récompense directement en fin de partie ou il faut aller la chercher dans l'écran des défis ?
> -> par exemple, éliminer 2 boss en moins de 30 secondes, X fois pour inciter à utiliser le rayon dévastateur.
> -> inclure 3 défis cachés pour l'atteinte du niveau 100 la première fois, l'atteinte du niveau 100 dans toutes les difficultés pour 1 arme, l'atteinte du niveau 100 dans toutes les difficultés pour toutes les armes. Ces défis apparaissent une fois atteint avec une forte récompense.
> Les défis quotidiens et hebdomadaires peuvent aussi être visualisés (ainsi que leur avancement depuis le menu pause du jeu).

## 2. Contexte et problème

- **Aujourd'hui** : rien ne pousse à varier. Le joueur garde l'arme et le pouvoir avec lesquels il gagne le mieux ; les armes et pouvoirs obtenus par les coffres (Ruée, Rayon dévastateur, armes exclusives) servent peu. Les seules « missions » sont les badges du niveau 100 (`save.legend`, `src/meta.ts`) et le record de temps (`save.bestTime`).
- **Les coffres existent déjà** (`src/chests.ts`, 1 000 pièces l'unité, 2 500 pour trois) et contiennent les objets exclusifs : c'est la récompense la plus désirable, et elle ne coûte rien au joueur à recevoir.
- **Le jeu n'a pas de serveur** (site statique, `localStorage` seulement) et la politique de confidentialité affirme qu'il ne collecte rien : les défis du jour et de la semaine doivent se calculer **dans le navigateur, d'après la date de l'appareil**.
- **Le jeu n'attribue pas les kills à une source** : `Enemies.hit` ne sait pas si le coup vient d'une arme ou d'un pouvoir (`src/enemies.ts:535`). C'est indispensable pour « tuer N ennemis avec le Rayon ».

## 3. Objectif et hors périmètre

- **Objectif** : un écran **Défis** au menu, avec trois onglets (**Quotidiens**, **Hebdomadaires**, **Permanents**) ; chaque défi a un titre, une consigne, une **barre de progression** et une **récompense** (pièces ou coffres) ; les défis du jour et de la semaine sont aussi visibles, **en lecture seule**, depuis la pause ; une **petite notification** apparaît en partie quand un défi est réussi ; **trois défis cachés** (niveau 100) apparaissent seulement une fois atteints.
- **Hors périmètre** :
  - tout classement ou envoi en ligne (aucune donnée ne quitte l'appareil) ;
  - empêcher la triche à l'horloge de l'appareil (impossible sans serveur ; voir « Alternatives » pour la protection légère retenue) ;
  - des défis qui imposent une durée de session ou une connexion quotidienne (pas de « série de jours » ni de pénalité si on ne joue pas) ;
  - mentionner les défis cachés ou le niveau 100 dans le journal des nouveautés (easter egg, règle du projet).

## 4. Comportement attendu

### 4.1 Les trois familles

| Famille | Nombre | Renouvellement | Récompense (proposition, à régler) |
|---|---|---|---|
| **Quotidiens** | 3 | chaque jour à minuit, **heure de Paris** | 200 à 400 pièces chacun |
| **Hebdomadaires** | 3 | chaque lundi à minuit, **heure de Paris** | 1 000 à 1 500 pièces, ou 1 coffre |
| **Permanents** | une vingtaine, par séries de 3 paliers | jamais ; le palier suivant apparaît quand le précédent est récupéré | **variable** : pièces, coffres, ou les deux (par exemple 500 pièces, puis 1 coffre, puis 2) |
| **Cachés** | 3 | jamais | 3, 8 puis 20 coffres (forte récompense) |

**Le catalogue précis (liste des défis, cibles et récompenses) fait l'objet d'une étape à part, après la validation de cette spec** (décision de l'utilisateur) : les nombres de ce tableau ne sont que des ordres de grandeur.

Repère d'économie : un débutant gagne ~1 000 pièces par partie, un bon joueur ~10 000 ; un coffre coûte 1 000 pièces. Les quotidiens rapportent donc l'équivalent d'une demi-partie, les hebdomadaires d'une à deux parties : un bonus, jamais une obligation.

### 4.2 Ce qu'un défi mesure

Chaque défi a une **mesure** et une **cible** :

| Mesure | Exemple | Sorte de progression |
|---|---|---|
| Ennemis tués **avec l'arme X** | « Tuez 600 ennemis avec la Carabine » | cumulée (toutes parties) |
| Ennemis tués **avec le pouvoir Y** | « Tuez 80 ennemis avec la Foudre » | cumulée |
| Pouvoir Y **utilisé** N fois | « Lancez 10 Gels » | cumulée |
| Boss tués (avec le pouvoir Y) | « Tuez 3 boss avec le Rayon dévastateur » | cumulée |
| **Double boss** : 2 boss tués en 30 s ou moins (dans la même partie) | « Tuez 2 boss en moins de 30 s, 5 fois » (pousse au Rayon) | cumulée (+1 par occurrence ; la fenêtre repart de zéro après chaque occurrence) |
| Survie avec l'arme X (ou le pouvoir Y) | « Tenez 6 minutes avec les Mines » | meilleur résultat d'une partie |
| Niveau atteint avec l'arme X | « Atteignez le niveau 30 avec l'Aura » | meilleur résultat d'une partie |
| Difficulté | « Tenez 5 minutes en Extrême » | meilleur résultat d'une partie |
| Général | pièces ramassées, ennemis tués, parties jouées | cumulée |

**Défis « ouverts »** (décision de l'utilisateur) : à côté des défis qui **imposent** une arme ou un pouvoir, le catalogue contient des défis qui n'en imposent aucun mais qui sont **nettement plus faciles avec le bon outil**. Exemples : « Tuez 2 boss en moins de 30 s » (le Rayon dévastateur y excelle), « Tuez 300 ennemis en 3 minutes » (l'Explosion, la Foudre), « Tenez 5 minutes sans perdre plus de la moitié de vos PV » (la Régénération), « Tuez 60 ennemis qui arrivent en foule » (les Mines). Ils doivent être **réussissables avec n'importe quel équipement**, mais le catalogue est **réglé par un robot de mesure** pour qu'un équipement adapté fasse clairement la différence (taux de réussite nettement plus élevé). **Aucun conseil n'est écrit dans la consigne** (décision de l'utilisateur) : au joueur de deviner le bon outil. Les trois sortes (arme imposée, pouvoir imposé, ouvert) se mélangent dans les quotidiens, les hebdomadaires et les permanents.

Règles de comptage :
- une partie compte **quand elle se termine ou qu'on la quitte** (la progression est enregistrée à ce moment, plus à chaque réussite pour ne pas perdre la notification) ;
- ne compte pas : une partie du mode dev (`customStart`, niveau ou temps de départ) ;
- un kill est attribué à la **dernière source qui a touché l'ennemi** (arme `rifle`, `aura`, `spear`, `mines`, ou pouvoir `blast`, `chain`, `freeze`, `regen`, `dash`, `beam`) ; la Ruée compte les ennemis qu'elle tue.

### 4.3 Tirage des défis du jour et de la semaine

- Les défis sont tirés **dans le navigateur**, avec `makeRng` (`src/rng.ts`) initialisé par la **date à Paris** (`2026-12-01`, ou `2026-S49` pour la semaine, qui commence le lundi) : deux appareils le même jour voient les mêmes défis, où que soit le joueur. Le tirage est **enregistré dans la sauvegarde** à la première ouverture de la période, pour qu'il ne change pas si le joueur achète ou gagne un objet en cours de journée.
- **Fuseau horaire** (décision de l'utilisateur) : le changement de jour et de semaine se fait à **minuit, heure française** (`Europe/Paris`, heure d'été et d'hiver comprises, via `Intl.DateTimeFormat` : aucune bibliothèque), et non à minuit sur l'appareil. L'heure vient de l'horloge de l'appareil, convertie en heure de Paris.
- Les quotidiens : au moins **1 défi d'arme** et **1 défi de pouvoir** (imposés), le reste en défi **ouvert** ou général. Les hebdomadaires : 1 défi d'arme + difficulté, 1 défi de boss (dont le double boss), 1 défi cumulé large.
- **Seuls les objets que le joueur possède** (armes et pouvoirs, y compris ceux des coffres) peuvent être tirés pour un défi du jour ou de la semaine : jamais un défi impossible. Les **permanents** peuvent viser un objet non possédé (cadenas, « Obtenez-le dans les coffres ») : c'est l'appât voulu.
- S'il n'y a qu'une arme ou un pouvoir possédé, le défi d'arme ou de pouvoir reste tiré sur cet objet (le joueur a toujours Explosion et une arme de départ).
- Passage de jour : la liste est remplacée ; une récompense **réussie mais non récupérée** reste récupérable dans l'écran **jusqu'à ce que le joueur le récupère** (décision : rien n'est perdu ; il n'expire jamais).

### 4.4 Écran « Défis » (menu)

```
 ┌───────────────────────────────────────────────┐
 │ Défis                                  [Retour]│
 │ [Quotidiens•] [Hebdomadaires] [Permanents•]    │
 │ {stopwatch} Nouveaux défis dans 5 h 12 min      │
 │ ┌───────────────────────────────────────────┐ │
 │ │ {skull} Fauchez à la Carabine             │ │
 │ │ Tuez 600 ennemis avec la Carabine         │ │
 │ │ [██████░░░░] 420 / 600     {coin} 300     │ │
 │ └───────────────────────────────────────────┘ │
 │ ┌ réussi ───────────────────────────────────┐ │
 │ │ ... [██████████] 80 / 80  [Récupérer]     │ │
 └───────────────────────────────────────────────┘
```

- **Chronomètre de renouvellement** (décision de l'utilisateur) : à côté de la liste des quotidiens et de celle des hebdomadaires, un compte à rebours jusqu'au prochain minuit français (« Nouveaux défis dans 5 h 12 min » pour le jour, « dans 3 j 5 h » pour la semaine ; les secondes seulement sous une heure). Il **avance en direct** tant que l'écran est ouvert (une mise à jour par seconde, jamais par image) ; à zéro, la liste se renouvelle sans avoir à rouvrir l'écran. Les Permanents n'en ont pas.
- Un bouton **Défis** au menu, avec une **pastille** quand une récompense attend (une pastille aussi sur l'onglet concerné).
- Chaque onglet liste ses défis ; un défi réussi affiche **Récupérer** ; un bouton **Tout récupérer** apparaît s'il y en a plusieurs. Un défi récupéré se grise (« Récupéré ») et reste visible jusqu'au renouvellement.
- Les **défis cachés** apparaissent en tête de l'onglet Permanents, déjà réussis, avec leur récompense à récupérer. **Aucun emplacement vide, aucune mention avant** : tant qu'ils ne sont pas atteints, ils n'existent pas à l'écran. Ils se déduisent de `save.legend` : les sauvegardes qui ont déjà atteint le niveau 100 les voient donc dès la mise à jour.

### 4.5 Récompenses : **à récupérer dans l'écran** (décision de l'utilisateur)

- Les pièces s'ajoutent à l'or du joueur ; **Récupérer ouvre directement le ou les coffres** (décision de l'utilisateur) : l'écran de révélation habituel se lance depuis l'écran des défis (mêmes animations, sons et récapitulatif que la boutique), sans payer. Le contenu est rangé et le défi marqué « récupéré » **au même instant** (comme à la boutique, le contenu est acquis dès l'ouverture : fermer l'application pendant l'animation ne fait rien perdre). **Tout récupérer** verse les pièces puis ouvre tous les coffres dus d'un seul enchaînement. Aucun stock de coffres, aucun bouton dans la boutique. Pour les gros lots (20 coffres d'un défi caché), la révélation se déroule **en entier, sans possibilité de la passer** (décision de l'utilisateur : c'est le défi le plus dur du jeu, la cérémonie est méritée) ; le récapitulatif final doit tenir les 20 contenus.
- **Pourquoi récupérer à la main plutôt qu'en fin de partie** : la récompense est un petit événement (le joueur ouvre l'écran, voit la barre pleine, appuie) ; elle ne noie pas le bilan de fin de partie ; elle évite qu'une récompense soit « perdue » dans un bilan survolé ; et elle donne une raison d'ouvrir l'écran. Pour compenser la démarche : **pastille** au menu, **notification en partie** qui dit « à récupérer au menu », et **Tout récupérer**.
- Le bilan de fin de partie ajoute seulement une ligne « Défis réussis : N » (avec leur titre) quand il y en a.

### 4.6 Notification en partie

- Une **petite pastille en haut de l'écran** (fond plein, texte clair, **sans ombre de texte**) : « {trophy} Défi réussi : *Fauchez à la Carabine* », visible environ 3 s, **ne bloque pas le jeu**, une seule à la fois (les suivantes patientent), son court de réussite (WebAudio, `src/audio.ts`).
- Elle ne gêne ni le joystick, ni l'annonce de boss, ni le HUD (aucun chevauchement : test sur mobile à l'horizontale).

### 4.7 Depuis la pause

- Un bouton **Défis** dans l'écran de pause ouvre une vue **en lecture seule** : deux colonnes, quotidiens et hebdomadaires, chacun avec **son chronomètre de renouvellement** et sa barre de progression (progression **de la partie en cours comprise**) ; pas de bouton Récupérer (la récupération se fait au menu) ; un bouton **Retour** revient à la pause.
- La vue **tient sans barre de défilement** de 320 px à 412 px de haut (règle du projet pour la pause sur téléphone).

### 4.8 Défis cachés (niveau 100)

Réussis automatiquement ; aucun texte ne les annonce avant :
1. **Premier niveau 100** (toute arme, toute difficulté) : 3 coffres.
2. **Niveau 100 sur toutes les difficultés avec une même arme** : 8 coffres.
3. **Niveau 100 sur toutes les difficultés avec toutes les armes** : 20 coffres.

À leur réussite, la notification en partie s'affiche comme pour les autres défis, ce qui révèle l'existence des défis cachés au joueur qui vient de faire la découverte.

## 5. Critères d'acceptation

Numérotés et vérifiables ; chacun est relié à un test en section 7.

- [x] CA1 : le tirage du jour est **déterministe** (même date, même sauvegarde → mêmes défis), contient 3 quotidiens (arme, pouvoir, libre) et 3 hebdomadaires, et **ne contient jamais un objet non possédé** ; une journée suivante (ou une semaine suivante) donne un nouveau tirage.
- [x] CA2 : le tirage est **mémorisé** : acheter une arme en cours de journée ne change pas les défis du jour.
- [x] CA3 : les périodes suivent **l'heure de Paris** : le jour change à minuit français (y compris aux changements d'heure, où la journée dure 23 h ou 25 h), la semaine le lundi à minuit français, quel que soit le fuseau de l'appareil ; le chronomètre de renouvellement indique le temps exact restant ; la date ne **recule jamais** : remettre l'horloge en arrière ne redonne ni défi neuf ni récompense déjà récupérée.
- [x] CA4 : un ennemi tué est attribué à la dernière source qui l'a touché (une arme, ou un pouvoir, y compris la Ruée), et un boss tué compte aussi comme ennemi.
- [x] CA5 : chaque mesure du tableau 4.2 progresse correctement (cumulée ou meilleur résultat d'une partie) ; le **double boss** compte +1 pour deux boss tués en 30 s ou moins, ne compte pas pour 31 s, et ne compte pas deux fois les mêmes boss.
- [x] CA6 : la progression est enregistrée à la fin de la partie **et** quand on la quitte ; elle ne l'est pas en mode dev (`customStart`).
- [x] CA7 : un défi atteint sa cible une seule fois : la notification n'apparaît qu'une fois, la barre ne dépasse pas 100 % et la récompense ne se récupère qu'une fois.
- [x] CA8 : **Récupérer** ajoute les pièces à l'or et/ou **ouvre directement les coffres** du défi (révélation habituelle, sans débiter d'or) ; **Tout récupérer** fait de même pour tout ce qui est réussi ; rien n'est récupérable avant la réussite.
- [x] CA9 : l'ouverture gratuite de N coffres (1 à 20) applique N contenus (jamais un objet déjà possédé qui ressort), sans toucher à l'or ; le défi est marqué récupéré au même moment ; un défi déjà récupéré ne rouvre rien.
- [x] CA10 : les permanents sont en séries : le palier suivant n'apparaît qu'après la récupération du précédent ; ils peuvent viser un objet non possédé (cadenas affiché).
- [x] CA11 : les trois défis cachés sont **absents de l'écran** tant que le niveau 100 n'est pas atteint, apparaissent réussis ensuite (et sur une ancienne sauvegarde qui a déjà `legend`), avec les bonnes conditions (premier niveau 100 ; les 4 difficultés pour une arme ; les 4 difficultés pour toutes les armes).
- [x] CA12 : l'écran Défis (menu) a trois onglets, des barres de progression, **un chronomètre de renouvellement pour les quotidiens et pour les hebdomadaires**, une pastille quand une récompense attend, et **tient sans défiler de 320 à 412 px de haut** ; les textes restent dans leurs cadres de 320 px à large.
- [x] CA13 : la pause ouvre une vue en lecture seule des quotidiens et hebdomadaires avec la progression de la partie en cours et leur chronomètre, sans défiler de 320 à 412 px de haut, et « Retour » ramène à la pause.
- [x] CA14 : la notification de réussite s'affiche en partie, ne bloque pas le jeu, ne se superpose pas à l'annonce de boss ni au HUD, et plusieurs réussites s'affichent à la suite.
- [x] CA15 : la sauvegarde est nettoyée par `sanitizeSave` (valeurs absurdes, identifiants inconnus, tirage d'objets disparus) et une ancienne sauvegarde sans champ de défis se charge sans erreur ; exportée et réimportée, elle garde la progression.
- [ ] CA17 (en partie : défis ouverts présents et réussissables sans équipement imposé, testé ; **avantage du bon équipement non mesuré par un robot**, les cibles étant jugées par l'utilisateur) : le catalogue contient des défis **ouverts** (sans arme ni pouvoir imposé) ; le robot de mesure montre qu'un équipement adapté augmente nettement leur taux de réussite. **Les cibles de kills et de niveau sont fixées par l'utilisateur** (il juge lui-même ce qu'une partie permet) ; le robot ne sert qu'à vérifier l'avantage du bon outil sur les défis ouverts.
- [x] CA16 : le journal des nouveautés mentionne les défis mais **jamais** les défis cachés ni le niveau 100 ; aucune icône n'est un emoji ; `tests/icons.test.ts` reste vert.

## 6. Conception

- **Fichiers touchés / créés** :
  - `src/challenges.ts` (nouveau, **sans affichage**, testable sous Node) : catalogue des défis (mesure, cible, récompense, séries), tirage à graine (`makeRng`), période (jour / semaine **à Paris**, ne recule jamais, temps restant exact), mise à jour de la progression, récupération, défis cachés déduits de `save.legend`.
  - `src/enemies.ts`, `src/weapons.ts`, `src/specials.ts` : **attribution de la source** (`Enemy.lastSource`, posée par chaque appelant de `Enemies.hit` : arme ou pouvoir ; la Ruée et le Rayon sont des appels de `specials.ts`). Ne touche pas à la boucle chaude (une simple affectation).
  - `src/run.ts` : `RunStats` de la partie (kills par source, boss tués avec horodatage pour le double boss, pouvoirs lancés, niveau, temps) alimenté depuis `sweepDead`, `castSpecial`, `update` ; **aucune** nouvelle allocation par image.
  - `src/game.ts` : lien Run → défis, enregistrement en fin de partie / en quittant (`finishRun`, abandon), notification, récupération des récompenses (pièces, ouverture directe des coffres) ; ne compte pas si `customStart`.
  - `src/meta.ts` : `SaveData.challenges` + `sanitizeSave` ; `src/chests.ts` : `openFreeChests(save, count, rng)` (nombre quelconque, sans prix ni offre).
  - `src/ui.ts` (+ éventuellement `src/challengesui.ts` pour ne pas grossir `ui.ts`), `index.html`, `src/style.css` : bouton Défis du menu, `#overlay-challenges`, vue de la pause, chronomètres, notification, ligne du bilan, révélation lancée depuis l'écran des défis (`reveal.ts`).
  - `src/audio.ts` : son de réussite. `src/changelog.ts` : entrée 0.12.0. `README.md` : section Défis.
- **Données et sauvegarde** (tout nettoyé dans `sanitizeSave`) :
  ```ts
  challenges: {
    daily:  { key: '2026-12-01', ids: string[], progress: Record<string, number>, claimed: string[] },
    weekly: { key: '2026-S49',   ids: string[], progress: Record<string, number>, claimed: string[] },
    global: { progress: Record<string, number>, claimed: string[] },   // claimed contient aussi les cachés récupérés
  };
  ```
  Aucun défi de partie n'est conservé dans la sauvegarde pendant la partie : la progression est ajoutée à la fin.
- **Interface** : nouvelle pastille « Défis » au menu (la ligne du menu doit avoir sa place dans `grid-template-rows` du paysage, voir CLAUDE.md) ; icônes **SVG dessinées** : réutiliser `{trophy}`, `{coin}`, `{gift}` (coffre), `{lock}`, `{skull}`, `{stopwatch}` ; ajouter seulement si besoin une icône de **défi** (cible) et une de **coche** dans `ICONS` (`src/icons.ts`) ; **aucun emoji**.
- **Alternatives écartées** :
  - **Récompense automatique en fin de partie** : plus fluide, mais le joueur n'ouvre jamais l'écran, et les coffres offerts demandent une ouverture de toute façon.
  - **Stock de coffres offerts à ouvrir à la boutique** : écarté par l'utilisateur au profit de l'ouverture directe.
  - **Minuit sur l'appareil** : écarté par l'utilisateur au profit de l'heure de Paris.
  - **Défis tirés au sort sans mémoire de la sauvegarde** : le joueur changerait de défi en achetant une arme ; le tirage est donc mémorisé.
  - **Anti-triche à l'horloge complète** : impossible sans serveur ; on se contente de ne pas revenir en arrière (CA3). Un joueur qui avance son horloge triche à ses dépens (jeu solo, aucun classement).
  - **Série de jours / pénalité d'absence** : refusé (hors périmètre).

## 7. Plan de test

TDD : les tests unitaires d'abord, vus échouer ; les scénarios e2e suivent le code.

| Critère | Test | Où |
|---|---|---|
| CA1, CA2, CA3 | tirage déterministe, objets possédés seulement, mémorisation, date qui ne recule pas, passage de jour et de semaine (lundi) à minuit de Paris depuis plusieurs fuseaux, changements d'heure, temps restant | `tests/challenges.test.ts` |
| CA4 | source de kill : arme, pouvoir, Ruée, Rayon, boss | `tests/challenges.test.ts` + `tests/specials.test.ts` |
| CA5 | chaque mesure ; double boss à 30 s, 31 s, trois boss, boss déjà comptés | `tests/challenges.test.ts` |
| CA6, CA7, CA8 | fin de partie / abandon / mode dev ; réussite unique ; Récupérer, Tout récupérer | `tests/challenges.test.ts` |
| CA9 | ouverture gratuite de N coffres, sans objet déjà possédé qui ressort | `tests/chests.test.ts` |
| CA10 | séries des permanents, objet non possédé | `tests/challenges.test.ts` |
| CA11 | cachés absents / présents, ancienne sauvegarde avec `legend`, 4 difficultés, toutes les armes | `tests/challenges.test.ts` |
| CA12 | écran, onglets, barres, pastille, tient de 320 à 412 px, textes dans leurs cadres | `tests/e2e/run.mjs` (`--only=challenges` nouveau) et `--only=fit` / `--only=texts` étendus |
| CA13 | vue de la pause | `tests/e2e/run.mjs` (`--only=challenges` et `--only=fit`) |
| CA14 | notification en partie, file d'attente, pas de chevauchement | `tests/e2e/run.mjs` (`--only=challenges`) |
| CA15 | nettoyage, ancienne sauvegarde, export / import | `tests/meta.test.ts` |
| CA16 | journal sans niveau 100 ; pas d'emoji | `tests/changelog.test.ts`, `tests/icons.test.ts` |

Rappel : après la demande, seuls les scénarios e2e ajoutés ou modifiés sont lancés ; la suite complète `npm run test:all` seulement avant un commit.

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : écran Défis, vue de la pause, notification et bouton du menu tiennent sans défiler (test `fit`) et les textes restent dans leurs cadres (test `texts`)
- [x] Sauvegarde : nouveau champ `challenges` nettoyé dans `sanitizeSave`
- [x] Aléatoire uniquement via `src/rng.ts` (`makeRng` à graine de date, jamais `Math.random`) ; rien de coûteux dans la boucle de jeu (attribution de la source = une affectation ; les compteurs de partie se mettent à jour par événement, sans allocation par image)
- [x] Icône : SVG dessinés sur mesure, jamais un emoji (jetons `{nom}`)
- [x] Confidentialité : le jeu ne collecte toujours rien (tout reste dans `localStorage`, aucune requête réseau) ; `public/confidentialite.html` reste exacte
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés : les défis cachés non plus
- [x] Pas d'ombre de texte : la notification et les cartes de défi ont un fond plein, aucun `text-shadow`
- [x] Pas de vibration

## 9. Questions ouvertes et décisions

Décisions de l'utilisateur (2026-12-02) :

1. **Pièces ou coffres** : les deux, et ça varie : tous les défis permanents ne donnent pas que des coffres.
2. **Récupération** : à la main dans l'écran ; une récompense non récupérée au renouvellement reste récupérable.
3. **Coffres** : « Récupérer » ouvre directement le ou les coffres (pas de stock).
4. **Catalogue, cibles et récompenses** : à examiner **en détail ensuite**, dans une étape à part après la validation de cette spec.
5. **Partie quittée** : comptée ; le mode dev ne compte jamais.
6. **Défis impossibles** : jamais d'objet non possédé pour un défi du jour ou de la semaine ; les permanents peuvent le viser (cadenas). **Et** des défis « ouverts », sans arme ni pouvoir imposé, mais bien plus faciles avec le bon (4.2).
7. **Démarrage** : les compteurs cumulés démarrent à 0 à la mise à jour, sauf les cachés déduits de `save.legend`.
8. **Chronomètre** et **minuit à l'heure française** pour les quotidiens et les hebdomadaires (4.3, 4.4).

9. **Défis ouverts** : pas d'astuce dans la consigne.
10. **Défi caché des 20 coffres** : l'ouverture ne se passe pas, elle se déroule en entier.
11. **Cibles de kills** : jugées par l'utilisateur, pas calculées par moi (annexe 12 : propositions à ajuster).

Rien d'autre à trancher dans la spec ; il reste à valider le **catalogue** (annexe 12).

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : 0.11.0 → 0.12.0 (`npm version minor --no-git-tag-version`, après `git show HEAD:package.json` pour vérifier qu'elle n'est pas déjà augmentée)
- **Journal des nouveautés** : *Nouveau* : « Écran Défis : des défis du jour, de la semaine et permanents qui poussent à essayer toutes les armes et tous les pouvoirs, avec des pièces et des coffres en récompense. Une petite notification vous prévient en partie ; les défis du jour et de la semaine se consultent aussi depuis la pause. » **Rien** sur les défis cachés ni le niveau 100.
- **Docs à mettre à jour** : README (section Défis, structure, tests), `CLAUDE.md` (règles retenues : récupération à la main, tirage à graine de date mémorisé, source des kills, défis cachés cachés, `--only=challenges`), `tools/planche-icones.mjs` si de nouvelles icônes sont ajoutées.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-12-02, catalogue de l'annexe 12 compris (l'utilisateur l'a modifié lui-même : cibles, durées et récompenses des quotidiens et hebdomadaires, séries permanentes ; le catalogue du code reprend le sien)
- **Remarques de l'utilisateur** : chronomètre à côté des quotidiens et hebdomadaires, remise à zéro à minuit heure française ; catalogue et récompenses à voir en détail ensuite ; réponses aux questions en section 9 ; pas de passage de l'ouverture des 20 coffres ; pas d'astuce dans les défis ouverts ; les cibles de kills seront jugées par l'utilisateur.

## 12. Annexe : catalogue proposé (à valider avant de coder le catalogue)

**Toutes les cibles et récompenses ci-dessous sont des propositions à ajuster** : c'est l'utilisateur qui juge ce qu'une partie permet (nombre d'ennemis tués, niveau, durée). Aucun défi du jour ou de la semaine ne vise un objet non possédé ; les permanents le peuvent (cadenas).

### 12.1 Profils de récompense des permanents (palier 1 / 2 / 3)

| Profil | Palier 1 | Palier 2 | Palier 3 | Total |
|---|---|---|---|---|
| **P** pièces | 500 pièces | 1 500 pièces | 4 000 pièces | 6 000 pièces |
| **M** mixte | 500 pièces | 1 coffre | 1 coffre + 2 000 pièces | 2 coffres + 2 500 pièces |
| **C** coffres | 1 coffre | 2 coffres | 3 coffres | 6 coffres |

### 12.2 Défis quotidiens (3 par jour : 1 arme imposée, 1 pouvoir imposé, 1 ouvert)

| Sorte   | Défi                                                                                | Récompense |
|---------|-------------------------------------------------------------------------------------|------------|
| Arme    | Tuez 2000 ennemis avec {arme}                                                       | 250 pièces |
| Arme    | Tenez 8 minutes avec {arme}                                                         | 250 pièces |
| Arme    | Atteignez le niveau 70 avec {arme}                                                  | 300 pièces |
| Pouvoir | Lancez {pouvoir} 30 fois (tous les pouvoirs)                                        | 250 pièces |
| Pouvoir | Tuez 500 ennemis avec {pouvoir} (Explosion, Foudre, Ruée, Rayon)                    | 300 pièces |
| Pouvoir | Touchez 30 ennemis d'un seul lancer de {pouvoir} (Explosion, Foudre, Ruée, Rayon)   | 400 pièces |
| Pouvoir | Gelez 500 ennemis (Gel)                                                             | 300 pièces |
| Ouvert  | Tuez 4000 ennemis en une partie                                                     | 200 pièces |
| Ouvert  | Tuez 300 ennemis en 2 minutes (foule : Explosion, Foudre)                           | 300 pièces |
| Ouvert  | Tuez 3 boss (Rayon, Explosion)                                                      | 300 pièces |
| Ouvert  | Ramassez 3000 pièces en une partie                                                  | 200 pièces |
| Ouvert  | Atteignez le niveau 80                                                              | 250 pièces |
| Ouvert  | Tenez 4 minutes en étant touché 10 fois au plus (Ruée, Gel, Régénération, Carabine) | 400 pièces |
| Ouvert  | Lancez 40 pouvoirs en une partie (Ruée, Foudre : jauge rapide)                      | 200 pièces |
| Pouvoir | Récupérer 1000 PVs en une partie (Régénération)                                     | 200 pièces |
| Ouvert  | Tuez 2 boss en moins de 30 s (Rayon)                                                | 400 pièces |

Moyenne : environ 800 pièces par jour, soit une demi-partie d'un joueur moyen.

### 12.3 Défis hebdomadaires (3 par semaine : 1 arme, 1 boss, 1 cumulé ou ouvert)

| Sorte | Défi                                                           | Récompense |
|---|----------------------------------------------------------------|---|
| Arme | Tuez 10 000 ennemis avec {arme}                                | 1 000 pièces |
| Arme | Tenez 40 minutes avec {arme} en {Normal / Difficile / Extrême} | Normal : 1 000 pièces ; Difficile : 1 coffre ; Extrême : 1 coffre + 1 000 pièces |
| Boss | Tuez 15 boss                                                   | 1 coffre |
| Boss | Tuez 2 boss en moins de 30 s, 5 fois (Rayon)                   | 1 500 pièces |
| Boss | Tuez 10 boss avec {pouvoir} (Explosion, Foudre, Ruée, Rayon)   | 1 coffre |
| Cumulé | Lancez {pouvoir} 150 fois                                      | 1 000 pièces |
| Cumulé | Tuez 20 000 ennemis                                            | 1 200 pièces |
| Cumulé | Jouez 10 parties                                               | 1 000 pièces |
| Ouvert | Atteignez le niveau 80 dans 5 parties                          | 1 coffre |

### 12.4 Défis permanents (24 séries de 3 paliers = 72 défis)

| Série | Palier 1 / 2 / 3                                                                                            | Profil | Favorise |
|---|-------------------------------------------------------------------------------------------------------------|---|---|
| **Maître de la Carabine, de l'Aura, du Trident, des Mines** (4 séries) | tuer 2 000 / 10 000 / 50 000 ennemis avec l'arme                                                            | M | imposée |
| **Tenue de la Carabine, de l'Aura, du Trident, des Mines** (4 séries) | tenir 8 / 40 / 100 minutes avec l'arme                                                                      | C | imposée |
| **Explosion, Foudre, Ruée, Rayon** (4 séries) | tuer 500 / 2 500 / 15 000 ennemis avec le pouvoir (Ruée et Rayon : cadenas tant qu'ils ne sont pas obtenus) | M | imposée |
| **Gel** | geler 500 / 2 500 / 10 000 ennemis                                                                          | M | imposée |
| **Régénération** | Récupérer 1 000 / 5 000 / 25 000 PVs                                                                        | M | imposée |
| **Chasseur de boss** | tuer 4 / 20 / 100 boss                                                                                      | C | ouvert |
| **Double boss** | 2 boss en moins de 30 s : 2 / 10 / 50 fois                                                                  | C | ouvert (Rayon) |
| **Touche-à-tout** | avoir joué avec 2 / 3 / 4 armes différentes                                                                 | C | variété |
| **Pouvoirs variés** | avoir lancé 3 / 5 / 6 pouvoirs différents                                                                   | C | variété |
| **Exterminateur** | tuer 5 000 / 50 000 / 200 000 ennemis                                                                       | P | ouvert |
| **Collectionneur** | ramasser 4 000 / 40 000 / 150 000 pièces                                                                    | P | ouvert |
| **Courageux** | tenir 10 minutes en Normal / Difficile / Extrême                                                            | C | ouvert |
| **Intouchable** | tenir 4 / 6 / 8 minutes en étant touché 10 fois au plus                                                     | M | ouvert (Ruée, Gel) |
| **Grimpeur** | atteindre le niveau 70 / 80 / 90                                                                            | M | ouvert |
| **Habitué** | jouer 5 / 25 / 100 parties                                                                                  | P | ouvert |

Bilan de la proposition : 12 séries M (24 coffres, 30 000 pièces), 9 séries C (54 coffres), 3 séries P (18 000 pièces) : environ **78 coffres et 48 000 pièces** à gagner une fois pour toutes, plus **31 coffres** pour les défis cachés. À titre de repère, un coffre vaut 1 000 pièces ; ce total est volontairement long à atteindre.

### 12.5 Défis cachés (rappel)

3 coffres (premier niveau 100), 8 coffres (une arme sur les 4 difficultés), 20 coffres (toutes les armes sur les 4 difficultés). Ouverture complète, jamais passée.

### 12.6 Ce que le jeu doit mesurer en plus

Ennemis tués par arme et par pouvoir ; pouvoirs lancés (par pouvoir et au total) ; ennemis touchés par un même lancer (meilleur résultat) ; ennemis gelés ; boss tués (par pouvoir) ; doubles boss ; ennemis tués dans une fenêtre de 2 minutes ; fois où le héros est touché ; pièces ramassées ; armes et pouvoirs différents utilisés (liste enregistrée) ; parties jouées ; temps de survie et niveau par partie.

## 13. Écarts et choix faits à l'implémentation

> Modifié par la spec 035 : les récompenses du jour et de la semaine non récupérées au renouvellement sont **perdues** (plus de liste `pending`).

Ce que la spec laissait ouvert ou ce qui a été précisé en codant (à relire, sans bloquer) :

- **Sens des cibles du catalogue modifié par l'utilisateur** : « Tuez N ennemis avec… », « Tenez N minutes avec… » (quotidiens, hebdomadaires et séries « Tenue ») et « Tuez N boss » sont **cumulés** sur la période (ou pour toujours, pour les permanents) ; « en une partie », « Atteignez le niveau N », « Touchez N ennemis d'un seul lancer », « tuez N ennemis en 2 minutes » et « tenir N minutes en étant touché 10 fois au plus » sont **le meilleur d'une partie** ; « Atteignez le niveau 80 dans 5 parties » compte les parties. La série **Courageux** (« tenir 10 minutes en Normal / Difficile / Extrême ») est lue comme **une seule partie** de 10 minutes ; un palier de difficulté plus haute couvre aussi les plus basses.
- **« Être touché 10 fois au plus »** : le temps retenu s'arrête à la 11e blessure (une partie de 8 minutes avec 12 blessures dont la 11e à 4 min compte 4 min), pour qu'un défi annoncé en partie reste acquis à la fin.
- **Régénération** : « Récupérer N PV » compte les PV **réellement rendus** par le pouvoir (pas ceux perdus au-delà du maximum).
- **Défi du jour de pouvoir sans tueur** : le Gel a « Gelez N ennemis », la Régénération « Récupérez N PV » ; tous les pouvoirs ont « Lancez-le N fois ».
- **Clé de la semaine** : la date de son lundi (`AAAA-MM-JJ`), qui se compare comme du texte (et non `2026-S49`).
- **Défis des périodes passées** réussis mais non récupérés : ils restent récupérables **sans limite** (`pending`), et se récupèrent par leur identifiant.
- **Onglet Permanents** : 24 cartes, l'écran **défile** (il ne peut pas tenir sans défiler) ; le titre et les onglets ne bougent pas ; les onglets Quotidiens et Hebdomadaires, la pause et le bilan tiennent sans défiler sur téléphone à l'horizontale (testé de 320 à 412 px de haut).
- **Menu** : le bouton Défis est le quatrième bouton de la rangée du bas (Boutique, Jouer, Collection, Défis), avec la même pastille « ! » que la Boutique. **Pause** : le bouton Défis est dans la rangée des réglages (Son, Musique, Plein écran), pour ne pas allonger l'écran.
- **Notification** : dans le HUD, sous la rangée des pastilles ; elle s'efface pendant une annonce de boss (ou attend sa fin) pour ne rien recouvrir, puis revient.
- **Coffres offerts** : `openFreeChests` (`src/chests.ts`), sans prix ni offre, un nombre quelconque ; le plein écran ne propose pas « Encore ». Le mode dev « Raretés d'abord » ne s'applique pas aux coffres des défis.
- **Tests** : `tests/paris.test.ts`, `tests/runstats.test.ts`, `tests/challenges.test.ts`, `tests/challengesave.test.ts` (unitaires) et le scénario `--only=challenges` de `tests/e2e/run.mjs` (huit tailles d'écran). CA17 (« un équipement adapté facilite nettement les défis ouverts ») n'a **pas** été mesuré par un robot : les cibles sont celles de l'utilisateur, qui juge ; le test vérifie seulement que ces défis existent et sont réussissables sans équipement imposé.
- **Version** : 0.11.0 → 0.12.0, entrée du journal ajoutée (sans les défis cachés ni le niveau 100). Pas de commit.
