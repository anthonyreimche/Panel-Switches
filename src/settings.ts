// Panel Switches, a Safelight extension (GPL-3.0-or-later).
//
// Preferences ▸ Panel Switches.

import type { SettingsContribution } from "./safelight";

export const EXPAND_WITH_SWITCH = "expandWithSwitch";

export const PANEL_SWITCHES_SETTINGS: SettingsContribution = {
  title: "Panel Switches",
  order: 50,
  keywords: ["panel", "switch", "power", "on", "off", "expand", "collapse", "open", "close", "fold"],
  fields: [
    {
      key: EXPAND_WITH_SWITCH,
      label: "Expand and collapse panels with their switch",
      hint: "Switching a panel on expands it, and switching it off collapses it to its header. Undo and Redo leave your panels as they are. A panel with a switch of its own, such as Retinex, follows Switched-off effects under Interface instead.",
      type: "boolean",
      default: false,
    },
  ],
};
