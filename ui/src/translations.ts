/**
 * The catalogs of the plugin.
 *
 * Every visible text of the three contributions comes from here: the two
 * contribution titles, the configuration card, the scope controls, the widget
 * states and the refusals. English gives the keys and is complete; French,
 * German, Czech and Polish are complete too. The language follows the one
 * selected in the dashboard, and an unknown language falls back to English.
 */

import { defineTranslations } from "@vtherm/dashboard-sdk";
import type { CompleteCatalog } from "@vtherm/dashboard-sdk";

export const en = {
    // -- Contribution titles ------------------------------------------------
    "contribution.card.title": "Heating failure",
    "contribution.widget.title": "Failure detection",

    // -- Widget -------------------------------------------------------------
    "widget.title": "Failure detection",
    "widget.heating": "Heating failure",
    "widget.cooling": "Cooling failure",
    "widget.healthy": "No failure detected",
    "widget.unconfigured": "Detection is not configured for this thermostat.",
    "widget.active": "Active",
    "widget.inactive": "None",
    "widget.open": "Open the settings",
    "widget.watch": "Tracking",
    "widget.watch.heating": "Heating tracking active",
    "widget.watch.cooling": "Cooling tracking active",
    "widget.watch.none": "Nothing tracked",
    "widget.countdown.label": "Next detection",
    "widget.countdown": "in {minutes} min",
    "widget.countdown.of": "in {minutes} min, out of {total} min",
    "widget.countdown.unknown": "pending",

    // -- Configuration card -------------------------------------------------
    "config.title": "Heating failure detection",
    "config.scope": "Where the values come from",
    "config.scope.global":
        "These values come from the global entry. Personalise the thermostat to change them.",
    "config.scope.dedicated":
        "These values come from an entry dedicated to this thermostat.",
    "config.scope.enable": "Personalise this thermostat",
    "config.scope.disable": "Use the global values",
    "config.scope.pending": "Switching scope…",
    "config.scope.open_global": "Open the global Heating failure settings",
    "config.scope.immediate":
        "The scope change takes effect immediately, without waiting for a save.",
    "config.readonly":
        "The fields are read-only while the values come from the global entry.",
    "config.save": "Save",
    "config.discard": "Discard",
    "config.saving": "Saving…",
    "config.dirty": "Unsaved changes.",
    "config.saved": "Values saved.",
    "config.loading": "Reading the configuration…",
    "config.no_entry":
        "No configuration entry exists yet. The global entry is created when the integration starts.",
    "config.advanced": "Advanced settings ({count})",

    // -- Groups of fields ---------------------------------------------------
    "group.detection": "Detection",
    "group.thresholds": "Failure thresholds",
    "group.behaviour": "Detection behaviour",
    "group.advanced": "Advanced settings",
    "group.more": "Other settings",

    // -- Field labels -------------------------------------------------------
    "field.enabled": "Enable the detection",
    "field.heating_percent_threshold":
        "Heating failure threshold (share of the cycle)",
    "field.cooling_percent_threshold":
        "Cooling failure threshold (share of the cycle)",
    "field.delay_minutes": "Detection delay",
    "field.temperature_delta": "Temperature change tolerance",
    "field.activation_template": "Activation template",

    // -- Field helpers ------------------------------------------------------
    "field.enabled.helper":
        "When off, the thermostat is not watched at all and no failure is declared.",
    "field.heating_percent_threshold.helper":
        "The share of the cycle below which heating is considered ineffective.",
    "field.cooling_percent_threshold.helper":
        "The share of the cycle below which cooling is considered ineffective.",
    "field.delay_minutes.helper":
        "How long the failure must last before it is declared.",
    "field.temperature_delta.helper":
        "The smallest temperature change that counts as a real change rather than noise.",
    "field.activation_template.helper":
        "Empty means no restriction. A template evaluating to false suspends the detection.",

    // -- Detection diagram --------------------------------------------------
    "diagram.title": "When a failure is declared",
    "diagram.axis_time": "Time",
    "diagram.axis_change": "ΔT",
    "diagram.expected": "Expected change",
    "diagram.delay": "Delay: {minutes} min",
    "diagram.detection": "Failure declared",
    "diagram.normal": "Heating that works",
    "diagram.failure": "Heating that does not",
    "diagram.window": "Detection window",
    "diagram.note":
        "Schematic picture: the integration cannot predict how fast the room warms. A real heating curve crosses the expected change before the delay; a failing one does not, and the failure is declared when the delay runs out.",
    "diagram.condition":
        "The temperature is only measured while the requested power stays at or above {threshold} % of the cycle.",
    "diagram.none":
        "The diagram needs a detection delay and a temperature change tolerance.",

    // -- Refusals -----------------------------------------------------------
    "error.out_of_range": "The value is outside the accepted range.",
    "error.invalid_type": "This value is not of the expected type.",
    "error.unknown_field": "This setting is not known to the integration.",
    "error.no_config_entry":
        "No configuration entry owns the settings of this thermostat.",
    "error.no_global_entry":
        "The global entry does not exist yet. Reload the integration to create it.",
    "error.forbidden": "Only an administrator may change the settings.",
    "error.unknown": "The integration refused the change.",
} as const;

