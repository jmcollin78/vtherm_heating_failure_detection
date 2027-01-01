# detection Specification

## Purpose

Définir l'algorithme de détection d'une réponse thermique insuffisante ou anormale à la puissance demandée par l'algorithme proportionnel d'un Versatile Thermostat, pour le chauffage et pour le refroidissement.

## Requirements

### Requirement: Cycle de détection synchronisé sur la puissance demandée

La détection SHALL s'exécuter à chaque cycle de rafraîchissement du VTherm, sur la base du pourcentage de puissance demandée (`on_percent`) et de la température courante mesurée. Un cycle SHALL mettre à jour au plus une fois l'état de chaque type de panne.

#### Scenario: Cycle sans mesure exploitable
- **WHEN** la température courante ou la puissance demandée est indisponible
- **THEN** le cycle ne modifie aucun état et ne publie aucune mise à jour

### Requirement: Détection d'une panne de chauffage

Une panne de chauffage SHALL être détectée lorsque, pendant au moins le délai configuré en continu, la puissance demandée reste supérieure ou égale au seuil de chauffage et la température n'a pas progressé d'au moins la variation minimale attendue par rapport à la température relevée au début de la période.

#### Scenario: Puissance haute sans montée suffisante
- **WHEN** la puissance demandée reste à `90 %` pendant le délai configuré et la température n'a progressé que de `0.05 °C` alors que la variation attendue est `0.5 °C`
- **THEN** une panne de chauffage est déclarée active

#### Scenario: Puissance haute avec montée suffisante
- **WHEN** la puissance demandée reste à `90 %` pendant le délai et la température a progressé d'au moins la variation attendue
- **THEN** aucune panne de chauffage n'est déclarée

#### Scenario: Délai non atteint
- **WHEN** la puissance demandée reste au-dessus du seuil mais depuis moins que le délai configuré
- **THEN** aucune panne n'est déclarée et le suivi continue

### Requirement: Variation minimale attendue stricte

La comparaison de la progression de température SHALL être stricte : une progression exactement égale à la variation minimale attendue SHALL être considérée comme suffisante, donc sans panne de chauffage.

#### Scenario: Progression égale à la tolérance
- **WHEN** la température progresse exactement de la variation minimale attendue pendant le délai
- **THEN** aucune panne de chauffage n'est déclarée

### Requirement: Poursuite du suivi après une mesure suffisante

Lorsque le délai est écoulé et que la progression est suffisante, le suivi SHALL redémarrer immédiatement depuis l'instant et la température courants, une nouvelle période de surveillance complète étant alors nécessaire avant toute nouvelle conclusion.

#### Scenario: Redémarrage du suivi
- **WHEN** le délai est écoulé, la progression est suffisante, puis la puissance demeure haute avec une température stagnante
- **THEN** une nouvelle période du délai complet est nécessaire avant de déclarer une panne

### Requirement: Détection d'une panne de refroidissement

Une panne de refroidissement SHALL être détectée lorsque, pendant au moins le délai configuré en continu, la puissance demandée reste inférieure ou égale au seuil de refroidissement et la température a progressé de plus que la variation minimale attendue par rapport à la température relevée au début de la période.

#### Scenario: Puissance nulle avec température qui monte
- **WHEN** la puissance demandée reste au plus égale au seuil de refroidissement pendant le délai et la température a progressé de plus que la variation attendue
- **THEN** une panne de refroidissement est déclarée active

#### Scenario: Puissance nulle avec température stable
- **WHEN** la puissance demandée reste au plus égale au seuil de refroidissement pendant le délai sans progression notable de la température
- **THEN** aucune panne de refroidissement n'est déclarée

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

### Requirement: Fin de panne par sortie de condition

Une panne de chauffage SHALL être levée dès que la puissance demandée repasse strictement sous le seuil de chauffage. Une panne de refroidissement SHALL être levée dès que la puissance demandée repasse strictement au-dessus du seuil de refroidissement.

#### Scenario: Baisse de la puissance demandée
- **WHEN** une panne de chauffage est active et la puissance demandée passe sous le seuil de chauffage
- **THEN** la panne est levée

#### Scenario: Reprise de puissance en refroidissement
- **WHEN** une panne de refroidissement est active et la puissance demandée repasse au-dessus du seuil de refroidissement
- **THEN** la panne est levée

### Requirement: Fin de panne par disparition de la condition

Une panne de chauffage SHALL être levée lorsqu'une période complète se termine avec une progression suffisante. Une panne de refroidissement SHALL être levée lorsqu'une période complète se termine sans progression anormale de la température.

#### Scenario: Le chauffage finit par fonctionner
- **WHEN** une panne de chauffage est active et qu'une période complète se termine avec une progression suffisante
- **THEN** la panne est levée et le suivi redémarre

### Requirement: États initiaux et états neutres

Un gestionnaire actif SHALL présenter les deux états de panne à `unknown` tant qu'aucun cycle complet n'a conclu, puis à `off` après le premier cycle. L'état agrégé de panne SHALL être actif si au moins un des deux types de panne est actif.

#### Scenario: Avant le premier cycle
- **WHEN** un gestionnaire vient d'être configuré et n'a pas encore effectué de cycle
- **THEN** les états chauffage et refroidissement valent `unknown`

#### Scenario: Après le premier cycle sans anomalie
- **WHEN** le premier cycle se termine sans anomalie
- **THEN** les deux états valent `off`

#### Scenario: Un seul type en panne
- **WHEN** seule la panne de chauffage est active
- **THEN** l'état agrégé de panne est actif

### Requirement: Modèle de seuils

Les seuils de puissance SHALL être des fractions de `0` à `1`, `0.80` correspondant à `80 %` et `1.0` à `100 %`. Le seuil de chauffage SHALL être comparé de façon inclusive et le seuil de refroidissement de façon inclusive dans le sens opposé.

#### Scenario: Puissance exactement au seuil de chauffage
- **WHEN** la puissance demandée vaut exactement le seuil de chauffage
- **THEN** la condition de puissance haute est considérée remplie

#### Scenario: Puissance exactement au seuil de refroidissement
- **WHEN** la puissance demandée vaut exactement le seuil de refroidissement, par exemple `0.0`
- **THEN** la condition de puissance basse est considérée remplie

## Known Gaps

- Aucun écart connu restant sur l'algorithme de détection : les écarts historiques (référence de température partagée, garde de mode limitée à `heat`, valeurs par défaut codées en dur, couverture de test insuffisante) ont été corrigés.
