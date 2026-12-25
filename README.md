# Panel Switches

An on/off switch in the header of every Safelight Develop panel.

## What it does

Click a panel's switch to turn the panel off. Its settings go back to their
defaults, and the values it had are kept with the photo. Click again to switch
it back on, and they return exactly as they were.

It works on the panels that change the image:

- the built-in adjustment panels: White Balance, Basic, Tone Curve, Colour
  Grading, Detail, Lens Correction, Effects, HSL, Masking, Heal
- Crop & Straighten and Transform
- any installed extension panel whose extension contributes a GPU stage

Panels with nothing to switch off, such as Histogram, Edit and Presets, get no
switch. A panel already at its defaults shows a dimmed switch.

An effect panel that has its own on/off switch, such as Retinex, keeps just
that one: Safelight draws it in the same place in the header, so this
extension leaves the panel alone. Needs Safelight 3.2.10.

From 1.3.0 the switch is Safelight's own power switch, the one those panels
have, so every panel's switch looks the same and lines up. A panel switched
off is crossed out, or dimmed beside a bright switch that's on, as
**Preferences ▸ Interface ▸ Panel switches** says. Its tooltip is Safelight's
too.

## Why it's an edit

Switching a panel off changes the photo's edit, the way moving a slider does:

- it's one step in History, named for the panel ("Colour Grading off"), so
  Undo brings it back;
- thumbnails and exports show the photo exactly as Develop does;
- Copy Settings, as it first opens, carries the switch to other photos.

A panel you change after switching it off counts as on again. Switching it off
then keeps the new settings instead of the old ones.

To compare quickly without changing anything, use **Panel Toggle**'s
hold-to-preview eye instead. The two work side by side: the eye comes first in
the header, then the switch.

## Expanding and collapsing with the switch

From 1.4.0, **Preferences ▸ Panel Switches ▸ Expand and collapse panels with
their switch** makes the switch move the panel too: switching it on expands the
panel, and switching it off collapses it to its header. It's off by default.

- Undo, Redo and pasted settings turn the switch but leave your panels as they
  are.
- With **Expand one panel at a time** on in **Preferences ▸ Interface**, a panel
  switched on collapses the others in its column, as a click on its header does.
- An effect panel with its own switch, such as Retinex, follows **Preferences ▸
  Interface ▸ Switched-off effects**: **Hide controls** leaves only its header
  while it's off.

## Notes

- White Balance switched off goes back to the photo's as-shot white balance,
  as the panel's own reset does.
- If one extension's stages serve several of its panels and none of them says
  which values are its own, switching one of those panels off switches off all
  of that extension's effects.

## Languages

From 1.2.0, on Safelight 3.2.11 or newer, the switch's tooltip and the
preference follow Safelight's language: English, French, German, Simplified
Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English
text. History's step names keep "on" and "off" in English, because they are
saved with the edit.

## Requirements

Safelight 3.3.0 or later.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
