---
titre: Classement en ligne des meilleurs temps, par difficulté
type: feature
portée: complète
statut: reportée
date: 2026-11-26
version-cible: à fixer au commit (nouvelle fonctionnalité visible : feature = mineure)
---

# Classement en ligne des meilleurs temps, par difficulté

## 1. Demande

> Est ce qu'il serait possible de mettre en place un leaderboard avec les meilleurs temps pour chaque difficulté ?
>
> Commençons par le classement des joueurs. Je voudrais implémenter l'option B, la A ne m'est pas utile. Il faudrait définir son pseudo. Pas de vérification pour l'instant. Pour l'hébergement, est ce que ça se fait gratuitement ?

(« Option B » : un classement **en ligne**, avec tous les joueurs, par opposition à des records seulement locaux.)

## 2. Contexte et problème

- **Aujourd'hui** : un seul record global de temps de survie (`save.bestTime`, `src/meta.ts`), affiché par la pastille 🏆 du menu et par « Nouveau record ! » dans le bilan. Rien n'est partagé, et rien n'est conservé par difficulté.
- **Le jeu est un site statique** (GitHub Pages, `public/`, `src/`) : il n'a pas de serveur. Un classement partagé en demande un, ne serait-ce qu'un tout petit.
- **La politique de confidentialité** (`public/confidentialite.html`) affirme que le jeu ne collecte rien. Un classement avec pseudo la rend fausse : elle doit être réécrite **avant** la mise en ligne (règle du projet, `CLAUDE.md`).
- **Contraintes du projet** : poste d'entreprise, aucun logiciel à installer (seulement des paquets npm locaux) ; aucune autre dépendance que Three.js, TypeScript, Vite et Vitest ; les crédits ne contiennent ni le nom du propriétaire ni le lien du dépôt.
- **Pas de vérification des temps pour l'instant** (décision de l'utilisateur) : le navigateur envoie le temps, le serveur le croit. Tout joueur techniquement à l'aise peut donc envoyer un faux temps.

## 3. Objectif et hors périmètre

- **Objectif** : chaque joueur choisit un pseudo ; ses meilleurs temps de survie sont envoyés à un classement partagé ; un écran **« Classement »** montre, pour chacune des 4 difficultés, les meilleurs temps de tous les joueurs et la place du joueur.
- **Hors périmètre** :
  - la vérification des temps contre la triche (voir 6, « Évolution ») ;
  - un compte, un mot de passe, une adresse électronique ;
  - classer autre chose que le temps (niveau, ennemis tués, boss, or) ;
  - un classement par arme ou par héros ;
  - des records locaux sans connexion (l'utilisateur n'en veut pas) ;
  - de la modération manuelle d'un back-office (suppression au cas par cas par l'utilisateur, hors du jeu).

## 4. Comportement attendu

### 4.1 Le pseudo

- Le joueur le choisit dans l'écran « Classement » (champ « Votre pseudo » et bouton « Enregistrer »). Sans pseudo, **rien n'est envoyé** : on peut consulter le classement mais pas y figurer.
- **Règles** : 3 à 16 caractères ; lettres (accents compris), chiffres, espace, tiret et tiret bas ; pas d'espace au début ni à la fin, pas plusieurs espaces de suite. Les pseudos ne sont **pas uniques** : deux joueurs peuvent avoir le même.
- **Liste de mots interdits** simple (insultes courantes) appliquée par le jeu **et** par le serveur ; un pseudo refusé affiche « Ce pseudo n'est pas accepté, choisissez-en un autre ».
- Un texte rappelle : « Pas de vrai nom, pas d'informations personnelles : le pseudo sera visible de tous. »
- Le pseudo se **change à tout moment** : les temps déjà envoyés prennent le nouveau pseudo.
- Il est conservé dans la sauvegarde du jeu (avec un identifiant de joueur anonyme, voir 4.2), donc dans l'export et l'import.

### 4.2 Envoi des temps

