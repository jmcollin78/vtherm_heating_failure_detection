# Spec Delta

## MODIFIED Requirements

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

### Requirement: Rechargement ciblé des thermostats

Après la création, la modification ou la suppression d'une entrée, le plugin SHALL recharger uniquement les thermostats concernés. Pour une entrée dédiée, seul son thermostat SHALL être rechargé. Pour l'entrée globale, SHALL être rechargés tous les thermostats sauf ceux couverts par une entrée dédiée. Le rechargement SHALL n'être déclenché que si Home Assistant est déjà en état `running`.

#### Scenario: Modification de la surcharge d'un thermostat
- **WHEN** les options d'une entrée dédiée sont modifiées
- **THEN** seul le thermostat visé est rechargé

#### Scenario: Modification du global
- **WHEN** les options de l'entrée globale sont modifiées
- **THEN** tous les thermostats sans entrée dédiée sont rechargés et ceux avec entrée dédiée ne le sont pas

#### Scenario: Démarrage de Home Assistant
- **WHEN** une entrée est chargée pendant le démarrage, avant l'état `running`
- **THEN** aucun rechargement de thermostat n'est déclenché

#### Scenario: Modification par le dashboard
- **WHEN** une valeur est enregistrée depuis le dashboard pour un thermostat
- **THEN** la détection de ce thermostat reprend les nouvelles valeurs sans que les autres thermostats soient rechargés

#### Scenario: Thermostat sans identifiant unique d'entrée
- **WHEN** le thermostat à recharger a une entrée de configuration dont l'identifiant unique est vide
- **THEN** son entrée est résolue depuis l'identité du thermostat et le rechargement a bien lieu

### Requirement: Dépendances déclarées

Le manifeste SHALL déclarer la dépendance `versatile_thermostat`, la dépendance `vtherm_api` en version `0.13.1` ou supérieure, les dépendances d'ordre `http` et `vtherm_dashboard`, `config_flow` activé, le type d'intégration `service` et la classe IoT `calculated`. Le dépôt SHALL cibler Home Assistant `2026.7.1` ou supérieur et Python `3.13` ou supérieur.

#### Scenario: Installation via HACS
- **WHEN** Home Assistant installe le plugin
- **THEN** `versatile_thermostat` est chargé avant lui et `vtherm_api` est fourni en version compatible

#### Scenario: Dashboard installé
- **WHEN** Home Assistant installe le plugin alors que le dashboard est installé
- **THEN** le dashboard est chargé avant le plugin, dont la déclaration peut alors aboutir

#### Scenario: Dashboard non installé
- **WHEN** Home Assistant installe le plugin sans le dashboard
- **THEN** le plugin se charge sans erreur et n'expose aucune carte

## ADDED Requirements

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
