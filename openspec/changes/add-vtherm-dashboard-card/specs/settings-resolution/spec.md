# Spec Delta

## REMOVED Requirements

### Requirement: Précédence des sources

**Reason**: La fusion par priorité croissante rendait impossible de déterminer ce qu'un thermostat utilise réellement : une surcharge partielle héritait silencieusement des valeurs globales et des réglages hérités du core pour toutes les clés qu'elle ne définissait pas. Elle est remplacée par une sélection exclusive des sources (exigence « Sélection exclusive de la source des valeurs »).

**Migration**: Chaque entrée dédiée existante est complétée une fois avec les valeurs effectives qu'elle produisait sous l'ancien modèle, puis écrite en entier (exigence « Migration des entrées dédiées partielles »). Le comportement des thermostats personnalisés est ainsi préservé, et la nouvelle résolution n'a plus qu'une source à sélectionner.

### Requirement: Réglages hérités de Versatile Thermostat

**Reason**: Le mécanisme historique `use_heating_failure_detection_feature` de Versatile Thermostat est supprimé du core. Le plugin le remplace et ne doit plus lire ni interpréter ces réglages.

**Migration**: Aucune. Un VTherm qui n'était couvert que par ces réglages n'est plus couvert par le plugin : il doit être couvert par une entrée globale, créée à l'instanciation du plugin, ou par une entrée dédiée.

### Requirement: Correspondance des clés héritées

**Reason**: La conversion des clés historiques n'a plus d'objet une fois la lecture des réglages hérités supprimée.

**Migration**: Aucune. Les cinq correspondances (`heating_failure_threshold`, `cooling_failure_threshold`, `heating_failure_detection_delay`, `temperature_change_tolerance`, `failure_detection_enable_template`) disparaissent du code ; les clés du plugin restent inchangées et sont saisies par les formulaires ou par le dashboard.

### Requirement: Conversion limitée aux clés héritées présentes

**Reason**: Cette exigence ne décrivait qu'une précaution de la conversion héritée, elle-même supprimée.

**Migration**: Aucune.

### Requirement: Retrait de la surcharge devenue identique au global

**Reason**: Une entrée dédiée n'est plus un différentiel posé sur la configuration globale : c'est un jeu complet de valeurs. Écarter les valeurs égales à la globale empêcherait même d'enregistrer une entrée dédiée complète dont un réglage coïncide avec la globale.

**Migration**: Aucune. Les entrées dédiées existantes sont complétées par la migration ; une valeur égale à la globale est désormais conservée dans l'entrée dédiée.

## MODIFIED Requirements

### Requirement: Valeurs par défaut

Une configuration résolue SHALL recevoir les valeurs par défaut suivantes quand aucune entrée ne fournit de valeur : `enabled` vrai, `heating_percent_threshold` `0.9`, `cooling_percent_threshold` `0.0`, `temperature_delta` `0.5`, `delay_minutes` `15`. `activation_template` SHALL rester absent, ce qui équivaut à « pas de restriction par template ».

#### Scenario: Aucune source ne définit une clé
- **WHEN** ni l'entrée dédiée, ni l'entrée globale ne définissent `temperature_delta`
- **THEN** la configuration résolue vaut `0.5` pour `temperature_delta`

#### Scenario: Entrée dédiée partielle après migration
- **WHEN** une entrée dédiée créée sous l'ancien modèle n'a jamais défini `temperature_delta` et que la migration l'a écrite en entier
- **THEN** `temperature_delta` vaut la valeur effective qu'elle produisait, et non le défaut du schéma

### Requirement: Absence de configuration effective

Aucune configuration effective SHALL être résolue pour un VTherm qui n'est couvert ni par une entrée globale, ni par une entrée dédiée. Dans ce cas le plugin SHALL ne créer aucun gestionnaire pour ce VTherm, et un gestionnaire existant SHALL se désactiver et retirer son état publié.

#### Scenario: Aucune entrée de plugin
- **WHEN** l'intégration est chargée sans entrée globale ni entrée dédiée et qu'aucune migration n'a créé d'entrée
- **THEN** aucune configuration effective n'est calculée pour ce VTherm et aucun gestionnaire ne lui est associé

#### Scenario: Désactivation après retrait de la configuration
- **WHEN** la dernière entrée couvrant un VTherm est supprimée
- **THEN** son gestionnaire passe à l'état « non configuré » et cesse d'être référencé

## ADDED Requirements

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
