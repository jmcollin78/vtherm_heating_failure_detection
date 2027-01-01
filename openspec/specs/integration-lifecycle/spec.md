# integration-lifecycle Specification

## Purpose

Définir le cycle de vie de l'intégration dans Home Assistant : enregistrement du gestionnaire de fonctionnalité auprès de Versatile Thermostat, chargement et déchargement des entrées, et rechargement ciblé des thermostats concernés.

## Requirements

### Requirement: Enregistrement d'une factory de gestionnaires

Le plugin SHALL fournir à Versatile Thermostat, via `vtherm_api`, une factory nommée `heating_failure_detection`. Cette factory SHALL déclarer prendre en charge un thermostat uniquement lorsque celui-ci possède une configuration effective, c'est-à-dire lorsqu'il est couvert par son entrée dédiée ou par l'entrée globale, et SHALL créer un gestionnaire `HeatingFailureManager` pour chacun.

#### Scenario: Thermostat avec configuration
- **WHEN** Versatile Thermostat demande les gestionnaires d'un thermostat couvert par une entrée dédiée ou par l'entrée globale
- **THEN** la factory répond qu'elle le prend en charge et crée un gestionnaire lié à ce thermostat

#### Scenario: Thermostat sans configuration
- **WHEN** Versatile Thermostat demande les gestionnaires d'un thermostat qu'aucune entrée du plugin ne couvre
- **THEN** la factory répond qu'elle ne le prend pas en charge

#### Scenario: Thermostat couvert uniquement par des réglages hérités
- **WHEN** Versatile Thermostat demande les gestionnaires d'un thermostat qui n'a ni entrée dédiée ni couverture par l'entrée globale
- **THEN** la factory répond qu'elle ne le prend pas en charge, les réglages hérités n'étant plus une source de couverture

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

Après la création, la modification ou la suppression d'une entrée, le plugin SHALL recharger uniquement les thermostats concernés, et SHALL les désigner par leur identité de thermostat pour résoudre leur entrée de configuration. Pour une surcharge, seul son thermostat SHALL être rechargé. Pour une entrée globale, SHALL être rechargés tous les thermostats sauf ceux couverts par une surcharge. Le rechargement SHALL n'être déclenché que si Home Assistant est déjà en état `running`.

#### Scenario: Modification de la surcharge d'un thermostat
- **WHEN** les options d'une surcharge sont modifiées
- **THEN** seul le thermostat visé est rechargé

#### Scenario: Modification du global
- **WHEN** les options de l'entrée globale sont modifiées
- **THEN** tous les thermostats sans surcharge sont rechargés et ceux avec surcharge ne le sont pas

#### Scenario: Démarrage de Home Assistant
- **WHEN** une entrée est chargée pendant le démarrage, avant l'état `running`
- **THEN** aucun rechargement de thermostat n'est déclenché

#### Scenario: Modification par le dashboard
- **WHEN** une valeur est enregistrée depuis le dashboard pour un thermostat
- **THEN** la détection de ce thermostat reprend les nouvelles valeurs sans que les autres thermostats soient rechargés

#### Scenario: Thermostat sans identifiant unique d'entrée
- **WHEN** le thermostat à recharger a une entrée de configuration dont l'identifiant unique est vide
- **THEN** son entrée est résolue depuis l'identité du thermostat et le rechargement a bien lieu

### Requirement: Propagation de la configuration aux gestionnaires

Le plugin SHALL conserver dans `hass.data` les valeurs de chaque entrée, indexées par identifiant d'entrée, et SYNCroniser cette copie à chaque modification d'options, afin que les gestionnaires lisent une configuration fraîche.

#### Scenario: Modification d'options
- **WHEN** les options d'une entrée changent
- **THEN** la copie conservée dans `hass.data` est mise à jour avant le rechargement des thermostats

### Requirement: Dépendances déclarées

Le manifeste SHALL déclarer la dépendance `versatile_thermostat`, la dépendance `vtherm_api` en version `0.13.1` ou supérieure, les dépendances d'ordre `http` et `vtherm_dashboard`, `config_flow` activé, le type d'intégration `service` et la classe IoT `calculated`. Le dépôt SHALL cibler Home Assistant `2026.7.1` ou supérieur et Python `3.13` ou supérieur.

#### Scenario: Installation via HACS
- **WHEN** Home Assistant installe le plugin
- **THEN** `versatile_thermostat` est chargé avant lui et `vtherm_api` est fourni en version `0.13.1` ou supérieure

