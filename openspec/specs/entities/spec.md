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

Le rattachement SHALL s'effectuer en désignant l'appareil existant par son identifiant de registre d'appareil, et non en décrivant l'appareil du thermostat. Le capteur SHALL laisser `device_info` vide et SHALL ne jamais provoquer la création d'un appareil.

#### Scenario: Appareil retrouvé par l'entité climate
- **WHEN** l'entité climate du thermostat est présente dans le registre et rattachée à un appareil
- **THEN** le capteur est rattaché à ce même appareil

#### Scenario: Aucune création d'appareil
- **WHEN** un capteur est créé pour un thermostat dont l'appareil existe déjà
- **THEN** aucun appareil n'est créé et l'appareil du thermostat reste unique

#### Scenario: Appareil introuvable
- **WHEN** le thermostat n'a ni entité climate rattachée à un appareil, ni appareil sur son entrée de configuration
- **THEN** le capteur est créé sans rattachement d'appareil et aucune erreur n'est levée

### Requirement: Repli sur l'entrée de configuration du thermostat

Lorsque l'entité climate du thermostat est enregistrée mais ne porte aucun appareil, le plugin SHALL retrouver l'appareil par l'entrée de configuration du thermostat, et la route par l'entité climate SHALL primer sur ce repli lorsqu'elle aboutit.

#### Scenario: Entité climate sans appareil
- **WHEN** l'entité climate existe dans le registre sans identifiant d'appareil
- **THEN** le capteur est rattaché à un appareil de l'entrée de configuration du thermostat

#### Scenario: Les deux routes aboutissent
- **WHEN** l'entité climate porte un appareil et que l'entrée de configuration du thermostat en porte un autre
- **THEN** c'est celui de l'entité climate qui est retenu

### Requirement: Nettoyage d'un appareil dupliqué par une version antérieure

Le plugin SHALL supprimer un appareil qu'il possède, portant un identifiant de thermostat et ne détenant aucune entité. Un appareil détenant au moins une entité SHALL être conservé, fût-il un doublon.

#### Scenario: Doublon vide
- **WHEN** le plugin possède un appareil portant l'identifiant d'un thermostat et qu'aucune entité n'y est rattachée
- **THEN** cet appareil est supprimé au chargement de l'entrée

#### Scenario: Doublon occupé
- **WHEN** un tel appareil détient une entité
- **THEN** il est conservé

#### Scenario: Appareil du thermostat
- **WHEN** l'appareil appartient à l'entrée de configuration du thermostat et non au plugin
- **THEN** il n'est jamais candidat à la suppression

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

#### Scenario: Redémarrage ou rechargement
- **WHEN** la plateforme est chargée et qu'un capteur couvert est déjà inscrit au registre
- **THEN** une nouvelle instance publie l'état du capteur ; hors reprise de l'identifiant legacy, son `entity_id` est conservé

#### Scenario: Changement d'entrée de rattachement
- **WHEN** un capteur existant est désormais géré par une autre entrée de configuration
- **THEN** la nouvelle entrée publie seule le capteur sous la même identité de registre, y compris au retour à l'entrée globale après suppression de la surcharge

### Requirement: Rafraîchissement sur mise à jour du gestionnaire

Le capteur SHALL se rafraîchir lorsque le gestionnaire du thermostat publie une mise à jour, et SHALL ignorer les mises à jour concernant un autre thermostat.

#### Scenario: Mise à jour d'un autre thermostat
- **WHEN** le gestionnaire d'un autre thermostat publie une mise à jour
- **THEN** le capteur ne réécrit pas son état

### Requirement: Dénomination traduite

Le nom du capteur SHALL provenir des traductions sous la clé `heating_failure_state`, et l'entité SHALL utiliser le nom de l'appareil comme préfixe. Chaque catalogue de langues fourni SHALL contenir cette clé.

#### Scenario: Langue française
- **WHEN** la langue de Home Assistant est le français
- **THEN** le capteur affiche le libellé français prévu pour `heating_failure_state`

#### Scenario: Langues tchèque, allemande et polonaise
- **WHEN** la langue de Home Assistant est le tchèque, l'allemand ou le polonais
- **THEN** le capteur affiche le libellé de cette langue et non le libellé anglais de repli

### Requirement: Couverture complète des étapes de configuration

Chaque catalogue de langues fourni SHALL contenir les libellés des étapes `global`, `thermostat`, `thermostat_options` et `init`, ainsi que les libellés de toutes les clés de configuration.

#### Scenario: Formulaire global
- **WHEN** un utilisateur de langue tchèque, allemande ou polonaise ouvre le formulaire global
- **THEN** le titre, la description et les libellés des champs sont traduits dans sa langue

#### Scenario: Formulaire de surcharge issu de la migration
- **WHEN** un utilisateur de langue allemande ouvre l'étape de confirmation d'une surcharge
- **THEN** le titre, la description et les libellés des champs sont en allemand

### Requirement: Catalogues alignés sur les langues documentées

La liste des langues fournies annoncée dans la documentation SHALL correspondre exactement aux catalogues présents dans le dossier de traductions.

#### Scenario: Langue fournie mais non documentée
- **WHEN** un catalogue existe pour une langue absente de la documentation
- **THEN** la documentation est mise à jour pour la mentionner

#### Scenario: Langue documentée mais absente
- **WHEN** la documentation annonce une langue sans catalogue correspondant
- **THEN** la documentation est corrigée

## Known Gaps

- `_async_take_legacy_entity_id` supprime une entrée de registre du domaine `versatile_thermostat` : une réinstallation de Versatile Thermostat après cette opération ne recréera pas le capteur historique, et l'utilisateur perd l'historique associé.
- La création d'un capteur pour un thermostat ajouté après l'entrée globale ne survient qu'au rechargement de l'entrée globale : le chargement de la nouvelle entrée Versatile Thermostat ne suffit pas.
