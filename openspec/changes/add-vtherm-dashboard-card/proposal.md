# Proposal

## Why

Le plugin n'est aujourd'hui réglable que par les formulaires de configuration de Home Assistant, et son algorithme de résolution mélange quatre sources (défauts, réglages hérités du core, entrée globale, surcharge ciblée) en fusionnant les surcharges par-dessus la configuration globale. Ce modèle hybride rend impossible de dire ce qu'un thermostat utilise réellement, empêche d'offrir un réglage par thermostat dans le dashboard, et conserve une dépendance au mécanisme historique de Versatile Thermostat alors que ce mécanisme disparaît.

Le dashboard VTherm offre désormais des points d'extension par plugin. Le plugin doit y exposer un widget d'état et sa page de configuration, et aligner sa résolution sur le modèle en couches déjà éprouvé par `vtherm_pellet_stove` : une configuration centrale, une personnalisation optionnelle par thermostat, la personnalisation remplaçant entièrement la configuration centrale.

## What Changes

- **Modèle de résolution** : la résolution cesse de fusionner. Une entrée dédiée, quand elle existe, fournit **toutes** les valeurs et la configuration globale est ignorée. La configuration globale fournit toutes les valeurs quand aucune entrée dédiée n'existe. Les défauts du schéma s'appliquent seulement quand aucune entrée n'existe.
- **BREAKING** : la lecture des réglages hérités de Versatile Thermostat (`use_heating_failure_detection_feature` et les seuils historiques) est supprimée de la résolution. Un thermostat qui n'était couvert que par ces réglages n'est plus couvert.
- **BREAKING** : la surcharge n'est plus un différentiel. Une entrée dédiée porte un jeu complet de valeurs ; l'exigence « retirer de la surcharge les valeurs égales au global » est supprimée, ce qui rend possible une entrée dédiée dont une valeur est identique à la globale.
- **Migration** : au chargement, toute entrée dédiée partielle existante est complétée une fois avec les valeurs effectives qu'elle produisait sous l'ancien modèle, puis écrite en entier. Le comportement d'un thermostat personnelisé est préservé à l'identique pendant la migration.
- **Configuration globale obligatoire** : l'entrée globale est créée à l'instanciation du plugin. Une personnalisation ne peut être créée que si l'entrée globale existe, et sa suppression ramène le thermostat à la configuration globale.
- **Table de champs partagée** : les bornes, unités et options de chaque réglage sont décrites une seule fois et consommées à la fois par le formulaire d'options et par la validation des commandes WebSocket.
- **Édition depuis le dashboard** : trois commandes WebSocket réservées aux administrateurs permettent de lire les valeurs effectives et leur provenance, d'enregistrer un lot de valeurs validées, et de basculer un thermostat entre configuration globale et entrée dédiée.
- **Widget et page de configuration** : le plugin déclare un widget de thermostat et une page de configuration qui s'insèrent dans le menu d'un thermostat du dashboard, ainsi qu'une page de configuration générale éditée depuis la carte générale. Les écritures passent par les commandes du plugin, le dashboard ne persistant pas les options d'un plugin tiers.
- **Contenu du widget** : le widget indique ce que la détection surveille à cet instant (chauffage, refroidissement, ou rien) et le temps restant avant la prochaine détection, rapporté au délai configuré. Un thermostat en mode chauffage dont la puissance reste sous le seuil ne surveille rien : c'est l'état du suivi qui est publié, pas le mode HVAC.
- **Schéma de la fenêtre de détection** : la page de configuration trace le délai en abscisse et la variation de température attendue en ordonnée, avec la droite de la variation attendue, la verticale du délai et deux courbes schématiques — un chauffage qui fonctionne croise la droite avant le délai, un chauffage défaillant ne la croise pas et la panne est déclarée à l'échéance. Le schéma suit le brouillon, donc une valeur en cours de saisie s'y voit avant l'enregistrement. Il est tracé dans le plugin et non par la bibliothèque de schémas du dashboard, dont les identifiants sont figés.
- **Champ template et exemple** : le réglage du template d'activation devient un vrai champ template, dessiné par l'éditeur de template de Home Assistant et non par une zone de texte. La description du champ porte un exemple (`{{ True }}`), affiché tant que le champ est vide, pour montrer ce qu'il attend sans phrase d'explication. Le libellé français dit « Template » et non « Gabarit ».

## Capabilities

### New Capabilities

- `dashboard-integration`: déclaration du plugin auprès du dashboard, enregistrement de la route statique du bundle, contributions de widget de thermostat et de page de configuration, prédicat de visibilité des cartes, et chargement des traductions.
- `settings-editing`: commandes WebSocket de lecture, d'enregistrement validé et de bascule de portée, forme de la charge utile des champs, atomicité d'un enregistrement, codes de refus et réponses de relance des thermostats concernés.

### Modified Capabilities

- `settings-resolution`: la précédence à quatre niveaux fusionnés devient une sélection exclusive (dédiée, sinon globale, sinon défauts) ; la conversion des réglages hérités et l'exigence de retrait des valeurs égales au global sont supprimées ; la table de champs devient la source des bornes ; une exigence de migration unique est ajoutée.
- `configuration-flow`: l'entrée globale devient obligatoire et créée à l'instanciation ; le préremplissage depuis les réglages hérités est supprimé ; une entrée dédiée enregistre un jeu complet de valeurs ; le préremplissage d'une nouvelle entrée dédiée reprend les valeurs effectives courantes.
- `integration-lifecycle`: la factory ne prend en charge que les thermostats couverts par une entrée du plugin ; la création ou la suppression d'une entrée dédiée recharge le thermostat concerné sans passer par un rechargement complet.

## Impact

- `custom_components/vtherm_heating_failure_detection/models.py` : `effective_config()` et `_plugin_configs()` remplacés par une résolution sélective ; `legacy_config()` supprimé.
- `custom_components/vtherm_heating_failure_detection/const.py` : ajout de la description des champs, des portées et des codes d'erreur ; ajout des constantes de route statique et de version du dashboard ; `ConfigField` porte aussi un exemple de saisie (`placeholder`), utilisé par le champ du template d'activation.
- `custom_components/vtherm_heating_failure_detection/config_flow.py` : `_target_overrides()`, `_legacy_central_values()`, `_legacy_target_values()` et les constantes `LEGACY_*` supprimés ; schéma dérivé de la table de champs, le template d'activation étant dessiné par un sélecteur de template.
- `custom_components/vtherm_heating_failure_detection/__init__.py` : enregistrement de la route statique et du plugin auprès du dashboard, désenregistrement au déchargement, migration des entrées dédiées.
- `custom_components/vtherm_heating_failure_detection/manifest.json` : déclaration des dépendances d'ordre `http` et `vtherm_dashboard`, montée de version.
- Nouveaux modules : `config_store.py` (résolution, validation, écriture, création et suppression des entrées dédiées) et `websocket_api.py` (les trois commandes).
- Nouveau frontend `ui/` : projet Vite et Lit, widget de thermostat, page de configuration, page de configuration générale, schéma de la fenêtre de détection (`detection-diagram.ts`), bundle compilé dans `www/`.