/** The keys of the English catalog, the source of the type of every key. */
export type MessageKey = keyof typeof en;

const fr = {
    "contribution.card.title": "Panne de chauffe",
    "contribution.widget.title": "Détection de panne",

    "widget.title": "Détection de panne",
    "widget.heating": "Panne de chauffe",
    "widget.cooling": "Panne de froid",
    "widget.healthy": "Aucune panne détectée",
    "widget.unconfigured": "La détection n'est pas configurée pour ce thermostat.",
    "widget.active": "Active",
    "widget.inactive": "Aucune",
    "widget.open": "Ouvrir les réglages",
    "widget.watch": "Suivi",
    "widget.watch.heating": "Suivi du chauffage actif",
    "widget.watch.cooling": "Suivi du refroidissement actif",
    "widget.watch.none": "Aucun suivi en cours",
    "widget.countdown.label": "Prochaine détection",
    "widget.countdown": "dans {minutes} min",
    "widget.countdown.of": "dans {minutes} min, sur {total} min",
    "widget.countdown.unknown": "imminente",

    "config.title": "Détection des pannes de chauffe",
    "config.scope": "Provenance des valeurs",
    "config.scope.global":
        "Ces valeurs viennent de l'entrée globale. Personnalisez le thermostat pour les modifier.",
    "config.scope.dedicated":
        "Ces valeurs viennent d'une entrée dédiée à ce thermostat.",
    "config.scope.enable": "Personnaliser ce thermostat",
    "config.scope.disable": "Revenir aux valeurs globales",
    "config.scope.pending": "Bascule en cours…",
    "config.scope.open_global": "Ouvrir les réglages globaux de détection",
    "config.scope.immediate":
        "La bascule prend effet immédiatement, sans attendre un enregistrement.",
    "config.readonly":
        "Les champs sont en lecture seule tant que les valeurs viennent de l'entrée globale.",
    "config.save": "Enregistrer",
    "config.discard": "Annuler",
    "config.saving": "Enregistrement…",
    "config.dirty": "Modifications non enregistrées.",
    "config.saved": "Valeurs enregistrées.",
    "config.loading": "Lecture de la configuration…",
    "config.no_entry":
        "Aucune entrée n'existe encore. L'entrée globale est créée au démarrage de l'intégration.",
    "config.advanced": "Réglages avancés ({count})",

    "group.detection": "Détection",
    "group.thresholds": "Seuils de panne",
    "group.behaviour": "Comportement de la détection",
    "group.advanced": "Réglages avancés",
    "group.more": "Autres réglages",

    "field.enabled": "Activer la détection",
    "field.heating_percent_threshold":
        "Seuil de panne de chauffe (part du cycle)",
    "field.cooling_percent_threshold":
        "Seuil de panne de froid (part du cycle)",
    "field.delay_minutes": "Délai de détection",
    "field.temperature_delta": "Tolérance de variation de température",
    "field.activation_template": "Template d'activation",

    "field.enabled.helper":
        "Désactivée, le thermostat n'est pas surveillé et aucune panne n'est déclarée.",
    "field.heating_percent_threshold.helper":
        "La part du cycle sous laquelle le chauffage est considéré comme inefficace.",
    "field.cooling_percent_threshold.helper":
        "La part du cycle sous laquelle le refroidissement est considéré comme inefficace.",
    "field.delay_minutes.helper":
        "Durée pendant laquelle la panne doit persister avant d'être déclarée.",
    "field.temperature_delta.helper":
        "La plus petite variation de température qui compte comme réelle plutôt que comme bruit.",
    "field.activation_template.helper":
        "Vide signifie aucune restriction. Un template faux suspend la détection.",

    "diagram.title": "Quand une panne est déclarée",
    "diagram.axis_time": "Temps",
    "diagram.axis_change": "ΔT",
    "diagram.expected": "Variation attendue",
    "diagram.delay": "Délai : {minutes} min",
    "diagram.detection": "Panne déclarée",
    "diagram.normal": "Chauffage qui fonctionne",
    "diagram.failure": "Chauffage défaillant",
    "diagram.window": "Fenêtre de détection",
    "diagram.note":
        "Schéma indicatif : l'intégration ne peut pas prévoir la vitesse de montée en température. Un chauffage qui fonctionne franchit la variation attendue avant le délai ; un chauffage défaillant ne la franchit pas et la panne est déclarée à l'échéance du délai.",
    "diagram.condition":
        "La température n'est mesurée que tant que la puissance demandée reste supérieure ou égale à {threshold} % du cycle.",
    "diagram.none":
        "Le schéma nécessite un délai de détection et une tolérance de variation de température.",

    // -- Refusals -----------------------------------------------------------
    "error.out_of_range": "La valeur est en dehors de la plage admise.",
    "error.invalid_type": "Cette valeur n'est pas du type attendu.",
    "error.unknown_field": "Ce réglage n'est pas connu de l'intégration.",
    "error.no_config_entry":
        "Aucune entrée de configuration ne détient les réglages de ce thermostat.",
    "error.no_global_entry":
        "L'entrée globale n'existe pas encore. Rechargez l'intégration pour la créer.",
    "error.forbidden": "Seul un administrateur peut modifier les réglages.",
    "error.unknown": "L'intégration a refusé la modification.",
} as const satisfies CompleteCatalog<typeof en>;

