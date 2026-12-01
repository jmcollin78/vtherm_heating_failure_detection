# Tasks

## 1. Métadonnées et dépendances

- [x] 1.1 Porter `requirements` de `vtherm_api>=0.5.0` à `vtherm_api>=0.13.1` dans `custom_components/vtherm_heating_failure_detection/manifest.json`
- [x] 1.2 Passer `version` à `1.0.0` dans `custom_components/vtherm_heating_failure_detection/manifest.json`
- [x] 1.3 Passer `version` à `1.0.0` dans `pyproject.toml`
- [x] 1.4 Porter `vtherm_api>=0.13.1` dans `requirements_test.txt`
- [x] 1.5 Aligner la version minimale annoncée dans `README.md` (ligne des prérequis) sur `0.13.1`
- [x] 1.6 Aligner la version minimale annoncée dans `README-fr.md` sur `0.13.1`

## 2. Valeurs par défaut

- [x] 2.1 Remplacer les littéraux `0.8`, `0.0`, `0.0`, `30` de `HeatingFailureManager.__init__` par les constantes `DEFAULT_HEATING_PERCENT_THRESHOLD`, `DEFAULT_COOLING_PERCENT_THRESHOLD`, `DEFAULT_TEMPERATURE_DELTA` et `DEFAULT_DELAY_MINUTES`
- [x] 2.2 Corriger le tableau des options de `README.md` : `0.9` / `0.0` / `0.5` / `15`
- [x] 2.3 Corriger le tableau des options de `README-fr.md` : `0.9` / `0.0` / `0.5` / `15`
- [x] 2.4 Vérifier qu'aucune autre valeur par défaut n'est codée en dur dans le gestionnaire

## 3. Suivi séparé par type de panne

- [x] 3.1 Introduire une structure de suivi par type de panne portant l'instant de début, la température de référence, l'instant de dernière mesure et l'état de la période
- [x] 3.2 Remplacer `_baseline_temperature` partagée par une référence propre au chauffage et une propre au refroidissement
- [x] 3.3 Adapter `_check_heating` pour n'écrire que la référence de chauffage
- [x] 3.4 Adapter `_check_cooling` pour n'écrire que la référence de refroidissement
- [x] 3.5 Scinder `_reset` en une remise à zéro par type et une remise à zéro globale
- [x] 3.6 Faire émettre à la remise à zéro globale un événement de fin pour chaque panne effectivement active
- [x] 3.7 Vérifier que `_tracking_info` lit la référence du type demandé

## 4. Détection en mode refroidissement

- [x] 4.1 Remplacer le test `vtherm_hvac_mode == "heat"` par une évaluation des deux suivis lorsque le mode vaut `heat` ou `cool`
- [x] 4.2 Vérifier que les modes `dry`, `fan_off`, `off` et `auto` ne démarrent aucun suivi
- [x] 4.3 Documenter l'élargissement dans `README.md` et `README-fr.md`

## 5. Traductions

- [x] 5.1 Ajouter les étapes `global` et `thermostat_options` dans `translations/cs.json`
- [x] 5.2 Ajouter la clé `entity.binary_sensor.heating_failure_state` dans `translations/cs.json`
- [x] 5.3 Ajouter les étapes `global` et `thermostat_options` dans `translations/de.json`
- [x] 5.4 Ajouter la clé `entity.binary_sensor.heating_failure_state` dans `translations/de.json`
- [x] 5.5 Ajouter les étapes `global` et `thermostat_options` dans `translations/pl.json`
- [x] 5.6 Ajouter la clé `entity.binary_sensor.heating_failure_state` dans `translations/pl.json`
- [x] 5.7 Ajouter un test vérifiant que chaque catalogue possède les mêmes clés que `en.json`
- [x] 5.8 Aligner la liste des langues documentée dans `README.md` et `README-fr.md` sur les catalogues réellement présents

## 6. Tests

- [x] 6.1 Ajouter un test de panne de refroidissement en mode `cool` avec montée anormale
- [x] 6.2 Ajouter un test de mode `cool` avec température stable
- [x] 6.3 Ajouter un test de redémarrage du suivi après une progression suffisante
- [x] 6.4 Ajouter un test de mesures indisponibles (`current_temperature` ou `on_percent` à `None`)
- [x] 6.5 Ajouter un test de coexistence des deux pannes avec références indépendantes
- [x] 6.6 Ajouter un test d'extinction avec deux pannes actives émettant deux événements de fin
- [x] 6.7 Ajouter un test des valeurs par défaut d'une instance non configurée
- [x] 6.8 Vérifier que les tests existants passent sans modification

## 7. Documentation des écarts restants

- [x] 7.1 Mettre à jour les sections `Known Gaps` des specs concernées après implémentation
- [x] 7.2 Vérifier que les écarts non traités restent documentés : libellé de journalisation, recalcul du template, réévaluation du diagnostic, suppression d'entrée de registre legacy

## 8. Validation

- [x] 8.1 Lancer `pytest -q`
- [x] 8.2 Lancer `openspec validate fix-retro-spec-gaps`
- [x] 8.3 Vérifier que `manifest.json` reste un JSON valide et que `hassfest` ou l'intégration de test le charge
