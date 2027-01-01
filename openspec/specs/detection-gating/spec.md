# detection-gating Specification

## Purpose

Définir les conditions qui suspendent ou inhibent la détection, afin qu'une absence de réponse thermique ne soit signalée que lorsque le thermostat est réellement en mesure de chauffer ou de refroidir.

## Requirements

### Requirement: Suspension lorsque le thermostat est arrêté

Lorsque le mode HVAC demandé au VTherm vaut `off`, la détection SHALL être suspendue, tout suivi en cours SHALL être abandonné et les états de panne SHALL passer à `off`. La levée d'une panne active dans ce cas SHALL être publiée.

#### Scenario: Extinction du thermostat pendant une panne
- **WHEN** une panne de chauffage est active et le thermostat est éteint
- **THEN** la panne est levée, les états valent `off` et une mise à jour est publiée

#### Scenario: Extinction du thermostat hors panne
- **WHEN** le thermostat est éteint sans panne active
- **THEN** les états valent `off` sans événement

### Requirement: Suspension sans algorithme proportionnel

Lorsque le VTherm n'expose pas de puissance proportionnelle demandée, la détection SHALL ne rien publier et ne rien conclure, quel que soit l'état courant.

#### Scenario: Thermostat sans algorithme proportionnel
- **WHEN** un cycle de détection s'exécute sur un VTherm qui n'expose pas de puissance proportionnelle
- **THEN** aucun état n'est modifié et aucune mise à jour n'est publiée

### Requirement: Périmètre des modes HVAC

La détection SHALL s'appliquer aux modes HVAC `heat` et `cool`. Dans tout autre mode, y compris lorsque le mode effectif du VTherm n'est ni `heat` ni `cool`, la détection SHALL être suspendue sans conclure à une panne.

#### Scenario: Mode chauffage
- **WHEN** le mode HVAC effectif du VTherm vaut `heat`
- **THEN** les suivis de chauffage et de refroidissement sont évalués

#### Scenario: Mode refroidissement
- **WHEN** le mode HVAC effectif du VTherm vaut `cool`
- **THEN** les suivis de chauffage et de refroidissement sont évalués

#### Scenario: Mode hors périmètre
- **WHEN** le mode HVAC effectif du VTherm vaut `dry`, `fan_only` ou `auto`
- **THEN** aucun suivi n'est démarré et aucune panne n'est déclarée

### Requirement: Inhibition par template d'activation

Un template d'activation renseigné SHALL conditionner la détection. Le template SHALL être considéré comme autorisant la détection lorsqu'il rend un booléen vrai, une chaîne parmi `true`, `1`, `yes`, `on` insensible à la casse et aux espaces, ou toute valeur numérique non nulle. Un template vide SHALL signifier que la détection est toujours autorisée.

#### Scenario: Template vide
- **WHEN** aucun template n'est configuré
- **THEN** la détection reste active

#### Scenario: Template rendant vrai
- **WHEN** le template rend le booléen `true` ou la chaîne `on`
- **THEN** la détection est autorisée

#### Scenario: Template rendant faux
- **WHEN** le template rend le booléen `false` ou la chaîne `no`
- **THEN** la détection est inhibée

### Requirement: Levée des pannes lors de l'inhibition

Lorsque le template inhibe la détection alors qu'une panne est active, la panne SHALL être levée, le suivi SHALL être abandonné et les états SHALL passer à `off`, avec publication de la mise à jour.

#### Scenario: Inhibition pendant une panne
- **WHEN** le template passe à faux alors qu'une panne de chauffage ou de refroidissement est active
- **THEN** la panne est levée, le suivi est abandonné et l'état passe à `off`

#### Scenario: Inhibition sans panne active
- **WHEN** le template inhibe la détection alors qu'aucune panne n'est active
- **THEN** le suivi est abandonné et l'état passe à `off` sans événement de fin de panne

### Requirement: Échec de template favorable à la détection

Une erreur d'évaluation du template SHALL laisser la détection active et SHALL enregistrer un avertissement. Ce comportement SHALL être préféré afin de ne pas masquer une panne réelle.

#### Scenario: Expression invalide
- **WHEN** le template lève une erreur d'évaluation
- **THEN** la détection reste autorisée et un avertissement est journalisé

#### Scenario: Entité du template indisponible
- **WHEN** le template référence une entité indisponible et lève une erreur
- **THEN** la détection reste autorisée

### Requirement: Reprise de la détection

Lorsque le thermostat redémarre ou que le template redevient vrai, la détection SHALL reprendre sans restaurer d'état antérieur : le suivi repart d'une période complète et les états repartent de `unknown` puis `off` après le premier cycle.

#### Scenario: Après redémarrage de Home Assistant
- **WHEN** Home Assistant redémarre avec un thermostat couvert
- **THEN** aucun état de panne antérieur n'est restauré et la détection reprend à partir de zéro

## Known Gaps

- L'état `is_enabled_by_template` publié dans les événements et les attributs appelle de nouveau le template à chaque lecture ; un template coûteux ou à effet de bord est donc évalué plusieurs fois par cycle.
