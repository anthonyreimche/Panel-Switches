// The switch in a panel's header, drawn through the fake host. Switching a
// panel off is an edit: its settings at their defaults, what that took out kept
// in the photo's bag, one undo step named for the panel.

import * as React from "react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { EXPAND_WITH_SWITCH, PANEL_SWITCHES_SETTINGS } from "../src/settings";
import { savedKey } from "../src/switch";
import type { PanelHeaderContext } from "../src/safelight";
import { makeRig, type Rig } from "./support/fake-api";

afterEach(cleanup);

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

function mount(rig: Rig, context: Partial<PanelHeaderContext> = {}) {
  activate(rig.api);
  const Switch = rig.accessory!.component;
  return render(<Switch {...BASIC} {...context} />);
}

const theSwitch = () => screen.getByRole("switch");

async function click(element: Element = theSwitch()) {
  await act(async () => {
    fireEvent.click(element);
  });
}

describe("switching a panel off", () => {
  it("puts it at its defaults and keeps its settings with the photo, as one step named for it", async () => {
    const rig = makeRig({ exposure: 1, contrast: 30 });
    mount(rig);
    await click();
    expect(rig.steps).toHaveLength(1);
    expect(rig.steps[0].label).toBe("Basic off");
    const { params, paramBag } = rig.develop.getState();
    expect(params.exposure).toBe(0);
    expect(params.contrast).toBe(0);
    expect(paramBag[savedKey("core.basic")]).toEqual({ params: { exposure: 1, contrast: 30 }, paramBag: {} });
  });

  it("keeps the extension values it took out, and leaves other panels' alone", async () => {
    const rig = makeRig({}, { "glow.amount": 5, "other.x": 2 });
    mount(rig, { panelId: "glow.panel", title: "Glow" });
    await click();
    expect(rig.develop.getState().paramBag).toEqual({
      "other.x": 2,
      [savedKey("glow.panel")]: { params: {}, paramBag: { "glow.amount": 5 } },
    });
  });

  it("shows the panel as off", async () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(theSwitch().getAttribute("aria-checked")).toBe("true");
    await click();
    expect(theSwitch().getAttribute("aria-checked")).toBe("false");
    expect(theSwitch().hasAttribute("data-at-defaults")).toBe(false);
    expect(theSwitch().hasAttribute("disabled")).toBe(false);
  });
});

describe("switching a panel back on", () => {
  it("puts its kept settings back and keeps nothing, as one step named for it", async () => {
    const rig = makeRig({ exposure: 1, contrast: 30 }, { "other.x": 2 });
    mount(rig);
    await click();
    await click();
    expect(rig.steps.map((s) => s.label)).toEqual(["Basic off", "Basic on"]);
    const { params, paramBag } = rig.develop.getState();
    expect(params.exposure).toBe(1);
    expect(params.contrast).toBe(30);
    expect(paramBag).toEqual({ "other.x": 2 });
    expect(theSwitch().getAttribute("aria-checked")).toBe("true");
  });

  it("puts its extension values back", async () => {
    const rig = makeRig({}, { "glow.amount": 5 });
    mount(rig, { panelId: "glow.panel", title: "Glow" });
    await click();
    await click();
    expect(rig.develop.getState().paramBag).toEqual({ "glow.amount": 5 });
  });
});

