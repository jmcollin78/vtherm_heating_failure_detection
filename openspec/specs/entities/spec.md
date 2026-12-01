# entities Specification

## Purpose

Définir les entités publiées par le plugin : le capteur binaire agrégé par Versatile Thermostat couvert, son rattachement, sa dénomination et son comportement de reprise d'identifiant.

## Requirements

### Requirement: Un capteur binaire par thermostat couvert

Le plugin SHALL créer un capteur binaire par thermostat couvert. Son identifiant unique SHALL être `<unique_id du thermostat>_heating_failure_state`, son état SHALL être actif si au moins une des deux pannes est active, sa classe d'appareil SHALL être `problem` et son icône `mdi:radiator-off`.

#### Scenario: Panne active
- **WHEN** une panne de chauffage ou de refroidissement est active pour un thermostat
- **THEN** son capteur binaire est actif

#### Scenario: Aucune panne
- **WHEN** aucune panne n'est active pour un thermostat configuré
- **THEN** son capteur binaire est inactif

#### Scenario: Thermostat non configuré
- **WHEN** un thermostat n'a aucune configuration effective
- **THEN** aucun capteur binaire n'est créé pour lui

### Requirement: Couverture globale et ciblée

Pour une entrée globale, le plugin SHALL créer des capteurs pour tous les thermostats Versatile Thermostat qui ne sont pas couverts par une surcharge. Pour une surcharge, il SHALL créer un capteur uniquement pour le thermostat visé.

#### Scenario: Surcharge existante
- **WHEN** une entrée globale et une surcharge sont chargées pour un même thermostat
- **THEN** un seul capteur existe pour ce thermostat, créé par la surcharge

#### Scenario: Nouveau thermostat après l'entrée globale
- **WHEN** une entrée globale existe et qu'un nouveau thermostat Versatile Thermostat est ajouté
- **THEN** un capteur est créé pour ce thermostat au prochain chargement de l'entrée globale

### Requirement: Rattachement à l'appareil du thermostat

Le capteur SHALL être rattaché à l'appareil du thermostat Versatile Thermostat correspondant, retrouvé par l'identifiant unique du thermostat dans le registre d'entités, et SHALL utiliser le nom de l'appareil dans sa dénomination.

#### Scenario: Appareil retrouvé
- **WHEN** l'entité climate du thermostat est présente dans le registre et rattachée à un appareil
- **THEN** le capteur est rattaché à ce même appareil

#### Scenario: Appareil introuvable
- **WHEN** le thermostat n'a pas d'entité climate enregistrée
- **THEN** le capteur est créé sans rattachement d'appareil

### Requirement: Reprise de l'identifiant legacy orphelin

Lorsqu'un capteur historique du domaine `versatile_thermostat`, rattaché au même appareil, porte un identifiant unique terminé par `_heating_failure_state` et qu'il n'a plus d'état chargé, le plugin SHALL supprimer son entrée de registre obsolète et SHALL réutiliser son `entity_id` comme identifiant suggéré. Si ce capteur historique est encore chargé, le plugin SHALL ne rien supprimer et conserver l'identifiant suggéré par défaut.

#### Scenario: Capteur legacy déchargé
- **WHEN** un capteur `binary_sensor.*_heating_failure_state` du core est enregistré mais sans état
- **THEN** son entrée de registre est retirée et le nouveau capteur reprend son `entity_id`

#### Scenario: Capteur legacy encore actif
- **WHEN** le capteur historique est toujours chargé
- **THEN** aucune entrée de registre n'est supprimée et le nouveau capteur reçoit un `entity_id` distinct

### Requirement: Migration d'une entrée existante

Lorsque le capteur existe déjà dans le registre, le plugin SHALL le rattacher à l'entrée de configuration courante, mettre à jour son appareil s'il diffère, et renommer son `entity_id` vers l'identifiant legacy repris lorsqu'il en existe un.

#### Scenario: Changement d'entrée de rattachement
- **WHEN** un capteur existant est désormais géré par une autre entrée de configuration
- **THEN** son entrée de configuration est mise à jour vers la nouvelle entrée

### Requirement: Rafraîchissement sur mise à jour du gestionnaire

Le capteur SHALL se rafraîchir lorsque le gestionnaire du thermostat publie une mise à jour, et SHALL ignorer les mises à jour concernant un autre thermostat.

#### Scenario: Mise à jour d'un autre thermostat
- **WHEN** le gestionnaire d'un autre thermostat publie une mise à jour
- **THEN** le capteur ne réécrit pas son état

### Requirement: Dénomination traduite

Le nom du capteur SHALL provenir des traductions sous la clé `heating_failure_state`, et l'entité SHALL utiliser le nom de l'appareil comme préfixe.

#### Scenario: Langue française
- **WHEN** la langue de Home Assistant est le français
- **THEN** le capteur affiche le libellé français prévu pour `heating_failure_state`

## Known Gaps

- Les catalogues `cs.json`, `de.json` et `pl.json` ne contiennent ni l'étape `global`, ni l'étape `thermostat_options`, ni la clé `entity.binary_sensor.heating_failure_state`. En tchèque, en allemand et en polonais, le premier formulaire et le nom du capteur s'affichent donc avec les libellés anglais de repli, et les étapes de migration n'ont aucune traduction.
- `README.md` et `README-fr.md` annoncent quatre langues (`en`, `fr`, `de`, `cs`), alors que le dossier contient cinq catalogues et que `pl` n'est documenté nulle part.
- `_async_take_legacy_entity_id` supprime une entrée de registre du domaine `versatile_thermostat` : une réinstallation de Versatile Thermostat après cette opération ne recréera pas le capteur historique, et l'utilisateur perd l'historique associé.
- La création d'un capteur pour un thermostat ajouté après l'entrée globale ne survient qu'au rechargement de l'entrée globale : le chargement de la nouvelle entrée Versatile Thermostat ne suffit pas.
