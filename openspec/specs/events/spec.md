# events Specification

## Purpose

Définir les événements émis par le plugin pour signaler le début et la fin d'une panne de chauffage ou de refroidissement, leur contenu, et les conditions exactes de leur émission.

## Requirements

### Requirement: Types d'événements émis

Le plugin SHALL émettre les événements `heating_failure_start`, `heating_failure_end`, `cooling_failure_start` et `cooling_failure_end` sur le bus d'événements de Home Assistant, sous le type d'événement `versatile_thermostat_heating_failure_event`.

#### Scenario: Apparition d'une panne de chauffage
- **WHEN** une panne de chauffage devient active
- **THEN** un événement `heating_failure_start` est émis

#### Scenario: Disparition d'une panne de refroidissement
- **WHEN** une panne de refroidissement active se termine
- **THEN** un événement `cooling_failure_end` est émis

### Requirement: Émission uniquement sur transition

Un événement de début SHALL être émis uniquement lors du passage à l'état actif, et un événement de fin uniquement lors du passage depuis l'état actif. Une transition entre deux états non actifs SHALL n'émettre aucun événement, et la répétition d'un état actif SHALL ne pas réémettre d'événement de début.

#### Scenario: Panne persistante
- **WHEN** plusieurs cycles consécutifs concluent à une panne de chauffage déjà active
- **THEN** aucun nouvel événement de début n'est émis

#### Scenario: Transition neutre
- **WHEN** l'état d'un type de panne passe de `unknown` à `off`
- **THEN** aucun événement n'est émis

### Requirement: Contenu d'un événement

Chaque événement SHALL contenir : le type d'événement, le type de panne (`heating` ou `cooling`), le pourcentage de puissance demandée, la variation de température mesurée pendant la période, la température courante, la température cible, le seuil de puissance applicable, le délai de détection en minutes et l'état du template d'activation.

#### Scenario: Événement de début de chauffage
- **WHEN** une panne de chauffage apparaît
- **THEN** l'événement contient le seuil de chauffage effectif, le délai effectif, la puissance demandée, la variation de température et les températures courante et cible

#### Scenario: Événement de refroidissement
- **WHEN** une panne de refroidissement apparaît
- **THEN** le seuil publié est celui de refroidissement et le type de panne vaut `cooling`

### Requirement: Contenu de diagnostic

Un événement de début SHALL inclure les champs de diagnostic de cause racine. Un événement de fin SHALL publier une cause racine `not_identified` et une liste de détails vide.

#### Scenario: Début avec vanne bloquée
- **WHEN** une panne apparaît alors qu'une vanne est discordante
- **THEN** l'événement de début porte la cause racine et l'identifiant de la vanne

#### Scenario: Fin de panne
- **WHEN** une panne se termine
- **THEN** l'événement de fin porte une cause racine `not_identified`

### Requirement: Levée par extinction du thermostat

La levée d'une panne provoquée par l'extinction du thermostat ou par l'inhibition du template SHALL produire un événement de fin, avec des valeurs de variation et de puissance cohérentes avec l'état au moment de la levée.

#### Scenario: Extinction pendant une panne
- **WHEN** une panne de chauffage active est levée parce que le thermostat est éteint
- **THEN** un événement `heating_failure_end` est émis

### Requirement: Journalisation

Chaque événement émis SHALL être journalisé via le collecteur de journaux de `vtherm_api`, avec le thermostat concerné, le type de panne et le pourcentage de puissance. L'apparition d'une panne SHALL être journalisée en avertissement et sa levée en information.

#### Scenario: Apparition d'une panne
- **WHEN** une panne est déclarée active
- **THEN** un avertissement nommant le thermostat, le type de panne, la puissance et la variation de température est journalisé

#### Scenario: Levée d'une panne
- **WHEN** une panne active se termine
- **THEN** une information nommant le thermostat et la variation de température est journalisée

## Known Gaps

- Le libellé journalisé est construit avec `event.rsplit("_", 1)[-1]`, ce qui produit `start` ou `end` mais perd le type de panne dans le message alors que celui-ci est attendu lisible ; le paramètre formaté est un pourcentage alors que la chaîne le nomme explicitement.
- `is_enabled_by_template` est recalculé à l'émission de l'événement, donc après la décision de transition : la valeur publiée peut différer de celle qui a réellement autorisé la détection.
- Les événements de fin émis lors d'une extinction ou d'une inhibition publient une variation de température forcée à `0.0` et la puissance courante, sans indiquer la cause de la levée.
