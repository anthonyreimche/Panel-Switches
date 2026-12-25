// Panel Switches, a Safelight extension (GPL-3.0-or-later).
//
// The switch core draws in every panel's header: core's own power switch, the
// one a panel with a switch of its own has, so every panel's looks and lines
// up the same. It reads the panel's state from the photo's edit on every
// change, so an undo, a paste or another window moves it too.

import { api, React } from "./rt";
import type { PanelHeaderContext } from "./safelight";
import { EXPAND_WITH_SWITCH } from "./settings";
import { panelState, toggledEdit } from "./switch";

export function PanelSwitch({ panelId, title, registeredTitle, module, previewable, hasSwitch }: PanelHeaderContext) {
  const useDevelopStore = api.stores.useDevelopStore;
  const state = useDevelopStore((s) =>
    panelState({ params: s.params, paramBag: s.paramBag }, panelId, api.develop.switchPanelsOff),
  );
  const saving = React.useRef(false);
  const t = api.i18n.useT();

  // A panel with its own switch has it drawn by core where this one would go.
  if (!previewable || hasSwitch || (module && module !== "develop")) return null;

  const toggle = async () => {
    if (saving.current) return;
    const s = useDevelopStore.getState();
    const next = toggledEdit({ params: s.params, paramBag: s.paramBag }, panelId, api.develop.switchPanelsOff);
    if (!next) return;
    saving.current = true;
    try {
      // Saved with the edit, so it names the panel in English.
      const saved = s.restoreEdit(next.edit, `${registeredTitle} ${next.on ? "on" : "off"}`);
      // Develop refuses edits to a photo whose saved ones it can't open.
      const switched = useDevelopStore.getState().paramBag !== s.paramBag;
      if (switched && api.settings.get(EXPAND_WITH_SWITCH, false)) api.dock.setPanelCollapsed(panelId, !next.on);
      await saved;
    } finally {
      saving.current = false;
    }
  };

  const { PanelSwitchButton } = api.components;
  return (
    <PanelSwitchButton
      title={title}
      panelSwitch={{
        enabled: state === "on",
        onEnabledChange: () => void toggle(),
        ...(state === "neutral" && { atDefaults: true, switchDisabled: t("“{title}” is at its defaults", { title }) }),
      }}
    />
  );
}
