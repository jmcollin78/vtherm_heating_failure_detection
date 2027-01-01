# Tasks

## 1. Table de champs et constantes partagées

- [x] 1.1 Ajouter dans `const.py` la dataclass gelée `ConfigField(key, kind, min, max, step, unit, options)` avec sa propriété `numeric`, le tuple `CONFIG_FIELDS` décrivant les six réglages dans l'ordre d'affichage, et l'index `CONFIG_FIELD_BY_KEY`. Vérifier que `CONFIG_FIELD_BY_KEY` contient exactement les six clés de `CONFIG_KEYS` via un test d'égalité d'ensembles.
- [x] 1.2 Ajouter dans `const.py` les constantes de portée (`SCOPE_GLOBAL`, `SCOPE_DEDICATED`), les codes d'erreur (`ERR_OUT_OF_RANGE`, `ERR_INVALID_TYPE`, `ERR_UNKNOWN_FIELD`, `ERR_NO_CONFIG_ENTRY`, `ERR_NO_GLOBAL_ENTRY`), et les constantes de distribution du bundle (`STATIC_URL`, `WWW_DIR`, `UI_BUNDLE_NAME`, `DASHBOARD_DOMAIN`, `DASHBOARD_VERSION`). Vérifier l'import du module sans erreur avec `python -c "import custom_components.vtherm_heating_failure_detection.const"`.
- [x] 1.3 Faire dériver `_options_schema()` de `config_flow.py` de `CONFIG_FIELDS` au lieu de bornes codées, et vérifier que les six sélecteurs produits portent les mêmes bornes, pas et unités qu'avant via un test comparant sélecteurs et table.

## 2. Résolution exclusive et provenance

- [x] 2.1 Créer `config_store.py` avec la valeur gelée `EffectiveConfig(values, scope, entry_id)`, `_is_global_entry()`, `_find_entries()`, `get_global_entry()`, `get_dedicated_entry()` et `resolve_effective(hass, vtherm_uid)`. Vérifier par test que la résolution renvoie la portée `dedicated` avec l'identifiant de l'entrée dédiée quand elle existe, la portée `global` sinon, et les défauts du schéma quand aucune entrée n'existe.
- [x] 2.2 Implémenter `validate_values(changes)` retournant un code de refus par clé fautive, en refusant clé inconnue, type incorrect, valeur hors bornes et valeur d'énumération absente. Vérifier par test qu'un lot à deux champs fautifs rapporte les deux champs et qu'un lot valide retourne un dictionnaire vide.
- [x] 2.3 Implémenter `build_entry_data()`, `apply_values()`, `async_create_dedicated_entry()` et `async_remove_dedicated_entry()` en respectant le semis complet et le vidage d'`options`. Vérifier par test que la création d'une entrée dédiée produit un jeu des six clés identique aux valeurs effectives d'avant création, et que la suppression ramène la résolution à la portée `global`.
- [x] 2.4 Faire que `async_create_dedicated_entry()` lève l'erreur `no_global_entry` quand l'entrée globale est absente, et que la commande appelante la remonte telle quelle. Vérifier par test que la création échoue sans créer d'entrée dans ce cas.

## 3. Bascule du plugin sur la nouvelle résolution

- [x] 3.1 Remplacer `models.effective_config()`, `_plugin_configs()` et `default_config()` par une délégation à `config_store.resolve_effective()`, en adaptant les appelants `manager.post_init()`, `factory.supports()` et `__init__._reload_thermostats()`. Vérifier que la suite existante passe après adaptation des assertions de résolution.
- [x] 3.2 Supprimer `legacy_config()`, `LEGACY_*` et `_legacy_central_values()` / `_legacy_target_values()` de `config_flow.py`, ainsi que `_target_overrides()`. Vérifier qu'aucune référence ne subsiste avec `rg 'LEGACY_|legacy_config|_target_overrides'` et que `pytest` reste vert.
- [x] 3.3 Mettre à jour `public_config()` / `add_custom_attributes()` pour que les attributs publiés restent identiques à l'existant (mêmes noms, mêmes unités, `activation_template` toujours omis). Vérifier par test que le dictionnaire d'attributs publié est inchangé pour un même jeu de valeurs.

## 4. Migration des entrées dédiées partielles

