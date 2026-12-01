# Design

## Contexte

Le plugin est un gestionnaire de fonctionnalité enregistré auprès de Versatile Thermostat via `vtherm_api`. Son algorithme est un portage de `feature_heating_failure_detection_manager.py` du core Versatile Thermostat. La rétro-ingénierie a montré que trois défauts du core ont été reproduits fidèlement : le garde-fou de mode, la référence de température partagée et une réinitialisation conjointe des deux états.

Corriger ces défauts crée volontairement une divergence avec le core. Ce choix est assumé : le plugin est publié comme composant autonome, et un plugin dont la détection de refroidissement ne peut jamais se déclencher n'a pas de valeur.

## Décision 1 — Périmètre des modes HVAC

Le core teste `vtherm_hvac_mode == VThermHvacMode_HEAT` puis évalue chauffage **et** refroidissement à l'intérieur de cette branche. La détection de refroidissement n'y est donc qu'un cas particulier du mode chauffage : puissance nulle pendant que la température monte par inertie ou par apport solaire.

Deux lectures sont défendables, et elles ne sont pas équivalentes :

- **Lecture A — héritage** : le refroidissement n'est pas une fonctionnalité de mode `cool`, mais la détection d'un apport thermique parasite pendant une phase de chauffage. Le garde-fou est alors correct et seule la documentation est fautive.
- **Lecture B — fonctionnelle** : une panne de refroidissement en mode `cool` se manifeste par une température qui monte alors que le thermostat demande du froid. Le garde-fou rend la fonction inopérante.

Le plugin nomme l'option `cooling_percent_threshold`, l'expose dans son formulaire et publie un événement `cooling_failure_start` : ces trois éléments n'ont de sens qu'en lecture B, et aucun utilisateur ne configurerait un seuil de refroidissement pour un thermostat qui ne refroidit jamais. La décision retenue est donc la lecture B, qui élargit la détection aux deux modes.

**Conséquence de compatibilité** : un VTherm en mode `cool` pourra désormais émettre des événements de panne de refroidissement. C'est un changement de comportement observable, assumé et documenté comme tel dans la proposition.

## Décision 2 — Suivi séparé par type de panne

L'implémentation actuelle utilise `_high_power_started` et `_zero_power_started` comme horodatages distincts, mais une seule `_baseline_temperature` partagée. Comme les deux suivis peuvent démarrer à des instants différents avec des températures différentes, la seconde écriture écrase la référence de la première.

La correction remplace la référence partagée par une structure de suivi par type, portant : instant de début de période, température de référence, instant de dernière mesure, et un booléen de période en cours. Les deux états de panne restent des champs distincts, ce qu'ils sont déjà.

La méthode `_reset` actuelle écrit la même valeur dans les deux états, ce qui est acceptable pour `off` mais pas pour une remise à zéro sélective. Elle est scindée en une remise à zéro d'un suivi et une remise à zéro globale, cette dernière émettant un événement de fin par panne effectivement active.

## Décision 3 — Valeurs par défaut

`const.py` porte déjà les bonnes valeurs, identiques à celles du core. Les valeurs codées en dur dans `__init__` sont un reliquat sans fonction : elles sont écrasées par `post_init` dès qu'une configuration effective existe, et ne sont observables que dans la fenêtre entre construction et `post_init`.

Plutôt que de corriger les littéraux, ils sont supprimés au profit des constantes. Cela rend la source unique et rend impossible la réapparition de l'écart.

Le choix de conserver `0.9` / `0.0` / `15` / `0.5` plutôt que les valeurs annoncées par la documentation (`1.0` / `0.0` / `30` / `0.0`) est délibéré : ces valeurs sont celles du core, donc celles qu'un utilisateur migrant retrouve, et un seuil de chauffage à `1.0` ne se déclenche que si le thermostat demande exactement 100 % de puissance, ce qui est trop restrictif en pratique.

## Décision 4 — Traductions

Les trois catalogues incomplets suivent la structure de `en.json`. Les libellés sont repris de la terminologie déjà employée dans chaque catalogue pour les champs communs, afin de rester cohérents avec les étapes `thermostat` et `init` déjà traduites.

Un test de cohérence vérifie que chaque catalogue possède exactement les mêmes clés que `en.json`, ce qui empêche la réapparition d'un catalogue partiel.

## Décision 5 — Dépendance `vtherm_api` 0.13.1

Un saut de `0.5.0` à `0.13.1` justifie une vérification de compatibilité plutôt qu'un simple changement de borne. Les symboles effectivement consommés par le plugin ont été confrontés à la version `0.13.1` :

| Symbole                                                                           | État en 0.13.1                                              |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `VThermAPI.get_vtherm_api`                                                        | présent, signature inchangée                                |
| `register_feature_manager` / `unregister_feature_manager` / `get_feature_manager` | présents, signatures inchangées                             |
| `EventType.HEATING_FAILURE_EVENT`                                                 | présent, valeur d'énumération inchangée                     |
| `get_vtherm_logger` / `write_event_log`                                           | présents                                                    |
| `InterfaceFeatureManager`, `InterfaceThermostatRuntime`                           | protocoles présents, propriétés utilisées toutes conservées |
| `valve_diagnostics` et `ValveDiagnosticState`                                     | présents avec les mêmes champs                              |

Les versions intermédiaires n'ont introduit que des ajouts optionnels : hooks de commande, modificateur de consigne, reçus de commande, registre de plugins UI, horodatages de fraîcheur. Aucun n'est requis par ce plugin.

Aucune adaptation d'appel n'est donc nécessaire. Le risque résiduel est documenté : si `versatile_thermostat` embarque une version de `vtherm_api` plus ancienne que celle déclarée, Home Assistant installe la version demandée par le manifeste et non celle du core.

## Décision 6 — Version `1.0.0`

Le manifeste était en `0.1.0` alors que les tags publiés vont jusqu'à `0.2.1`. Le workflow de release réécrit la version du manifeste à partir du tag au moment de la publication, ce qui explique la dérive mais la rend invisible tant qu'aucun tag n'est poussé.

Passer à `1.0.0` acte une API stable. Cela implique que le tag `1.0.0` devra être créé après fusion et que `pyproject.toml` devra porter la même valeur. `hacs.json` ne déclare pas de version et reste inchangé.

## Plan de test

- Refroidissement en mode `cool` : montée anormale ⇒ panne active et événement émis.
- Refroidissement en mode `cool` : température stable ⇒ aucune panne.
- Refroidissement en mode `heat` : comportement historique conservé.
- Mode hors périmètre : aucun suivi, aucune panne.
- Suivi simultané : les deux références restent indépendantes après démarrage des deux périodes.
- Remise à zéro : extinction avec deux pannes actives ⇒ deux événements de fin.
- Valeurs par défaut : instance neuve non configurée ⇒ valeurs de `const.py`.
- Traductions : chaque catalogue possède les clés de `en.json`.

## Risques

- Élargir la détection au mode `cool` peut produire des faux positifs chez les utilisateurs dont le thermostat pilote un groupe froid réellement inefficace mais stable : c'est précisément le comportement attendu, mais il justifie une note de version explicite.
- Fixer `vtherm_api>=0.13.1` exclut les installations dont le core embarquerait une version antérieure ; c'est déjà le cas pour `vtherm_auto_start_stop` et `vtherm_pellet_stove`, donc cohérent avec l'écosystème.
- Le tag `1.0.0` réécrit le manifeste au moment de la publication : si le tag est créé avant la fusion des autres changements, la version publiée différera du contenu.
