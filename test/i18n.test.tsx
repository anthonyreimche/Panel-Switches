// Panel Switches in the interface's language (Safelight 3.2.11, #326). The
// switch's tooltip is keyed by its English text and read through api.i18n; the
// manifest's name Safelight translates under the same key. Every locale file
// translates every key the extension shows. The panel's title in the tooltip
// comes from core, already in the user's language.

import * as React from "react";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { savedKey } from "../src/switch";
import type { PanelHeaderContext } from "../src/safelight";
import manifest from "../safelight.json";
import { makeRig, type Rig } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const BASIC: PanelHeaderContext = {
  panelId: "core.basic",
  title: "Basic",
  registeredTitle: "Basic",
  module: "develop",
  extensionId: "safelight.basic",
  previewable: true,
  hasSwitch: false,
  offTransform: null,
};

afterEach(cleanup);

function mount(rig: Rig, title = "Basic") {
  activate(rig.api);
  const Switch = rig.accessory!.component;
  return render(<Switch {...BASIC} title={title} />);
}

/** Every key the extension shows: its preference, and the switch on, off and at
 *  its defaults. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const states: Rig[] = [
    makeRig({ exposure: 1 }),
    makeRig({}, { [savedKey("core.basic")]: { params: { exposure: 1 }, paramBag: {} } }),
    makeRig(),
  ];
  for (const rig of states) {
    mount(rig);
    cleanup();
    for (const k of rig.asked) keys.add(k);
    for (const section of rig.settingsSections) {
      if (section.title) keys.add(section.title);
      for (const f of section.fields) {
        keys.add(f.label);
        if (f.hint) keys.add(f.hint);
      }
    }
  }
  return keys;
}

describe("Panel Switches in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.3.0");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    expect(keys).toHaveLength(4);
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("says a panel is at its defaults in the language in use, and saves its steps in English", async () => {
    const rig = makeRig({}, {}, { language: "fr", messages: locale("fr") });
    mount(rig, "Réglages de base");
    expect(screen.getByRole("switch").title).toBe("« Réglages de base » est à ses valeurs par défaut");
    cleanup();
    const edited = makeRig({ exposure: 1 }, {}, { language: "fr", messages: locale("fr") });
    mount(edited, "Réglages de base");
    await act(async () => {
      fireEvent.click(screen.getByRole("switch"));
    });
    // The step is saved with the edit, so it keeps the English name.
    expect(edited.steps.map((step) => step.label)).toEqual(["Basic off"]);
  });
});