- À la fin d'une partie, si un pseudo est défini, le jeu envoie **le temps de survie, la difficulté jouée** et l'identifiant anonyme du joueur.
- L'**identifiant du joueur** est un nombre aléatoire créé au premier envoi et conservé dans la sauvegarde. Il ne sort jamais dans le classement ; il sert seulement à reconnaître les temps d'un même joueur, à changer son pseudo et à supprimer ses données.
- Le serveur ne garde que **le meilleur temps de chaque joueur pour chaque difficulté** : un temps moins bon ne remplace pas l'ancien.
- **Jamais envoyé** : les parties du mode dev ou de départ personnalisé (`Run.customStart`), les parties lancées avec `?debug`, les parties de moins de 10 secondes.
- **Sans connexion ou si le serveur ne répond pas** : le jeu continue normalement, le bilan indique « Classement indisponible » ; le meilleur temps non envoyé est mémorisé et renvoyé à la partie suivante.
- Le bilan indique, quand l'envoi réussit, la place du joueur dans la difficulté jouée (« 12ᵉ sur 340 ») et « Nouveau record personnel ! » si le temps améliore le meilleur du joueur (en remplacement de « Nouveau record ! », qui reste pour le record global actuel du menu).

### 4.3 L'écran « Classement »

- Un **bouton « Classement »** (pastille avec une icône de podium, dessinée en SVG) dans la rangée des pastilles du menu ; il ouvre l'écran.
- **Quatre onglets** : Facile, Normal, Difficile, Extrême (même icônes que les difficultés). L'onglet ouvert par défaut est la difficulté choisie au menu.
- **Liste** : les 20 meilleurs temps de la difficulté ; colonnes **rang, pseudo, temps** (mm:ss). La ligne du joueur est mise en valeur ; si le joueur est classé au-delà de la 20ᵉ place, sa ligne s'ajoute en bas avec son rang réel.
- **Pied** : champ du pseudo (4.1), bouton « Supprimer mes données » (4.5), bouton « Retour ».
- **États** : « Chargement… », « Classement indisponible, réessayez plus tard » (avec un bouton « Réessayer »), « Aucun temps pour l'instant » (difficulté vide).
- **À l'horizontale sur téléphone** : l'écran tient sans défiler (en-tête, onglets, pied fixes) ; seule la **liste** défile à l'intérieur de son cadre (comme la liste des crédits).
- Les textes de l'écran n'ont pas d'ombre portée (règle du projet) et les icônes sont des SVG dessinés.

### 4.4 Le service en ligne