#### Scenario: Version minimale non satisfaite
- **WHEN** seule une version de `vtherm_api` inférieure à `0.13.1` est disponible
- **THEN** la dépendance n'est pas considérée comme satisfaite

#### Scenario: Dashboard installé
- **WHEN** Home Assistant installe le plugin alors que le dashboard est installé
- **THEN** le dashboard est chargé avant le plugin, dont la déclaration peut alors aboutir

#### Scenario: Dashboard non installé
- **WHEN** Home Assistant installe le plugin sans le dashboard
- **THEN** le plugin se charge sans erreur et n'expose aucune carte

### Requirement: Création de l'entrée globale au démarrage du plugin

Le plugin SHALL garantir l'existence de l'entrée globale à l'issue de son chargement : si elle est absente, il SHALL la créer. Une entrée globale déjà présente SHALL être conservée telle quelle.

#### Scenario: Premier démarrage sans entrée
- **WHEN** le plugin est configuré pour la première fois
- **THEN** l'entrée globale existe à l'issue du chargement

#### Scenario: Entrée globale restaurée
- **WHEN** le plugin démarre avec une entrée globale existante
- **THEN** cette entrée est conservée sans modification de ses valeurs

### Requirement: Migration des entrées dédiées au chargement

Le plugin SHALL exécuter la migration des entrées dédiées partielles avant de résoudre la configuration d'un thermostat, afin qu'aucun gestionnaire ne lise une entrée dédiée incomplète. Une migration impossible SHALL laisser l'entrée inchangée et être journalisée, sans empêcher le chargement du plugin.

#### Scenario: Migration exécutée avant la résolution
- **WHEN** le plugin démarre avec une entrée dédiée partielle
- **THEN** l'entrée est complétée avant que la factory ne résolve la configuration des thermostats

#### Scenario: Échec de migration
- **WHEN** la migration d'une entrée dédiée échoue
- **THEN** l'entrée reste inchangée, l'échec est journalisé, et le plugin termine son chargement

### Requirement: Enregistrement des commandes du dashboard

Le plugin SHALL enregistrer les commandes du dashboard une seule fois par démarrage, lors du premier chargement d'une entrée, et SHALL les désenregistrer au déchargement de la dernière entrée.

#### Scenario: Premier chargement d'entrée
- **WHEN** la première entrée du plugin est chargée
- **THEN** les commandes du dashboard sont enregistrées

#### Scenario: Déchargement de la dernière entrée
- **WHEN** la dernière entrée du plugin est déchargée
- **THEN** les commandes du dashboard sont désenregistrées et la route statique du bundle est libérée

### Requirement: Désenregistrement du plugin auprès du dashboard

Le plugin SHALL se désenregistrer auprès du dashboard lorsqu'il n'a plus d'entrée chargée, afin que ses cartes cessent d'être proposées.

#### Scenario: Désinstallation du plugin
- **WHEN** la dernière entrée du plugin est déchargée
- **THEN** le plugin est retiré des plugins déclarés du dashboard

### Requirement: Version du manifeste

Le manifeste SHALL déclarer la même version que celle définie dans la configuration du projet. La version du manifeste SHALL être la source de vérité pour la version publiée avant la création d'un tag de release.

#### Scenario: Alignement avec le projet
- **WHEN** la version du manifeste est comparée à celle déclarée dans la configuration du projet
- **THEN** les deux valeurs sont identiques

#### Scenario: Lecture de la version publiée
- **WHEN** Home Assistant charge l'intégration
- **THEN** la version déclarée dans le manifeste est la version publiée de l'intégration

### Requirement: Cohérence documentaire de la dépendance

La documentation utilisateur SHALL annoncer la même version minimale de `vtherm_api` que le manifeste.

#### Scenario: Prérequis dans le README
- **WHEN** l'utilisateur consulte la section des prérequis de `README.md` ou `README-fr.md`
- **THEN** la version minimale annoncée est `0.13.1`

### Requirement: Version publiée conforme à la source

La version annoncée par le manifeste SHALL être celle du module d'intégration chargé par Home Assistant, lue à l'exécution, et non une valeur figée dans le code.

#### Scenario: Lecture de la version
- **WHEN** le plugin publie sa version, par exemple sur sa page de réglages
- **THEN** la valeur retournée est celle du manifeste de l'intégration chargée