const de = {
    "contribution.card.title": "Heizungsausfall",
    "contribution.widget.title": "Ausfallerkennung",

    "widget.title": "Ausfallerkennung",
    "widget.heating": "Heizungsausfall",
    "widget.cooling": "Kühlungsausfall",
    "widget.healthy": "Kein Ausfall erkannt",
    "widget.unconfigured":
        "Die Erkennung ist für dieses Thermostat nicht konfiguriert.",
    "widget.active": "Aktiv",
    "widget.inactive": "Keiner",
    "widget.open": "Einstellungen öffnen",
    "widget.watch": "Überwachung",
    "widget.watch.heating": "Heizungsüberwachung aktiv",
    "widget.watch.cooling": "Kühlungsüberwachung aktiv",
    "widget.watch.none": "Keine Überwachung läuft",
    "widget.countdown.label": "Nächste Erkennung",
    "widget.countdown": "in {minutes} min",
    "widget.countdown.of": "in {minutes} min von {total} min",
    "widget.countdown.unknown": "unmittelbar bevorstehend",

    "config.title": "Erkennung von Heizungsausfällen",
    "config.scope": "Herkunft der Werte",
    "config.scope.global":
        "Diese Werte stammen aus dem globalen Eintrag. Personalisieren Sie das Thermostat, um sie zu ändern.",
    "config.scope.dedicated":
        "Diese Werte stammen aus einem diesem Thermostat gewidmeten Eintrag.",
    "config.scope.enable": "Dieses Thermostat personalisieren",
    "config.scope.disable": "Die globalen Werte verwenden",
    "config.scope.pending": "Bereich wird gewechselt…",
    "config.scope.open_global": "Die globalen Ausfall-Einstellungen öffnen",
    "config.scope.immediate":
        "Der Wechsel wirkt sofort, ohne auf ein Speichern zu warten.",
    "config.readonly":
        "Die Felder sind schreibgeschützt, solange die Werte aus dem globalen Eintrag stammen.",
    "config.save": "Speichern",
    "config.discard": "Verwerfen",
    "config.saving": "Speichern…",
    "config.dirty": "Nicht gespeicherte Änderungen.",
    "config.saved": "Werte gespeichert.",
    "config.loading": "Konfiguration wird gelesen…",
    "config.no_entry":
        "Es existiert noch kein Eintrag. Der globale Eintrag wird beim Start der Integration erstellt.",
    "config.advanced": "Erweiterte Einstellungen ({count})",

    "group.detection": "Erkennung",
    "group.thresholds": "Ausfallschwellen",
    "group.behaviour": "Verhalten der Erkennung",
    "group.advanced": "Erweiterte Einstellungen",
    "group.more": "Weitere Einstellungen",

    "field.enabled": "Erkennung aktivieren",
    "field.heating_percent_threshold":
        "Schwelle für Heizungsausfall (Anteil des Zyklus)",
    "field.cooling_percent_threshold":
        "Schwelle für Kühlungsausfall (Anteil des Zyklus)",
    "field.delay_minutes": "Erkennungsverzögerung",
    "field.temperature_delta": "Toleranz der Temperaturänderung",
    "field.activation_template": "Aktivierungsvorlage",

    "field.enabled.helper":
        "Ausgeschaltet wird das Thermostat nicht überwacht und kein Ausfall gemeldet.",
    "field.heating_percent_threshold.helper":
        "Der Anteil des Zyklus, unter dem die Heizung als unwirksam gilt.",
    "field.cooling_percent_threshold.helper":
        "Der Anteil des Zyklus, unter dem die Kühlung als unwirksam gilt.",
    "field.delay_minutes.helper":
        "Wie lange der Ausfall andauern muss, bevor er gemeldet wird.",
    "field.temperature_delta.helper":
        "Die kleinste Temperaturänderung, die als echte Änderung und nicht als Rauschen gilt.",
    "field.activation_template.helper":
        "Leer bedeutet keine Einschränkung. Eine falsche Vorlage setzt die Erkennung aus.",

    "diagram.title": "Wann ein Ausfall gemeldet wird",
    "diagram.axis_time": "Zeit",
    "diagram.axis_change": "ΔT",
    "diagram.expected": "Erwartete Änderung",
    "diagram.delay": "Verzögerung: {minutes} min",
    "diagram.detection": "Ausfall gemeldet",
    "diagram.normal": "Funktionierende Heizung",
    "diagram.failure": "Ausfallende Heizung",
    "diagram.window": "Erkennungsfenster",
    "diagram.note":
        "Schematische Darstellung: Die Integration kann nicht vorhersagen, wie schnell sich der Raum erwärmt. Eine echte Heizkurve überschreitet die erwartete Änderung vor Ablauf der Verzögerung; eine ausfallende nicht, und der Ausfall wird am Ende der Verzögerung gemeldet.",
    "diagram.condition":
        "Die Temperatur wird nur gemessen, solange die angeforderte Leistung bei mindestens {threshold} % des Zyklus bleibt.",
    "diagram.none":
        "Das Diagramm benötigt eine Erkennungsverzögerung und eine Toleranz der Temperaturänderung.",

    // -- Refusals -----------------------------------------------------------
    "error.out_of_range": "Der Wert liegt außerhalb des zulässigen Bereichs.",
    "error.invalid_type": "Dieser Wert hat nicht den erwarteten Typ.",
    "error.unknown_field": "Diese Einstellung ist der Integration nicht bekannt.",
    "error.no_config_entry":
        "Kein Konfigurationseintrag besitzt die Einstellungen dieses Thermostats.",
    "error.no_global_entry":
        "Der globale Eintrag existiert noch nicht. Laden Sie die Integration neu.",
    "error.forbidden": "Nur ein Administrator darf die Einstellungen ändern.",
    "error.unknown": "Die Integration hat die Änderung abgelehnt.",
} as const satisfies CompleteCatalog<typeof en>;

