# settings-editing Specification

## Purpose

Définir les commandes par lesquelles le dashboard lit et modifie la configuration du plugin pour un thermostat, y compris la validation, l'atomicité, les refus et la bascule entre configuration globale et personnalisation.

## Requirements

### Requirement: Lecture des valeurs effectives

Le plugin SHALL exposer une commande de lecture qui renvoie, pour un thermostat donné et pour la configuration globale, les valeurs effectives, leur provenance, l'entrée qui les détient, et la description des champs affichables. La réponse SHALL toujours contenir un jeu complet de valeurs : les défauts du schéma complètent les valeurs absentes.

#### Scenario: Thermostat personnalisé
- **WHEN** la commande de lecture est appelée pour un thermostat possédant une entrée dédiée
- **THEN** la réponse porte la provenance « dédiée », l'identifiant de l'entrée dédiée et les valeurs de cette entrée

#### Scenario: Thermostat non personnalisé
- **WHEN** la commande de lecture est appelée pour un thermostat sans entrée dédiée alors qu'une entrée globale existe
- **THEN** la réponse porte la provenance « globale » et les valeurs de l'entrée globale

#### Scenario: Lecture de la configuration globale
- **WHEN** la commande de lecture est appelée sans thermostat
- **THEN** la réponse porte la provenance « globale » et les valeurs de l'entrée globale

#### Scenario: Aucune entrée
- **WHEN** la commande de lecture est appelée alors qu'aucune entrée du plugin n'existe
- **THEN** la réponse porte les valeurs par défaut du schéma et ne désigne aucune entrée

### Requirement: Description des champs dans la réponse

La réponse de lecture SHALL décrire chaque champ affichable par sa clé, son type de contrôle, ses bornes numérique, son pas, son unité et ses valeurs admises. Cette description SHALL être dérivée de la même table que celle utilisée par le formulaire d'options de l'intégration.

#### Scenario: Champ numérique
- **WHEN** la description est renvoyée pour un champ de seuil exprimé en fraction
- **THEN** le champ est décrit avec son minimum `0`, son maximum `1` et son pas

#### Scenario: Champ texte libre
- **WHEN** la description est renvoyée pour un champ texte sans exemple de saisie
- **THEN** le champ est décrit comme un texte sans borne numérique et sans exemple

### Requirement: Type et exemple de saisie des champs

La description d'un champ SHALL porter son type de saisie et, lorsqu'une forme attendue aide l'utilisateur, un exemple de valeur. Le template d'activation SHALL être décrit comme un champ template, distinct d'un champ texte, afin que la carte le dessine avec l'éditeur de template de Home Assistant, et SHALL porter l'exemple `{{ True }}` tant qu'aucune valeur n'est saisie.

#### Scenario: Template d'activation
- **WHEN** la description est renvoyée pour le champ du template d'activation
- **THEN** le champ est décrit avec le type `template` et l'exemple `{{ True }}`

#### Scenario: Champ sans exemple
- **WHEN** la description est renvoyée pour un champ qu'aucun exemple n'aide à remplir
- **THEN** le champ ne porte aucun exemple et la carte n'affiche aucune amorce

#### Scenario: Chaîne acceptée des deux types
- **WHEN** un template ou un texte est enregistré
- **THEN** une chaîne est acceptée pour les deux types, la différence portant sur le contrôle de saisie et non sur la validation

### Requirement: Enregistrement d'un lot de valeurs

Le plugin SHALL exposer une commande d'enregistrement qui écrit un lot de valeurs dans l'entrée qui détient les valeurs effectives du thermostat visé. L'écriture SHALL porter sur toutes les clés du lot en une seule opération : si une seule valeur est refusée, aucune valeur du lot SHALL être écrite.

#### Scenario: Lot entièrement valide
- **WHEN** un lot de trois valeurs valides est enregistré pour un thermostat
- **THEN** les trois valeurs sont écrites dans l'entrée qui détenait les valeurs effectives de ce thermostat

#### Scenario: Lot partiellement invalide
- **WHEN** un lot contient une valeur valide et une valeur hors bornes
- **THEN** aucune valeur n'est écrite et la réponse ne contient aucune modification

#### Scenario: Enregistrement sur la configuration globale
- **WHEN** un lot valide est enregistré sans thermostat
- **THEN** les valeurs sont écrites dans l'entrée globale

#### Scenario: Aucune entrée à écrire
- **WHEN** un lot est enregistré alors qu'aucune entrée du plugin ne détient les valeurs visées
- **THEN** la commande est refusée avec le code `no_config_entry`

### Requirement: Validation par champ

La validation SHALL refuser une valeur dont le type ne correspond pas au type du champ, une valeur numérique hors de ses bornes, une valeur d'énumération absente de ses valeurs admises, et une clé inconnue. Chaque refus SHALL porter sur le champ concerné, et un lot fautif sur plusieurs champs SHALL rapporter chaque champ fautif.

