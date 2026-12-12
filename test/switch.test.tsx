// The switch in a panel's header, drawn through the fake host. Switching a
// panel off is an edit: its settings at their defaults, what that took out kept
// in the photo's bag, one undo step named for the panel.

import * as React from "react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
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
};

function mount(rig: Rig, context: Partial<PanelHeaderContext> = {}) {
  activate(rig.api);
  const Switch = rig.accessory!.component;
  return render(<Switch {...BASIC} {...context} />);
}

const theSwitch = () => screen.getByRole("button");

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
    expect(theSwitch().getAttribute("aria-pressed")).toBe("true");
    await click();
    expect(theSwitch().getAttribute("aria-pressed")).toBe("false");
    expect(theSwitch().title).toBe("“Basic” is off. Click to switch it back on");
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
    expect(theSwitch().getAttribute("aria-pressed")).toBe("true");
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
    expect(theSwitch().getAttribute("aria-pressed")).toBe("false");
  });

  it("shows a panel changed since it was switched off as on, and switching it off keeps the new settings", async () => {
    const rig = makeRig({ exposure: 2 }, { [savedKey("core.basic")]: { params: { exposure: 1 }, paramBag: {} } });
    mount(rig);
    expect(theSwitch().getAttribute("aria-pressed")).toBe("true");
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
  it("has nothing to switch off: the switch is dimmed and a click makes no step", async () => {
    const rig = makeRig();
    mount(rig);
    expect((theSwitch() as HTMLButtonElement).disabled).toBe(true);
    expect(theSwitch().title).toBe("“Basic” is at its defaults");
    await click();
    expect(rig.steps).toEqual([]);
  });
});

describe("the click", () => {
  it("stays in the switch, so the header never folds or drags", async () => {
    const rig = makeRig({ exposure: 1 });
    activate(rig.api);
    const Switch = rig.accessory!.component;
    const header = vi.fn();
    render(
      <div onClick={header}>
        <Switch {...BASIC} />
      </div>,
    );
    await click();
    expect(header).not.toHaveBeenCalled();
  });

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

  it("is the kit's header icon button, as the preview eye and the Pin are, after the eye", () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(theSwitch().dataset.kit).toBe("Button");
    expect(theSwitch().dataset.variant).toBe("header");
    expect(theSwitch().dataset.size).toBe("icon");
    expect(theSwitch().dataset.active).toBeUndefined();
    expect(rig.accessory!.order).toBe(1);
  });

  it("draws an off panel's switch in primary text rather than the accent", async () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(theSwitch().style.color).toBe("");
    await click();
    expect(theSwitch().style.color).toBe("var(--color-text-primary)");
  });

  it("names the panel in its tooltip and to screen readers", () => {
    const rig = makeRig({ exposure: 1 });
    mount(rig);
    expect(theSwitch().title).toBe("Switch “Basic” off, keeping its settings");
    expect(theSwitch().getAttribute("aria-label")).toBe(theSwitch().title);
  });
});

describe("the manifest", () => {
  it("asks for the Safelight that tells it which panels have their own switch, at the package's version", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..");
    const read = (file: string) => JSON.parse(readFileSync(join(root, file), "utf8"));
    const manifest = read("safelight.json");
    expect(manifest.minAppVersion).toBe("3.2.11");
    expect(manifest.version).toBe(read("package.json").version);
    expect(manifest.main).toBe("dist/index.js");
  });
});