- [x] 4.1 Implémenter la passe de migration dans `config_store.py`, complétant chaque entrée dédiée qui ne définit pas les six clés avec les valeurs de l'ancien modèle (défauts → hérités → global → ciblé), puis écrivant le jeu complet. Vérifier par test qu'une entrée `{temperature_delta: 1.0}` avec un global `{delay_minutes: 20}` ressort avec `delay_minutes: 20`.
- [x] 4.2 Rendre la migration idempotente : une entrée déjà complète n'est jamais réécrite, et une seconde exécution ne change aucune valeur. Vérifier par test rejouant la migration deux fois et comparant les données d'entrée avant et après la seconde passe.
- [x] 4.3 Brancher la migration dans `async_setup_entry()` avant l'enregistrement de la factory, et journaliser un avertissement quand les valeurs héritées ne sont plus lisibles. Vérifier par test que la migration est appelée avant toute résolution de configuration.
- [x] 4.4 Traiter un échec de migration d'une entrée sans interrompre le chargement du plugin : l'entrée reste inchangée et l'échec est journalisé. Vérifier par test simulant une erreur d'écriture sur une entrée et constatant que le chargement aboutit.

## 5. Entrée globale obligatoire

- [x] 5.1 Garantir dans `async_setup_entry()` la création de l'entrée globale (`unique_id` égal au domaine) quand elle est absente, et ne rien faire quand elle existe. Vérifier par test que le premier chargement crée l'entrée et que le second ne crée pas de doublon.
- [x] 5.2 Adapter `config_flow.py` pour que l'étape globale ne soit plus le premier formulaire utilisateur, et que le flux refuse de créer une entrée dédiée sans entrée globale avec un abandon explicite. Vérifier par test de flux que la création d'une dédiée est interrompue quand l'entrée globale est absente.

## 6. Commandes WebSocket

- [x] 6.1 Créer `websocket_api.py` avec `async_register_commands()` / `async_unregister_commands()` et les trois commandes `config/get`, `config/save`, `config/scope`, toutes réservées aux administrateurs. Vérifier par test que chaque commande est enregistrée une seule fois sur deux appels successifs et qu'un appel non administrateur est refusé.
- [x] 6.2 Implémenter la charge utile de lecture : thermostat ciblé ou absent, portée, identifiant d'entrée, valeurs effectives complètes et description des champs issue de `CONFIG_FIELDS`. Vérifier par test que la réponse décrit chaque champ avec sa clé, son type, ses bornes, son pas et son unité, et que les valeurs sont toujours complètes.
- [x] 6.3 Implémenter l'enregistrement atomique : validation du lot entier, écriture d'aucune valeur en cas de refus, réponse portant `saved` et `errors`. Vérifier par test qu'un lot à une valeur hors bornes n'écrit rien et que l'entrée reste identique à l'avant-appel.
- [x] 6.4 Implémenter la bascule de portée avec semis immédiat et réapplication au thermostat concerné, en renvoyant la charge utile relue. Vérifier par test que la bascule vers `dedicated` crée l'entrée avec les valeurs effectives courantes, que la bascule vers `global` la supprime, et qu'aucun autre thermostat n'est rechargé.
- [x] 6.5 Renvoyer les refus structurés (`no_config_entry`, `no_global_entry`, codes par champ) avec un message traduisible, et vérifier par test que la carte reçoit un code exploitable pour chaque cas de refus.

## 7. Enregistrement du plugin auprès du dashboard

