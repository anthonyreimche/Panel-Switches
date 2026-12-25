//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
var r = {
	title: "Panel Switches",
	order: 50,
	keywords: [
		"panel",
		"switch",
		"power",
		"on",
		"off",
		"expand",
		"collapse",
		"open",
		"close",
		"fold"
	],
	fields: [{
		key: "expandWithSwitch",
		label: "Expand and collapse panels with their switch",
		hint: "Switching a panel on expands it, and switching it off collapses it to its header. Undo and Redo leave your panels as they are. A panel with a switch of its own, such as Retinex, follows Switched-off effects under Interface instead.",
		type: "boolean",
		default: !1
	}]
}, i = "panel-switches", a = (e) => `${i}.off.${e}`, o = (e) => typeof e == "object" && !!e && !Array.isArray(e), s = (e) => Object.keys(e.params).length === 0 && Object.keys(e.paramBag).length === 0;
function c(e, t) {
	let n = e.paramBag[a(t)];
	return !o(n) || !o(n.params) || !o(n.paramBag) ? null : {
		params: n.params,
		paramBag: n.paramBag
	};
}
function l(e, t, n) {
	return s(n(e, [t]).taken) ? c(e, t) ? "off" : "neutral" : "on";
}
function u(e, t, n) {
	let r = a(t), i = n(e, [t]);
	if (!s(i.taken)) return {
		on: !1,
		edit: {
			params: i.edit.params,
			paramBag: {
				...i.edit.paramBag,
				[r]: i.taken
			}
		}
	};
	let o = c(e, t);
	if (!o) return null;
	let l = {
		...e.paramBag,
		...o.paramBag
	};
	return delete l[r], {
		on: !0,
		edit: {
			params: {
				...e.params,
				...o.params
			},
			paramBag: l
		}
	};
}
//#endregion
//#region src/PanelSwitch.tsx
function d({ panelId: n, title: r, registeredTitle: i, module: a, previewable: o, hasSwitch: s }) {
	let c = t.stores.useDevelopStore, d = c((e) => l({
		params: e.params,
		paramBag: e.paramBag
	}, n, t.develop.switchPanelsOff)), f = e.useRef(!1), p = t.i18n.useT();
	if (!o || s || a && a !== "develop") return null;
	let m = async () => {
		if (f.current) return;
		let e = c.getState(), r = u({
			params: e.params,
			paramBag: e.paramBag
		}, n, t.develop.switchPanelsOff);
		if (r) {
			f.current = !0;
			try {
				let a = e.restoreEdit(r.edit, `${i} ${r.on ? "on" : "off"}`);
				c.getState().paramBag !== e.paramBag && t.settings.get("expandWithSwitch", !1) && t.dock.setPanelCollapsed(n, !r.on), await a;
			} finally {
				f.current = !1;
			}
		}
	}, { PanelSwitchButton: h } = t.components;
	return /* @__PURE__ */ e.createElement(h, {
		title: r,
		panelSwitch: {
			enabled: d === "on",
			onEnabledChange: () => void m(),
			...d === "neutral" && {
				atDefaults: !0,
				switchDisabled: p("“{title}” is at its defaults", { title: r })
			}
		}
	});
}
//#endregion
//#region src/index.tsx
function f(e) {
	n(e), e.registerPanelHeaderAccessory({
		id: `${i}.switch`,
		component: d,
		order: 1
	}), e.registerSettings(r);
}
function p() {}
//#endregion
export { f as activate, p as deactivate };

//# sourceMappingURL=index.js.map