## ADDED Requirements

### Requirement: Source unique des valeurs par défaut

Les valeurs par défaut d'une configuration résolue SHALL provenir exclusivement des constantes du module de constantes du plugin. Aucune valeur par défaut SHALL être codée en dur ailleurs.

#### Scenario: Valeurs avant toute configuration

- **WHEN** un gestionnaire est instancié mais qu'aucune de ses valeurs n'a encore été chargée
- **THEN** ses valeurs internes correspondent aux constantes du module, soit `0.9`, `0.0`, `15` et `0.5`

#### Scenario: Valeurs après chargement de la configuration

- **WHEN** un gestionnaire charge une configuration où aucune source ne définit les réglages
- **THEN** il utilise `heating_percent_threshold` `0.9`, `cooling_percent_threshold` `0.0`, `delay_minutes` `15` et `temperature_delta` `0.5`

### Requirement: Cohérence documentaire des valeurs par défaut

La documentation utilisateur SHALL annoncer exactement les valeurs par défaut appliquées par le code.

#### Scenario: Tableau des options
- **WHEN** l'utilisateur consulte le tableau des options de configuration dans `README.md` ou `README-fr.md`
- **THEN** les valeurs annoncées sont `0.9`, `0.0`, `15` et `0.5`