- [x] 7.1 Ajouter dans `__init__.py` l'enregistrement de la route statique via `hass.http.async_register_static_paths` avec `StaticPathConfig`, protégé par un drapeau dans `hass.data` et par la capture de `RuntimeError`. Vérifier par test que deux chargements successifs n'enregistrent la route qu'une fois.
- [x] 7.2 Enregistrer le plugin auprès du dashboard (`register_ui_plugin` avec l'URL versionnée par le manifeste) uniquement quand le domaine du dashboard est chargé, et le désenregistrer au déchargement de la dernière entrée. Vérifier par test que la déclaration est absente quand le dashboard n'est pas chargé et qu'elle est retirée au dernier déchargement.
- [x] 7.3 Ajouter `after_dependencies: ["http", "vtherm_dashboard"]` au manifeste et vérifier que `manifest.json` reste valide et que le chargement ne dépend plus de l'ordre d'installation.

## 8. Frontend : socle et widget de thermostat

- [x] 8.1 Créer `ui/` (Vite, TypeScript, Lit, Vitest, happy-dom) avec `vite.config.ts` en sortie vers `custom_components/vtherm_heating_failure_detection/www`, `emptyOutDir: true`, SDK groupé et `chunkFileNames` en sous-dossier. Vérifier que `npm run build` produit le bundle et que `npm test` s'exécute.
- [x] 8.2 Implémenter `ui/src/main.ts` déclarant le plugin avec la garde de double définition, `ensureHaControls()` et les trois contributions (`thermostat_widget`, `thermostat_config`, `general_config`) rangées dans le groupe des fonctionnalités, avec `save_actions: "component"`. Vérifier par test unitaire que le module ne déclare chaque contribution qu'une fois et que les trois contributions sont présentes.
- [x] 8.3 Implémenter `ui/src/entities.ts` avec le prédicat de visibilité basé sur la présence du capteur de panne et l'extraction des états de panne chauffage et refroidissement par clé d'attribut. Vérifier par test que le widget est proposé quand le capteur existe et qu'il ne l'est pas sinon.
- [x] 8.4 Implémenter le widget de thermostat affichant l'état chauffage, l'état refroidissement, un état sain et un état non configuré. Vérifier par test que chaque état produit le libellé attendu.
- [x] 8.5 Enrichir le widget de l'état de surveillance en cours (chauffage, refroidissement, aucune) lu dans les attributs de suivi du plugin, et du temps restant avant la prochaine détection rapporté au délai configuré. Vérifier par test que le chauffage et le refroidissement en cours sont distingués, qu'aucune ligne de décompte n'est dessinée sans suivi, que le délai configuré sert de total quand il est lisible, et qu'une échéance imminente affiche une minute et jamais zéro.

## 9. Frontend : page de configuration

- [x] 9.1 Implémenter `ui/src/config-api.ts` nommant les trois commandes, typant les charges utiles et exposant l'extraction du code d'erreur. Vérifier par test que le code est lu depuis la propriété `code` comme depuis `data.code`.
- [x] 9.2 Implémenter la page de configuration par thermostat : affichage de la provenance, rendu des champs depuis la description serveur, action de bascule de portée et lien vers la configuration générale. Vérifier par test que la page propose « personnaliser » en portée globale et « revenir aux valeurs globales » en portée dédiée.
- [x] 9.3 Implémenter l'enregistrement par lot avec affichage des refus par champ et relecture des valeurs après succès. Vérifier par test qu'un refus conserve les valeurs affichées et marque le champ fautif.
- [x] 9.4 Implémenter la page de configuration générale éditant l'entrée globale, sans action de bascule de portée. Vérifier par test que la page ne rend aucun bouton de bascule.
- [x] 9.5 Tracer dans `ui/src/detection-diagram.ts` le schéma de la fenêtre de détection : délai en abscisse, variation de température attendue en ordonnée, droite de la variation attendue, verticale du délai et deux courbes distinguant un chauffage qui atteint la variation attendue avant le délai d'un chauffage qui ne l'atteint pas. Vérifier par test que le délai, la variation et l'échéance figurent dans le tracé, que le schéma porte un intitulé accessible, et qu'une fenêtre inapplicable affiche la note à la place du schéma.
- [x] 9.6 Insérer le schéma dans la page de configuration d'un thermostat, à la suite des champs, en le calculant depuis le brouillon et en lisant l'unité de température du champ qui en porte une. Vérifier par test que le schéma suit une valeur modifiée avant enregistrement et que la note remplace le tracé quand un réglage est vidé.

## 10. Traductions et documentation

- [x] 10.1 Ajouter les textes des cartes et des refus dans `strings.json` et dans les cinq traductions (`en`, `fr`, `de`, `cs`, `pl`), avec repli sur l'anglais. Vérifier par test que chaque clé présente en français existe en anglais et qu'aucune clé n'est orpheline entre `strings.json` et le frontend.
- [x] 10.2 Documenter dans `README.md` et `README-fr.md` le nouveau modèle (configuration globale obligatoire, personnalisation complète, absence d'héritage partiel), la rupture de couverture des thermostats historiques et la présence du widget dans le dashboard. Vérifier que la section de rupture décrit explicitement le cas d'un thermostat couvert uniquement par les réglages historiques du core.
- [x] 10.3 Renommer le libellé français du template d'activation en « Template » dans le catalogue du frontend et dans `translations/fr.json`, et vérifier qu'aucune occurrence de « gabarit » ne subsiste ni dans les sources ni dans le bundle compilé.
- [x] 10.4 Décrire le template d'activation comme un champ de type `template` portant l'exemple `{{ True }}`, dessiné par le sélecteur de template du formulaire d'options et par l'éditeur de template de la carte. Vérifier par test que la table de champs décrit ce type et cet exemple, que la charge utile de lecture les transporte, et que le bundle ne code ni l'un ni l'autre en dur.

## 11. Vérification d'intégration

- [ ] 11.1 Vérifier de bout en bout sur une instance de test : installer le plugin avec le dashboard, constater le widget et la page de configuration, basculer un thermostat en personnalisation, modifier une valeur, constater la prise en compte par la détection sans redémarrage, puis revenir aux valeurs globales.
- [ ] 11.2 Vérifier la migration sur une installation de test contenant une entrée dédiée partielle et une entrée globale, en comparant les valeurs effectives avant et après mise à jour. Confirmer l'égalité stricte.
- [x] 11.3 Exécuter `pytest` et `npm test`, et confirmer que `openspec validate add-vtherm-dashboard-card --strict` reste valide.

## Workflow follow-up

- Archiver la change après revue et validation du projet.
- Vérifier le résultat archivé et les capacités fusionnées dans `openspec/specs/`.
