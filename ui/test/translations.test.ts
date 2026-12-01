/**
 * The catalogs of the plugin, checked against the English one.
 *
 * A language that the plugin declares complete must have every key of English
 * and no key English does not have: a key added to one catalog and forgotten in
 * another would show English to some users and a raw key to others, which is the
 * failure this file exists to prevent.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { assertCompleteTranslations } from "@vtherm/dashboard-sdk/testing";

import { en, translations } from "../src/translations.js";

/** The refusal codes the integration declares in its own English catalog. */
function integrationRefusalCodes(): string[] {
    // The tests run from `ui/`, so the integration sits one directory up. A
    // path relative to the working directory is used rather than an import URL
    // because the DOM environment does not give `import.meta.url` a file scheme.
    // `translations/en.json` is read rather than a separate source file: it is
    // the catalog Home Assistant serves, so the codes checked here are the ones
    // a user would actually see.
    const path = resolve(
        process.cwd(),
        "..",
        "custom_components",
        "vtherm_heating_failure_detection",
        "translations",
        "en.json",
    );
    const catalog = JSON.parse(readFileSync(path, "utf-8")) as {
        exceptions?: Record<string, unknown>;
    };
    return Object.keys(catalog.exceptions ?? {});
}

describe("the catalogs", () => {
    it("are complete in the four languages the plugin ships", async () => {
        // The plugin is a native one: it ships complete catalogs rather than
        // falling back key by key for a language it pretends to speak.
        await expect(
            assertCompleteTranslations(translations, ["fr", "de", "cs", "pl"]),
        ).resolves.toBeUndefined();
    });

    it("speak for every refusal code the integration can return", () => {
        // A code the integration returns without a frontend text would reach the
        // user as a raw identifier, which is the one thing a refusal must never
        // look like.
        const codes = integrationRefusalCodes();
        expect(codes.length).toBeGreaterThan(0);

        const missing = codes.filter(
            (code) => !(`error.${code}` in en),
        );
        expect(missing).toEqual([]);
    });

    it("carry no refusal text the integration never returns", () => {
        // The other direction: a text keyed on a code nothing produces is dead
        // weight in five catalogs at once.
        const codes = new Set(integrationRefusalCodes());
        const orphans = Object.keys(en)
            .filter((key) => key.startsWith("error."))
            .map((key) => key.slice("error.".length))
            .filter((code) => !codes.has(code));

        // `error.forbidden` and `error.unknown` are the client's own cases: an
        // administrator-only command refused by Home Assistant, and a failure
        // that carries no code at all.
        expect(orphans.sort()).toEqual(["forbidden", "unknown"]);
    });
    it("fall back to English for a language the plugin does not speak", () => {
        // A dashboard set to a language nobody translated must still read as
        // sentences, not as keys or as another language.
        translations.setLanguage("it" as never);
        expect(translations.t("widget.title")).toBe(en["widget.title"]);

        translations.setLanguage("fr");
        expect(translations.t("widget.title")).not.toBe(en["widget.title"]);

        // The catalog is a module-level value shared by every test of the file:
        // leaving it in another language would make the order of the tests
        // significant.
        translations.setLanguage("en");
    });
});
