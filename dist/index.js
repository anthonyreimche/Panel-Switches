//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
//#endregion
//#region src/switch.ts
var r = "panel-switches", i = (e) => `${r}.off.${e}`, a = (e) => typeof e == "object" && !!e && !Array.isArray(e), o = (e) => Object.keys(e.params).length === 0 && Object.keys(e.paramBag).length === 0;
function s(e, t) {
	let n = e.paramBag[i(t)];
	return !a(n) || !a(n.params) || !a(n.paramBag) ? null : {
		params: n.params,
		paramBag: n.paramBag
	};
}
function c(e, t, n) {
	return o(n(e, [t]).taken) ? s(e, t) ? "off" : "neutral" : "on";
}
function l(e, t, n) {
	let r = i(t), a = n(e, [t]);
	if (!o(a.taken)) return {
		on: !1,
		edit: {
			params: a.edit.params,
			paramBag: {
				...a.edit.paramBag,
				[r]: a.taken
			}
		}
	};
	let c = s(e, t);
	if (!c) return null;
	let l = {
		...e.paramBag,
		...c.paramBag
	};
	return delete l[r], {
		on: !0,
		edit: {
			params: {
				...e.params,
				...c.params
			},
			paramBag: l
		}
	};
}
//#endregion
//#region src/PanelSwitch.tsx
function u({ panelId: n, title: r, registeredTitle: i, module: a, previewable: o, hasSwitch: s }) {
	let u = t.stores.useDevelopStore, d = u((e) => c({
		params: e.params,
		paramBag: e.paramBag
	}, n, t.develop.switchPanelsOff)), f = e.useRef(!1), p = t.i18n.useT();
	if (!o || s || a && a !== "develop") return null;
	let m = async () => {
		if (f.current) return;
		let e = u.getState(), r = l({
			params: e.params,
			paramBag: e.paramBag
		}, n, t.develop.switchPanelsOff);
		if (r) {
			f.current = !0;
			try {
				await e.restoreEdit(r.edit, `${i} ${r.on ? "on" : "off"}`);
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
function d(e) {
	n(e), e.registerPanelHeaderAccessory({
		id: `${r}.switch`,
		component: u,
		order: 1
	});
}
function f() {}
//#endregion
export { d as activate, f as deactivate };

//# sourceMappingURL=index.js.map