describe("the switch follows the edit", () => {
  it("shows a panel off again when the photo's edit has it off, as after an undo or a paste", () => {
    const rig = makeRig({}, { [savedKey("core.basic")]: { params: { exposure: 1 }, paramBag: {} } });
    mount(rig);
    expect(theSwitch().getAttribute("aria-checked")).toBe("false");
  });

  it("shows a panel changed since it was switched off as on, and switching it off keeps the new settings", async () => {
    const rig = makeRig({ exposure: 2 }, { [savedKey("core.basic")]: { params: { exposure: 1 }, paramBag: {} } });
    mount(rig);
    expect(theSwitch().getAttribute("aria-checked")).toBe("true");
    await click();
    expect(rig.steps[0].label).toBe("Basic off");
    expect(rig.develop.getState().paramBag[savedKey("core.basic")]).toEqual({ params: { exposure: 2 }, paramBag: {} });
  });

  it("follows a change made elsewhere", () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    act(() => rig.develop.setState({ params: { ...rig.develop.getState().params, exposure: 0 } }));
    expect((theSwitch() as HTMLButtonElement).disabled).toBe(true);
  });

  it("ignores a kept value it can't read", () => {
    const rig = makeRig({}, { [savedKey("core.basic")]: "garbled" });
    mount(rig);
    expect((theSwitch() as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("a panel at its defaults", () => {
  it("has nothing to switch off: core draws it untouched and held, and a click makes no step", async () => {
    const rig = makeRig();
    mount(rig);
    expect((theSwitch() as HTMLButtonElement).disabled).toBe(true);
    expect(theSwitch().hasAttribute("data-at-defaults")).toBe(true);
    expect(theSwitch().title).toBe("“Basic” is at its defaults");
    await click();
    expect(rig.steps).toEqual([]);
  });
});

describe("the click", () => {
  it("does nothing a second time while the first is still being saved", async () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    rig.holdCommits();
    fireEvent.click(theSwitch());
    fireEvent.click(theSwitch());
    await act(async () => rig.release());
    expect(rig.steps.map((s) => s.label)).toEqual(["Basic off"]);
  });
});

describe("expanding and collapsing the panel with its switch", () => {
  const follow = (rig: Rig) => (rig.settings[EXPAND_WITH_SWITCH] = true);

  it("is a preference, off until it's turned on", async () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(rig.settingsSections).toEqual([PANEL_SWITCHES_SETTINGS]);
    expect(PANEL_SWITCHES_SETTINGS.fields.map((f) => [f.key, f.default])).toEqual([[EXPAND_WITH_SWITCH, false]]);
    await click();
    await click();
    expect(rig.moves).toEqual([]);
  });

  it("collapses the panel as it's switched off and expands it as it's switched on, adding no step of its own", async () => {
    const rig = makeRig({ exposure: 1 });
    follow(rig);
    mount(rig);
    await click();
    expect(rig.moves).toEqual([{ panelId: "core.basic", collapsed: true }]);
    await click();
    expect(rig.moves.slice(1)).toEqual([{ panelId: "core.basic", collapsed: false }]);
    expect(rig.steps.map((s) => s.label)).toEqual(["Basic off", "Basic on"]);
  });

  it("doesn't wait for the edit to be saved", async () => {
    const rig = makeRig({ exposure: 1 });
    follow(rig);
    mount(rig);
    rig.holdCommits();
    fireEvent.click(theSwitch());
    expect(rig.moves).toHaveLength(1);
    await act(async () => rig.release());
  });

  it("leaves the panel as it is when the edit changes elsewhere, as with Undo or a paste", async () => {
    const rig = makeRig({ exposure: 1 });
    follow(rig);
    mount(rig);
    const { params, paramBag } = rig.develop.getState();
    await click();
    act(() => rig.develop.setState({ params, paramBag }));
    expect(theSwitch().getAttribute("aria-checked")).toBe("true");
    expect(rig.moves).toHaveLength(1);
  });

  it("leaves the panel as it is when the photo's edit can't be changed", async () => {
    const rig = makeRig({ exposure: 1 });
    follow(rig);
    rig.refuseEdits();
    mount(rig);
    await click();
    expect(rig.moves).toEqual([]);
  });
});

describe("where the switch shows", () => {
  it("only on Develop panels with an effect to switch off", () => {
    const rig = makeRig({ exposure: 1 });
    const { container, rerender } = mount(rig, { previewable: false });
    expect(container.innerHTML).toBe("");
    const Switch = rig.accessory!.component;
    rerender(<Switch {...BASIC} module="library" />);
    expect(container.innerHTML).toBe("");
    rerender(<Switch {...BASIC} />);
    expect(container.querySelector("button")).not.toBeNull();
  });

  it("not on a panel with its own on/off switch, which core draws in the same place", () => {
    const rig = makeRig({ exposure: 1 });
    const { container } = mount(rig, { panelId: "retinex.panel", title: "Retinex", hasSwitch: true });
    expect(container.innerHTML).toBe("");
  });

  it("is core's power switch, as a panel's own is, so every panel's looks and lines up the same, after the eye", () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(theSwitch().dataset.core).toBe("PanelSwitchButton");
    expect(theSwitch().getAttribute("aria-label")).toBe("Basic");
    expect(rig.accessory!.order).toBe(1);
  });
});

describe("the manifest", () => {
  it("asks for the Safelight that lets it collapse a panel, at the package's version", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..");
    const read = (file: string) => JSON.parse(readFileSync(join(root, file), "utf8"));
    const manifest = read("safelight.json");
    expect(manifest.minAppVersion).toBe("3.3.0");
    expect(manifest.version).toBe(read("package.json").version);
    expect(manifest.main).toBe("dist/index.js");
  });
});
