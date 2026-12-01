## MODIFIED Requirements

### Requirement: Suspension sans algorithme proportionnel

Lorsque le VTherm n'expose pas de puissance proportionnelle demandée, la détection SHALL ne rien publier et ne rien conclure, quel que soit l'état courant.

#### Scenario: Thermostat sans algorithme proportionnel
- **WHEN** un cycle de détection s'exécute sur un VTherm qui n'expose pas de puissance proportionnelle
- **THEN** aucun état n'est modifié et aucune mise à jour n'est publiée

## ADDED Requirements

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
