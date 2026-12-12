// Panel Switches, a Safelight extension (GPL-3.0-or-later).
//
// The switch core draws in every panel's header. It reads the panel's state
// from the photo's edit on every change, so an undo, a paste or another window
// moves it too.

import { api, React } from "./rt";
import type { PanelHeaderContext } from "./safelight";
import { panelState, toggledEdit } from "./switch";

const ICON = {
  width: 13,
  height: 13,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function PowerIcon() {
  return (
    <svg {...ICON}>
      <path d="M12 2v10" />
      <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
    </svg>
  );
}

function PowerOffIcon() {
  return (
    <svg {...ICON}>
      <path d="M18.36 6.64A9 9 0 0 1 20.77 15" />
      <path d="M6.16 6.16a9 9 0 1 0 12.68 12.68" />
      <path d="M12 2v4" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

export function PanelSwitch({ panelId, title, registeredTitle, module, previewable, hasSwitch }: PanelHeaderContext) {
  const useDevelopStore = api.stores.useDevelopStore;
  const state = useDevelopStore((s) =>
    panelState({ params: s.params, paramBag: s.paramBag }, panelId, api.develop.switchPanelsOff),
  );
  const saving = React.useRef(false);
  const t = api.i18n.useT();

  // A panel with its own switch has it drawn by core where this one would go.
  if (!previewable || hasSwitch || (module && module !== "develop")) return null;

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saving.current) return;
    const s = useDevelopStore.getState();
    const next = toggledEdit({ params: s.params, paramBag: s.paramBag }, panelId, api.develop.switchPanelsOff);
    if (!next) return;
    saving.current = true;
    try {
      // Undo's step names are stored with the edit, so they stay English.
      // Saved with the edit, so it names the panel in English.
      await s.restoreEdit(next.edit, `${registeredTitle} ${next.on ? "on" : "off"}`);
    } finally {
      saving.current = false;
    }
  };

  const tip =
    state === "off"
      ? t("“{title}” is off. Click to switch it back on", { title })
      : state === "on"
        ? t("Switch “{title}” off, keeping its settings", { title })
        : t("“{title}” is at its defaults", { title });

  return (
    <api.ui.Button
      size="icon"
      variant="header"
      title={tip}
      aria-label={tip}
      aria-pressed={state !== "off"}
      disabled={state === "neutral"}
      onClick={toggle}
      style={{ color: state === "off" ? api.ui.tokens.textPrimary : undefined }}
    >
      {state === "off" ? <PowerOffIcon /> : <PowerIcon />}
    </api.ui.Button>
  );
}
