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

Une configuration résolue SHALL recevoir les valeurs par défaut suivantes, avant application de toute autre source : `enabled` vrai, `heating_percent_threshold` `0.9`, `cooling_percent_threshold` `0.0`, `temperature_delta` `0.5`, `delay_minutes` `15`. `activation_template` SHALL rester absent, ce qui équivaut à « pas de restriction par template ».

#### Scenario: Aucune source ne définit une clé
- **WHEN** ni la configuration globale, ni la surcharge, ni les réglages hérités ne définissent `temperature_delta`
- **THEN** la configuration résolue vaut `0.5` pour `temperature_delta`

### Requirement: Précédence des sources

La configuration effective SHALL être calculée dans cet ordre de priorité croissante : valeurs par défaut, réglages hérités de Versatile Thermostat, configuration globale, surcharge ciblée. Une valeur de surcharge ciblée SHALL toujours l'emporter sur la valeur globale correspondante, y compris lorsque la valeur ciblée est égale à la valeur par défaut.

#### Scenario: Surcharge partielle
- **WHEN** la configuration globale définit `delay_minutes` à `20` et la surcharge d'un thermostat définit seulement `temperature_delta` à `1.0`
- **THEN** ce thermostat utilise `temperature_delta` `1.0` et `delay_minutes` `20`

#### Scenario: Surcharge identique au global
- **WHEN** la surcharge d'un thermostat définit `delay_minutes` à `20` et la configuration globale aussi
- **THEN** le thermostat utilise `20`, la valeur de la surcharge n'étant pas écartée pour cause d'égalité

### Requirement: Réglages hérités de Versatile Thermostat

Quand un VTherm expose la valeur legacy `use_heating_failure_detection_feature` à vrai, le plugin SHALL convertir ses réglages historiques vers les clés du plugin. Quand cette valeur legacy est fausse ou absente, aucune valeur SHALL être convertie.

#### Scenario: Activation legacy
- **WHEN** un VTherm a `use_heating_failure_detection_feature` à vrai et `heating_failure_threshold` à `0.95`
- **THEN** `heating_percent_threshold` vaut `0.95` dans la configuration résolue

#### Scenario: Legacy désactivé
- **WHEN** un VTherm a `use_heating_failure_detection_feature` à faux ou absent et des seuils historiques renseignés
- **THEN** aucune valeur héritée n'entre dans la configuration résolue

### Requirement: Correspondance des clés héritées

La conversion SHALL appliquer les correspondances suivantes : `heating_failure_threshold` vers `heating_percent_threshold`, `cooling_failure_threshold` vers `cooling_percent_threshold`, `heating_failure_detection_delay` vers `delay_minutes`, `temperature_change_tolerance` vers `temperature_delta` et `failure_detection_enable_template` vers `activation_template`.

#### Scenario: Clé héritée convertie
- **WHEN** `temperature_change_tolerance` vaut `0.3` dans les réglages historiques d'un VTherm activé
- **THEN** `temperature_delta` vaut `0.3`

### Requirement: Conversion limitée aux clés héritées présentes

Seules les clés héritées réellement présentes dans la configuration du VTherm SHALL être converties. Une clé absente SHALL laisser la valeur par défaut du plugin intacte.

#### Scenario: Clé héritée absente
- **WHEN** `use_heating_failure_detection_feature` vaut vrai et que `temperature_change_tolerance` n'est pas défini
- **THEN** `temperature_delta` conserve la valeur par défaut du plugin

### Requirement: Absence de configuration effective

Aucune configuration effective SHALL être résolue pour un VTherm qui n'est couvert ni par une entrée globale, ni par une surcharge ciblée, ni par des valeurs héritées activées. Dans ce cas le plugin SHALL ne créer aucun gestionnaire pour ce VTherm, et un gestionnaire existant SHALL se désactiver et retirer son état publié.

#### Scenario: Aucune entrée de plugin
- **WHEN** l'intégration est chargée sans entrée globale ni surcharge et qu'un VTherm n'a pas de valeur historique activée
- **THEN** aucune configuration effective n'est calculée pour ce VTherm et aucun gestionnaire ne lui est associé

#### Scenario: Désactivation après retrait de la configuration
- **WHEN** la dernière entrée couvrant un VTherm est supprimée
- **THEN** son gestionnaire passe à l'état « non configuré » et cesse d'être référencé

### Requirement: Retrait de la surcharge devenue identique au global

Une surcharge ne SHALL conserver que les valeurs explicitement différentes de la configuration globale au moment de son enregistrement. Une valeur égale au global SHALL être retirée de la surcharge.

#### Scenario: Surcharge sans différence
- **WHEN** l'utilisateur enregistre une surcharge où toutes les valeurs sont égales au global
- **THEN** la surcharge enregistrée ne contient que l'identifiant du thermostat ciblé

### Requirement: Configuration publiée sans template

La configuration exposée dans les attributs d'état SHALL omettre `activation_template`, afin de ne pas publier l'objet template dans l'état de l'entité.

#### Scenario: Attributs publics
- **WHEN** un VTherm configuré publie ses attributs de détection
- **THEN** `activation_template` n'y figure pas, mais le template lui-même reste actif

## Known Gaps

Comportements constatés dans le code au moment de la rétro-ingénierie, non couverts par les exigences ci-dessus :

- `HeatingFailureManager.__init__` initialise `0.8` / `0.0` / `30` / `0.0`, valeurs différentes des défauts de `const.py` (`0.9` / `0.0` / `15` / `0.5`). Ces valeurs d'attributs ne sont visibles avant `post_init`, qui les remplace dès qu'une configuration effective existe.
- `README.md` et `README-fr.md` documentent `1.0` / `0.0` / `0.0` / `30` pour ces quatre réglages, ce qui diverge des défauts du code.
- Les valeurs par défaut du core Versatile Thermostat sont `0.9` / `0.0` / `15` / `0.5`, identiques à `const.py`.
- La conversion des clés héritées lit `entry_infos` fourni par Versatile Thermostat et non les options propres du plugin ; l'origine exacte de cette structure n'est pas vérifiée par un test.
