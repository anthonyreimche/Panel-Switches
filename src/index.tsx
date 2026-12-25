// Panel Switches, a Safelight extension (GPL-3.0-or-later).
//
// The entry point: Safelight imports dist/index.js and calls activate() once
// with the API, scoped to this extension.

import { PanelSwitch } from "./PanelSwitch";
import { initRuntime } from "./rt";
import type { SafelightAPI } from "./safelight";
import { PANEL_SWITCHES_SETTINGS } from "./settings";
import { EXTENSION_ID } from "./switch";

export function activate(host: SafelightAPI): void {
  initRuntime(host);
  host.registerPanelHeaderAccessory({
    id: `${EXTENSION_ID}.switch`,
    component: PanelSwitch,
    // After Panel Toggle's preview eye (order 0), so a panel with both reads
    // "peek, then switch".
    order: 1,
  });
  host.registerSettings(PANEL_SWITCHES_SETTINGS);
}

export function deactivate(): void {}
