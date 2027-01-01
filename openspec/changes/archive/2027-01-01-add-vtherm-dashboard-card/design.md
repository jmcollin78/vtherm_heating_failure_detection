# Design

## Context

Voir `proposal.md` — Why pour la motivation. Ce document ne traite que de l'état actuel qui contraint l'approche et des choix techniques.

Le plugin résout aujourd'hui sa configuration dans `models.effective_config()`, qui empile quatre sources (`default_config()` → `legacy_config()` → global → targeted). Les entrées ciblées sont stockées en différentiel par `config_flow._target_overrides()`, qui retire toute valeur égale au global. La configuration résolue est publiée en attributs du `climate` par `manager.add_custom_attributes()`, et non exposée par des entités propres.

Deux plugins du même auteur servent de référence, avec des choix différents qu'il faut départager :

|                       | `vtherm_auto_start_stop`                    | `vtherm_pellet_stove`                   |
| --------------------- | ------------------------------------------- | --------------------------------------- |
| Où vivent les valeurs | dans des entités `switch`/`select`/`number` | dans les `config_entry.data`            |
| Rôle des entrées      | couverture, valeurs utilisées comme semis   | couverture et valeurs                   |
| Résolution            | `per_entry or global_entry` (sélection)     | `per_entry or global_entry` (sélection) |
| Écriture              | `hass.callService` sur les entités          | WebSocket `config/save`                 |

Le point commun décisif : **les deux résolvent par sélection exclusive**. Le point de divergence est le support de stockage.

Le dashboard ne persiste pas les options d'un plugin tiers : `save_actions: "component"` est obligatoire, et c'est l'intégration qui écrit.

## Goals / Non-Goals

**Goals**

- Aligner la résolution sur la sélection exclusive, sans changer les entités publiées (`binary_sensor` et identité du capteur inchangés).
- Offrir l'édition des réglages depuis le dashboard, avec un contrat de validation unique partagé avec le formulaire d'options.
- Permettre la bascule globale ↔ personnalisée depuis la carte, avec un comportement préservé au moment de la bascule.
- Supprimer toute lecture des réglages historiques du core, sans perte de comportement pour les installations existantes.

**Non-Goals**

- Migrer les réglages du plugin vers des entités (`switch`/`select`/`number`). Les valeurs restent dans les entrées de configuration, ce qui préserve l'absence de nouvelles entités à enregistrer et le mode de publication actuel par attributs.
- Ajouter un widget global. Le dashboard possède déjà un widget global des alertes VTherm.
- Ajouter une commande de réinitialisation de la détection. Elle n'existe pas aujourd'hui et n'est pas nécessaire à la carte.
- Écrire dans la configuration historique de Versatile Thermostat, dans un sens comme dans l'autre.
- Fournir une intégration continue Node. Le bundle est compilé et versionné à la main.

## Decisions

### D1 — Stockage : entrées de configuration, pas d'entités

**Décision** : les six réglages restent dans `config_entry.data`. Aucune entité de réglage n'est créée.

**Pourquoi** : le plugin publie déjà sa configuration par attributs du `climate`, et sa valeur ajoutée est la détection, pas l'exposition de réglages. Passer à des entités porterait la surface du plugin de un à six entités par thermostat couvert, pour un besoin qui n'est pas exprimé. Le modèle pellet fournit exactement la mécanique dont on a besoin — entrée globale, entrée dédiée optionnelle, sélection exclusive, semis — sans imposer d'entités.

**Conséquence assumée** : un réglage n'étant pas une entité, il n'est pas pilotable par une automatisation (`number.set_value`), n'apparaît pas sur la page de l'appareil et n'a pas d'historique dans le recorder. C'est accepté : la configuration décrit un seuil de diagnostic, elle n'est pas un actionneur que l'on modulerait selon la présence ou l'heure.