const cs = {
    "contribution.card.title": "Porucha topení",
    "contribution.widget.title": "Detekce poruch",

    "widget.title": "Detekce poruch",
    "widget.heating": "Porucha topení",
    "widget.cooling": "Porucha chlazení",
    "widget.healthy": "Žádná porucha nezjištěna",
    "widget.unconfigured": "Detekce není pro tento termostat nakonfigurována.",
    "widget.active": "Aktivní",
    "widget.inactive": "Žádná",
    "widget.open": "Otevřít nastavení",
    "widget.watch": "Sledování",
    "widget.watch.heating": "Sledování topení aktivní",
    "widget.watch.cooling": "Sledování chlazení aktivní",
    "widget.watch.none": "Žádné sledování neběží",
    "widget.countdown.label": "Další detekce",
    "widget.countdown": "za {minutes} min",
    "widget.countdown.of": "za {minutes} min z {total} min",
    "widget.countdown.unknown": "bezprostředně",

    "config.title": "Detekce poruch topení",
    "config.scope": "Původ hodnot",
    "config.scope.global":
        "Tyto hodnoty pocházejí z globální položky. Chcete-li je změnit, přizpůsobte termostat.",
    "config.scope.dedicated":
        "Tyto hodnoty pocházejí z položky určené tomuto termostatu.",
    "config.scope.enable": "Přizpůsobit tento termostat",
    "config.scope.disable": "Použít globální hodnoty",
    "config.scope.pending": "Přepínání rozsahu…",
    "config.scope.open_global": "Otevřít globální nastavení detekce",
    "config.scope.immediate":
        "Přepnutí platí okamžitě, bez čekání na uložení.",
    "config.readonly":
        "Pole jsou pouze pro čtení, dokud hodnoty pocházejí z globální položky.",
    "config.save": "Uložit",
    "config.discard": "Zahodit",
    "config.saving": "Ukládání…",
    "config.dirty": "Neuložené změny.",
    "config.saved": "Hodnoty uloženy.",
    "config.loading": "Načítání konfigurace…",
    "config.no_entry":
        "Zatím neexistuje žádná položka. Globální položka se vytvoří při spuštění integrace.",
    "config.advanced": "Pokročilá nastavení ({count})",

    "group.detection": "Detekce",
    "group.thresholds": "Prahové hodnoty poruch",
    "group.behaviour": "Chování detekce",
    "group.advanced": "Pokročilá nastavení",
    "group.more": "Další nastavení",

    "field.enabled": "Zapnout detekci",
    "field.heating_percent_threshold":
        "Prahová hodnota poruchy topení (podíl cyklu)",
    "field.cooling_percent_threshold":
        "Prahová hodnota poruchy chlazení (podíl cyklu)",
    "field.delay_minutes": "Zpoždění detekce",
    "field.temperature_delta": "Tolerance změny teploty",
    "field.activation_template": "Šablona aktivace",

    "field.enabled.helper":
        "Je-li vypnuto, termostat se nesleduje a žádná porucha se nehlásí.",
    "field.heating_percent_threshold.helper":
        "Podíl cyklu, pod kterým je topení považováno za neúčinné.",
    "field.cooling_percent_threshold.helper":
        "Podíl cyklu, pod kterým je chlazení považováno za neúčinné.",
    "field.delay_minutes.helper":
        "Jak dlouho musí porucha trvat, než je hlášena.",
    "field.temperature_delta.helper":
        "Nejmenší změna teploty, která se počítá jako skutečná, nikoli jako šum.",
    "field.activation_template.helper":
        "Prázdné znamená bez omezení. Nepravdivá šablona detekci pozastaví.",

    "diagram.title": "Kdy je porucha nahlášena",
    "diagram.axis_time": "Čas",
    "diagram.axis_change": "ΔT",
    "diagram.expected": "Očekávaná změna",
    "diagram.delay": "Zpoždění: {minutes} min",
    "diagram.detection": "Porucha nahlášena",
    "diagram.normal": "Fungující topení",
    "diagram.failure": "Selhávající topení",
    "diagram.window": "Okno detekce",
    "diagram.note":
        "Schematické znázornění: integrace nedokáže předpovědět, jak rychle se místnost ohřeje. Skutečná topná křivka překročí očekávanou změnu před uplynutím zpoždění; selhávající ne, a porucha je nahlášena, až zpoždění uplyne.",
    "diagram.condition":
        "Teplota se měří jen tehdy, jak žádaný výkon zůstává na úrovni co nejméně {threshold} % cyklu.",
    "diagram.none":
        "Diagram vyžaduje zpoždění detekce a toleranci zmiany teploty.",

    // -- Refusals -----------------------------------------------------------
    "error.out_of_range": "Hodnota je mimo povolený rozsah.",
    "error.invalid_type": "Tato hodnota nemá očekávaný typ.",
    "error.unknown_field": "Toto nastavení integrace nezná.",
    "error.no_config_entry":
        "Žádná konfigurační položka nevlastní nastavení tohoto termostatu.",
    "error.no_global_entry":
        "Globální položka zatím neexistuje. Znovu načtěte integraci.",
    "error.forbidden": "Nastavení může měnit pouze správce.",
    "error.unknown": "Integrace změnu odmítla.",
} as const satisfies CompleteCatalog<typeof en>;