#### Scenario: Deux champs hors bornes
- **WHEN** un lot contient deux valeurs numériques hors bornes
- **THEN** la réponse associe un code de refus à chacun des deux champs

#### Scenario: Type incorrect
- **WHEN** un booléen est envoyé pour un champ numérique
- **THEN** la réponse refuse ce champ avec le code `invalid_type`

#### Scenario: Clé inconnue
- **WHEN** un lot contient une clé qui n'est pas un réglage du plugin
- **THEN** la réponse refuse cette clé avec le code `unknown_field`

#### Scenario: Valeur hors bornes
- **WHEN** une valeur numérique est en dehors du minimum et du maximum du champ
- **THEN** la réponse refuse ce champ avec le code `out_of_range`

### Requirement: Réponse d'un enregistrement

La réponse d'un enregistrement SHALL indiquer si l'écriture a eu lieu, la provenance et les valeurs effectives relues après l'écriture, et la liste des refus par clé. Une réponse dont aucun champ n'est refusé SHALL indiquer que l'écriture a eu lieu.

#### Scenario: Enregistrement accepté
- **WHEN** un lot entièrement valide est enregistré
- **THEN** la réponse indique une écriture effectuée, sans refus, et contient les valeurs relues

#### Scenario: Enregistrement refusé
- **WHEN** un lot contient au moins une valeur refusée
- **THEN** la réponse indique une écriture non effectuée et contient les refus par clé

### Requirement: Bascule vers une configuration personnalisée

Le plugin SHALL exposer une commande qui crée l'entrée dédiée d'un thermostat, semée avec les valeurs effectives courantes de ce thermostat. La création SHALL être sans effet sur le comportement du thermostat jusqu'à la première modification d'une valeur.

#### Scenario: Création d'une personnalisation
- **WHEN** la bascule vers la personnalisation est demandée pour un thermostat couvert par la configuration globale
- **THEN** une entrée dédiée est créée avec les valeurs effectives du thermostat et la réponse porte la provenance « dédiée »

#### Scenario: Comportement préservé au moment de la bascule
- **WHEN** un thermostat utilise la configuration globale et qu'une personnalisation est créée sans modification de valeur
- **THEN** le thermostat conserve exactement les mêmes valeurs effectives

#### Scenario: Personnalisation déjà existante
- **WHEN** la bascule vers la personnalisation est demandée pour un thermostat possédant déjà une entrée dédiée
- **THEN** l'entrée existante est conservée et aucun doublon n'est créé

#### Scenario: Configuration globale absente
- **WHEN** la bascule vers la personnalisation est demandée alors qu'aucune entrée globale n'existe
- **THEN** la commande est refusée avec le code `no_global_entry`

### Requirement: Retour à la configuration globale

Le plugin SHALL exposer une commande qui supprime l'entrée dédiée d'un thermostat, le ramenant à la configuration globale. Le thermostat SHALL reprendre immédiatement les valeurs de l'entrée globale.

#### Scenario: Suppression d'une personnalisation
- **WHEN** la bascule vers la configuration globale est demandée pour un thermostat personnalisé
- **THEN** l'entrée dédiée est supprimée et le thermostat reprend les valeurs de l'entrée globale

#### Scenario: Thermostat sans personnalisation
- **WHEN** la bascule vers la configuration globale est demandée pour un thermostat qui n'a pas d'entrée dédiée
- **THEN** la commande réussit sans rien supprimer et la réponse porte la provenance « globale »

### Requirement: Réapplication immédiate aux thermostats concernés

Après une bascule de portée, le plugin SHALL faire reprendre à la détection du thermostat concerné les valeurs résolues, sans attendre un redémarrage ni une modification manuelle de l'entrée.

#### Scenario: Bascule sans redémarrage
- **WHEN** un thermostat passe de la configuration globale à une personnalisation dont une valeur a ensuite été modifiée
- **THEN** la détection du thermostat utilise la nouvelle valeur sans redémarrage de Home Assistant

### Requirement: Commandes réservées aux administrateurs

Les commandes de lecture, d'enregistrement et de bascule de portée SHALL être refusées aux utilisateurs qui ne sont pas administrateurs. Un refus SHALL être rapporté à l'appelant comme une erreur de la commande.

#### Scenario: Utilisateur non administrateur
- **WHEN** un utilisateur non administrateur appelle une des commandes
- **THEN** la commande est refusée et aucune donnée n'est écrite

### Requirement: Désenregistrement des commandes

Les commandes SHALL être enregistrées une seule fois par démarrage et désenregistrées lorsque la dernière entrée du plugin est déchargée.

#### Scenario: Déchargement de la dernière entrée
- **WHEN** la dernière entrée du plugin est déchargée
- **THEN** les commandes cessent d'être disponibles

#### Scenario: Chargement de plusieurs entrées
- **WHEN** plusieurs entrées du plugin sont chargées successivement
- **THEN** chaque commande n'est enregistrée qu'une fois
