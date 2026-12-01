## MODIFIED Requirements

### Requirement: Dépendances déclarées

Le manifeste SHALL déclarer la dépendance `versatile_thermostat`, la dépendance `vtherm_api` en version `0.13.1` ou supérieure, `config_flow` activé, le type d'intégration `service` et la classe IoT `calculated`. Le dépôt SHALL cibler Home Assistant `2026.7.1` ou supérieur et Python `3.13` ou supérieur.

#### Scenario: Installation via HACS
- **WHEN** Home Assistant installe le plugin
- **THEN** `versatile_thermostat` est chargé avant lui et `vtherm_api` est fourni en version `0.13.1` ou supérieure

#### Scenario: Version minimale non satisfaite
- **WHEN** seule une version de `vtherm_api` inférieure à `0.13.1` est disponible
- **THEN** la dépendance n'est pas considérée comme satisfaite

## ADDED Requirements

### Requirement: Version du manifeste

Le manifeste SHALL déclarer la version `1.0.0`, alignée sur la version du projet. Cette version SHALL être la source de vérité avant publication d'un tag de release.

#### Scenario: Lecture du manifeste
- **WHEN** Home Assistant charge l'intégration
- **THEN** la version déclarée dans le manifeste vaut `1.0.0`

#### Scenario: Alignement avec le projet
- **WHEN** la version du manifeste est comparée à celle déclarée dans la configuration du projet
- **THEN** les deux valeurs sont identiques

### Requirement: Cohérence documentaire de la dépendance

La documentation utilisateur SHALL annoncer la même version minimale de `vtherm_api` que le manifeste.

#### Scenario: Prérequis dans le README
- **WHEN** l'utilisateur consulte la section des prérequis de `README.md` ou `README-fr.md`
- **THEN** la version minimale annoncée est `0.13.1`
