# VTherm Heating Failure Detection

[Read this documentation in English](README.md)

Plugin Home Assistant de détection de panne de chauffage et de refroidissement pour [Versatile Thermostat](https://github.com/jmcollin78/versatile_thermostat).

Il surveille la réponse de la température aux ordres produits par l'algorithme proportionnel du thermostat. En cas d'anomalie durable, il publie un événement compatible avec Versatile Thermostat et expose un capteur binaire utilisable dans les automatisations.

## Fonctionnement

Le plugin crée un gestionnaire `heating_failure_detection` pour chaque VTherm disposant d'une configuration effective.

- Une **panne de chauffage** est détectée lorsque la puissance demandée est supérieure ou égale au seuil de chauffage pendant le délai configuré, sans hausse de température suffisante.
- Une **panne de refroidissement** est détectée lorsque la puissance demandée est inférieure ou égale au seuil de refroidissement pendant le délai configuré, alors que la température continue d'augmenter.
- La détection est inactive lorsque le VTherm est arrêté, ne dispose pas d'algorithme proportionnel ou lorsque le template d'activation retourne une valeur fausse.
- Les deux pannes, chauffage et refroidissement, sont évaluées dans les modes HVAC `heat` et `cool`. En mode `heat`, une panne de refroidissement détecte un apport thermique parasite alors que le thermostat demande du chauffage ; en mode `cool`, la même logique détecte un groupe froid qui ne parvient pas à faire baisser la température.
- Lorsqu'une vue de diagnostic des vannes est fournie par Versatile Thermostat, l'événement indique aussi une vanne potentiellement bloquée ouverte ou fermée.

Les seuils de puissance sont des fractions entre `0` et `1` : `0.80` correspond à `80 %`, `1.0` à `100 %`.

## Prérequis

- Home Assistant avec [Versatile Thermostat](https://github.com/jmcollin78/versatile_thermostat) installé et configuré.
- Un VTherm utilisant un algorithme proportionnel.
- `vtherm_api` version `0.13.1` ou supérieure.
- Facultatif : [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard) pour disposer de la carte dans le tableau de bord. La détection fonctionne sans lui.

Le plugin dépend de l'intégration `versatile_thermostat` et ne commande aucun équipement : il observe l'état du VTherm et signale les anomalies.

## Installation

### Via HACS

[![Ouvrir ce dépôt dans HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jmcollin&repository=vtherm_heating_failure_detection&category=Integration)

1. Dans HACS, ajoutez ce dépôt comme intégration personnalisée.
2. Installez `VTherm Heating Failure Detection`.
3. Redémarrez Home Assistant.
4. Dans **Paramètres > Appareils et services > Ajouter une intégration**, ajoutez `VTherm Heating Failure Detection`.

### Installation manuelle

1. Copiez le dossier [custom_components/vtherm_heating_failure_detection](custom_components/vtherm_heating_failure_detection) dans le dossier `custom_components` de votre instance Home Assistant.
2. Redémarrez Home Assistant.
3. Ajoutez l'intégration `VTherm Heating Failure Detection` depuis **Paramètres > Appareils et services**.

## Configuration

Le plugin repose sur deux sortes d'entrées, et la résolution des valeurs est une **sélection exclusive**, jamais une fusion.

### Entrée globale, créée automatiquement

À son premier démarrage, le plugin crée une entrée **globale** intitulée `Heating failure defaults` et remplie des valeurs par défaut. Elle est le socle commun : tout VTherm qui ne possède pas d'entrée dédiée lit ces valeurs, et c'est aussi ce qui rend sa couverture possible. Elle n'est jamais créée deux fois, et une installation qui la posséderait déjà la conserve intacte.

Vous n'avez donc plus de formulaire à remplir pour commencer : la détection est opérationnelle dès l'installation.

### Entrée dédiée, pour personnaliser un thermostat

Pour donner à un VTherm des réglages propres, ajoutez une entrée de l'intégration et sélectionnez le thermostat. Le formulaire s'ouvre pré-rempli avec les valeurs effectives actuelles, et l'entrée créée **remplace entièrement** l'entrée globale pour ce thermostat.

Deux conséquences à garder en tête :

- une entrée dédiée est **complète** : elle contient toutes les clés. Une valeur identique à la valeur globale y est réellement écrite, et c'est elle qui s'applique ;
- il n'existe **aucun héritage partiel**. Modifier l'entrée globale ne change plus rien pour un thermostat personnalisé, même s'il partage certaines valeurs avec elle. Pour retrouver l'influence des valeurs globales, il faut supprimer son entrée dédiée depuis le dashboard.

La création d'une entrée dédiée est refusée lorsqu'aucune entrée globale n'existe : il n'y aurait rien à personnaliser. Une seconde entrée dédiée pour le même thermostat est également refusée.

### Les réglages

| Option                      | Description                                                                                      | Valeur par défaut |
| --------------------------- | ------------------------------------------------------------------------------------------------ | ----------------- |
| Activer la détection        | Active ou désactive le gestionnaire de détection.                                                | Activé            |
| Seuil de chauffage          | Puissance minimale à partir de laquelle une absence de montée en température est considérée.     | `0.9`             |
| Seuil de refroidissement    | Puissance maximale sous laquelle une hausse de température peut indiquer une anomalie.           | `0.0`             |
| Variation minimale attendue | Hausse minimale de température attendue pendant le délai de détection.                           | `0.5`             |
| Délai de détection          | Durée, en minutes, pendant laquelle la condition doit persister.                                 | `15`              |
| Template d'activation       | Template Home Assistant qui doit retourner `true`, `1`, `yes` ou `on` pour activer la détection. | Vide, donc actif  |

Exemple de template pour ne surveiller que lorsque quelqu'un est présent :

```jinja
{{ is_state('person.alice', 'home') }}
```

Une erreur d'évaluation du template laisse volontairement la détection active, afin de ne pas masquer une panne.

### Couverture des thermostats

Un VTherm n'est surveillé que s'il possède une **configuration effective**, c'est-à-dire s'il est couvert par une entrée dédiée ou par l'entrée globale. Le plugin ne crée aucun gestionnaire pour un thermostat qui n'est couvert par aucune des deux.

Après toute création, modification ou suppression d'une entrée, seuls les VTherm concernés sont rechargés : le seul thermostat visé pour une entrée dédiée, tous les thermostats non personnalisés pour l'entrée globale.

### Rupture de couverture pour les thermostats historiques

**À lire avant de mettre à jour une installation existante.**

Les versions précédentes lisaient les seuils hérités publiés par le cœur de Versatile Thermostat. Un VTherm qui ne disposait que de ces réglages historiques, sans entrée de ce plugin, était donc surveillé malgré tout. **Ce n'est plus le cas.** Les réglages hérités ne constituent plus une source de couverture : un thermostat qui n'était couvert que par eux cesse d'être détecté après la mise à jour.

Concrètement :

- un thermostat qui possédait déjà une entrée dédiée reste couvert, et ses valeurs effectives sont reconstruites à l'identique au démarrage (voir ci-dessous) ;
- un thermostat qui possédait déjà une entrée globale reste couvert par elle ;
- un thermostat qui ne possédait **aucune** entrée de ce plugin et s'appuyait uniquement sur les réglages du cœur **perd sa couverture**, silencieusement, puisque le plugin n'a jamais eu d'entrée à son nom.

Pour le remettre sous surveillance, deux possibilités : le laisser lire l'entrée globale, créée automatiquement à la mise à jour, ou lui créer une entrée dédiée. Vérifiez donc après la mise à jour la liste des capteurs `binary_sensor.*_heating_failure_state` : un capteur disparu signale un thermostat qui n'était couvert que par les réglages historiques.

### Migration des entrées dédiées partielles

L'ancien modèle fusionnait par priorité croissante : les valeurs par défaut, puis les réglages hérités du cœur, puis l'entrée globale, puis ce que l'entrée dédiée déclarait explicitement. Une entrée dédiée pouvait donc ne définir qu'une clé et hériter du reste.

Au premier démarrage de cette version, chaque entrée dédiée incomplète est complétée en une seule écriture, selon cette même priorité. Le thermostat continue donc de tourner avec **exactement** les valeurs qu'il appliquait avant la mise à jour ; seule la manière de les stocker change. L'opération n'est faite qu'une fois : une entrée complète n'est plus jamais réécrite.

Si les réglages historiques d'un thermostat ne sont plus lisibles au moment de la migration, l'entrée est complétée à partir de l'entrée globale et des valeurs par défaut, et un avertissement est écrit dans le journal. Comparez alors les valeurs affichées par la carte avec celles que vous attendiez.

## Carte du tableau de bord

Le plugin est compatible avec [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard). Lorsque ce tableau de bord est installé, le plugin y déclare trois contributions : un widget par thermostat, une page de configuration par thermostat, et une page de configuration générale.

La compatibilité avec le tableau de bord est déclarée par `DASHBOARD_VERSION` dans `const.py` : versions `>=0.2.0-0,<1.0`. Le plugin vérifie que le domaine `vtherm_dashboard` est chargé avant de déclarer quoi que ce soit, et son manifeste place `vtherm_dashboard` dans `after_dependencies` : un tableau de bord installé plus tard est donc pris en compte au rechargement suivant, sans réinstallation.

Le widget affiche l'état de la détection pour un thermostat — panne de chauffe active, panne de froid active, aucune panne, ou détection non configurée — puis ce que la détection surveille à cet instant (chauffage, refroidissement, ou rien) et, lorsqu'une période de suivi est en cours, le temps restant avant la prochaine détection rapporté au délai configuré. Il n'est proposé que pour les thermostats qui possèdent le capteur de panne du plugin.

La page de configuration permet de lire et modifier les valeurs sans passer par les formulaires d'options. Elle indique d'où viennent les valeurs affichées, propose de personnaliser le thermostat (en portée globale) ou de revenir aux valeurs globales (en portée dédiée), et bascule immédiatement, sans attendre un enregistrement. Sous les champs, elle trace la fenêtre de détection — le délai le long de l'axe du temps, la variation attendue le long de l'axe des températures, et deux courbes schématiques, l'une où le chauffage fonctionne, l'autre où il échoue — afin que les deux réglages se lisent ensemble. Un enregistrement est atomique : si une seule valeur est refusée, aucune n'est écrite, et le refus est signalé sur le champ concerné. Les commandes du dashboard sont réservées aux administrateurs.

Le tableau de bord reste facultatif. Sans lui, la détection fonctionne à l'identique : le plugin se contente des formulaires d'options et des capteurs. Ses contributions sont également absentes du tableau de bord lorsqu'il n'est pas installé, sans aucune erreur dans le journal.

## Entités, attributs et événements

Pour chaque configuration ciblée, le plugin crée un capteur binaire dont l'identifiant unique reprend celui historique du VTherm :

```text
<vtherm_unique_id>_heating_failure_state
```

Le capteur est actif lorsqu'une panne de chauffage ou de refroidissement est détectée. Le climate VTherm conserve les attributs de suivi sous `heating_failure_detection_manager`, notamment les états individuels, seuils, délai et état du template.

À chaque début ou fin de panne, le plugin émet l'événement :

```text
versatile_thermostat_heating_failure_event
```

Le payload contient notamment `type`, `failure_type`, `on_percent`, `temperature_difference`, `current_temp`, `target_temp`, `threshold`, `detection_delay_min`, `is_enabled_by_template` et les champs de diagnostic `root_cause`.

Exemple d'automatisation qui notifie uniquement au début d'une panne de chauffage :

```yaml
alias: Alerte panne chauffage VTherm
triggers:
  - trigger: event
    event_type: versatile_thermostat_heating_failure_event
    event_data:
      type: heating_failure_start
      failure_type: heating
actions:
  - action: notify.mobile_app_mon_telephone
    data:
      message: >-
        Le chauffage ne produit pas la hausse de temperature attendue.
mode: single
```

## Limites

La détection signale une réponse thermique anormale ; elle ne peut pas confirmer seule l'origine d'une panne. Vérifiez les équipements, les capteurs de température, la consigne et les délais de chauffe avant toute intervention.

## Langues

Les formulaires de configuration, le nom du capteur binaire et les textes des cartes du tableau de bord sont traduits en anglais (`en`), français (`fr`), allemand (`de`), tchèque (`cs`) et polonais (`pl`). Une clé absente dans une langue s'affiche en anglais.

## Développement

Les tests Python couvrent la résolution des valeurs, la validation, les commandes du dashboard, la migration et les traductions :

```bash
pytest -q
```

Le frontend se trouve dans [ui/](ui/) : Vite, TypeScript, Lit et Vitest. Le bundle produit alimente `custom_components/vtherm_heating_failure_detection/www/` : il est **committé** avec ses sources, faute d'intégration continue Node dans ce dépôt. Voir [ui/README.md](ui/README.md).

```bash
cd ui
npm install
npm test
npm run build   # puis committer le bundle produit avec ses sources
```
