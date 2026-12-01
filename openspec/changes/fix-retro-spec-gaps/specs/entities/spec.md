## MODIFIED Requirements

### Requirement: Dénomination traduite

Le nom du capteur SHALL provenir des traductions sous la clé `heating_failure_state`, et l'entité SHALL utiliser le nom de l'appareil comme préfixe. Chaque catalogue de langues fourni SHALL contenir cette clé.

#### Scenario: Langue française
- **WHEN** la langue de Home Assistant est le français
- **THEN** le capteur affiche le libellé français prévu pour `heating_failure_state`

#### Scenario: Langues tchèque, allemande et polonaise
- **WHEN** la langue de Home Assistant est le tchèque, l'allemand ou le polonais
- **THEN** le capteur affiche le libellé de cette langue et non le libellé anglais de repli

## ADDED Requirements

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
