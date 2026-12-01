# `vtherm_heating_failure_detection` — module du dashboard VTherm

Ce paquet contient les sources du module JavaScript que l'intégration déclare au
tableau de bord [Versatile Thermostat Dashboard](https://github.com/bontiv/vtherm_dashboard).
Il fournit trois contributions : un widget par thermostat, une page de
configuration par thermostat, et une page de configuration générale.

La compatibilité déclarée est `DASHBOARD_VERSION = ">=0.2.0-0,<1.0"` (dans
`custom_components/vtherm_heating_failure_detection/const.py`). Une montée de ce
domaine doit être accompagnée d'une vérification des contrats du SDK et d'un
rebuild du bundle.

L'artefact publié — `custom_components/vtherm_heating_failure_detection/www/vtherm-heating-failure-detection.js` —
est **committé**. Aucune CI du dépôt n'installe Node : HACS installe le contenu
du composant tel quel, et la release archive le répertoire entier. Un bundle
absent ou périmé se publierait donc sans être détecté.

## Construire

Node 20.19 ou plus récent est requis.

```bash
npm install
npm run typecheck    # tsc --noEmit
npm run test         # vitest run, happy-dom, test/**/*.test.ts
npm run build        # écrit ../custom_components/vtherm_heating_failure_detection/www/
```

`npm run build` vide `www/` (`emptyOutDir: true`) puis écrit un unique module ES
`vtherm-heating-failure-detection.js`. **Après chaque build, committer le fichier
produit** avec les sources qui l'ont engendré, dans le même commit : un bundle
sans sa source, ou une source sans son bundle, fait diverger le code publié du
code relu.

Après une installation ou une mise à jour, un rechargement forcé du navigateur
(`Ctrl+Shift+R`) est nécessaire, car le module est importé par une URL versionnée
(`?v=<version du manifeste>`).

## Règle du SDK embarqué

La page du dashboard ne publie **aucune import map**. Un spécificateur nu
`@vtherm/dashboard-sdk` ne peut donc pas être résolu par le navigateur et le
module échouerait à s'importer. Le SDK est donc **inclus dans le bundle**, jamais
déclaré externe.

Le SDK est sans état côté page : il lit le registre que le dashboard dépose sur
`globalThis.VThermUiPluginRegistry` au moment de l'enregistrement. Plusieurs
bundles contenant chacun une copie du SDK restent donc compatibles.

Conséquence : une montée de version du SDK exige un rebuild.

## Vérifier le bundle committé

Aucune CI de ce dépôt ne compile le frontend : le contrôle est donc manuel, et il
se fait avant chaque livraison. Comparer le fichier committé à une compilation
locale :

```bash
npm run build
git diff --exit-code ../custom_components/vtherm_heating_failure_detection/www
```

Un `git diff` vide prouve que le bundle publié correspond aux sources ; un diff
non vide signale un oubli de rebuild.

Le bundle ne doit contenir **aucun import nu non résolu**. Après un build :

```bash
grep -nE '^import .* from "[^./]' \
  ../custom_components/vtherm_heating_failure_detection/www/vtherm-heating-failure-detection.js
```

La commande ne doit rien afficher. Un import restant désigne une dépendance
externalisée par erreur, que le navigateur ne saurait pas résoudre puisque la
page du dashboard ne publie aucune import map.

## Registre npm

Le registre npm configuré sur certaines machines de développement peut être un
miroir d'entreprise qui ne publie pas `@vtherm/dashboard-sdk`. Dans ce cas :

```bash
npm install --registry=https://registry.npmjs.org/
```

## Organisation des sources

| Fichier               | Rôle                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `src/main.ts`         | Déclaration du plugin : garde de double définition, `ensureHaControls()`, contributions. |
| `src/entities.ts`     | Visibilité du widget et lecture des états de panne sur le climate du thermostat.         |
| `src/config-api.ts`   | Les trois commandes WebSocket et l'extraction du code de refus.                          |
| `src/keys.ts`         | Groupes de champs, libellés et critères d'inactivité d'un champ.                         |
| `src/fields.ts`       | Conversion des types de champ de l'intégration en sélecteurs du SDK.                     |
| `src/config-card.ts`  | La carte de configuration, partagée par les deux points d'entrée.                        |
| `src/widget.ts`       | Le widget de thermostat.                                                                 |
| `src/base.ts`         | La classe de base des éléments : `hass`, langue, rendu.                                  |
| `src/translations.ts` | Les cinq catalogues et le repli sur l'anglais.                                           |

## Tests

Les tests utilisent les doubles fournis par `@vtherm/dashboard-sdk/testing` :
`createFakeHass`, `createFakeHost`, `defineHaControlMocks`. Aucun navigateur réel
n'est lancé ; `happy-dom` suffit aux éléments Lit.

`test/translations.test.ts` lit en plus `../custom_components/vtherm_heating_failure_detection/translations/en.json`
et compare les codes de refus déclarés par l'intégration à ceux que le frontend
sait traduire. Un code ajouté côté Python sans texte côté TypeScript fait échouer
ce test.