const pl = {
    "contribution.card.title": "Awaria grzania",
    "contribution.widget.title": "Wykrywanie awarii",

    "widget.title": "Wykrywanie awarii",
    "widget.heating": "Awaria grzania",
    "widget.cooling": "Awaria chłodzenia",
    "widget.healthy": "Nie wykryto awarii",
    "widget.unconfigured": "Wykrywanie nie jest skonfigurowane dla tego termostatu.",
    "widget.active": "Aktywna",
    "widget.inactive": "Brak",
    "widget.open": "Otwórz ustawienia",
    "widget.watch": "Śledzenie",
    "widget.watch.heating": "Śledzenie grzania aktywne",
    "widget.watch.cooling": "Śledzenie chłodzenia aktywne",
    "widget.watch.none": "Żadne śledzenie nie trwa",
    "widget.countdown.label": "Następne wykrycie",
    "widget.countdown": "za {minutes} min",
    "widget.countdown.of": "za {minutes} min z {total} min",
    "widget.countdown.unknown": "niebawem",

    "config.title": "Wykrywanie awarii grzania",
    "config.scope": "Pochodzenie wartości",
    "config.scope.global":
        "Te wartości pochodzą z wpisu globalnego. Aby je zmienić, spersonalizuj termostat.",
    "config.scope.dedicated":
        "Te wartości pochodzą z wpisu dedykowanego temu termostatowi.",
    "config.scope.enable": "Spersonalizuj ten termostat",
    "config.scope.disable": "Użyj wartości globalnych",
    "config.scope.pending": "Przełączanie zakresu…",
    "config.scope.open_global": "Otwórz globalne ustawienia wykrywania",
    "config.scope.immediate":
        "Przełączenie działa natychmiast, bez czekania na zapis.",
    "config.readonly":
        "Pola są tylko do odczytu, dopóki wartości pochodzą z wpisu globalnego.",
    "config.save": "Zapisz",
    "config.discard": "Odrzuć",
    "config.saving": "Zapisywanie…",
    "config.dirty": "Niezapisane zmiany.",
    "config.saved": "Wartości zapisane.",
    "config.loading": "Odczytywanie konfiguracji…",
    "config.no_entry":
        "Nie istnieje jeszcze żaden wpis. Wpis globalny powstaje przy uruchomieniu integracji.",
    "config.advanced": "Ustawienia zaawansowane ({count})",

    "group.detection": "Wykrywanie",
    "group.thresholds": "Progi awarii",
    "group.behaviour": "Zachowanie wykrywania",
    "group.advanced": "Ustawienia zaawansowane",
    "group.more": "Inne ustawienia",

    "field.enabled": "Włącz wykrywanie",
    "field.heating_percent_threshold":
        "Próg awarii grzania (udział cyklu)",
    "field.cooling_percent_threshold":
        "Próg awarii chłodzenia (udział cyklu)",
    "field.delay_minutes": "Opóźnienie wykrywania",
    "field.temperature_delta": "Tolerance zmiany temperatury",
    "field.activation_template": "Szablon aktywacji",

    "field.enabled.helper":
        "Po wyłączeniu termostat nie jest obserwowany i żadna awaria nie jest zgłaszana.",
    "field.heating_percent_threshold.helper":
        "Udział cyklu, poniżej którego grzanie uznaje się za nieskuteczne.",
    "field.cooling_percent_threshold.helper":
        "Udział cyklu, poniżej którego chłodzenie uznaje się za nieskuteczne.",
    "field.delay_minutes.helper":
        "Jak długo awaria musi trwać, zanim zostanie zgłoszona.",
    "field.temperature_delta.helper":
        "Najmniejsza zmiana temperatury, która liczy się jako rzeczywista, a nie jako szum.",
    "field.activation_template.helper":
        "Puste oznacza brak ograniczeń. Fałszywy szablon wstrzymuje wykrywanie.",

    "diagram.title": "Kiedy awaria jest zgłaszana",
    "diagram.axis_time": "Czas",
    "diagram.axis_change": "ΔT",
    "diagram.expected": "Oczekiwana zmiana",
    "diagram.delay": "Opóźnienie: {minutes} min",
    "diagram.detection": "Awaria zgłoszona",
    "diagram.normal": "Działające grzanie",
    "diagram.failure": "Niedziałające grzanie",
    "diagram.window": "Okno wykrywania",
    "diagram.note":
        "Rysunek poglądowy: integracja nie potrafi przewidzieć, jak szybko pomieszczenie się nagrzeje. Działające grzanie przekracza oczekiwaną zmianę przed upływem opóźnienia; niedziałające nie, a awaria jest zgłaszana po upływie opóźnienia.",
    "diagram.condition":
        "Temperatura jest mierzona tylko tak długo, jak żądana moc pozostaje na poziomie co najmniej {threshold} % cyklu.",
    "diagram.none":
        "Diagram wymaga opóźnienia wykrywania i tolerancji zmiany temperatury.",

    // -- Refusals -----------------------------------------------------------
    "error.out_of_range": "Wartość jest poza dozwolonym zakresem.",
    "error.invalid_type": "Ta wartość nie ma oczekiwanego typu.",
    "error.unknown_field": "To ustawienie nie jest znane integracji.",
    "error.no_config_entry":
        "Żaden wpis konfiguracji nie posiada ustawień tego termostatu.",
    "error.no_global_entry":
        "Wpis globalny jeszcze nie istnieje. Przeładuj integrację.",
    "error.forbidden": "Tylko administrator może zmieniać ustawienia.",
    "error.unknown": "Integracja odrzuciła zmianę.",
} as const satisfies CompleteCatalog<typeof en>;

export const translations = defineTranslations(en, { fr, de, cs, pl });

/** The translation function of the plugin, bound to the current language. */
export const t = translations.t;

/** Whether a key is one of the catalog's keys. */
export function isMessageKey(key: string): key is MessageKey {
    return key in en;
}

/**
 * Translate a key that the integration chose, or return the fallback key's text.
 *
 * The integration names its refusals with stable codes. A code added by a newer
 * integration than this bundle is not in the catalog, and the caller then shows
 * the generic refusal rather than the raw code.
 *
 * @param key - The key to translate.
 * @param fallback - The key to use when `key` is unknown.
 */
export function translateOr(key: string, fallback: MessageKey): string {
    return isMessageKey(key) ? t(key) : t(fallback);
}

/**
 * Translate a key, or return `undefined` when the catalog does not hold it.
 *
 * The integration names its options and its refusals with stable codes. A code
 * added by a newer integration than this bundle is not in the catalog, and the
 * caller then shows the code itself rather than hiding the information.
 *
 * @param key - The key to look up.
 */
export function tryTranslate(key: string): string | undefined {
    return isMessageKey(key) ? t(key) : undefined;
}
