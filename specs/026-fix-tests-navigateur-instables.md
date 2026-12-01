---
titre: Tests navigateur instables (Foudre, Ruée, géométries de la carte, joystick)
type: fix
portée: mineure
statut: implémentée
date: 2026-11-30
version-cible: aucune (test seul, livré avec la 0.10.0)
---

# Tests navigateur instables

## 1. Demande

> lance tous les tests puis commit et push si tout est ok (avec le changelog à jour)

Des contrôles échouent par intermittence ; la publication attend leur correction.

## 4. Comportement attendu

Le jeu ne change pas : seul `tests/e2e/run.mjs` change, pour mesurer au bon moment.

| Contrôle | Observé | Cause | Correction |
|---|---|---|---|
| Ruée : distance parcourue (plus de 9 unités) | 8,5 à 9,9 selon l'essai | le toucher a lieu pendant que la caméra glisse encore du menu vers la partie : le point visé varie | attendre 1,5 s après le début de la partie |
| Foudre : au moins 30 ennemis tués | 3 tués une fois | même cause | même attente |
| Carte : pas de fuite de géométries | 35 puis 49 | une géométrie n'est comptée qu'une fois dessinée ; la première mesure venait trop tôt | mesurer après quelques images, avant et après |

Une attente est aussi ajoutée avant le contrôle du Gel, qui touche l'écran de la même façon. Aucun seuil n'est modifié.

Vérifié sur une copie temporaire du test : cinq passages réussis de suite pour les pouvoirs (30 cibles, 12,0 unités), trois pour
la carte (62 puis 63 géométries). Sur 60 changements de carte, le compte reste à 62 ou 63 : il n'y a pas de fuite.

### Ajout après validation : le joystick des plateformes

Une fois les trois corrections appliquées, la suite complète a échoué deux fois sur « le joystick déplace le héros »
(iphone-15). Ce contrôle passe quand le scénario des plateformes est lancé seul (12 fois sur 12).

- **Observé** : après les longs parcours, pendant le glisser, la page ne reçoit **aucun** événement tactile, alors que le jeu
  tourne et que rien ne recouvre le terrain. La page ne peut pas bloquer ces événements : le défaut vient du navigateur de
  test. Le code du joystick n'a pas changé depuis la 0.9.1.
- **Cause précise** : non identifiée (aucune paire de scénarios ne la reproduit).
- **Correction** : ouvrir un **onglet neuf** avant le scénario des plateformes. Aucun contrôle ni seuil modifié.
- **Vérifié** sur une copie : la suite complète passe tous les contrôles (1354), plateformes et tablettes comprises ; une erreur
  de fermeture introduite par la correction a ensuite été réparée et revérifiée sur les plateformes.

## 5. Critères d'acceptation

- [x] CA1 : la suite complète et le scénario `decor` passent.
- [x] CA2 : aucun seuil n'est modifié, le jeu est inchangé.

## 11. Validation

- **Validée par l'utilisateur le** : 2026-11-30
- **Remarques de l'utilisateur** : « validé » ; ajout du joystick validé le 2026-12-01 (« validé »)