- Un petit service hébergé **gratuitement** (voir 6) reçoit les temps et sert le classement. Il expose deux appels : **envoyer un temps** et **lire le classement d'une difficulté** (top 20 + place d'un joueur), plus **supprimer les données d'un joueur**.
- Il vérifie seulement la forme des données : difficulté connue, temps entier entre 10 secondes et 2 heures, pseudo conforme (4.1), identifiant de joueur bien formé. **Aucune autre vérification** (décision de l'utilisateur).
- Il limite la fréquence des envois par adresse pour éviter le bourrage (par exemple 30 envois par heure) ; au-delà, il refuse sans casser le jeu.
- Il n'accepte les appels qu'avec les **adresses du jeu** (site publié et serveur de développement) pour les navigateurs (CORS).

### 4.5 Vie privée et suppression

- **Ce qui est conservé** : pseudo, meilleur temps par difficulté, date, identifiant de joueur anonyme. Rien d'autre : ni nom, ni courriel, ni appareil. (L'adresse réseau passe par le fournisseur d'hébergement comme pour tout site ; le service ne la garde pas dans ses données.)
- **« Supprimer mes données »** efface du serveur tous les temps et le pseudo associés à l'identifiant du joueur, puis le jeu oublie le pseudo. Une confirmation est demandée.
- **La politique de confidentialité est réécrite** avant la mise en ligne : elle décrit ces données, leur utilité, leur visibilité (pseudo et temps publics), leur suppression, et le service d'hébergement utilisé. Le texte « le jeu ne collecte rien » est remplacé par « le jeu ne collecte rien tant que vous ne choisissez pas de pseudo ». Les crédits restent sans nom ni lien de dépôt.

## 5. Critères d'acceptation

- [ ] **CA1** : un joueur sans pseudo peut ouvrir et lire le classement mais aucun temps n'est envoyé.
- [ ] **CA2** : les règles du pseudo (longueur, caractères, espaces, mots interdits) sont appliquées par le jeu et par le serveur, avec des messages clairs ; un pseudo invalide n'est pas enregistré.
- [ ] **CA3** : à la fin d'une partie avec pseudo, le temps est envoyé avec la bonne difficulté ; le serveur garde le meilleur temps par joueur et par difficulté et ignore un temps moins bon.
- [ ] **CA4** : les parties du mode dev ou de départ personnalisé, les parties `?debug` et les parties de moins de 10 s ne sont jamais envoyées.
- [ ] **CA5** : sans réseau ou si le service est en panne, le jeu continue ; le bilan l'indique et le temps non envoyé est renvoyé à la partie suivante ; aucune erreur dans la console.
- [ ] **CA6** : l'écran « Classement » affiche, par difficulté, le top 20 (rang, pseudo, temps), la ligne du joueur mise en valeur ou ajoutée en bas avec son rang ; états chargement, indisponible, vide ; les quatre onglets fonctionnent.
- [ ] **CA7** : changer de pseudo met à jour les temps déjà envoyés ; « Supprimer mes données » les efface et le jeu oublie le pseudo.
- [ ] **CA8** : le service rejette les données mal formées (difficulté inconnue, temps hors limites, pseudo invalide, identifiant mal formé) et limite la fréquence des envois par adresse.
- [ ] **CA9** : le service n'accepte que les origines du jeu ; l'identifiant de joueur n'apparaît jamais dans les réponses de lecture.
- [ ] **CA10** : l'écran tient sans défiler à l'horizontale de 320 à 412 px de haut (liste défilante dans son cadre) et ses textes restent dans leurs cadres ; ses textes n'ont pas d'ombre ; la sauvegarde exportée contient le pseudo et l'identifiant et les restaure à l'import.
- [ ] **CA11** : la politique de confidentialité décrit la collecte du pseudo et des temps, leur suppression et l'hébergeur ; elle reste lisible dans le jeu et les crédits n'ont ni nom ni lien de dépôt.

## 6. Conception

### Hébergement gratuit (recommandé)

**Cloudflare Workers + base D1** (offre gratuite, **sans carte bancaire**) :
- D1 gratuit : 5 millions de lignes lues par jour, 100 000 lignes écrites par jour, 5 Go au total et 500 Mo par base. Depuis le 1ᵉʳ septembre 2026, au-delà des quotas gratuits les requêtes **échouent** au lieu d'être facturées : pas de surprise de facture, et le jeu continue sans classement (CA5).
- Un Worker gratuit gère les appels HTTP (environ 100 000 requêtes par jour sur l'offre gratuite : à confirmer sur la page officielle au moment de la mise en place).
- Le projet ne s'endort pas (contrairement à Supabase gratuit, dont les projets se mettent en pause après une semaine sans activité).
- Le jeu reste sur GitHub Pages, gratuit.
- Pour un jeu de cette taille, les quotas sont très larges : à titre d'ordre de grandeur, 1 000 parties par jour représentent environ 1 000 écritures et quelques dizaines de milliers de lectures.

### Architecture

- **Code serveur** dans un dossier `server/` du dépôt (hors du jeu publié) : `server/classement.js` (le Worker : routes, validation, limitation de fréquence) et `server/schema.sql` (une table `scores(player_id, name, difficulty, seconds, updated_at)` avec clé `(player_id, difficulty)`, et un index `(difficulty, seconds DESC)`). La logique de validation est écrite en **fonctions pures** (pseudo, temps, difficulté) partagées par le jeu et le serveur (`src/leaderboard-rules.ts`), pour la tester sous Node.
- **Client** dans `src/leaderboard.ts` : `submitScore`, `fetchBoard`, `renameMe`, `deleteMe`, avec délai d'attente de 6 s, sans bibliothèque (`fetch`). L'adresse du service est une constante (`LEADERBOARD_URL`), publique par nature, pas un secret.
- **Interface** : nouvel écran dans `index.html` (`#overlay-leaderboard`), `src/ui.ts` (onglets, liste, pseudo), `src/style.css`. Nouvelle icône SVG « podium » (`src/icons.ts`, règle des icônes).
- **Sauvegarde** (`src/meta.ts`) : `player: { name: string; id: string }` (vide par défaut), nettoyé dans `sanitizeSave` ; `pendingScores: Record<difficulté, secondes>` pour les envois à refaire.
- **Jeu** (`src/game.ts`) : à la fin d'une partie (`finishRun`), si les conditions de 4.2 sont réunies, `submitScore` est appelé sans bloquer l'écran de fin ; le bilan affiche le rang à l'arrivée de la réponse.
- **Service worker** (`public/sw.js`) : les appels du service passent directement au réseau (jamais mis en cache).
- **Confidentialité** : `public/confidentialite.html` réécrite (CA11) ; mention dans le README.
- **Mise en place par l'utilisateur** (je ne peux pas créer un compte à sa place) : un compte Cloudflare gratuit, une base D1 et un Worker créés depuis le tableau de bord (copier-coller du code de `server/`), puis l'adresse du Worker à me donner. Pas d'installation sur le poste : `server/README.md` donnera les étapes. Si l'utilisateur préfère l'outil en ligne de commande (`wrangler`, paquet npm local), c'est possible mais ce serait une dépendance de développement de plus.
- **Alternatives écartées** :
  - **Supabase** : gratuit mais le projet se met en pause après une semaine sans activité (le classement disparaîtrait par intermittence) ;
  - **Firebase / Firestore** : gratuit (50 000 lectures et 20 000 écritures par jour), mais un compte Google est nécessaire, la facturation peut se déclencher au-delà des quotas, et l'outil est plus lourd ;
  - **GitHub (issues, discussions, API)** comme base : tout le monde peut écrire dans une API publique sans jeton, et le jeton nécessaire ne peut pas être caché dans un site statique ;
  - **service d'un tiers dédié aux classements de jeu** : dépendance à un fournisseur et à ses conditions.

### Évolution (hors de cette spec)

- **Vérification des temps** : plausibilité (temps cohérent avec le niveau atteint et les ennemis tués), puis signature des parties. À étudier quand la triche posera problème.
- **Modération** : suppression manuelle d'un pseudo depuis le tableau de bord du service.

## 7. Plan de test

| Critère | Test | Où |
|---|---|---|
| CA1, CA4 | aucun envoi sans pseudo, en mode dev, avec `?debug`, sous 10 s | `tests/leaderboard.test.ts` |
| CA2, CA8 | règles pures : pseudo (limites, caractères, espaces, mots interdits), temps, difficulté, identifiant | `tests/leaderboard.test.ts` |
| CA3, CA7, CA8, CA9 | logique du service (fonctions pures + base simulée en mémoire) : meilleur temps conservé, renommage, suppression, limitation de fréquence, origine refusée, identifiant absent des réponses | `tests/leaderboard-server.test.ts` |
| CA5 | client : délai dépassé, erreur réseau, réponse invalide ; renvoi du temps en attente | `tests/leaderboard.test.ts` |
| CA6, CA10 | écran : onglets, listes, états, ligne du joueur, pseudo, suppression, sans défilement à 320 à 412 px, pas d'ombre de texte (service simulé dans la page par un jeu de données fixe, aucun accès réseau) | `tests/e2e/run.mjs` (nouveau scénario `--only=classement`, `--only=fit` étendu) |
| CA10 | export et import de la sauvegarde avec pseudo et identifiant ; nettoyage de données invalides | `tests/meta.test.ts` |
| CA11 | la politique de confidentialité cite le pseudo, les temps, la suppression, l'hébergeur ; les crédits sans nom ni lien de dépôt | `tests/privacy.test.ts`, `tests/credits.test.ts` |

Aucun test ne contacte le vrai service : les tests de bout en bout interceptent `fetch` dans la page, comme ils le font déjà pour les API du navigateur (`platformShims`).

## 8. Points d'attention du projet

- [x] Mobile à l'horizontale : écran sans défilement de la page (liste défilante dans son cadre), textes dans leurs cadres (tests `fit`, `texts`)
- [x] Sauvegarde : `player` et `pendingScores` nettoyés dans `sanitizeSave`
- [ ] Aléatoire : l'identifiant du joueur utilise le hasard du navigateur (`crypto.getRandomValues`), pas `src/rng.ts` (qui est réservé à la simulation)
- [x] Icône : un SVG dessiné (podium), pas d'emoji ; jetons `{nom}` dans les textes
- [x] Confidentialité : **elle change** : `public/confidentialite.html` est réécrite avant la mise en ligne ; `LICENSE` inchangé
- [x] Le niveau 100 (mode Légende) n'est jamais mentionné dans le journal des nouveautés
- [x] Pas d'ombre de texte sur les nouveaux textes
- [x] Pas d'installation de logiciel : seul un compte et des réglages en ligne sont nécessaires

## 9. Questions ouvertes

**Statut : reportée (2026-11-26).** L'utilisateur mettra en place l'hébergement (compte Cloudflare gratuit, base D1, Worker) **plus tard** : « Je le ferai, plus tard ». Tant que le service n'existe pas, il n'y a rien à brancher et aucun code n'est écrit.

- **Ce qui reste à faire pour la reprendre** : (1) l'utilisateur crée le compte Cloudflare, la base D1 et le Worker (pas à pas dans `server/README.md`, à écrire à la reprise) ; (2) il répond aux questions Q2 à Q7 ci-dessous (ou dit « tout comme proposé ») ; (3) il dit « validé » ; (4) la spec passe en `validée` et le code est écrit.
- **Réponse déjà donnée** : Q1 (hébergement) : l'utilisateur accepte de le mettre en place lui-même, plus tard. Cloudflare Workers + D1 reste la recommandation ; il n'a pas encore confirmé ce choix ni répondu à la question sur l'accès au tableau de bord depuis son poste.
- **À revérifier à la reprise** : les quotas gratuits de Cloudflare (D1 et Workers), qui peuvent avoir changé.

- **Q1 — Hébergement** : Cloudflare Workers + D1, gratuit et sans carte bancaire, comme décrit en 6 ? Cela suppose que vous créiez un compte Cloudflare (adresse à votre choix, de préférence une adresse dédiée au jeu et pas votre adresse professionnelle) et que vous copiiez le code du Worker dans le tableau de bord. Le tableau de bord est-il accessible depuis votre poste ? (Sinon, il faudra le faire depuis un autre appareil.)
- **Q2 — Ce qui est classé** : le **temps de survie**, un temps par joueur et par difficulté, sans arme ni héros affichés. D'accord ?
- **Q3 — Pseudo** : 3 à 16 caractères, lettres, chiffres, espace, tiret et tiret bas, non unique, liste de mots interdits simple. Convient-il ? Voulez-vous une longueur maximale différente ?
- **Q4 — Place dans le menu** : une pastille « podium » dans la rangée du haut (à côté du record 🏆, de la musique, du son…). D'accord, ou préférez-vous un autre endroit (par exemple à côté de la Collection) ?
- **Q5 — Taille du classement** : top 20 par difficulté. Convient-il ?
- **Q6 — Anonymat** : identifiant aléatoire conservé dans la sauvegarde, sans compte. Si le joueur efface sa sauvegarde sans l'avoir exportée, il perd son identifiant et ses anciens temps restent sous l'ancien pseudo. C'est accepté pour cette première version ?
- **Q7 — Limitation de fréquence** : 30 envois par heure et par adresse. Suffisant ?

## 10. Livraison

- **Type de commit** : `feat`
- **Version** : à fixer au commit (voir les specs 001 à 005, non commitées)
- **Journal des nouveautés** : « Nouveau : un classement en ligne des meilleurs temps pour chaque difficulté. Choisissez un pseudo pour y figurer. » (sans le niveau 100)
- **Docs à mettre à jour** : README (classement, service, mise en place), CLAUDE.md (règles : service en ligne, confidentialité, pseudo, aucun envoi en mode dev), `public/confidentialite.html`, `server/README.md` (mise en place du service, par l'utilisateur)
- **Ordre de mise en ligne** : (1) le service et sa base, créés par l'utilisateur ; (2) la politique de confidentialité ; (3) le jeu.

## 11. Validation

- **Validée par l'utilisateur le** : — (non validée ; reportée)
- **Remarques de l'utilisateur** : « Je le ferai, plus tard, modifie le statut en fonction » (à propos de la mise en place de l'hébergement).
