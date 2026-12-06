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
var u = {
	width: 13,
	height: 13,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round",
	"aria-hidden": !0
};
function d() {
	return /* @__PURE__ */ e.createElement("svg", u, /* @__PURE__ */ e.createElement("path", { d: "M12 2v10" }), /* @__PURE__ */ e.createElement("path", { d: "M18.4 6.6a9 9 0 1 1-12.77.04" }));
}
function f() {
	return /* @__PURE__ */ e.createElement("svg", u, /* @__PURE__ */ e.createElement("path", { d: "M18.36 6.64A9 9 0 0 1 20.77 15" }), /* @__PURE__ */ e.createElement("path", { d: "M6.16 6.16a9 9 0 1 0 12.68 12.68" }), /* @__PURE__ */ e.createElement("path", { d: "M12 2v4" }), /* @__PURE__ */ e.createElement("path", { d: "m2 2 20 20" }));
}
function p({ panelId: n, title: r, module: i, previewable: a, hasSwitch: o }) {
	let s = t.stores.useDevelopStore, u = s((e) => c({
		params: e.params,
		paramBag: e.paramBag
	}, n, t.develop.switchPanelsOff)), p = e.useRef(!1);
	if (!a || o || i && i !== "develop") return null;
	let m = async (e) => {
		if (e.stopPropagation(), p.current) return;
		let i = s.getState(), a = l({
			params: i.params,
			paramBag: i.paramBag
		}, n, t.develop.switchPanelsOff);
		if (a) {
			p.current = !0;
			try {
				await i.restoreEdit(a.edit, `${r} ${a.on ? "on" : "off"}`);
			} finally {
				p.current = !1;
			}
		}
	}, h = u === "off" ? `“${r}” is off. Click to switch it back on` : u === "on" ? `Switch “${r}” off, keeping its settings` : `“${r}” is at its defaults`;
	return /* @__PURE__ */ e.createElement(t.ui.Button, {
		size: "icon",
		variant: "header",
		title: h,
		"aria-label": h,
		"aria-pressed": u !== "off",
		disabled: u === "neutral",
		onClick: m,
		style: { color: u === "off" ? t.ui.tokens.textPrimary : void 0 }
	}, u === "off" ? /* @__PURE__ */ e.createElement(f, null) : /* @__PURE__ */ e.createElement(d, null));
}
//#endregion
//#region src/index.tsx
function m(e) {
	n(e), e.registerPanelHeaderAccessory({
		id: `${r}.switch`,
		component: p,
		order: 1
	});
}
function h() {}
//#endregion
export { m as activate, h as deactivate };

//# sourceMappingURL=index.js.map