**Alternative écartée** : modèle `vtherm_auto_start_stop` (entités + semis). Il expose cinq entités de réglage par thermostat — un `switch` (activation), deux `select` (mode d'arrêt, niveau) et deux `number` (délai, seuil d'erreur) — soit six entités avec le capteur de panne, contre une seule aujourd'hui. Écarté pour trois raisons : ce coût d'exposition n'est pas justifié par le besoin ; il impose un pont d'état restauré et un ordre de démarrage entre entités et gestionnaire ; et `activation_template` est un template Jinja, qui deviendrait une entité `text` peu commode à éditer et à valider. Le modèle est pertinent quand les réglages doivent être des actionneurs ; ce n'est pas le cas.

### D2 — Résolution : sélection exclusive, sans fusion

**Décision** : `resolve_effective(hass, vtherm_uid)` renvoie une valeur immuable de forme `EffectiveConfig(values, scope, entry_id)`. La sélection est `per_entry or global_entry`, complétée par les défauts du schéma.

```
  entree dediee ?
       |
       +-- oui --> values = dediee (COMPLET), scope = "dedicated"
       |
       +-- non --> entree globale ?
                     |
                     +-- oui --> values = globale (COMPLET), scope = "global"
                     |
                     +-- non --> values = defaults, scope = "global", entry_id = None
```

**Pourquoi** : c'est le modèle déjà en production sur deux plugins, et le seul qui rende la provenance affichable dans la carte. Exposer `scope` et `entry_id` évite que la carte recalcule une règle de priorité qu'elle ne devrait pas connaître.

**Alternative écartée** : conserver la fusion et n'exposer que les valeurs. Écarté : la carte ne pourrait pas dire d'où viennent les valeurs ni quelle action proposer, et la migration resterait nécessaire de toute façon pour les différentiels.

### D3 — Table de champs partagée dans `const.py`

**Décision** : une dataclass gelée `ConfigField(key, kind, min, max, step, unit, options, placeholder)` et un tuple `CONFIG_FIELDS` dans `const.py`, consommés par le schéma du formulaire d'options, par la validation des commandes WebSocket, et sérialisés vers la carte.

**Pourquoi** : la carte doit dessiner des contrôles justes sans dupliquer les bornes, et une valeur acceptée par un formulaire doit être acceptée par une écriture. Une seule table rend la divergence impossible.

`placeholder` suit la même logique : l'exemple affiché dans un champ vide est une propriété du champ, pas de la carte. Le champ du template d'activation porte `{{ True }}`, ce qui montre la forme attendue sans ajouter de phrase d'explication. Un champ sans exemple sérialise `None` et la carte n'affiche aucune amorce.

`kind` distingue `template` de `text` : les deux valident une chaîne, mais le premier est dessiné par `selector.TemplateSelector()` côté formulaire et par le type `template` du SDK côté carte, donc par l'éditeur de template de Home Assistant — coloration syntaxique, complétion d'entités et aperçu, qu'une zone de texte nue ne donne pas.

**Alternative écartée** : deux jeux de bornes, un par chemin d'écriture. Écarté : c'est précisément la source de dérive constatée sur d'autres intégrations, et la carte afficherait des bornes différentes de celles du formulaire.

### D4 — Écriture : lot validé, atomique, sur l'entrée détentrice

**Décision** : `config/save` valide le lot entier, retourne les refus par champ, et n'écrit rien si un seul champ est refusé. L'écriture cible l'entrée détentrice (`entry_id` de la résolution) et écrit `entry.data`, en vidant `entry.options` pour que la lecture `options or data` reste cohérente.

**Pourquoi** : la carte édite plusieurs champs avant de valider. Une écriture partielle laisserait un état intermédiaire incohérent entre l'affichage et la détection. Vider `options` évite qu'une valeur périmée d'`options` masque la nouvelle valeur de `data`.

**Alternative écartée** : écriture champ par champ, comme `vtherm_auto_start_stop` le fait par service. Écarté ici parce que la carte enregistre un formulaire, pas un contrôle isolé, et parce que le refus doit pouvoir nommer chaque champ fautif.

