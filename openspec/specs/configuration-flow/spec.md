# configuration-flow Specification

## Purpose

Définir les parcours de configuration de l'intégration : création de l'entrée globale unique, création d'une surcharge ciblée sur un Versatile Thermostat, préremplissage depuis les réglages historiques du core, et modification des entrées existantes.

## Requirements

### Requirement: Entrée globale unique

La première entrée créée SHALL être l'entrée globale, identifiable par l'identifiant unique `vtherm_heating_failure_detection`. Une deuxième entrée globale SHALL être refusée. Le titre de l'entrée globale SHALL être `Heating failure defaults`.

#### Scenario: Première configuration
- **WHEN** aucune entrée n'existe et l'utilisateur ajoute l'intégration
- **THEN** le formulaire global s'affiche avec les valeurs par défaut et, après validation, l'entrée globale est créée

#### Scenario: Deuxième entrée globale
- **WHEN** l'entrée globale existe déjà et un second flux démarre
- **THEN** le formulaire de sélection d'un thermostat s'affiche à la place du formulaire global

### Requirement: Sélection d'un thermostat cible

Le flux de surcharge SHALL présenter un sélecteur d'entités restreint au domaine `climate` et exiger la sélection d'une entité. Une entité introuvable dans le registre SHALL être refusée avec l'erreur `invalid_entity` et le formulaire SHALL être réaffiché.

#### Scenario: Entité valide
- **WHEN** l'utilisateur sélectionne un `climate` présent dans le registre
- **THEN** le flux passe à l'étape des réglages de la surcharge

#### Scenario: Entité invalide
- **WHEN** l'identifiant soumis n'existe pas dans le registre d'entités
- **THEN** le formulaire de sélection est réaffiché avec l'erreur `invalid_entity`

### Requirement: Identifiant unique de la surcharge

Chaque surcharge SHALL avoir pour identifiant unique `<domain>-<unique_id du thermostat>`. Une seconde surcharge pour le même thermostat SHALL être refusée.

#### Scenario: Surcharge déjà existante
- **WHEN** un thermostat possédant déjà une surcharge est sélectionné à nouveau
- **THEN** le flux est interrompu comme déjà configuré

### Requirement: Préremplissage depuis les réglages historiques

Le formulaire global SHALL être prérempli avec les valeurs héritées de l'entrée centrale de Versatile Thermostat quand elle existe. Le formulaire d'une surcharge SHALL être prérempli avec les valeurs globales, remplacées par les valeurs héritées effectives du thermostat sélectionné lorsque celui-ci utilise la configuration centrale ou possède ses propres réglages historiques.

#### Scenario: Migration d'une configuration centrale
- **WHEN** Versatile Thermostat possède une entrée de type `thermostat_central_config` avec des valeurs de détection de panne
- **THEN** le formulaire global s'ouvre avec ces valeurs préremplies

#### Scenario: Thermostat utilisant la configuration centrale
- **WHEN** le thermostat sélectionné active `use_heating_failure_detection_central_config`
- **THEN** ses valeurs historiques sont prises dans l'entrée centrale, puis complétées par ses propres valeurs historiques

### Requirement: Titre d'une surcharge

Le titre de l'entrée de surcharge SHALL être le nom convivial de l'entité climate sélectionnée, et à défaut son `entity_id`.

#### Scenario: Entité chargée
- **WHEN** le thermostat sélectionné a un état chargé nommé « Chauffage salon »
- **THEN** l'entrée porte le titre « Chauffage salon »

#### Scenario: Entité non chargée
- **WHEN** le thermostat sélectionné n'a pas d'état disponible
- **THEN** l'entrée porte son `entity_id` comme titre

### Requirement: Modification d'une entrée existante

Le flux d'options SHALL permettre de modifier une entrée globale ou une surcharge sans changer sa cible. Pour une surcharge, seules les valeurs différentes du global courant SHALL être enregistrées.

#### Scenario: Modification d'une surcharge
- **WHEN** l'utilisateur modifie une surcharge et remet une valeur au niveau du global
- **THEN** cette clé disparaît de la surcharge enregistrée et le thermostat hérite à nouveau de la valeur globale

### Requirement: Bornes des réglages numériques

Les sélecteurs SHALL borner `heating_percent_threshold` et `cooling_percent_threshold` entre `0` et `1` avec un pas de `0.01`, `temperature_delta` entre `0` et `5` avec un pas de `0.01`, et `delay_minutes` entre `1` et `1440` avec un pas de `1`.

#### Scenario: Délai hors bornes
- **WHEN** l'utilisateur saisit un délai de `0` ou `2000` minutes
- **THEN** la sélection est refusée par le sélecteur

## Known Gaps

- Les libellés de traduction des étapes (`global`, `thermostat`, `thermostat_options`, `init`) annoncent un « import » des réglages historiques ; l'interface n'indique pas à l'utilisateur que le préremplissage provient de Versatile Thermostat au-delà du texte de description.
- Le message d'erreur `already_configured` des traductions n'est pas utilisé tel quel par le flux, qui recourt à l'abandon standard de Home Assistant.
