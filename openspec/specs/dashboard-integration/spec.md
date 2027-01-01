# dashboard-integration Specification

## Purpose

Définir comment le plugin s'inscrit dans le dashboard Versatile Thermostat : déclaration de son bundle, contributions de widget et de page de configuration, visibilité des cartes et désenregistrement au déchargement.

## Requirements

### Requirement: Déclaration du plugin auprès du dashboard

Le plugin SHALL déclarer son bundle auprès du dashboard, en fournissant son domaine, l'URL de son bundle servi localement, et la plage de versions du dashboard qu'il prend en charge. La déclaration SHALL n'avoir lieu que lorsque le dashboard est chargé, et SHALL être silencieusement omise sinon, sans erreur ni échec du chargement de l'intégration.

#### Scenario: Dashboard présent
- **WHEN** l'intégration démarre alors que le domaine du dashboard est chargé
- **THEN** le bundle du plugin est déclaré auprès du dashboard avec le domaine du plugin et une version lue dans le manifeste de l'intégration

#### Scenario: Dashboard absent
- **WHEN** l'intégration démarre sans que le dashboard soit chargé
- **THEN** aucune déclaration n'a lieu et l'intégration termine son chargement normalement

#### Scenario: Bundle déjà servi
- **WHEN** la route statique du bundle a déjà été enregistrée au cours du même démarrage
- **THEN** l'enregistrement n'est pas retenté et le chargement se poursuit

### Requirement: Service du bundle frontend

Le bundle compilé SHALL être versionné dans le dépôt et servi par une route statique enregistrée au démarrage. L'URL fournie à la déclaration SHALL inclure la version de l'intégration, afin qu'une mise à jour du plugin invalide le cache du navigateur.

#### Scenario: URL versionnée
- **WHEN** le plugin déclare son bundle en version `1.1.0`
- **THEN** l'URL de la déclaration contient `?v=1.1.0`

#### Scenario: Rechargement du module
- **WHEN** le module du plugin est évalué une seconde fois dans la même page
- **THEN** il s'abstient de redéfinir ses éléments et ses contributions

### Requirement: Contribution d'un widget de thermostat

Le plugin SHALL contribuer un widget à l'emplacement du widget de thermostat du dashboard, rangé dans le groupe de menu des fonctionnalités. Le widget SHALL afficher au minimum l'état de panne de chauffage et l'état de panne de refroidissement du thermostat, et SHALL proposer un accès à la page de configuration du plugin.

#### Scenario: Thermostat en panne de chauffage
- **WHEN** le thermostat du widget signale une panne de chauffage active
- **THEN** le widget présente cet état comme un problème en cours

#### Scenario: Aucune panne
- **WHEN** le thermostat du widget ne signale ni panne de chauffage ni panne de refroidissement
- **THEN** le widget présente un état sain

#### Scenario: Thermostat non détecté
- **WHEN** le thermostat du widget n'expose pas les données du plugin
- **THEN** le widget affiche un état non configuré plutôt qu'une erreur

### Requirement: Contenu informatif du widget de thermostat

Le widget SHALL indiquer ce que la détection surveille à l'instant affiché — chauffage, refroidissement, ou aucune surveillance en cours.

Cet état SHALL être lu dans la période de suivi publiée par le plugin, et non déduit du mode de fonctionnement du thermostat : un thermostat en mode chauffage dont la puissance reste sous le seuil de chauffage ne surveille rien.

#### Scenario: Surveillance du chauffage en cours
- **WHEN** le thermostat du widget suit une période de chauffage
- **THEN** le widget indique que la surveillance porte sur le chauffage

#### Scenario: Surveillance du refroidissement en cours
- **WHEN** le thermostat du widget suit une période de refroidissement
- **THEN** le widget indique que la surveillance porte sur le refroidissement

#### Scenario: Aucune surveillance en cours
- **WHEN** le thermostat du widget n'est engagé dans aucune période de suivi
- **THEN** le widget indique qu'aucune surveillance n'est en cours

#### Scenario: Chauffage sous son seuil
- **WHEN** le thermostat est en mode chauffage sans période de suivi active
- **THEN** le widget n'annonce pas de surveillance du chauffage

### Requirement: Échéance de la prochaine détection

Lorsqu'une période de suivi est en cours, le widget SHALL afficher le temps restant avant la prochaine détection, et le rapporter au délai configuré lorsque celui-ci est lisible. Sans suivi en cours, aucune échéance SHALL être affichée.

#### Scenario: Délai configuré connu
- **WHEN** le délai de détection configuré est lisible pour le thermostat du widget
- **THEN** le temps restant est présenté par rapport à ce délai

#### Scenario: Délai configuré inconnu
- **WHEN** le délai de détection configuré n'est pas lisible pour le thermostat du widget
- **THEN** le temps restant est affiché seul, sans total inventé

#### Scenario: Aucune échéance sans suivi
- **WHEN** aucune période de suivi n'est en cours
- **THEN** le widget n'affiche aucun temps restant