### D5 — Bascule de portée : commande dédiée, immédiate, hors brouillon

**Décision** : `config/scope` crée ou supprime l'entrée dédiée immédiatement, sans passer par le brouillon de la carte. La création sème avec les valeurs effectives courantes.

**Pourquoi** : créer ou supprimer une entrée est un changement structurel. Le laisser dans un brouillon permettrait à un « annuler » de la carte de détruire une entrée, ou de laisser une entrée créée sans les valeurs affichées. Le semis garantit qu'aucune régulation ne change de comportement au moment de la bascule.

**Alternative écartée** : faire porter la bascule par le flux d'options de Home Assistant (bouton ouvrant `/config/integrations`). Écarté : c'est un aller-retour hors du dashboard, alors que la bascule est l'action principale de la page.

### D6 — Migration par complétion unique, avant toute résolution

**Décision** : une passe de migration complète chaque entrée dédiée qui ne définit pas les six clés, en reprenant les valeurs effectives que l'ancien modèle produisait (défauts → hérités → global → ciblé), puis écrit le jeu complet. La passe est idempotente et s'exécute avant que la factory ne résolve une configuration. Une entrée déjà complète n'est jamais réécrite.

**Pourquoi** : c'est le seul moyen de supprimer la fusion sans changer silencieusement le comportement d'un thermostat personnalisé. Le semis de D5 ne couvre que les entrées futures.

**Alternative écartée** : migration par version d'entrée (`async_migrate_entry`). Fonctionne, mais impose un bump de version et s'exécute par entrée plutôt qu'au niveau du domaine ; la complétion au chargement du plugin est plus directe et suffit, les entrées n'ayant pas d'autre raison de changer de version. Une migration par formulaire est également écartée : elle demanderait à l'utilisateur de repasser sur chaque thermostat.

**Détail de la fenêtre de migration** : la valeur héritée du core n'est plus lisible une fois le core mis à jour. La migration s'exécute donc au premier démarrage du plugin après mise à jour, quand les valeurs historiques sont encore présentes dans les attributs du thermostat ; si elles ne le sont plus, la complétion retombe sur les défauts et le fait est journalisé.

### D7 — Entrée globale obligatoire, créée à l'instanciation

**Décision** : `async_setup_entry` garantit l'existence de l'entrée globale. `config/scope` refuse une création d'entrée dédiée avec `no_global_entry` si elle manque.

**Pourquoi** : sans entrée globale, il n'y a rien à personnaliser, et « revenir aux valeurs globales » deviendrait une suppression de couverture. L'imposer évite un état où un thermostat couvert n'a aucune configuration de repli.

**Alternative écartée** : autoriser une entrée dédiée sans globale. Écarté : cela rendrait la suppression d'une dédiée destructrice de couverture, et la carte n'aurait pas d'action de repli à proposer.

### D8 — Bundle : compilé localement, versionné, servi avec la version du manifeste

**Décision** : projet Vite + Lit + TypeScript sous `ui/`, sortie dans `custom_components/vtherm_heating_failure_detection/www/`, `emptyOutDir: true`, SDK du dashboard groupé dans le bundle (non externalisé), `chunkFileNames` en sous-dossier `chunks/`. Le répertoire `www/` est versionné. L'URL de déclaration porte `?v=<version du manifeste>`.

**Pourquoi** : le dépôt n'a pas d'intégration continue Node, donc le bundle doit être dans le dépôt. Grouper le SDK évite de dépendre d'une URL d'import relative depuis une route statique. Le paramètre de version invalide le cache à chaque montée de version du plugin.

**Alternative écartée** : externaliser `@vtherm/dashboard-sdk`. Écarté : une route statique n'a pas d'URL de base exploitable pour un import relatif, et une import map externe ajouterait une dépendance de chargement.

### D9 — Enregistrement de la route statique : une fois, tolérant au doublon

**Décision** : `async_register_static_paths` est appelé avec `StaticPathConfig`, protégé par un drapeau dans `hass.data` et par la capture de `RuntimeError` (route déjà enregistrée). Le désenregistrement du plugin auprès du dashboard a lieu au déchargement de la dernière entrée ; la route statique reste en place.

