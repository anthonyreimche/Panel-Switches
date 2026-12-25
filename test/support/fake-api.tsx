// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it.
// Its switchPanelsOff follows core's contract for two panels: Basic owns
// exposure and contrast (defaults 0), Glow owns the bag keys under "glow.".

import * as React from "react";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import type {
  DevelopParams,
  PanelEdit,
  PanelHeaderAccessoryContribution,
  PanelsSwitchedOff,
  PanelSwitchButtonProps,
  SafelightAPI,
  SettingsContribution,
} from "../../src/safelight";

export interface Step {
  label: string;
  edit: PanelEdit;
}

interface FakeDevelop {
  params: DevelopParams;
  paramBag: Record<string, unknown>;
  restoreEdit: (edit: PanelEdit, label: string) => Promise<void>;
}

export interface Rig {
  api: SafelightAPI;
  accessory: PanelHeaderAccessoryContribution | null;
  develop: UseBoundStore<StoreApi<FakeDevelop>>;
  steps: Step[];
  /** Hold restoreEdit until the next `release()`. */
  holdCommits(): void;
  release(): void;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
  settingsSections: SettingsContribution[];
  /** The extension's stored settings. */
  settings: Record<string, unknown>;
  /** Each call to api.dock.setPanelCollapsed. */
  moves: { panelId: string; collapsed: boolean }[];
  /** Refuse edits, as Develop does for a photo whose saved edits won't open. */
  refuseEdits(): void;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

const OWNED_PARAMS: Record<string, readonly ("exposure" | "contrast")[]> = { "core.basic": ["exposure", "contrast"] };
const OWNED_BAG: Record<string, string> = { "glow.panel": "glow." };

function switchPanelsOff(edit: PanelEdit, panelIds: readonly string[]): PanelsSwitchedOff {
  const taken: PanelsSwitchedOff["taken"] = { params: {}, paramBag: {} };
  const params = { ...edit.params };
  const paramBag = { ...edit.paramBag };
  for (const id of panelIds) {
    for (const key of OWNED_PARAMS[id] ?? []) {
      if (edit.params[key] === 0) continue;
      taken.params[key] = edit.params[key];
      params[key] = 0;
    }
    const prefix = OWNED_BAG[id];
    for (const [key, value] of Object.entries(edit.paramBag)) {
      if (!prefix || !key.startsWith(prefix)) continue;
      taken.paramBag[key] = value;
      delete paramBag[key];
    }
  }
  const changed = Object.keys(taken.params).length + Object.keys(taken.paramBag).length > 0;
  return { edit: changed ? { params, paramBag } : edit, taken };
}

/** Core's power switch as far as this extension sees it: on or off, held with
 *  a reason, at its defaults or not. Core draws its look and tooltips. */
function CorePanelSwitchButton({ panelSwitch, title }: PanelSwitchButtonProps) {
  if (!panelSwitch) return null;
  const held = panelSwitch.switchDisabled !== undefined;
  return (
    <button
      type="button"
      role="switch"
      data-core="PanelSwitchButton"
      data-at-defaults={panelSwitch.atDefaults ? "" : undefined}
      aria-checked={panelSwitch.enabled && !held}
      aria-label={title}
      title={panelSwitch.switchDisabled ?? `${title} is ${panelSwitch.enabled ? "on" : "off"}`}
      disabled={held}
      onClick={() => panelSwitch.onEnabledChange(!panelSwitch.enabled)}
    />
  );
}

export function makeRig(
  params: Partial<DevelopParams> = {},
  paramBag: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  let held: (() => void) | null = null;
  let holding = false;
  let refusing = false;
  const steps: Step[] = [];
  const develop = create<FakeDevelop>((set) => ({
    params: { exposure: 0, contrast: 0, ...params } as DevelopParams,
    paramBag,
    restoreEdit: async (edit, label) => {
      if (refusing) return;
      set({ params: edit.params, paramBag: edit.paramBag });
      if (holding) await new Promise<void>((resolve) => (held = resolve));
      steps.push({ label, edit });
    },
  }));

  const rig: Rig = {
    api: null as unknown as SafelightAPI,
    accessory: null,
    develop,
    steps,
    holdCommits: () => (holding = true),
    release: () => {
      holding = false;
      held?.();
      held = null;
    },
    asked,
    settingsSections: [],
    settings: {},
    moves: [],
    refuseEdits: () => (refusing = true),
  };

  const strict = <T extends object>(target: T, path: string): T =>
    new Proxy(target, {
      get(t, key, receiver) {
        if (typeof key === "symbol" || key in t) {
          const value = Reflect.get(t, key, receiver);
          const plain =
            value && typeof value === "object" && !React.isValidElement(value) && key !== "react" && !Array.isArray(value);
          return plain ? strict(value as object, `${path}.${String(key)}`) : value;
        }
        if (key === "then") return undefined;
        throw new Error(`fake API has no ${path}.${String(key)}`);
      },
    });

  rig.api = strict(
    {
      react: React,
      components: { PanelSwitchButton: CorePanelSwitchButton },
      stores: { useDevelopStore: develop },
      develop: { switchPanelsOff },
      i18n: {
        t,
        useT: () => t,
        language: () => language,
        useLanguage: () => language,
        onChange: () => () => {},
      },
      settings: { get: <T,>(key: string, fallback: T) => (key in rig.settings ? (rig.settings[key] as T) : fallback) },
      dock: { setPanelCollapsed: (panelId: string, collapsed: boolean) => void rig.moves.push({ panelId, collapsed }) },
      registerSettings: (c: SettingsContribution) => void rig.settingsSections.push(c),
      registerPanelHeaderAccessory: (c: PanelHeaderAccessoryContribution) => {
        rig.accessory = c;
      },
    },
    "api",
  ) as unknown as SafelightAPI;
  return rig;
}
