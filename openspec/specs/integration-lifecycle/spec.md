# integration-lifecycle Specification

## Purpose

Définir le cycle de vie de l'intégration dans Home Assistant : enregistrement du gestionnaire de fonctionnalité auprès de Versatile Thermostat, chargement et déchargement des entrées, et rechargement ciblé des thermostats concernés.

## Requirements

### Requirement: Enregistrement d'une factory de gestionnaires

Le plugin SHALL fournir à Versatile Thermostat, via `vtherm_api`, une factory nommée `heating_failure_detection`. Cette factory SHALL déclarer prendre en charge un thermostat uniquement lorsque celui-ci possède une configuration effective, et SHALL créer un gestionnaire `HeatingFailureManager` pour chacun.

#### Scenario: Thermostat avec configuration
- **WHEN** Versatile Thermostat demande les gestionnaires d'un thermostat couvert par une entrée ou des réglages hérités activés
- **THEN** la factory répond qu'elle le prend en charge et crée un gestionnaire lié à ce thermostat

#### Scenario: Thermostat sans configuration
- **WHEN** Versatile Thermostat demande les gestionnaires d'un thermostat non couvert
- **THEN** la factory répond qu'elle ne le prend pas en charge

### Requirement: Enregistrement idempotent

L'enregistrement de la factory SHALL être idempotent : un second enregistrement, au démarrage de Home Assistant puis au chargement de chaque entrée, ne SHALL pas créer de doublon. L'enregistrement SHALL être ignoré lorsque l'API de Versatile Thermostat n'est pas disponible.

#### Scenario: Démarrage suivi du chargement d'une entrée
- **WHEN** Home Assistant appelle `async_setup` puis charge une entrée
- **THEN** une seule factory est enregistrée

#### Scenario: API indisponible
- **WHEN** `vtherm_api` ne renvoie aucune API au moment de l'enregistrement
- **THEN** aucun enregistrement n'a lieu et aucune erreur n'est levée

### Requirement: Désenregistrement à la dernière entrée

La factory SHALL être désenregistrée auprès de Versatile Thermostat lorsque la dernière entrée du plugin est déchargée.

#### Scenario: Suppression de la dernière entrée
- **WHEN** la dernière entrée du plugin est déchargée
- **THEN** la factory est désenregistrée et les données du domaine sont supprimées

#### Scenario: Entrées restantes
- **WHEN** une entrée est déchargée alors que d'autres subsistent
- **THEN** la factory reste enregistrée

### Requirement: Rechargement ciblé des thermostats

Après la création, la modification ou la suppression d'une entrée, le plugin SHALL recharger uniquement les thermostats concernés. Pour une surcharge, seul son thermostat SHALL être rechargé. Pour une entrée globale, SHALL être rechargés tous les thermostats sauf ceux couverts par une surcharge. Le rechargement SHALL n'être déclenché que si Home Assistant est déjà en état `running`.

#### Scenario: Modification de la surcharge d'un thermostat
- **WHEN** les options d'une surcharge sont modifiées
- **THEN** seul le thermostat visé est rechargé

#### Scenario: Modification du global
- **WHEN** les options de l'entrée globale sont modifiées
- **THEN** tous les thermostats sans surcharge sont rechargés et ceux avec surcharge ne le sont pas

#### Scenario: Démarrage de Home Assistant
- **WHEN** une entrée est chargée pendant le démarrage, avant l'état `running`
- **THEN** aucun rechargement de thermostat n'est déclenché

### Requirement: Propagation de la configuration aux gestionnaires

Le plugin SHALL conserver dans `hass.data` les valeurs de chaque entrée, indexées par identifiant d'entrée, et SYNCroniser cette copie à chaque modification d'options, afin que les gestionnaires lisent une configuration fraîche.

#### Scenario: Modification d'options
- **WHEN** les options d'une entrée changent
- **THEN** la copie conservée dans `hass.data` est mise à jour avant le rechargement des thermostats

### Requirement: Dépendances déclarées

Le manifeste SHALL déclarer la dépendance `versatile_thermostat`, la dépendance `vtherm_api` en version `0.5.0` ou supérieure, `config_flow` activé, le type d'intégration `service` et la classe IoT `calculated`. Le dépôt SHALL cibler Home Assistant `2026.7.1` ou supérieur et Python `3.13` ou supérieur.

#### Scenario: Installation via HACS
- **WHEN** Home Assistant installe le plugin
- **THEN** `versatile_thermostat` est chargé avant lui et `vtherm_api` est fourni en version compatible

## Known Gaps

- `README.md` et `README-fr.md` indiquent `vtherm_api` `0.4.0` ou supérieur, alors que `manifest.json` et `requirements_test.txt` exigent `>=0.5.0`.
- `manifest.json` déclare `"version": "0.1.0"` alors que `hacs.json`, `pyproject.toml` et les tags Git les plus récents indiquent `0.2.1` ; la version du manifeste n'est pas alignée sur la version publiée.
- `async_setup` enregistre la factory avant que `versatile_thermostat` ne soit garanti chargé ; l'échec silencieux quand l'API est absente n'est rattrapé que par les appels ultérieurs de `async_setup_entry`.
