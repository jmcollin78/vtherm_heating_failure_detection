# Proposal

## Why

Les specs de `openspec/specs/` ont été écrites par rétro-ingénierie et leur section `Known Gaps` recense des écarts réels entre le code, la documentation et les métadonnées du dépôt. Trois d'entre eux bloquent la publication : le manifeste reste en `0.1.0` alors que les tags vont jusqu'à `0.2.1`, la dépendance `vtherm_api` est figée à `>=0.5.0` alors que les plugins voisins exigent déjà `0.13.1`, et trois catalogues de traduction sont incomplets. Deux écarts supplémentaires sont des défauts fonctionnels constatés dans le code.

## What Changes

- **Dépendance** : porter `vtherm_api` de `>=0.5.0` à `>=0.13.1` dans `manifest.json` et `requirements_test.txt`, et aligner les deux README sur cette version.
- **Version** : passer `manifest.json` à `1.0.0`, et aligner `pyproject.toml` sur la même version.
- **Valeurs par défaut** : supprimer la divergence entre `const.py` (`0.9` / `0.0` / `15` / `0.5`) et les valeurs codées en dur de `HeatingFailureManager.__init__` (`0.8` / `0.0` / `30` / `0.0`) ; `__init__` SHALL reprendre les constantes de `const.py`.
- **Documentation des défauts** : corriger les tableaux de `README.md` et `README-fr.md`, qui annoncent `1.0` / `0.0` / `0.0` / `30`.
- **Traductions** : ajouter dans `cs.json`, `de.json` et `pl.json` les étapes `global` et `thermostat_options` manquantes ainsi que la clé `entity.binary_sensor.heating_failure_state`.
- **Détection de refroidissement** : rendre la détection de panne de refroidissement opérationnelle en mode `cool`. **BREAKING** au sens fonctionnel : un VTherm en mode `cool` qui n'émettait jamais d'événement `cooling_failure_start` pourra désormais en émettre.
- **Suivi séparé** : dissocier les références de température et les horodatages du suivi chauffage et du suivi refroidissement, aujourd'hui confondus, afin que les deux détections puissent être actives simultanément sans se corrompre.
- **Tests** : couvrir la panne de refroidissement, le redémarrage du suivi après une progression suffisante, les mesures indisponibles et la coexistence des deux pannes.

Hors périmètre : le libellé de journalisation des événements, le recalcul répété du template, la réévaluation du diagnostic à chaque lecture d'attribut et la suppression d'entrée de registre legacy, qui restent documentés comme écarts connus.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `detection` : la détection de refroidissement doit s'appliquer en mode `cool`, et les deux suivis ne doivent plus partager leur température de référence.
- `detection-gating` : la condition de mode HVAC qui suspend la détection doit être explicite et couvrir les deux modes `heat` et `cool`.
- `settings-resolution` : les valeurs par défaut sont une source unique, les valeurs codées en dur du gestionnaire disparaissent.
- `integration-lifecycle` : la dépendance `vtherm_api` passe à `0.13.1` et la version du manifeste devient `1.0.0`.
- `entities` : les trois catalogues incomplets sont complétés, le repli anglais ne s'applique plus à ces langues.

## Impact

- `custom_components/vtherm_heating_failure_detection/manager.py` : valeurs par défaut, garde de mode HVAC, suivi séparé par type de panne.
- `custom_components/vtherm_heating_failure_detection/manifest.json` : `version`, `requirements`.
- `custom_components/vtherm_heating_failure_detection/translations/{cs,de,pl}.json` : étapes de configuration et clé d'entité.
- `pyproject.toml`, `requirements_test.txt`, `README.md`, `README-fr.md` : version et dépendance.
- `tests/test_manager.py` : nouvelles couvertures.
- Compatibilité : `vtherm_api` 0.13.1 conserve `VThermAPI.get_vtherm_api`, `register_feature_manager`, `unregister_feature_manager`, `get_feature_manager`, `EventType.HEATING_FAILURE_EVENT`, `get_vtherm_logger`, `write_event_log` et toutes les propriétés de `InterfaceThermostatRuntime` utilisées par le plugin ; aucune adaptation d'appel n'est nécessaire.
