# settings-resolution Specification

## Purpose

Définir comment le plugin résout la configuration effective d'un VTherm à partir de ses entrées globales, de ses surcharges ciblées et des réglages hérités de Versatile Thermostat, et comment il décide qu'un thermostat est couvert ou non.

## Requirements

### Requirement: Clés de configuration reconnues

Le plugin SHALL reconnaître exactement six clés de configuration : `enabled` (booléen), `heating_percent_threshold` (fraction de 0 à 1), `cooling_percent_threshold` (fraction de 0 à 1), `temperature_delta` (degrés Celsius), `delay_minutes` (minutes entières) et `activation_template` (chaîne de template ou vide). Toute autre clé d'une entrée SHALL être ignorée par la résolution.

#### Scenario: Entrée contenant une clé inconnue
- **WHEN** une entrée contient une clé `activation_template` et une clé non reconnue `metadata`
- **THEN** seule `activation_template` entre dans la configuration résolue

### Requirement: Valeurs par défaut

Une configuration résolue SHALL recevoir les valeurs par défaut suivantes quand aucune entrée ne fournit de valeur : `enabled` vrai, `heating_percent_threshold` `0.9`, `cooling_percent_threshold` `0.0`, `temperature_delta` `0.5`, `delay_minutes` `15`. `activation_template` SHALL rester absent, ce qui équivaut à « pas de restriction par template ».

#### Scenario: Aucune source ne définit une clé
- **WHEN** ni l'entrée dédiée, ni l'entrée globale ne définissent `temperature_delta`
- **THEN** la configuration résolue vaut `0.5` pour `temperature_delta`

#### Scenario: Entrée dédiée partielle après migration
- **WHEN** une entrée dédiée créée sous l'ancien modèle n'a jamais défini `temperature_delta` et que la migration l'a écrite en entier
- **THEN** `temperature_delta` vaut la valeur effective qu'elle produisait, et non le défaut du schéma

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

### Requirement: Absence de configuration effective

Aucune configuration effective SHALL être résolue pour un VTherm qui n'est couvert ni par une entrée globale ni par une entrée dédiée. Dans ce cas le plugin SHALL ne créer aucun gestionnaire pour ce VTherm, et un gestionnaire existant SHALL se désactiver et retirer son état publié.

#### Scenario: Aucune entrée de plugin
- **WHEN** l'intégration est chargée sans entrée globale ni entrée dédiée et qu'aucune migration n'a créé d'entrée
- **THEN** aucune configuration effective n'est calculée pour ce VTherm et aucun gestionnaire ne lui est associé

#### Scenario: Désactivation après retrait de la configuration
- **WHEN** la dernière entrée couvrant un VTherm est supprimée
- **THEN** son gestionnaire passe à l'état « non configuré » et cesse d'être référencé

### Requirement: Sélection exclusive de la source des valeurs

La configuration effective d'un VTherm SHALL provenir d'une seule source : son entrée dédiée lorsqu'elle existe, sinon l'entrée globale. La source retenue SHALL fournir toutes les clés reconnues ; les valeurs d'une autre source SHALL ne jamais compléter celles de la source retenue, sauf pour les clés que la source retenue n'a jamais définies et que la migration a comblées.

#### Scenario: Entrée dédiée prioritaire
- **WHEN** l'entrée globale définit `delay_minutes` à `20` et que l'entrée dédiée d'un VTherm définit `delay_minutes` à `15` et `temperature_delta` à `1.0`
- **THEN** ce VTherm utilise `15` et `1.0`, et ignore l'entrée globale dans son intégralité

#### Scenario: Aucune entrée dédiée
- **WHEN** l'entrée globale définit `delay_minutes` à `20` et `temperature_delta` à `0.8` et qu'aucune entrée dédiée n'existe pour un VTherm
- **THEN** ce VTherm utilise `20` et `0.8`

#### Scenario: Entrée dédiée complète avec valeur égale à la globale
- **WHEN** une entrée dédiée définit `delay_minutes` à `20`, valeur identique à celle de l'entrée globale
- **THEN** la valeur `20` est conservée et utilisée telle quelle

### Requirement: Provenance de la configuration résolue

La résolution SHALL exposer, avec les valeurs effectives, la portée qui les détient et l'identifiant de l'entrée qui les détient. La portée SHALL valoir « dédiée » quand une entrée dédiée fournit les valeurs, et « globale » dans les autres cas.

#### Scenario: Portée dédiée
- **WHEN** un VTherm possède une entrée dédiée
- **THEN** la résolution indique la portée « dédiée » et l'identifiant de cette entrée

#### Scenario: Portée globale sans entrée globale
- **WHEN** aucune entrée du plugin n'existe
- **THEN** la résolution indique la portée « globale », les valeurs par défaut, et aucune entrée détenante

### Requirement: Table de champs comme source unique des bornes