**Pourquoi** : Home Assistant ne permet pas de retirer une route statique. La garder ne coûte rien et évite de complexifier le cycle de vie ; c'est le comportement du plugin de référence.

### D10 — Visibilité : présence du capteur de panne

**Décision** : le widget est proposé pour un thermostat lorsque le capteur de panne du plugin existe dans ses entités. Le statut du widget est dérivé de l'état de panne chauffage et de l'état de panne refroidissement.

**Pourquoi** : avec la résolution exclusive, le capteur n'existe que pour un thermostat couvert. Le prédicat est donc exact par construction, sans interroger la configuration.

**Alternative écartée** : lire la provenance par une commande de configuration dans le prédicat de visibilité. Écarté : le prédicat est évalué de façon synchrone au rendu, une lecture asynchrone y serait coûteuse et instable.

### D11 — Contenu du widget : le suivi en cours, pas le mode HVAC

**Décision** : le widget lit la période de suivi que le gestionnaire tient à jour (`is_tracking`, `elapsed_time_min`, `remaining_time_min`) pour dire ce que la détection surveille — chauffage, refroidissement, ou rien — et le temps restant avant la prochaine détection. Le temps restant est rapporté au délai configuré, lu dans l'attribut `detection_delay_min`.

**Pourquoi** : un thermostat en mode `heat` dont la puissance reste sous le seuil de chauffage ne surveille rien ; déduire l'état du mode afficherait « surveillance chauffage » sur un thermostat que la détection ignore. Les attributs du suivi donnent la réponse exacte et sont déjà publiés, donc le widget n'ajoute aucune commande.

**Conséquence assumée** : le temps restant affiché est un compte à rebours issu de la dernière publication d'attributs. Il se rafraîchit avec le thermostat, pas à la seconde ; un décompte affiché peut donc précéder de quelques dizaines de secondes la détection réelle. C'est acceptable pour un indicateur de prochaine échéance, et la détection reste seule juge de la panne.

**Détail d'affichage** : les minutes restantes sont arrondies à l'unité avec un plancher de `1`, pour qu'une échéance imminente ne s'affiche jamais « 0 min ». Quand le délai configuré est lisible, la ligne dit « 12 min sur 15 » ; sinon elle dit seulement « 12 min », plutôt que d'inventer un total. Sans suivi en cours, aucune ligne de décompte n'est dessinée.

**Alternative écartée** : dériver l'état du mode HVAC (`heat` / `cool` / `off`). Écarté : faux dans le cas courant d'un thermostat chauffant sous son seuil, et incapable de distinguer un thermostat en attente d'un thermostat en suivi.

### D12 — Schéma de la fenêtre de détection, tracé dans le plugin

**Décision** : la page de configuration trace un schéma en SVG inline : le temps en abscisse, la variation de température depuis le début de la période en ordonnée, une droite pointillée à la variation attendue, une verticale au délai, et deux courbes — un chauffage qui fonctionne croisant la droite avant le délai, un chauffage défaillant restant sous la droite jusqu'à l'échéance, où la panne est déclarée. Le schéma suit le brouillon de la carte, donc une valeur en cours de saisie s'y voit avant enregistrement.

**Pourquoi** : les deux réglages ne prennent sens qu'ensemble — le délai seul ne dit pas ce qui est comparé, la variation seule ne dit pas quand le verdict tombe. Le schéma répond en une image à « quand une panne est-elle déclarée ? », ce que deux champs numériques côte à côte ne font pas.

**Conséquence assumée** : le tracé est schématique. L'intégration ne peut pas prédire la vitesse de montée d'une pièce ; les courbes sont une droite pour le cas qui fonctionne et une ligne quasi plate pour le cas défaillant, choisies pour être comparées et non mesurées. Une note sous le schéma le dit, et le schéma n'affiche aucune valeur mesurée.

