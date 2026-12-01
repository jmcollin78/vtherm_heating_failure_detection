## MODIFIED Requirements

### Requirement: Détection d'une panne de refroidissement

Une panne de refroidissement SHALL être détectée lorsque, pendant au moins le délai configuré en continu, la puissance demandée reste inférieure ou égale au seuil de refroidissement et la température a progressé de plus que la variation minimale attendue par rapport à la température relevée au début de la période.

#### Scenario: Puissance nulle avec température qui monte
- **WHEN** la puissance demandée reste au plus égale au seuil de refroidissement pendant le délai et la température a progressé de plus que la variation attendue
- **THEN** une panne de refroidissement est déclarée active

#### Scenario: Puissance nulle avec température stable
- **WHEN** la puissance demandée reste au plus égale au seuil de refroidissement pendant le délai sans progression notable de la température
- **THEN** aucune panne de refroidissement n'est déclarée

## ADDED Requirements

### Requirement: Application aux deux modes HVAC

La détection SHALL évaluer les pannes de chauffage et de refroidissement dans les modes HVAC `heat` et `cool`. En mode `cool`, la condition de puissance basse correspond au fonctionnement normal du thermostat et une hausse anormale de température pendant cette période constitue l'anomalie recherchée.

#### Scenario: Anomalie en mode refroidissement
- **WHEN** le thermostat est en mode `cool`, la puissance demandée reste au plus égale au seuil de refroidissement pendant le délai et la température a progressé de plus que la variation attendue
- **THEN** une panne de refroidissement est déclarée active et un événement de début est émis

#### Scenario: Mode refroidissement sans anomalie
- **WHEN** le thermostat est en mode `cool` et la température ne progresse pas au-delà de la variation attendue
- **THEN** aucune panne n'est déclarée

#### Scenario: Détection maintenue en mode chauffage
- **WHEN** le thermostat est en mode `heat`, la puissance demandée reste à `0 %` pendant le délai et la température a progressé de plus que la variation attendue
- **THEN** une panne de refroidissement est déclarée active

### Requirement: Suivi indépendant par type de panne

Chaque type de panne SHALL conserver sa propre température de référence, son propre horodatage de début de période et son propre instant de dernière mesure. Le démarrage ou l'abandon du suivi d'un type SHALL ne pas modifier la référence de l'autre type.

#### Scenario: Démarrage simultané des deux suivis
- **WHEN** une période de chauffage et une période de refroidissement démarrent alors que la température est de `19 °C`
- **THEN** chacune mémorise séparément `19 °C` comme référence

#### Scenario: Abandon d'un suivi
- **WHEN** la puissance demandée repasse sous le seuil de chauffage pendant qu'un suivi de refroidissement est en cours
- **THEN** seul le suivi de chauffage est abandonné et la référence de refroidissement reste inchangée

### Requirement: Remise à zéro indépendante des états

La remise à zéro consécutive à une extinction du thermostat ou à une inhibition par template SHALL abandonner les deux suivis et SHALL positionner les deux états de panne à `off`. Elle SHALL émettre un événement de fin pour chaque panne qui était active.

#### Scenario: Extinction pendant les deux pannes
- **WHEN** une panne de chauffage et une panne de refroidissement sont simultanément actives et le thermostat est éteint
- **THEN** les deux pannes sont levées et un événement de fin est émis pour chacune

#### Scenario: Extinction sans panne active
- **WHEN** aucune panne n'est active et le thermostat est éteint
- **THEN** les deux états valent `off` et aucun événement n'est émis