Les bornes, le pas et les valeurs admises de chaque réglage SHALL être décrits par une table unique, consommée à la fois par le formulaire d'options et par la validation des écritures. Une valeur acceptée par un formulaire SHALL être acceptée par une écriture, et réciproquement.

#### Scenario: Valeur acceptée par les deux chemins
- **WHEN** `heating_percent_threshold` vaut `0.95` et respecte les bornes de la table
- **THEN** la valeur est acceptée par le formulaire d'options et par une écriture du dashboard

#### Scenario: Valeur hors bornes refusée par les deux chemins
- **WHEN** `heating_percent_threshold` vaut `1.5`
- **THEN** la valeur est refusée par le formulaire d'options et par une écriture du dashboard

### Requirement: Migration des entrées dédiées partielles

Au chargement, une entrée dédiée qui ne définit pas toutes les clés reconnues SHALL être complétée une fois avec les valeurs effectives que l'ancien modèle produisait pour son VTherm, puis écrite en entier. La migration SHALL être idempotente : une entrée déjà complète n'est pas modifiée, et une seconde exécution ne change aucune valeur.

#### Scenario: Entrée dédiée partielle
- **WHEN** une entrée dédiée ne définit que `temperature_delta` à `1.0` alors que l'ancien modèle lui faisait hériter `delay_minutes` `20` de l'entrée globale
- **THEN** l'entrée dédiée est écrite avec `temperature_delta` `1.0`, `delay_minutes` `20` et toutes les autres clés à leur valeur effective d'alors

#### Scenario: Entrée dédiée déjà complète
- **WHEN** une entrée dédiée définit déjà toutes les clés reconnues
- **THEN** la migration ne la modifie pas

#### Scenario: Migration rejouée
- **WHEN** la migration est exécutée une seconde fois après avoir complété une entrée
- **THEN** aucune valeur de cette entrée ne change

#### Scenario: Comportement préservé après migration
- **WHEN** un VTherm était couvert par une entrée dédiée partielle et que la migration l'a complétée
- **THEN** ses valeurs effectives après migration sont identiques à celles d'avant migration

### Requirement: Création de l'entrée globale à l'instanciation

Le plugin SHALL créer l'entrée globale lors de sa première instanciation, si elle n'existe pas. L'absence d'entrée globale SHALL empêcher la création d'une entrée dédiée.

#### Scenario: Première instanciation
- **WHEN** le plugin est ajouté alors qu'aucune entrée n'existe
- **THEN** l'entrée globale est créée et couvre les thermostats qui n'ont pas d'entrée dédiée

#### Scenario: Instanciation suivante
- **WHEN** le plugin est ajouté alors que l'entrée globale existe déjà
- **THEN** aucune seconde entrée globale n'est créée

### Requirement: Configuration publiée sans template

La configuration exposée dans les attributs d'état SHALL omettre `activation_template`, afin de ne pas publier l'objet template dans l'état de l'entité.

#### Scenario: Attributs publics
- **WHEN** un VTherm configuré publie ses attributs de détection
- **THEN** `activation_template` n'y figure pas, mais le template lui-même reste actif

### Requirement: Identité d'un thermostat

Le plugin SHALL identifier un thermostat par l'identifiant unique de l'entité `climate` qu'il enregistre, et non par l'identifiant unique de son entrée de configuration, que Versatile Thermostat laisse vide. Cet identifiant d'entité SHALL être égal à l'identifiant de l'entrée de configuration du thermostat.

#### Scenario: Entrée de configuration sans identifiant unique
- **WHEN** un thermostat possède une entrée de configuration dont l'identifiant unique est vide
- **THEN** il est malgré tout reconnu comme thermostat, à partir de l'identifiant unique de son entité climate

#### Scenario: Identifiant unique d'entrée renseigné
- **WHEN** une entrée de configuration de thermostat porte un identifiant unique
- **THEN** cet identifiant est également accepté comme identité du thermostat

### Requirement: Énumération exhaustive des thermostats

Le plugin SHALL énumérer les thermostats en parcourant les entrées de configuration de Versatile Thermostat et, pour chacune, les entités qu'elle enregistre, en ne retenant que les entités `climate` de la plateforme Versatile Thermostat dotées d'un identifiant unique. Un thermostat déclarant plusieurs entités climate SHALL n'être compté qu'une fois.

#### Scenario: Thermostat désactivé
- **WHEN** un thermostat est désactivé dans Home Assistant
- **THEN** il figure dans l'énumération et son capteur est créé, inerte jusqu'à sa réactivation

#### Scenario: Entité non climate de la plateforme
- **WHEN** l'entrée d'un thermostat enregistre des entités d'un autre domaine ou d'une autre plateforme
- **THEN** ces entités ne sont pas prises pour des thermostats

#### Scenario: Plusieurs entités climate
- **WHEN** un même thermostat enregistre plusieurs entités climate
- **THEN** il n'apparaît qu'une seule fois dans l'énumération
