# diagnostics Specification

## Purpose

Définir les informations de diagnostic publiées par le plugin : détermination d'une cause racine probable à partir des vannes fournies par Versatile Thermostat, et attributs de suivi exposés sur l'entité climate.

## Requirements

### Requirement: Diagnostic d'une vanne discordante

Lorsqu'un diagnostic de vannes est disponible, le plugin SHALL comparer l'état attendu et l'état réel de chaque vanne. Une vanne dont l'état attendu diffère de l'état réel SHALL être retenue comme discordante et qualifiée de `valve_stuck_closed` lorsqu'elle devrait être ouverte, ou de `valve_stuck_open` lorsqu'elle devrait être fermée. Une vanne dont l'état attendu ou réel est inconnu SHALL être ignorée.

#### Scenario: Vanne devant être ouverte mais fermée
- **WHEN** une vanne a un état attendu « ouverte » et un état réel « fermée »
- **THEN** elle est qualifiée de `valve_stuck_closed`

#### Scenario: Vanne devant être fermée mais ouverte
- **WHEN** une vanne a un état attendu « fermée » et un état réel « ouverte »
- **THEN** elle est qualifiée de `valve_stuck_open`

#### Scenario: Diagnostic de vanne incomplet
- **WHEN** une vanne n'expose pas d'état attendu ou d'état réel
- **THEN** elle est ignorée du diagnostic

### Requirement: Sélection de la cause racine

Parmi les vannes discordantes, la cause racine retenue SHALL être prioritairement `valve_stuck_closed` pour une panne de chauffage et `valve_stuck_open` pour une panne de refroidissement ; à défaut de la catégorie prioritaire, la première vanne discordante rencontrée SHALL être retenue. L'identifiant de l'entité retenue SHALL être publié avec la cause racine.

#### Scenario: Plusieurs vannes discordantes
- **WHEN** une panne de chauffage est active et que deux vannes sont discordantes, l'une `valve_stuck_open` rencontrée en premier et l'autre `valve_stuck_closed`
- **THEN** la cause racine retenue est `valve_stuck_closed` avec l'identifiant de cette vanne

#### Scenario: Panne de refroidissement
- **WHEN** une panne de refroidissement est active et que des vannes `valve_stuck_open` et `valve_stuck_closed` sont discordantes
- **THEN** la cause racine retenue est `valve_stuck_open`

#### Scenario: Aucune vanne discordante
- **WHEN** aucune vanne n'est discordante ou qu'aucun diagnostic n'est fourni
- **THEN** la cause racine vaut `not_identified` et l'identifiant de cause racine est vide

### Requirement: Détail des discordances

Le diagnostic d'un événement de début de panne SHALL inclure la liste complète des vannes discordantes, chacune décrite par son identifiant d'entité, son type, l'état demandé et l'état réel. Un événement de fin de panne SHALL publier un diagnostic vide.

#### Scenario: Liste détaillée à l'apparition de la panne
- **WHEN** une panne apparaît avec deux vannes discordantes
- **THEN** l'événement de début contient les deux vannes avec leurs états demandé et réel

#### Scenario: Fin de panne
- **WHEN** une panne se termine
- **THEN** l'événement de fin publie une cause racine `not_identified` et une liste de détails vide

### Requirement: Attributs de suivi sur l'entité climate

Le VTherm configuré SHALL exposer un attribut booléen indiquant si la détection est configurée, et, lorsqu'elle l'est, un attribut `heating_failure_detection_manager` contenant : l'état de panne de chauffage, l'état de panne de refroidissement, le seuil de chauffage, le seuil de refroidissement, le délai de détection, la variation minimale attendue, le template d'activation sous sa forme textuelle, le résultat courant du template et les deux suivis de période.

#### Scenario: Détection configurée
- **WHEN** un thermostat couvert publie son état
- **THEN** l'attribut de configuration vaut vrai et les réglages effectifs sont exposés

#### Scenario: Détection non configurée
- **WHEN** un thermostat non couvert publie son état
- **THEN** l'attribut de configuration vaut faux et l'attribut de gestionnaire n'est pas publié

### Requirement: Suivi d'une période de surveillance

Pour chaque type de panne, le suivi SHALL indiquer si une période est en cours, la température initiale de référence, la température courante, le temps restant estimé avant conclusion et le temps écoulé, arrondis à une décimale. Hors période en cours, le temps restant et le temps écoulé SHALL être vides. Le temps restant SHALL ne jamais être négatif.

#### Scenario: Période en cours
- **WHEN** une période de chauffage est en cours depuis un tiers du délai
- **THEN** le suivi indique une période active, la température initiale, la température courante, un temps écoulé et un temps restant cohérents

#### Scenario: Aucune période en cours
- **WHEN** aucune période de suivi n'est en cours
- **THEN** le suivi indique l'absence de période et des valeurs vides

### Requirement: Diagnostic exposé dans les attributs

Lorsqu'une panne est active, l'attribut de gestionnaire SHALL exposer la cause racine et l'identifiant de la cause racine calculés pour la panne active. Lorsqu'aucune panne n'est active, ces deux champs SHALL être vides.

#### Scenario: Panne active avec vanne bloquée
- **WHEN** une panne de chauffage est active et qu'une vanne est `valve_stuck_closed`
- **THEN** les attributs exposent cette cause racine et l'identifiant de la vanne

#### Scenario: Aucune panne active
- **WHEN** aucune panne n'est active
- **THEN** les attributs de cause racine sont vides

## Known Gaps

- Le diagnostic est recalculé à chaque écriture d'état et à chaque construction d'événement : l'état des vannes est lu plusieurs fois par cycle sans mise en cache.
- `heating_tracking` et `cooling_tracking` lisent la même température de référence ; tant que cette référence est partagée par les deux types de panne, le suivi de l'un peut afficher la référence de l'autre.
- L'attribut `is_detection_enabled_by_template` réévalue le template à chaque lecture, y compris pendant la construction des attributs.
