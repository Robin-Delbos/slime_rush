---
titre: Rythme des améliorations en partie (une carte sur deux) et bonus de dégâts ensuite
type: feature
portée: complète
statut: implémentée
date: 2026-11-25
version-cible: à fixer au commit (changement d'équilibre visible pour le joueur : feature = mineure)
---

# Rythme des améliorations en partie (une carte sur deux) et bonus de dégâts ensuite

## 1. Demande

> Je voulais dire, est ce qu'il ne faudrait pas espacés les améliorations gagnées pendant la partie jusqu'au niveau 60 donc quasiment 1 toutes les 2 niveaux ? L'idée de gagner un bonus de 1% de dégat en plus des 10% de pv ensuite est bien. Qu'en penses tu ?
>
> Oui écris la spec 005

(Avis rendu avant la spec : la règle « carte à chaque niveau jusqu'au niveau 6, puis aux niveaux pairs » ; bonus de +1 % de dégâts par niveau une fois les cartes épuisées, additif sur les dégâts de base.)

## 2. Contexte et problème

- **Rythme actuel** : le niveau suivant coûte `4 + 3,5 × niveau` points d'XP (`xpForLevel`, `src/run.ts`) alors que le nombre d'ennemis et leur valeur augmentent avec le temps. Un niveau arrive donc **toutes les 5 à 7 secondes** pendant toute la partie (estimation par calcul, en supposant que le héros tue tout ce qui apparaît).
- **Cartes** : chaque niveau propose 3 cartes tant qu'il reste quelque chose à améliorer (`rollUpgrades`). Le total est de **27 cartes** : 22 pour les 5 bonus passifs (4 + 5 + 6 + 3 + 4 niveaux) et 5 pour l'arme choisie (niveaux 2 à 6). Elles sont donc **toutes tombées avant 3 minutes** (niveau 28), une toutes les 6 secondes environ ; ensuite, un niveau ne rend plus que 10 % de PV (`LEVEL_HEAL`) et plus rien n'est proposé.
- **Ce que veut le joueur** : moins d'interruptions pour choisir, une progression plus étalée, une fin de partie toujours fluide, et un petit gain à chaque niveau une fois les cartes épuisées.
- **Risque** : deux fois moins de cartes dans les premières minutes affaiblit le héros là où les débutants meurent le plus ; il faut le mesurer (voir 4.3 et 7).

## 3. Objectif et hors périmètre

- **Objectif** : étaler les 27 cartes sur environ 5 minutes (une carte tous les deux niveaux après un début identique à l'actuel), et donner +1 % de dégâts à chaque niveau une fois les cartes épuisées.
- **Hors périmètre** :
  - la courbe d'XP (`xpForLevel`), l'apparition des ennemis, les gains d'or et les prix de la boutique ;
  - le contenu des cartes (nombre de niveaux des bonus passifs, niveaux de l'arme) : le total reste 27 (voir Q4) ;
  - l'écran de choix de niveau lui-même (cartes, mise en page) ;
  - le mode Légende : son déclenchement et ses règles ne changent pas (le niveau 100 n'est jamais cité dans le journal).

## 4. Comportement attendu

### 4.1 Quand une carte est proposée

À chaque montée de niveau, le niveau atteint décide :

| Niveau atteint | Carte ? | Soin de 10 % |
|---|---|---|
| 2 à 6 | **oui, à chaque niveau** | oui |
| 7, 9, 11… (impairs) | non | oui |
| 8, 10, 12… (pairs) | **oui** | oui |

- Une carte n'est proposée que s'il reste quelque chose à améliorer (comme aujourd'hui). Avec 27 cartes, elles sont épuisées au niveau **50** (5 cartes aux niveaux 2 à 6, puis 22 aux niveaux pairs de 8 à 50).
- Le choix proposé reste de 3 cartes tirées au hasard dans ce qui reste (inchangé).

### 4.2 Le bonus de dégâts une fois les cartes épuisées

- À partir du premier niveau sans carte **parce qu'il n'y a plus rien à améliorer** (niveau 51 avec les 27 cartes, ou plus tôt si une carte est ignorée par un test ou le mode dev), **chaque niveau donne +1 % de dégâts**, en plus du soin de 10 %.
- Le bonus est **additif sur les dégâts de base** : après `n` niveaux de bonus, les dégâts valent `1 + 0,01 × n` fois ce qu'ils étaient (50 niveaux de bonus : +50 %). Il se cumule avec les cartes, la boutique, les amulettes et le mode Légende sans les remplacer.
- Les niveaux impairs **avant** l'épuisement des cartes ne donnent **pas** de bonus (seulement le soin) : le bonus est la compensation de la fin de partie, pas un complément du début.
- Un petit texte flottant **« +1 % dégâts »** s'affiche au-dessus du héros à chaque bonus (même style que les autres textes flottants), pour que le joueur le voie.

### 4.3 Équilibre

Pas de test de calibrage automatique (décision de l'utilisateur, Q5) : c'est lui qui vérifiera le rythme et la difficulté du début de partie en jouant. Si le début est trop dur, la règle de départ s'ajuste (par exemple une carte à chaque niveau jusqu'au niveau 8 au lieu de 6) : une seule constante.

## 5. Critères d'acceptation

- [x] **CA1** : les niveaux 2 à 6 proposent une carte, les niveaux impairs de 7 à 49 n'en proposent pas, les niveaux pairs de 8 à 50 en proposent une (tant qu'il reste des cartes).
- [x] **CA2** : les 27 cartes sont toutes proposées, jamais plus de 27, la dernière au niveau 50 (avec un héros qui prend toujours la première carte, sans tirage particulier).
- [x] **CA3** : le soin de 10 % PV a toujours lieu à chaque niveau, avec ou sans carte.
- [x] **CA4** : à partir du niveau 51 (cartes épuisées), chaque niveau ajoute 1 % de dégâts de base ; avant, aucun bonus ; le bonus est additif (après 10 niveaux : +10 % des dégâts de base) et ne change aucune autre caractéristique.
- [x] **CA5** : le bonus se combine sans erreur avec les cartes de dégâts, la boutique, les amulettes et le mode Légende (les dégâts reviennent à leur valeur exacte à la fin de la Légende).
- [x] **CA6** : un texte flottant « +1 % dégâts » s'affiche à chaque niveau de bonus et seulement à ce moment-là.
- [x] **CA7** : le mode dev (niveau de départ avec « améliorations auto ») donne le nombre de cartes et le bonus correspondant au niveau choisi (par exemple niveau 30 : 5 + 12 = 17 cartes, aucun bonus ; niveau 70 : 27 cartes et 20 niveaux de bonus).
- [x] **CA8** : (supprimé : pas de test de calibrage, l'utilisateur vérifie le rythme en jeu.)
- [x] **CA9** : une fois une carte choisie ou un bonus donné, rien ne change dans l'écran de choix (cartes, mise en page) ni dans les écrans à tenir sans défiler.

## 6. Conception

- **Règle des cartes** (`src/run.ts`) : une fonction pure `offersCard(level)` (`level <= 6 || level % 2 === 0`) et deux constantes (`CARD_EVERY_LEVEL_UNTIL = 6`, intervalle 2). Dans la montée de niveau, les cartes ne sont tirées que si `offersCard(level)` et qu'il reste des cartes ; sinon, soin seulement (ou bonus, voir ci-dessous). Le niveau 100 (mode Légende) garde son traitement actuel.
- **Cartes restantes** (`src/upgrades.ts`) : une fonction déterministe `hasUpgradesLeft(levels)` (sans tirage au hasard, pour ne pas consommer l'aléatoire) qui dit s'il reste au moins une carte ; `rollUpgrades` est inchangé.
- **Bonus** (`src/run.ts`) : un compteur `levelBonus` (remis à 0 à chaque partie) ; quand `!offersCard(level)` ou quand aucune carte ne peut être proposée **et** que `!hasUpgradesLeft`, le niveau ajoute 1 au compteur et applique `stats.damage *= (1 + 0,01 × n) / (1 + 0,01 × (n − 1))` (équivalent à un multiplicateur additif `1 + 0,01 × n`, qui se compose proprement avec les autres `*=` et avec la Légende). Événement `onLevelBonus(percent)` pour l'affichage.
- **Affichage** (`src/game.ts`) : `onLevelBonus` pose un texte flottant « +1 % dégâts » au-dessus du héros (`effects.floater`), couleur du soin ou de l'or, sans son ni arrêt du jeu.
- **Mode dev** (`grantUpgrades`) : donne le nombre de cartes de la règle jusqu'au niveau de départ (au plus 27) puis applique le bonus pour les niveaux suivants, au lieu de `niveau − 1` cartes.
- **README** (section « Boutique et partie ») : décrire la règle des cartes et le bonus.
- **Alternatives écartées** :
  - ralentir la courbe d'XP : change le rythme des niveaux, du soin, des boss et de l'or, bien au-delà de la demande ;
  - une carte chaque niveau jusqu'à 10 : à garder en réserve si la simulation montre un début trop dur ;
  - un bonus composé (+1 % de l'ensemble à chaque niveau) : 1,01^50 = +64 %, trop fort et moins lisible ;
  - ajouter 3 cartes pour aller jusqu'au niveau 60 : du contenu en plus pour un gain de 10 niveaux (voir Q4).

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1 | `offersCard` pour les niveaux 1 à 100 ; montée de niveaux simulée : niveaux avec carte | `tests/run.test.ts` |
| CA2 | un héros qui prend toujours la première carte reçoit 27 cartes, la dernière au niveau 50 | `tests/run.test.ts` |
| CA3 | soin de 10 % à chaque niveau (avec et sans carte) | `tests/run.test.ts` |
| CA4, CA5 | bonus à partir du niveau 51, additif, compatible Légende et améliorations de dégâts | `tests/run.test.ts` |
| CA6 | événement de bonus émis aux seuls niveaux de bonus (le texte flottant en découle) | `tests/run.test.ts` (événement) ; pas de test e2e : le bonus n'arrive qu'au niveau 51, trop loin pour un scénario sans nouveau raccourci de débogage |
| CA7 | mode dev : cartes et bonus d'un niveau de départ | `tests/dev.test.ts` |
| CA8 | supprimé (voir Q5) | — |
| CA9 | écran de choix et écrans contraints inchangés | `--only=fit` |

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : tout tient sans défiler (test `fit`)
- [ ] Sauvegarde : aucune donnée nouvelle (le compteur de bonus est propre à la partie)
- [x] Aléatoire uniquement via `src/rng.ts` ; `hasUpgradesLeft` ne tire rien (le tirage des cartes reste celui de `rollUpgrades`) ; rien de coûteux dans la boucle de jeu
- [ ] Icône : aucune nouvelle icône
- [ ] Confidentialité : aucune collecte ajoutée
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés

## 9. Questions ouvertes

- **Q1 (résolue : OK) — Règle de départ** : carte à **chaque niveau jusqu'au niveau 6**, puis aux **niveaux pairs**. Convient-il, ou voulez-vous un autre départ (par exemple jusqu'au niveau 10), ou aucune exception (seulement les niveaux pairs dès le niveau 2) ? La simulation de calibrage (4.3) tranchera si c'est trop dur.
- **Q2 (résolue : OK) — Bonus** : +1 % de dégâts de base par niveau, **additif**, **seulement une fois les cartes épuisées** (niveau 51 et plus). Pas de bonus sur les niveaux impairs avant ce moment. D'accord ?
- **Q3 (résolue : OK) — Retour visuel** : un texte flottant « +1 % dégâts » au-dessus du héros à chaque bonus. D'accord, ou préférez-vous un autre signal (ou aucun) ?
- **Q4 (résolue : ne rien ajouter) — Nombre de cartes** : garder 27 cartes (épuisées au niveau 50), ou en ajouter environ 3 pour aller jusqu'au niveau 60 comme dans votre demande (par exemple un niveau de plus sur 3 bonus passifs) ? Je recommande de **ne rien ajouter**, mais la règle des niveaux pairs permet les deux.
- **Q5 (résolue : pas de test de calibrage) — Calibrage** : l'utilisateur testera lui-même en jeu.

### Écarts constatés à l'implémentation

- **CA6** : vérifié au niveau de l'événement (`onLevelBonus`, test unitaire) ; le texte flottant (`.floater.bonus`, orange, 19 px) n'est pas vu en e2e.
- **Tests existants adaptés** : le mode dev à un niveau de départ donné (`tests/dev.test.ts`, 9 cartes au niveau 12 au lieu de 12) et le niveau suivant la Légende (le niveau 101 est impair, donc sans carte ; `tests/run.test.ts`).
- **Mode dev** : `grantUpgrades` reçoit maintenant le niveau d'arrivée (au lieu du nombre d'améliorations) et rejoue la règle niveau par niveau.
- Tests e2e lancés : `desktop`, `fit` (ils montent des niveaux en jeu).

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit (voir les specs 001 à 004, non commitées)
- **Journal des nouveautés** : « Changé : les améliorations arrivent un peu moins souvent après le début de la partie (un niveau sur deux), et chaque niveau gagné ensuite augmente vos dégâts de 1 %. » (sans le niveau 100)
- **Docs à mettre à jour** : README (règle des cartes et bonus), CLAUDE.md (une ligne : rythme des cartes, `offersCard`, compteur de bonus)

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-25
- **Remarques de l'utilisateur** : « Q1 OK, Q2 OK, Q3 OK, Q4 Ne rien ajouter, Q5 Pas de test de calibrage, je testerai moi même en jeu. Validé »