**Robustesse** : un réglage vidé ou incohérent (délai nul, variation négative) remplace le schéma par une note expliquant pourquoi il n'est pas tracé, plutôt que de dessiner une figure qui contredirait les champs voisins. Un seuil de puissance chauffage connu ajoute une phrase rappelant que le suivi exige de dépasser ce seuil.

**Alternative écartée** : réutiliser la bibliothèque de schémas du dashboard. Écarté : elle illustre les réglages de Versatile Thermostat sous des identifiants figés, qu'un plugin ne peut pas étendre ; le plugin pellet trace de la même façon son propre SVG inline, ce qui garde le schéma dans le bundle du plugin et sous sa responsabilité.

## Risks / Trade-offs

- **[Une entrée dédiée partielle migrée avec des défauts au lieu de l'effectif d'origine]** → La migration est exécutée avant résolution et lit les valeurs historiques tant qu'elles existent ; le cas de valeurs historiques déjà disparues est journalisé en avertissement, et la migration est testée sur une entrée partielle.
- **[Une entrée globale supprimée à la main pendant l'exécution]** → `config/scope` refuse alors la personnalisation (`no_global_entry`) et la carte affiche le refus au lieu d'échouer silencieusement ; l'entrée globale est recréée au prochain chargement du plugin.
- **[Bundle et code Python désynchronisés]** → Une valeur acceptée par la carte mais refusée par la validation serveur apparaît comme un refus sur le champ ; la table unique de D3 rend la divergence improbable, mais le bundle versionné peut rester en retard d'une release. Mitigation : le contrat de champs est sérialisé depuis le serveur, la carte ne code aucune borne.
- **[Perte de couverture pour les thermostats historiques]** → Accepté explicitement : le mécanisme hérité disparaît avec le core. La migration couvre les installations ayant une entrée dédiée ; une installation qui n'avait que des réglages hérités n'est plus couverte, ce que la note de version doit annoncer.
- **[Édition concurrente depuis deux onglets]** → Le dernier enregistrement l'emporte, comme pour tout formulaire d'options. Aucun verrou n'est ajouté ; la carte relit l'état après enregistrement.
- **[Réponse de lecture coûteuse]** → Chaque lecture parcourt les entrées du domaine, dont le nombre reste proportionnel au nombre de thermostats personnalisés ; négligeable à cette échelle, et la carte ne lit qu'à l'ouverture et après écriture.

## Migration Plan

1. Ajouter la description des champs, les portées et les codes d'erreur dans `const.py`, sans changer le comportement.
2. Introduire `config_store.py` avec la résolution exclusive et la migration, en conservant temporairement l'ancienne résolution pour calculer l'effectif de migration.
3. Basculer `models.effective_config()` sur la résolution sélective, supprimer `legacy_config()`, `_plugin_configs()` et `_target_overrides()`.
4. Garantir la création de l'entrée globale dans `async_setup_entry`.
5. Ajouter les trois commandes WebSocket, réservées aux administrateurs.
6. Ajouter l'enregistrement du plugin auprès du dashboard et la route statique.
7. Compiler et versionner le bundle, déclarer les deux contributions et la page de configuration générale.
8. Mettre à jour `strings.json` et les traductions.

**Retour arrière** : le capteur et son identité ne changent pas, donc revenir à la version précédente du plugin laisse les entités intactes. En revanche, une entrée dédiée complétée par la migration reste complète : l'ancienne version la relit comme une entrée ciblée complète, ce qui produit les mêmes valeurs effectives. Aucune restauration de données n'est donc nécessaire.

## Open Questions

- Faut-il exposer le lien vers la page de configuration générale depuis le widget d'un thermostat, ou seulement depuis la page de configuration du thermostat comme le fait le plugin pellet ? Le choix n'affecte ni les specs ni le découpage des tâches.
- La page de configuration doit-elle afficher l'historique de la détection (nombre de cycles en panne) en plus des réglages ? C'est une extension de contenu, sans impact sur le contrat.