#### Scenario: Échéance imminente
- **WHEN** le temps restant est inférieur à une minute
- **THEN** le widget affiche une minute et non zéro minute

### Requirement: Contribution d'une page de configuration par thermostat

Le plugin SHALL contribuer une page de configuration à l'emplacement de configuration d'un thermostat du dashboard. La page SHALL présenter la provenance des valeurs effectives du thermostat, les réglages éditables, et l'action de bascule entre configuration globale et personnalisation.

#### Scenario: Thermostat sur la configuration globale
- **WHEN** un thermostat est couvert par la configuration globale
- **THEN** la page indique que les valeurs proviennent de la configuration globale et propose l'action de personnalisation

#### Scenario: Thermostat personnalisé
- **WHEN** un thermostat possède une entrée dédiée
- **THEN** la page indique que les valeurs proviennent de l'entrée dédiée et propose l'action de retour aux valeurs globales

### Requirement: Schéma de la fenêtre de détection

La page de configuration d'un thermostat SHALL tracer un schéma de la fenêtre de détection : le temps écoulé en abscisse, la variation de température depuis le début de la période en ordonnée, et des repères pour la variation attendue et le délai de détection.

Le schéma SHALL distinguer le cas d'un chauffage qui atteint la variation attendue avant le délai de celui d'un chauffage qui ne l'atteint pas, où la panne est déclarée à l'échéance.

#### Scenario: Schéma tracé
- **WHEN** un délai d'au moins une minute et une variation attendue positive ou nulle sont affichés
- **THEN** la page trace le schéma avec le délai et la variation attendue en clair

#### Scenario: Suivi du brouillon
- **WHEN** l'utilisateur modifie le délai ou la variation attendue sans enregistrer
- **THEN** le schéma reflète la nouvelle valeur avant l'enregistrement

#### Scenario: Réglage vidé
- **WHEN** un des deux réglages que le schéma représente est vidé
- **THEN** la page affiche une explication à la place du schéma plutôt qu'une figure incomplète

#### Scenario: Seuil de chauffage connu
- **WHEN** le seuil de puissance de chauffage est lisible
- **THEN** la page rappelle sous le schéma que la surveillance exige de dépasser ce seuil

### Requirement: Caractère indicatif du schéma

Le schéma SHALL être présenté comme indicatif et n'afficher aucune mesure réelle : la vitesse de montée d'une pièce n'est pas connue de l'intégration, et les courbes servent à comparer deux cas, non à mesurer.

#### Scenario: Note d'avertissement
- **WHEN** le schéma est tracé
- **THEN** une note sous le schéma indique qu'il est indicatif

#### Scenario: Aucune mesure affichée
- **WHEN** le schéma est tracé
- **THEN** il n'affiche aucune température relevée ni aucune durée mesurée

### Requirement: Contribution d'une page de configuration générale

Le plugin SHALL contribuer une page de configuration générale, éditant l'entrée globale du plugin. Cette page SHALL être distincte de la page d'un thermostat et SHALL omettre l'action de bascule de portée.

#### Scenario: Édition de l'entrée globale
- **WHEN** la page de configuration générale est affichée
- **THEN** elle présente les valeurs de l'entrée globale et aucune action de bascule de portée

### Requirement: Écriture déléguée au plugin

Les pages de configuration du plugin SHALL déclarer que leurs écritures sont assurées par le composant lui-même et non par le brouillon du dashboard. Chaque modification enregistrée SHALL être transmise au plugin, et l'état affiché SHALL être relu depuis le plugin après l'enregistrement.

#### Scenario: Enregistrement d'une modification
- **WHEN** l'utilisateur valide une valeur modifiée dans la page de configuration
- **THEN** la valeur est transmise au plugin et la page réaffiche les valeurs effectives relues après l'enregistrement

#### Scenario: Refus d'une valeur
- **WHEN** un enregistrement est refusé pour une valeur invalide
- **THEN** la page signale le refus sur le champ concerné et conserve les valeurs précédemment affichées

### Requirement: Visibilité du widget

Le widget SHALL être visible pour un thermostat dès lors que le capteur de panne du plugin existe pour ce thermostat. Un thermostat sans ce capteur SHALL présenter le widget comme non disponible, sans perturber l'affichage du dashboard.

#### Scenario: Capteur présent
- **WHEN** le thermostat courant possède le capteur de panne du plugin
- **THEN** le widget du plugin est proposé pour ce thermostat

#### Scenario: Capteur absent
- **WHEN** le thermostat courant ne possède pas le capteur de panne du plugin
- **THEN** le widget du plugin n'est pas proposé pour ce thermostat

### Requirement: Traductions des cartes

Les textes des cartes SHALL être disponibles en français, en anglais, en allemand, en tchèque et en polonais, avec le français et l'anglais comme référence. Une clé absente dans une langue SHALL se rabattre sur l'anglais.

#### Scenario: Langue non traduite
- **WHEN** le dashboard est en polonais et qu'une clé n'a pas de traduction polonaise
- **THEN** la carte affiche le texte anglais de cette clé
