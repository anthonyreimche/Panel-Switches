// Panel Switches, a Safelight extension (GPL-3.0-or-later).
//
// A panel switched off is an edit: its settings at their defaults, and what
// that took out kept in the photo's bag under the panel's id. Undo, copied
// settings, thumbnails and exports see it as any other edit does, and nothing
// here holds a state of its own.

import type { PanelEdit, PanelsSwitchedOff, SafelightAPI } from "./safelight";

export const EXTENSION_ID = "panel-switches";

type Kept = PanelsSwitchedOff["taken"];
type SwitchPanelsOff = SafelightAPI["develop"]["switchPanelsOff"];

/** "on": the panel's settings are its own. "off": at their defaults, with them
 *  kept to switch back on. "neutral": at their defaults with nothing kept, so
 *  there is nothing to switch off. */
export type PanelState = "on" | "off" | "neutral";

/** The bag key keeping what switching `panelId` off took out. */
export const savedKey = (panelId: string): string => `${EXTENSION_ID}.off.${panelId}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isEmpty = (kept: Kept): boolean =>
  Object.keys(kept.params).length === 0 && Object.keys(kept.paramBag).length === 0;

// The bag is the photo's to keep, so a value under our key may come from a
// paste, a sync or an older edit: anything but the shape we write is ignored.
function keptFor(edit: PanelEdit, panelId: string): Kept | null {
  const value = edit.paramBag[savedKey(panelId)];
  if (!isRecord(value) || !isRecord(value.params) || !isRecord(value.paramBag)) return null;
  return { params: value.params, paramBag: value.paramBag };
}

export function panelState(edit: PanelEdit, panelId: string, switchPanelsOff: SwitchPanelsOff): PanelState {
  if (!isEmpty(switchPanelsOff(edit, [panelId]).taken)) return "on";
  return keptFor(edit, panelId) ? "off" : "neutral";
}

/** The edit with `panelId` switched the other way, or null when it has nothing
 *  to switch off. A panel changed since it was switched off is on, so switching
 *  it off keeps its new settings in place of the old. */
export function toggledEdit(
  edit: PanelEdit,
  panelId: string,
  switchPanelsOff: SwitchPanelsOff,
): { edit: PanelEdit; on: boolean } | null {
  const key = savedKey(panelId);
  const off = switchPanelsOff(edit, [panelId]);
  if (!isEmpty(off.taken)) {
    return { on: false, edit: { params: off.edit.params, paramBag: { ...off.edit.paramBag, [key]: off.taken } } };
  }
  const kept = keptFor(edit, panelId);
  if (!kept) return null;
  const paramBag = { ...edit.paramBag, ...kept.paramBag };
  delete paramBag[key];
  return { on: true, edit: { params: { ...edit.params, ...kept.params }, paramBag } };
}
