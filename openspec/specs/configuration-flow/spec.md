# configuration-flow Specification

## Purpose

Définir les parcours de configuration de l'intégration : création de l'entrée globale unique, création d'une surcharge ciblée sur un Versatile Thermostat, préremplissage depuis les réglages historiques du core, et modification des entrées existantes.

## Requirements

### Requirement: Entrée globale unique

La première entrée créée SHALL être l'entrée globale, identifiable par l'identifiant unique `vtherm_heating_failure_detection`. Le plugin SHALL créer cette entrée à sa première instanciation, sans intervention de l'utilisateur. Une deuxième entrée globale SHALL être refusée. Le titre de l'entrée globale SHALL être `Heating failure defaults`.

#### Scenario: Première configuration
- **WHEN** le plugin est instancié alors qu'aucune entrée n'existe
- **THEN** l'entrée globale est créée avec les valeurs par défaut du schéma

#### Scenario: Deuxième entrée globale
- **WHEN** l'entrée globale existe déjà et un second flux démarre
- **THEN** le formulaire de sélection d'un thermostat s'affiche à la place du formulaire global

#### Scenario: Instanciation après suppression de l'entrée globale
- **WHEN** l'entrée globale a été supprimée manuellement puis que le plugin est rechargé
- **THEN** l'entrée globale est recréée avec les valeurs par défaut

### Requirement: Sélection d'un thermostat cible

Le flux de surcharge SHALL présenter un sélecteur d'entités restreint au domaine `climate` et exiger la sélection d'une entité. Une entité introuvable dans le registre SHALL être refusée avec l'erreur `invalid_entity` et le formulaire SHALL être réaffiché.

#### Scenario: Entité valide
- **WHEN** l'utilisateur sélectionne un `climate` présent dans le registre
- **THEN** le flux passe à l'étape des réglages de la surcharge

#### Scenario: Entité invalide
- **WHEN** l'identifiant soumis n'existe pas dans le registre d'entités
- **THEN** le formulaire de sélection est réaffiché avec l'erreur `invalid_entity`

### Requirement: Identifiant unique de la surcharge

Chaque entrée dédiée SHALL avoir pour identifiant unique `<domain>-<unique_id du thermostat>`. Une seconde entrée dédiée pour le même thermostat SHALL être refusée. La création d'une entrée dédiée SHALL être refusée lorsqu'aucune entrée globale n'existe.

#### Scenario: Surcharge déjà existante
- **WHEN** un thermostat possédant déjà une surcharge est sélectionné à nouveau
- **THEN** le flux est interrompu comme déjà configuré

#### Scenario: Configuration globale absente
- **WHEN** une entrée dédiée est demandée alors qu'aucune entrée globale n'existe
- **THEN** le flux est interrompu et signale l'absence de configuration globale

### Requirement: Préremplissage d'une entrée dédiée nouvelle

Lorsqu'une entrée dédiée est créée par le flux de configuration, le formulaire SHALL être prérempli avec les valeurs effectives du thermostat sélectionné, et l'entrée enregistrée SHALL contenir ces valeurs complètes. Le comportement du thermostat SHALL rester identique jusqu'à la première modification.

#### Scenario: Création depuis la configuration globale
- **WHEN** l'utilisateur crée une entrée dédiée pour un thermostat couvert par l'entrée globale
- **THEN** le formulaire s'ouvre avec les valeurs de l'entrée globale et l'entrée enregistrée les contient toutes

#### Scenario: Création depuis une configuration personnalisée existante
- **WHEN** l'utilisateur crée une entrée dédiée pour un thermostat déjà couvert par une entrée dédiée
- **THEN** le flux est interrompu comme déjà configuré

### Requirement: Titre d'une surcharge

Le titre de l'entrée dédiée SHALL être le nom convivial de l'entité climatique sélectionnée, et à défaut son `entity_id`.

#### Scenario: Entité chargée
- **WHEN** le thermostat sélectionné a un état chargé nommé « Chauffage salon »
- **THEN** l'entrée porte le titre « Chauffage salon »

#### Scenario: Entité non chargée
- **WHEN** le thermostat sélectionné n'a pas d'état disponible
- **THEN** l'entrée porte son `entity_id` comme titre

### Requirement: Bornes des réglages numériques

Les sélecteurs SHALL lire leurs bornes, pas et valeurs admises dans la table de champs partagée par les formulaires et les écritures du dashboard, et non dans des bornes codées séparément. La table SHALL borner `heating_percent_threshold` et `cooling_percent_threshold` entre `0` et `1` avec un pas de `0.01`, `temperature_delta` entre `0` et `5` avec un pas de `0.01`, et `delay_minutes` entre `1` et `1440` avec un pas de `1`.

#### Scenario: Délai hors bornes
- **WHEN** l'utilisateur saisit un délai de `0` ou `2000` minutes
- **THEN** la sélection est refusée par le sélecteur

#### Scenario: Borne modifiée dans la table
- **WHEN** une borne numérique est modifiée dans la table de champs
- **THEN** le formulaire d'options et la validation des écritures du dashboard appliquent la nouvelle borne sans autre modification

### Requirement: Enregistrement complet d'une entrée dédiée

Le flux d'options d'une entrée dédiée SHALL enregistrer les six clés reconnues, y compris celles dont la valeur est identique à l'entrée globale. Aucune valeur SHALL être écartée pour cause d'égalité avec la configuration globale.

#### Scenario: Modification d'une entrée dédiée
- **WHEN** l'utilisateur modifie une entrée dédiée en remettant `delay_minutes` à la valeur de l'entrée globale
- **THEN** la valeur reste enregistrée dans l'entrée dédiée et le thermostat continue de l'utiliser

#### Scenario: Enregistrement sans modification
- **WHEN** l'utilisateur valide une entrée dédiée sans changer aucune valeur
- **THEN** l'entrée conserve un jeu complet de six clés

### Requirement: Suppression d'une entrée dédiée par le flux

Le flux SHALL permettre de supprimer une entrée dédiée, ce qui ramène le thermostat à la configuration globale. La suppression SHALL recharger le thermostat concerné lorsque Home Assistant est en état `running`.

#### Scenario: Suppression depuis les options
- **WHEN** l'utilisateur supprime une entrée dédiée depuis son flux d'options
- **THEN** l'entrée est supprimée et le thermostat reprend les valeurs de l'entrée globale

#### Scenario: Suppression sans thermostat disponible
- **WHEN** l'entrée dédiée est supprimée alors que son thermostat n'est pas chargé
- **THEN** la suppression aboutit et le thermostat reprendra les valeurs globales à son prochain chargement

## Known Gaps

- Le message d'erreur `already_configured` des traductions n'est pas utilisé tel quel par le flux, qui recourt à l'abandon standard de Home Assistant.
