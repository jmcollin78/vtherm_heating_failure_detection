// node_modules/@vtherm/dashboard-sdk/dist/types.js
var dn = [
	"top_tab",
	"tab_page",
	"global_page",
	"global_widget",
	"general_config",
	"thermostat_config",
	"thermostat_widget"
], er = [
	1,
	2,
	3,
	"full"
], nr = [
	1,
	2,
	3
], 
// node_modules/@vtherm/dashboard-sdk/dist/validation.js
ar = class extends Error {
	issues;
	constructor(e) {
		super(`The plugin definition is not valid:
${e.map((e) => `  ${e.path}: ${e.message}`).join("\n")}`), this.name = "UiPluginValidationError", this.issues = e;
	}
}, i = [
	"top_tab",
	"tab_page",
	"global_page",
	"general_config",
	"thermostat_config"
], a = [
	"tab_page",
	"global_page",
	"global_widget",
	"general_config",
	"thermostat_config",
	"thermostat_widget"
], o = [
	"first",
	"last",
	"before",
	"after",
	"replace",
	"remove"
], s = [
	"order",
	"priority",
	"position",
	"weight"
];
function c(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function l(e) {
	return typeof e == "string" && e.trim() !== "";
}
function u(e) {
	return typeof e == "string" ? JSON.stringify(e) : String(e);
}
function d(e, t, n, r) {
	t in e && !l(e[t]) && r.push({
		path: `${n}.${t}`,
		message: `'${t}' must be a non-empty string, got ${u(e[t])}`
	});
}
function f(e, t, n, r, i) {
	l(e[t]) || r.push({
		path: `${n}.${t}`,
		message: `'${t}' is required: ${i}`
	});
}
var p = ["general_config", "thermostat_config"];
function ee(e, t, n, r, i) {
	p.includes(e) ? i !== void 0 && r.push({
		path: `${n}.${t}`,
		message: i
	}) : r.push({
		path: `${n}.${t}`,
		message: `'${t}' is only accepted by the contributions of ${p.join(" and ")}`
	});
}
var te = ["global_widget", "thermostat_widget"], ne = ["columns", "rows"];
function m(e, t, n, r, m) {
	if (!c(n)) {
		m.push({
			path: r,
			message: "A contribution must be an object"
		});
		return;
	}
	let h = `${e}.`, g = n.id;
	l(g) ? g.startsWith(h) && g.length !== h.length || m.push({
		path: `${r}.id`,
		message: `The identifier ${u(g)} must start with the identifier of the plugin and a dot, followed by a name (${h}<name>)`
	}) : m.push({
		path: `${r}.id`,
		message: "'id' is required and must be a non-empty string"
	});
	for (let e of s) e in n && m.push({
		path: `${r}.${e}`,
		message: "A numeric order is not supported, declare the position with 'placement'"
	});
	let _ = !1;
	return "placement" in n && (function(e, t, n) {
		if (!c(e)) return n.push({
			path: t,
			message: "The placement must be an object with one form: first, last, before, after, replace or remove"
		}), !1;
		let r = Object.keys(e), i = r.filter((e) => !o.includes(e));
		for (let e of i) n.push({
			path: `${t}.${e}`,
			message: `Unknown placement form '${e}', expected one of ${o.join(", ")}. A numeric order is not supported`
		});
		let a = r.filter((e) => o.includes(e));
		if (a.length !== 1) return n.push({
			path: t,
			message: `A placement has exactly one form, found ${a.length === 0 ? "none" : a.join(" and ")}`
		}), !1;
		let s = a[0], d = e[s];
		return (s === "first" || s === "last") && d !== !0 ? (n.push({
			path: `${t}.${s}`,
			message: `The value of '${s}' must be true, got ${u(d)}`
		}), !1) : s !== "first" && s !== "last" && !l(d) ? (n.push({
			path: `${t}.${s}`,
			message: `The value of '${s}' must be the identifier of a contribution, got ${u(d)}`
		}), !1) : i.length === 0;
	}(n.placement, `${r}.placement`, m), _ = c(n.placement) && "remove" in n.placement), "on_missing" in n && n.on_missing !== "last" && n.on_missing !== "skip" && m.push({
		path: `${r}.on_missing`,
		message: `'on_missing' must be "last" or "skip", got ${u(n.on_missing)}`
	}), "visible" in n && typeof n.visible != "function" && m.push({
		path: `${r}.visible`,
		message: "'visible' must be a function"
	}), _ || (i.includes(t) && f(n, "title", r, m, "the key of the title in the translation catalog of the plugin"), a.includes(t) && f(n, "component", r, m, "the tag name of the custom element"), t === "tab_page" && f(n, "tab", r, m, "the identifier of the top tab where the entry is shown"), t === "top_tab" && "zone" in n && n.zone !== "start" && n.zone !== "end" && m.push({
		path: `${r}.zone`,
		message: `'zone' must be "start" or "end", got ${u(n.zone)}`
	}), "save_actions" in n && function(e, t, n, r) {
		p.includes(e) ? t !== "component" && t !== "dashboard" && r.push({
			path: n,
			message: `'save_actions' must be "component" or "dashboard", got ${u(t)}`
		}) : r.push({
			path: n,
			message: `'save_actions' is only accepted by the contributions of ${p.join(" and ")}`
		});
	}(t, n.save_actions, `${r}.save_actions`, m), "status" in n && ee(t, "status", r, m, typeof n.status == "function" ? void 0 : "'status' must be a function"), "feature" in n && ee(t, "feature", r, m, l(n.feature) ? void 0 : "'feature' must be a non-empty string: the key of the value that turns the feature on"), "size" in n && function(e, t, n, r) {
		if (!te.includes(e)) r.push({
			path: n,
			message: `'size' is only accepted by the contributions of ${te.join(" and ")}`
		});
		else if (!c(t)) r.push({
			path: n,
			message: `'size' must be an object with 'columns' and 'rows', got ${u(t)}`
		});
		else {
			for (let e of Object.keys(t).filter((e) => !ne.includes(e))) r.push({
				path: `${n}.${e}`,
				message: `Unknown key '${e}' of 'size', expected ${ne.join(" or ")}`
			});
			"columns" in t && !er.includes(t.columns) && r.push({
				path: `${n}.columns`,
				message: `'columns' must be 1, 2, 3 or "full", got ${u(t.columns)}`
			}), "rows" in t && !nr.includes(t.rows) && r.push({
				path: `${n}.rows`,
				message: `'rows' must be 1, 2 or 3, got ${u(t.rows)}`
			});
		}
	}(t, n.size, `${r}.size`, m), d(n, "icon", r, m), d(n, "group", r, m)), l(g) ? g : void 0;
}
// node_modules/@vtherm/dashboard-sdk/dist/registry.js
var h = class extends Error {
	constructor() {
		super("The Versatile Thermostat dashboard was not found in this page: window.VThermUiPluginRegistry is missing. A plugin module must be loaded by the dashboard."), this.name = "DashboardNotFoundError";
	}
};
// node_modules/@vtherm/dashboard-sdk/dist/translations.js
function g(e) {
	return e.trim().toLowerCase().replace(/_/g, "-");
}
function _(e) {
	let t = g(e), n = t.split("-")[0] ?? t;
	return [...new Set([
		t,
		n,
		"en"
	].filter((e) => e !== ""))];
}
function re(e) {
	return typeof e == "function";
}
function ie(e) {
	let t = Object.keys(e), n = e.default, r = Object.prototype.toString.call(e) === "[object Module]" && "default" in e, i = t.length === 1 && t[0] === "default" && typeof n == "object" && !!n && typeof n.other != "string";
	return r || i ? n : e;
}
function ae(e, t, n) {
	return e[new Intl.PluralRules(t).select(n)] ?? e.other;
}
var oe = Object.freeze({
	deviceId: void 0,
	entities: Object.freeze([]),
	climate: void 0,
	byKey: Object.freeze({})
});
function se(e, t) {
	let n = e.devices, r = e.entities;
	if (n === void 0 || r === void 0 || typeof t != "string" || t === "") return oe;
	let i = Object.values(n).find((e) => (e.identifiers ?? []).some((e) => e[0] === "versatile_thermostat" && e[1] === t));
	if (i === void 0) return oe;
	let a = [], o = {}, s;
	for (let e of Object.values(r)) {
		if (e.device_id !== i.id) continue;
		let t = e.entity_id.slice(0, Math.max(0, e.entity_id.indexOf("."))), n = typeof e.translation_key == "string" && e.translation_key !== "" ? e.translation_key : void 0;
		a.push({
			entityId: e.entity_id,
			domain: t,
			translationKey: n,
			platform: e.platform
		}), n !== void 0 && !(n in o) && (o[n] = e.entity_id), t === "climate" && s === void 0 && (s = e.entity_id);
	}
	return {
		deviceId: i.id,
		entities: a,
		climate: s,
		byKey: o
	};
}
// node_modules/@vtherm/dashboard-sdk/dist/fields.js
var ce = ["sensor", "binary_sensor"];
function le(e) {
	let t = e.domains ?? [], n = e.device_classes ?? [];
	if (n.length === 0) return t.length === 0 ? void 0 : [{ domain: [...t] }];
	let r = e.device_class_domains ?? ce, i = t.length === 0 ? [...r] : t.filter((e) => r.includes(e)), a = t.filter((e) => !r.includes(e));
	return [...i.length === 0 ? [] : [{
		domain: i,
		device_class: [...n]
	}], ...a.length === 0 ? [] : [{ domain: a }]];
}
function v(e, t) {
	return t === void 0 ? {} : { [e]: t };
}
// node_modules/@vtherm/dashboard-sdk/dist/ha-controls.js
var ue = [
	"ha-selector",
	"ha-switch",
	"ha-button",
	"ha-icon",
	"ha-alert",
	"ha-card",
	"ha-dialog",
	"ha-expansion-panel",
	"ha-service-picker",
	"ha-data-table",
	"ha-list-base",
	"ha-list-item-button",
	"ha-progress-button"
], de = /* @__PURE__ */ new Set([
	"ha-progress-button",
	"ha-list-base",
	"ha-list-item-button"
]), et = () => ue.filter((e) => !de.has(e)), tt = ["ha-spinner", "ha-circular-progress"], nt = [
	"home-assistant",
	"home-assistant-main",
	"partial-panel-resolver"
], rt;
function y(e = customElements) {
	let t = [...ue, ...tt], n = Object.fromEntries(t.map((t) => [t, e.get(t) !== void 0]));
	return {
		loaded: n["ha-selector"],
		defined: n,
		spinner: tt.find((e) => n[e])
	};
}
var it = (e) => et().every((t) => e.defined[t]) && e.spinner !== void 0, at = (e) => new Promise((t) => setTimeout(t, e));
async function ot(e) {
	try {
		let t = document.createElement("partial-panel-resolver");
		if (typeof t.getRoutes != "function") return;
		await t.getRoutes([{
			component_name: "config",
			url_path: "a"
		}]).routes?.a?.load?.(), await e.whenDefined("ha-panel-config"), await document.createElement("ha-panel-config").routerOptions?.routes?.automation?.load?.();
	} catch {}
}
async function st(e, t) {
	let n = y(e);
	if (it(n) || !nt.some((t) => e.get(t) !== void 0)) return n;
	let r = et().filter((e) => !n.defined[e]), i = Promise.all(r.map((t) => e.whenDefined(t)));
	return await Promise.race([i, at(t)]), y(e).loaded || (await ot(e), await Promise.race([e.whenDefined("ha-selector"), at(t / 2)])), y(e);
}
// node_modules/@lit/reactive-element/css-tag.js
var b = globalThis, ct = b.ShadowRoot && (b.ShadyCSS === void 0 || b.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, lt = Symbol(), ut = /* @__PURE__ */ new WeakMap(), dt = class {
	constructor(e, t, n) {
		if (this._$cssResult$ = !0, n !== lt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, t = this.t;
		if (ct && e === void 0) {
			let n = t !== void 0 && t.length === 1;
			n && (e = ut.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && ut.set(t, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, en = (e) => new dt(typeof e == "string" ? e : e + "", void 0, lt), tn = (e, ...t) => new dt(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, lt), nn = (e, t) => {
	if (ct) e.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let n of t) {
		let t = document.createElement("style"), r = b.litNonce;
		r !== void 0 && t.setAttribute("nonce", r), t.textContent = n.cssText, e.appendChild(t);
	}
}, rn = ct ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return en(t);
})(e) : e, 
// node_modules/@lit/reactive-element/reactive-element.js
{ is: an, defineProperty: on, getOwnPropertyDescriptor: sn, getOwnPropertyNames: cn, getOwnPropertySymbols: ln, getPrototypeOf: un } = Object, e = globalThis, t = e.trustedTypes, tr = t ? t.emptyScript : "", n = e.reactiveElementPolyfillSupport, x = (e, t) => e, S = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? tr : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, rr = (e, t) => !an(e, t), ir = {
	attribute: !0,
	type: String,
	converter: S,
	reflect: !1,
	useDefault: !1,
	hasChanged: rr
};
Symbol.metadata ??= Symbol("metadata"), e.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var C = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ir) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && on(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = sn(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? ir;
	}
	static _$Ei() {
		if (this.hasOwnProperty(x("elementProperties"))) return;
		let e = un(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(x("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(x("properties"))) {
			let e = this.properties, t = [...cn(e), ...ln(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(rn(e));
		} else e !== void 0 && t.push(rn(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return nn(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? S : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? S : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? rr)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			(e = this.shouldUpdate(t)) ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[x("elementProperties")] = /* @__PURE__ */ new Map(), C[x("finalized")] = /* @__PURE__ */ new Map(), n?.({ ReactiveElement: C }), (e.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var r = globalThis, or = (e) => e, w = r.trustedTypes, sr = w ? w.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, cr = "$lit$", T = `lit$${Math.random().toFixed(9).slice(2)}$`, lr = "?" + T, ur = `<${lr}>`, E = document, D = () => E.createComment(""), O = (e) => e === null || typeof e != "object" && typeof e != "function", k = Array.isArray, A = "[ 	\n\f\r]", j = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, dr = /-->/g, ei = />/g, M = RegExp(`>|${A}(?:([^\\s"'>=/]+)(${A}*=${A}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ti = /'/g, ni = /"/g, ri = /^(?:script|style|textarea|title)$/i, ii = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), N = ii(1), ai = ii(2), P = Symbol.for("lit-noChange"), F = Symbol.for("lit-nothing"), oi = /* @__PURE__ */ new WeakMap(), I = E.createTreeWalker(E, 129);
function si(e, t) {
	if (!k(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return sr === void 0 ? t : sr.createHTML(t);
}
var ci = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = j;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, (c = o.exec(n)) !== null);) u = o.lastIndex, o === j ? c[1] === "!--" ? o = dr : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = M) : (ri.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = M) : o = ei : o === M ? c[0] === ">" ? (o = i ?? j, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? M : c[3] === "\"" ? ni : ti) : o === ni || o === ti ? o = M : o === dr || o === ei ? o = j : (o = M, i = void 0);
		let d = o === M && e[t + 1].startsWith("/>") ? " " : "";
		a += o === j ? n + ur : l >= 0 ? (r.push(s), n.slice(0, l) + cr + n.slice(l) + T + d) : n + T + (l === -2 ? t : d);
	}
	return [si(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, L = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ci(t, n);
		if (this.el = e.createElement(l, r), I.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = I.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(cr)) {
					let t = u[o++], n = i.getAttribute(e).split(T), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? ui : r[1] === "?" ? di : r[1] === "@" ? ea : B
					}), i.removeAttribute(e);
				} else e.startsWith(T) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ri.test(i.tagName)) {
					let e = i.textContent.split(T), t = e.length - 1;
					if (t > 0) {
						i.textContent = w ? w.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], D()), I.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], D());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === lr) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(T, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += T.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = E.createElement("template");
		return n.innerHTML = e, n;
	}
};
function R(e, t, n = e, r) {
	if (t === P) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = O(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e))._$AT(e, n, r), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = R(e, i._$AS(e, t.values), i, r)), t;
}
var li = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? E).importNode(t, !0);
		I.currentNode = r;
		let i = I.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new z(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ta(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = I.nextNode(), a++);
		}
		return I.currentNode = E, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, z = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = F, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = R(this, e, t), O(e) ? e === F || e == null || e === "" ? (this._$AH !== F && this._$AR(), this._$AH = F) : e !== this._$AH && e !== P && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ((e) => k(e) || typeof e?.[Symbol.iterator] == "function")(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== F && O(this._$AH) ? this._$AA.nextSibling.data = e : this.T(E.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = L.createElement(si(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new li(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = oi.get(e.strings);
		return t === void 0 && oi.set(e.strings, t = new L(e)), t;
	}
	k(t) {
		k(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(D()), this.O(D()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = or(e).nextSibling;
			or(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, B = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = F, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = F;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = R(this, e, t, 0), (a = !O(e) || e !== this._$AH && e !== P) && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) (s = R(this, r[n + o], t, o)) === P && (s = this._$AH[o]), a ||= !O(s) || s !== this._$AH[o], s === F ? e = F : e !== F && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === F ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, ui = class extends B {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === F ? void 0 : e;
	}
}, di = class extends B {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== F);
	}
}, ea = class extends B {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = R(this, e, t, 0) ?? F) === P) return;
		let n = this._$AH, r = e === F && n !== F || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== F && (n === F || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ta = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		R(this, e);
	}
};
(0, r.litHtmlPolyfillSupport)?.(L, z), (r.litHtmlVersions ??= []).push("3.3.3");
var na = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new z(t.insertBefore(D(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, 
// node_modules/lit-element/lit-element.js
V = globalThis, H = class extends C {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = na(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return P;
	}
};
H._$litElement$ = !0, H.finalized = !0, V.litElementHydrateSupport?.({ LitElement: H }), (0, V.litElementPolyfillSupport)?.({ LitElement: H }), (V.litElementVersions ??= []).push("4.2.2");
// src/translations.ts
var ra = {
	"contribution.card.title": "Heating failure",
	"contribution.widget.title": "Failure detection",
	"widget.title": "Failure detection",
	"widget.heating": "Heating failure",
	"widget.cooling": "Cooling failure",
	"widget.healthy": "No failure detected",
	"widget.unconfigured": "Detection is not configured for this thermostat.",
	"widget.active": "Active",
	"widget.inactive": "None",
	"widget.open": "Open the settings",
	"widget.watch": "Tracking",
	"widget.watch.heating": "Heating tracking active",
	"widget.watch.cooling": "Cooling tracking active",
	"widget.watch.none": "Nothing tracked",
	"widget.countdown.label": "Next detection",
	"widget.countdown": "in {minutes} min",
	"widget.countdown.of": "in {minutes} min, out of {total} min",
	"widget.countdown.unknown": "pending",
	"config.title": "Heating failure detection",
	"config.scope": "Where the values come from",
	"config.scope.global": "These values come from the global entry. Personalise the thermostat to change them.",
	"config.scope.dedicated": "These values come from an entry dedicated to this thermostat.",
	"config.scope.enable": "Personalise this thermostat",
	"config.scope.disable": "Use the global values",
	"config.scope.pending": "Switching scope…",
	"config.scope.open_global": "Open the global Heating failure settings",
	"config.scope.immediate": "The scope change takes effect immediately, without waiting for a save.",
	"config.readonly": "The fields are read-only while the values come from the global entry.",
	"config.save": "Save",
	"config.discard": "Discard",
	"config.saving": "Saving…",
	"config.dirty": "Unsaved changes.",
	"config.saved": "Values saved.",
	"config.loading": "Reading the configuration…",
	"config.no_entry": "No configuration entry exists yet. The global entry is created when the integration starts.",
	"config.advanced": "Advanced settings ({count})",
	"group.detection": "Detection",
	"group.thresholds": "Failure thresholds",
	"group.behaviour": "Detection behaviour",
	"group.advanced": "Advanced settings",
	"group.more": "Other settings",
	"field.enabled": "Enable the detection",
	"field.heating_percent_threshold": "Heating failure threshold (share of the cycle)",
	"field.cooling_percent_threshold": "Cooling failure threshold (share of the cycle)",
	"field.delay_minutes": "Detection delay",
	"field.temperature_delta": "Temperature change tolerance",
	"field.activation_template": "Activation template",
	"field.enabled.helper": "When off, the thermostat is not watched at all and no failure is declared.",
	"field.heating_percent_threshold.helper": "The share of the cycle below which heating is considered ineffective.",
	"field.cooling_percent_threshold.helper": "The share of the cycle below which cooling is considered ineffective.",
	"field.delay_minutes.helper": "How long the failure must last before it is declared.",
	"field.temperature_delta.helper": "The smallest temperature change that counts as a real change rather than noise.",
	"field.activation_template.helper": "Empty means no restriction. A template evaluating to false suspends the detection.",
	"diagram.title": "When a failure is declared",
	"diagram.axis_time": "Time",
	"diagram.axis_change": "ΔT",
	"diagram.expected": "Expected change",
	"diagram.delay": "Delay: {minutes} min",
	"diagram.detection": "Failure declared",
	"diagram.normal": "Heating that works",
	"diagram.failure": "Heating that does not",
	"diagram.window": "Detection window",
	"diagram.note": "Schematic picture: the integration cannot predict how fast the room warms. A real heating curve crosses the expected change before the delay; a failing one does not, and the failure is declared when the delay runs out.",
	"diagram.condition": "The temperature is only measured while the requested power stays at or above {threshold} % of the cycle.",
	"diagram.none": "The diagram needs a detection delay and a temperature change tolerance.",
	"error.out_of_range": "The value is outside the accepted range.",
	"error.invalid_type": "This value is not of the expected type.",
	"error.unknown_field": "This setting is not known to the integration.",
	"error.no_config_entry": "No configuration entry owns the settings of this thermostat.",
	"error.no_global_entry": "The global entry does not exist yet. Reload the integration to create it.",
	"error.forbidden": "Only an administrator may change the settings.",
	"error.unknown": "The integration refused the change."
}, U = function(e, t = {}) {
	let n = /* @__PURE__ */ new Map([["en", e]]), r = /* @__PURE__ */ new Map();
	for (let [e, i] of Object.entries(t)) re(i) ? r.set(g(e), i) : n.set(g(e), i);
	let i = [], a = /* @__PURE__ */ new Set(), o = "en", s = (e) => {
		let t = `${e.code}|${e.language}|${e.key}|${e.detail ?? ""}`;
		a.has(t) || (a.add(t), i.push(e));
	}, c = (e, t, r = {}) => {
		let i = _(e);
		for (let a of i) {
			let o = n.get(a)?.[t], c;
			if (o !== void 0) {
				if (a === "en" && i.some((e) => e !== "en" && n.has(e)) && s({
					code: "fallback",
					language: e,
					key: t
				}), typeof o == "string") c = o;
				else {
					let n = r.count;
					typeof n != "number" && s({
						code: "missing_param",
						language: e,
						key: t,
						detail: "count"
					}), c = ae(o, a, typeof n == "number" ? n : NaN);
				}
				return c.replace(/\{(\w+)\}/g, (n, i) => {
					let a = r[i];
					return a === void 0 ? (s({
						code: "missing_param",
						language: e,
						key: t,
						detail: i
					}), n) : String(a);
				});
			}
		}
		return s({
			code: "missing_key",
			language: e,
			key: t
		}), t;
	};
	return {
		english: e,
		catalogs: t,
		t: (e, t) => c(o, e, t),
		get language() {
			return o;
		},
		async setLanguage(e) {
			o = e, await Promise.all(_(e).filter((e) => r.has(e) && !n.has(e)).map(async (e) => {
				try {
					let t = await r.get(e)();
					n.set(e, ie(t));
				} catch (t) {
					r.delete(e), s({
						code: "load_failed",
						language: e,
						key: "",
						detail: t instanceof Error ? t.message : String(t)
					});
				}
			}));
		},
		resolve: c,
		get warnings() {
			return i;
		}
	};
}(ra, {
	fr: {
		"contribution.card.title": "Panne de chauffe",
		"contribution.widget.title": "Détection de panne",
		"widget.title": "Détection de panne",
		"widget.heating": "Panne de chauffe",
		"widget.cooling": "Panne de froid",
		"widget.healthy": "Aucune panne détectée",
		"widget.unconfigured": "La détection n'est pas configurée pour ce thermostat.",
		"widget.active": "Active",
		"widget.inactive": "Aucune",
		"widget.open": "Ouvrir les réglages",
		"widget.watch": "Suivi",
		"widget.watch.heating": "Suivi du chauffage actif",
		"widget.watch.cooling": "Suivi du refroidissement actif",
		"widget.watch.none": "Aucun suivi en cours",
		"widget.countdown.label": "Prochaine détection",
		"widget.countdown": "dans {minutes} min",
		"widget.countdown.of": "dans {minutes} min, sur {total} min",
		"widget.countdown.unknown": "imminente",
		"config.title": "Détection des pannes de chauffe",
		"config.scope": "Provenance des valeurs",
		"config.scope.global": "Ces valeurs viennent de l'entrée globale. Personnalisez le thermostat pour les modifier.",
		"config.scope.dedicated": "Ces valeurs viennent d'une entrée dédiée à ce thermostat.",
		"config.scope.enable": "Personnaliser ce thermostat",
		"config.scope.disable": "Revenir aux valeurs globales",
		"config.scope.pending": "Bascule en cours…",
		"config.scope.open_global": "Ouvrir les réglages globaux de détection",
		"config.scope.immediate": "La bascule prend effet immédiatement, sans attendre un enregistrement.",
		"config.readonly": "Les champs sont en lecture seule tant que les valeurs viennent de l'entrée globale.",
		"config.save": "Enregistrer",
		"config.discard": "Annuler",
		"config.saving": "Enregistrement…",
		"config.dirty": "Modifications non enregistrées.",
		"config.saved": "Valeurs enregistrées.",
		"config.loading": "Lecture de la configuration…",
		"config.no_entry": "Aucune entrée n'existe encore. L'entrée globale est créée au démarrage de l'intégration.",
		"config.advanced": "Réglages avancés ({count})",
		"group.detection": "Détection",
		"group.thresholds": "Seuils de panne",
		"group.behaviour": "Comportement de la détection",
		"group.advanced": "Réglages avancés",
		"group.more": "Autres réglages",
		"field.enabled": "Activer la détection",
		"field.heating_percent_threshold": "Seuil de panne de chauffe (part du cycle)",
		"field.cooling_percent_threshold": "Seuil de panne de froid (part du cycle)",
		"field.delay_minutes": "Délai de détection",
		"field.temperature_delta": "Tolérance de variation de température",
		"field.activation_template": "Template d'activation",
		"field.enabled.helper": "Désactivée, le thermostat n'est pas surveillé et aucune panne n'est déclarée.",
		"field.heating_percent_threshold.helper": "La part du cycle sous laquelle le chauffage est considéré comme inefficace.",
		"field.cooling_percent_threshold.helper": "La part du cycle sous laquelle le refroidissement est considéré comme inefficace.",
		"field.delay_minutes.helper": "Durée pendant laquelle la panne doit persister avant d'être déclarée.",
		"field.temperature_delta.helper": "La plus petite variation de température qui compte comme réelle plutôt que comme bruit.",
		"field.activation_template.helper": "Vide signifie aucune restriction. Un template faux suspend la détection.",
		"diagram.title": "Quand une panne est déclarée",
		"diagram.axis_time": "Temps",
		"diagram.axis_change": "ΔT",
		"diagram.expected": "Variation attendue",
		"diagram.delay": "Délai : {minutes} min",
		"diagram.detection": "Panne déclarée",
		"diagram.normal": "Chauffage qui fonctionne",
		"diagram.failure": "Chauffage défaillant",
		"diagram.window": "Fenêtre de détection",
		"diagram.note": "Schéma indicatif : l'intégration ne peut pas prévoir la vitesse de montée en température. Un chauffage qui fonctionne franchit la variation attendue avant le délai ; un chauffage défaillant ne la franchit pas et la panne est déclarée à l'échéance du délai.",
		"diagram.condition": "La température n'est mesurée que tant que la puissance demandée reste supérieure ou égale à {threshold} % du cycle.",
		"diagram.none": "Le schéma nécessite un délai de détection et une tolérance de variation de température.",
		"error.out_of_range": "La valeur est en dehors de la plage admise.",
		"error.invalid_type": "Cette valeur n'est pas du type attendu.",
		"error.unknown_field": "Ce réglage n'est pas connu de l'intégration.",
		"error.no_config_entry": "Aucune entrée de configuration ne détient les réglages de ce thermostat.",
		"error.no_global_entry": "L'entrée globale n'existe pas encore. Rechargez l'intégration pour la créer.",
		"error.forbidden": "Seul un administrateur peut modifier les réglages.",
		"error.unknown": "L'intégration a refusé la modification."
	},
	de: {
		"contribution.card.title": "Heizungsausfall",
		"contribution.widget.title": "Ausfallerkennung",
		"widget.title": "Ausfallerkennung",
		"widget.heating": "Heizungsausfall",
		"widget.cooling": "Kühlungsausfall",
		"widget.healthy": "Kein Ausfall erkannt",
		"widget.unconfigured": "Die Erkennung ist für dieses Thermostat nicht konfiguriert.",
		"widget.active": "Aktiv",
		"widget.inactive": "Keiner",
		"widget.open": "Einstellungen öffnen",
		"widget.watch": "Überwachung",
		"widget.watch.heating": "Heizungsüberwachung aktiv",
		"widget.watch.cooling": "Kühlungsüberwachung aktiv",
		"widget.watch.none": "Keine Überwachung läuft",
		"widget.countdown.label": "Nächste Erkennung",
		"widget.countdown": "in {minutes} min",
		"widget.countdown.of": "in {minutes} min von {total} min",
		"widget.countdown.unknown": "unmittelbar bevorstehend",
		"config.title": "Erkennung von Heizungsausfällen",
		"config.scope": "Herkunft der Werte",
		"config.scope.global": "Diese Werte stammen aus dem globalen Eintrag. Personalisieren Sie das Thermostat, um sie zu ändern.",
		"config.scope.dedicated": "Diese Werte stammen aus einem diesem Thermostat gewidmeten Eintrag.",
		"config.scope.enable": "Dieses Thermostat personalisieren",
		"config.scope.disable": "Die globalen Werte verwenden",
		"config.scope.pending": "Bereich wird gewechselt…",
		"config.scope.open_global": "Die globalen Ausfall-Einstellungen öffnen",
		"config.scope.immediate": "Der Wechsel wirkt sofort, ohne auf ein Speichern zu warten.",
		"config.readonly": "Die Felder sind schreibgeschützt, solange die Werte aus dem globalen Eintrag stammen.",
		"config.save": "Speichern",
		"config.discard": "Verwerfen",
		"config.saving": "Speichern…",
		"config.dirty": "Nicht gespeicherte Änderungen.",
		"config.saved": "Werte gespeichert.",
		"config.loading": "Konfiguration wird gelesen…",
		"config.no_entry": "Es existiert noch kein Eintrag. Der globale Eintrag wird beim Start der Integration erstellt.",
		"config.advanced": "Erweiterte Einstellungen ({count})",
		"group.detection": "Erkennung",
		"group.thresholds": "Ausfallschwellen",
		"group.behaviour": "Verhalten der Erkennung",
		"group.advanced": "Erweiterte Einstellungen",
		"group.more": "Weitere Einstellungen",
		"field.enabled": "Erkennung aktivieren",
		"field.heating_percent_threshold": "Schwelle für Heizungsausfall (Anteil des Zyklus)",
		"field.cooling_percent_threshold": "Schwelle für Kühlungsausfall (Anteil des Zyklus)",
		"field.delay_minutes": "Erkennungsverzögerung",
		"field.temperature_delta": "Toleranz der Temperaturänderung",
		"field.activation_template": "Aktivierungsvorlage",
		"field.enabled.helper": "Ausgeschaltet wird das Thermostat nicht überwacht und kein Ausfall gemeldet.",
		"field.heating_percent_threshold.helper": "Der Anteil des Zyklus, unter dem die Heizung als unwirksam gilt.",
		"field.cooling_percent_threshold.helper": "Der Anteil des Zyklus, unter dem die Kühlung als unwirksam gilt.",
		"field.delay_minutes.helper": "Wie lange der Ausfall andauern muss, bevor er gemeldet wird.",
		"field.temperature_delta.helper": "Die kleinste Temperaturänderung, die als echte Änderung und nicht als Rauschen gilt.",
		"field.activation_template.helper": "Leer bedeutet keine Einschränkung. Eine falsche Vorlage setzt die Erkennung aus.",
		"diagram.title": "Wann ein Ausfall gemeldet wird",
		"diagram.axis_time": "Zeit",
		"diagram.axis_change": "ΔT",
		"diagram.expected": "Erwartete Änderung",
		"diagram.delay": "Verzögerung: {minutes} min",
		"diagram.detection": "Ausfall gemeldet",
		"diagram.normal": "Funktionierende Heizung",
		"diagram.failure": "Ausfallende Heizung",
		"diagram.window": "Erkennungsfenster",
		"diagram.note": "Schematische Darstellung: Die Integration kann nicht vorhersagen, wie schnell sich der Raum erwärmt. Eine echte Heizkurve überschreitet die erwartete Änderung vor Ablauf der Verzögerung; eine ausfallende nicht, und der Ausfall wird am Ende der Verzögerung gemeldet.",
		"diagram.condition": "Die Temperatur wird nur gemessen, solange die angeforderte Leistung bei mindestens {threshold} % des Zyklus bleibt.",
		"diagram.none": "Das Diagramm benötigt eine Erkennungsverzögerung und eine Toleranz der Temperaturänderung.",
		"error.out_of_range": "Der Wert liegt außerhalb des zulässigen Bereichs.",
		"error.invalid_type": "Dieser Wert hat nicht den erwarteten Typ.",
		"error.unknown_field": "Diese Einstellung ist der Integration nicht bekannt.",
		"error.no_config_entry": "Kein Konfigurationseintrag besitzt die Einstellungen dieses Thermostats.",
		"error.no_global_entry": "Der globale Eintrag existiert noch nicht. Laden Sie die Integration neu.",
		"error.forbidden": "Nur ein Administrator darf die Einstellungen ändern.",
		"error.unknown": "Die Integration hat die Änderung abgelehnt."
	},
	cs: {
		"contribution.card.title": "Porucha topení",
		"contribution.widget.title": "Detekce poruch",
		"widget.title": "Detekce poruch",
		"widget.heating": "Porucha topení",
		"widget.cooling": "Porucha chlazení",
		"widget.healthy": "Žádná porucha nezjištěna",
		"widget.unconfigured": "Detekce není pro tento termostat nakonfigurována.",
		"widget.active": "Aktivní",
		"widget.inactive": "Žádná",
		"widget.open": "Otevřít nastavení",
		"widget.watch": "Sledování",
		"widget.watch.heating": "Sledování topení aktivní",
		"widget.watch.cooling": "Sledování chlazení aktivní",
		"widget.watch.none": "Žádné sledování neběží",
		"widget.countdown.label": "Další detekce",
		"widget.countdown": "za {minutes} min",
		"widget.countdown.of": "za {minutes} min z {total} min",
		"widget.countdown.unknown": "bezprostředně",
		"config.title": "Detekce poruch topení",
		"config.scope": "Původ hodnot",
		"config.scope.global": "Tyto hodnoty pocházejí z globální položky. Chcete-li je změnit, přizpůsobte termostat.",
		"config.scope.dedicated": "Tyto hodnoty pocházejí z položky určené tomuto termostatu.",
		"config.scope.enable": "Přizpůsobit tento termostat",
		"config.scope.disable": "Použít globální hodnoty",
		"config.scope.pending": "Přepínání rozsahu…",
		"config.scope.open_global": "Otevřít globální nastavení detekce",
		"config.scope.immediate": "Přepnutí platí okamžitě, bez čekání na uložení.",
		"config.readonly": "Pole jsou pouze pro čtení, dokud hodnoty pocházejí z globální položky.",
		"config.save": "Uložit",
		"config.discard": "Zahodit",
		"config.saving": "Ukládání…",
		"config.dirty": "Neuložené změny.",
		"config.saved": "Hodnoty uloženy.",
		"config.loading": "Načítání konfigurace…",
		"config.no_entry": "Zatím neexistuje žádná položka. Globální položka se vytvoří při spuštění integrace.",
		"config.advanced": "Pokročilá nastavení ({count})",
		"group.detection": "Detekce",
		"group.thresholds": "Prahové hodnoty poruch",
		"group.behaviour": "Chování detekce",
		"group.advanced": "Pokročilá nastavení",
		"group.more": "Další nastavení",
		"field.enabled": "Zapnout detekci",
		"field.heating_percent_threshold": "Prahová hodnota poruchy topení (podíl cyklu)",
		"field.cooling_percent_threshold": "Prahová hodnota poruchy chlazení (podíl cyklu)",
		"field.delay_minutes": "Zpoždění detekce",
		"field.temperature_delta": "Tolerance změny teploty",
		"field.activation_template": "Šablona aktivace",
		"field.enabled.helper": "Je-li vypnuto, termostat se nesleduje a žádná porucha se nehlásí.",
		"field.heating_percent_threshold.helper": "Podíl cyklu, pod kterým je topení považováno za neúčinné.",
		"field.cooling_percent_threshold.helper": "Podíl cyklu, pod kterým je chlazení považováno za neúčinné.",
		"field.delay_minutes.helper": "Jak dlouho musí porucha trvat, než je hlášena.",
		"field.temperature_delta.helper": "Nejmenší změna teploty, která se počítá jako skutečná, nikoli jako šum.",
		"field.activation_template.helper": "Prázdné znamená bez omezení. Nepravdivá šablona detekci pozastaví.",
		"diagram.title": "Kdy je porucha nahlášena",
		"diagram.axis_time": "Čas",
		"diagram.axis_change": "ΔT",
		"diagram.expected": "Očekávaná změna",
		"diagram.delay": "Zpoždění: {minutes} min",
		"diagram.detection": "Porucha nahlášena",
		"diagram.normal": "Fungující topení",
		"diagram.failure": "Selhávající topení",
		"diagram.window": "Okno detekce",
		"diagram.note": "Schematické znázornění: integrace nedokáže předpovědět, jak rychle se místnost ohřeje. Skutečná topná křivka překročí očekávanou změnu před uplynutím zpoždění; selhávající ne, a porucha je nahlášena, až zpoždění uplyne.",
		"diagram.condition": "Teplota se měří jen tehdy, jak žádaný výkon zůstává na úrovni co nejméně {threshold} % cyklu.",
		"diagram.none": "Diagram vyžaduje zpoždění detekce a toleranci zmiany teploty.",
		"error.out_of_range": "Hodnota je mimo povolený rozsah.",
		"error.invalid_type": "Tato hodnota nemá očekávaný typ.",
		"error.unknown_field": "Toto nastavení integrace nezná.",
		"error.no_config_entry": "Žádná konfigurační položka nevlastní nastavení tohoto termostatu.",
		"error.no_global_entry": "Globální položka zatím neexistuje. Znovu načtěte integraci.",
		"error.forbidden": "Nastavení může měnit pouze správce.",
		"error.unknown": "Integrace změnu odmítla."
	},
	pl: {
		"contribution.card.title": "Awaria grzania",
		"contribution.widget.title": "Wykrywanie awarii",
		"widget.title": "Wykrywanie awarii",
		"widget.heating": "Awaria grzania",
		"widget.cooling": "Awaria chłodzenia",
		"widget.healthy": "Nie wykryto awarii",
		"widget.unconfigured": "Wykrywanie nie jest skonfigurowane dla tego termostatu.",
		"widget.active": "Aktywna",
		"widget.inactive": "Brak",
		"widget.open": "Otwórz ustawienia",
		"widget.watch": "Śledzenie",
		"widget.watch.heating": "Śledzenie grzania aktywne",
		"widget.watch.cooling": "Śledzenie chłodzenia aktywne",
		"widget.watch.none": "Żadne śledzenie nie trwa",
		"widget.countdown.label": "Następne wykrycie",
		"widget.countdown": "za {minutes} min",
		"widget.countdown.of": "za {minutes} min z {total} min",
		"widget.countdown.unknown": "niebawem",
		"config.title": "Wykrywanie awarii grzania",
		"config.scope": "Pochodzenie wartości",
		"config.scope.global": "Te wartości pochodzą z wpisu globalnego. Aby je zmienić, spersonalizuj termostat.",
		"config.scope.dedicated": "Te wartości pochodzą z wpisu dedykowanego temu termostatowi.",
		"config.scope.enable": "Spersonalizuj ten termostat",
		"config.scope.disable": "Użyj wartości globalnych",
		"config.scope.pending": "Przełączanie zakresu…",
		"config.scope.open_global": "Otwórz globalne ustawienia wykrywania",
		"config.scope.immediate": "Przełączenie działa natychmiast, bez czekania na zapis.",
		"config.readonly": "Pola są tylko do odczytu, dopóki wartości pochodzą z wpisu globalnego.",
		"config.save": "Zapisz",
		"config.discard": "Odrzuć",
		"config.saving": "Zapisywanie…",
		"config.dirty": "Niezapisane zmiany.",
		"config.saved": "Wartości zapisane.",
		"config.loading": "Odczytywanie konfiguracji…",
		"config.no_entry": "Nie istnieje jeszcze żaden wpis. Wpis globalny powstaje przy uruchomieniu integracji.",
		"config.advanced": "Ustawienia zaawansowane ({count})",
		"group.detection": "Wykrywanie",
		"group.thresholds": "Progi awarii",
		"group.behaviour": "Zachowanie wykrywania",
		"group.advanced": "Ustawienia zaawansowane",
		"group.more": "Inne ustawienia",
		"field.enabled": "Włącz wykrywanie",
		"field.heating_percent_threshold": "Próg awarii grzania (udział cyklu)",
		"field.cooling_percent_threshold": "Próg awarii chłodzenia (udział cyklu)",
		"field.delay_minutes": "Opóźnienie wykrywania",
		"field.temperature_delta": "Tolerance zmiany temperatury",
		"field.activation_template": "Szablon aktywacji",
		"field.enabled.helper": "Po wyłączeniu termostat nie jest obserwowany i żadna awaria nie jest zgłaszana.",
		"field.heating_percent_threshold.helper": "Udział cyklu, poniżej którego grzanie uznaje się za nieskuteczne.",
		"field.cooling_percent_threshold.helper": "Udział cyklu, poniżej którego chłodzenie uznaje się za nieskuteczne.",
		"field.delay_minutes.helper": "Jak długo awaria musi trwać, zanim zostanie zgłoszona.",
		"field.temperature_delta.helper": "Najmniejsza zmiana temperatury, która liczy się jako rzeczywista, a nie jako szum.",
		"field.activation_template.helper": "Puste oznacza brak ograniczeń. Fałszywy szablon wstrzymuje wykrywanie.",
		"diagram.title": "Kiedy awaria jest zgłaszana",
		"diagram.axis_time": "Czas",
		"diagram.axis_change": "ΔT",
		"diagram.expected": "Oczekiwana zmiana",
		"diagram.delay": "Opóźnienie: {minutes} min",
		"diagram.detection": "Awaria zgłoszona",
		"diagram.normal": "Działające grzanie",
		"diagram.failure": "Niedziałające grzanie",
		"diagram.window": "Okno wykrywania",
		"diagram.note": "Rysunek poglądowy: integracja nie potrafi przewidzieć, jak szybko pomieszczenie się nagrzeje. Działające grzanie przekracza oczekiwaną zmianę przed upływem opóźnienia; niedziałające nie, a awaria jest zgłaszana po upływie opóźnienia.",
		"diagram.condition": "Temperatura jest mierzona tylko tak długo, jak żądana moc pozostaje na poziomie co najmniej {threshold} % cyklu.",
		"diagram.none": "Diagram wymaga opóźnienia wykrywania i tolerancji zmiany temperatury.",
		"error.out_of_range": "Wartość jest poza dozwolonym zakresem.",
		"error.invalid_type": "Ta wartość nie ma oczekiwanego typu.",
		"error.unknown_field": "To ustawienie nie jest znane integracji.",
		"error.no_config_entry": "Żaden wpis konfiguracji nie posiada ustawień tego termostatu.",
		"error.no_global_entry": "Wpis globalny jeszcze nie istnieje. Przeładuj integrację.",
		"error.forbidden": "Tylko administrator może zmieniać ustawienia.",
		"error.unknown": "Integracja odrzuciła zmianę."
	}
}), W = U.t;
function G(e) {
	return e in ra;
}
function K(e, t) {
	return G(e) ? W(e) : W(t);
}
// src/base.ts
var q = class extends H {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: {
				attribute: !1,
				type: Boolean
			}
		};
	}
	constructor() {
		super(), this.narrow = !1;
	}
	connectedCallback() {
		super.connectedCallback(), this._syncLanguage();
	}
	updated(e) {
		super.updated(e), e.has("hass") && this._syncLanguage();
	}
	_syncLanguage() {
		let e = this.hass?.language;
		e !== void 0 && e !== U.language && U.setLanguage(e).then(() => {
			this.requestUpdate();
		});
	}
}, 
// src/config-api.ts
ia = "vtherm_heating_failure_detection/config/get", aa = "vtherm_heating_failure_detection/config/save", oa = "vtherm_heating_failure_detection/config/scope";
async function sa(e, t) {
	return e.callWS({
		type: ia,
		thermostat: t ?? null
	});
}
async function ca(e, t, n) {
	return e.callWS({
		type: aa,
		thermostat: t ?? null,
		values: n
	});
}
async function la(e, t, n) {
	return e.callWS({
		type: oa,
		thermostat: t,
		scope: n
	});
}
function J(e) {
	if (typeof e != "object" || !e) return;
	let t = e.code;
	if (typeof t == "string" && t !== "") return t;
	let n = e.data;
	if (typeof n == "object" && n) {
		let e = n.code;
		if (typeof e == "string" && e !== "") return e;
	}
}
// src/detection-diagram.ts
var ua = 560, da = 236, Y = 62, eo = 16, to = 132, no = 166;
function ro(e, t) {
	return `${Math.round(Math.abs(e) * 100) / 100} ${t}`;
}
function io(e) {
	if (typeof e == "number") return Number.isFinite(e) ? e : void 0;
	if (typeof e == "string" && e.trim() !== "") {
		let t = Number(e.trim().replace(",", "."));
		return Number.isFinite(t) ? t : void 0;
	}
}
// src/keys.ts
var ao = "group.more", oo = [
	{
		title: "group.detection",
		keys: ["enabled"]
	},
	{
		title: "group.thresholds",
		keys: ["heating_percent_threshold", "cooling_percent_threshold"]
	},
	{
		title: "group.behaviour",
		keys: ["delay_minutes", "temperature_delta"]
	},
	{
		title: "group.advanced",
		keys: ["activation_template"],
		advanced: !0
	}
], so = oo.flatMap((e) => e.keys), co = "enabled", lo = [
	"heating_percent_threshold",
	"cooling_percent_threshold",
	"delay_minutes",
	"temperature_delta",
	"activation_template"
];
function uo(e) {
	return e === "number" || e === "integer";
}
function es(e, t) {
	return (e.options ?? []).map((e) => ({
		value: e,
		label: t(e)
	}));
}
// src/config-card.ts
var ts = "vtherm_heating_failure_detection", ns = class extends q {
	static {
		this.properties = {
			...q.properties,
			thermostatId: {
				attribute: !1,
				type: String
			}
		};
	}
	static {
		this.styles = tn`
        /* The section sits where a native configuration section sits: the same
           margin around it, and a card of the same width. The dashboard adds no
           frame around a plugin's contribution, so this element draws the
           padding that the native sections draw around theirs. */
        :host {
            display: block;
            box-sizing: border-box;
            padding: 16px;
            color: var(--primary-text-color);
        }
        /* The card uses the width of the page, up to a width that stays
           readable, as the card of a native section does. */
        ha-card {
            display: block;
            max-width: 1240px;
        }
        h2 {
            font-size: 1.125rem;
            font-weight: 500;
            margin: 0 0 4px;
        }
        h3 {
            font-size: 0.875rem;
            font-weight: 500;
            color: var(--secondary-text-color);
            margin: 16px 0 4px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        p {
            margin: 0 0 12px;
            color: var(--secondary-text-color);
        }
        .field {
            margin-bottom: 12px;
            min-width: 0;
        }
        /* The fields of a section are tiles: the grid adds columns with the
           width, and a tile is at least 300 px wide, so that a name fits on one
           line next to its control. This is the grid of the native
           configuration sections. */
        .fields {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
            column-gap: 16px;
            align-items: start;
            margin: 12px 0 0;
        }
        .advanced {
            margin: 16px 0 0;
        }
        .advanced > summary {
            cursor: pointer;
            color: var(--secondary-text-color);
            font-size: 0.875rem;
            font-weight: 500;
        }
        .error {
            color: var(--error-color);
            font-size: 0.8125rem;
            margin: 4px 0 0;
        }
        .notice {
            margin: 12px 0 0;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 0.875rem;
        }
        .notice.success {
            color: var(--success-color, var(--primary-color));
        }
        .notice.error {
            color: var(--error-color);
        }
        .actions {
            display: flex;
            gap: 8px;
            align-items: center;
        }
        .card-actions {
            /* The actions of the card sit on the right, as in the sections of
               the dashboard: the eye finds "save" where it expects it. */
            justify-content: flex-end;
            padding: 8px 16px 16px;
        }
        button {
            font: inherit;
            padding: 6px 12px;
            border-radius: 4px;
            border: 1px solid var(--divider-color);
            background: none;
            color: var(--primary-text-color);
            cursor: pointer;
        }
        button.primary {
            background: var(--primary-color);
            border-color: var(--primary-color);
            color: var(--text-primary-color, white);
        }
        button[disabled] {
            opacity: 0.5;
            cursor: default;
        }
        /* The diagram of the detection window: an inline SVG that scales with
           the width of the card, drawn with the colors of the theme. */
        .diagram {
            margin: 12px 0 4px;
        }
        .diagram svg {
            display: block;
            width: 100%;
            max-width: 560px;
            height: auto;
            overflow: visible;
        }
        .diagram .window {
            fill: var(--primary-color);
            opacity: 0.06;
        }
        .diagram .axis {
            stroke: var(--divider-color);
            stroke-width: 1;
        }
        .diagram .expected {
            stroke: var(--secondary-text-color);
            stroke-width: 1;
            stroke-dasharray: 4 3;
        }
        .diagram .delay {
            stroke: var(--warning-color, var(--secondary-text-color));
            stroke-width: 1.5;
            stroke-dasharray: 2 3;
        }
        .diagram .curve {
            fill: none;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .diagram .curve.working {
            stroke: var(--success-color, var(--primary-color));
        }
        .diagram .curve.failing {
            stroke: var(--error-color);
        }
        .diagram .detection {
            fill: var(--error-color);
        }
        .diagram .label {
            font-size: 11px;
            fill: var(--secondary-text-color);
        }
        .diagram .detection-label {
            fill: var(--error-color);
        }
        .diagram-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 6px 16px;
            font-size: 0.8125rem;
            color: var(--secondary-text-color);
        }
        .diagram-legend > span {
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .diagram-legend .swatch {
            width: 10px;
            height: 10px;
            border-radius: 2px;
            flex: 0 0 10px;
        }
        .diagram-legend .swatch.expected {
            background: repeating-linear-gradient(
                45deg,
                var(--secondary-text-color) 0 2px,
                transparent 2px 4px
            );
        }
        .diagram-legend .swatch.working {
            background: var(--success-color, var(--primary-color));
        }
        .diagram-legend .swatch.failing {
            background: var(--error-color);
        }
        .diagram-legend .swatch.window {
            background: var(--primary-color);
            opacity: 0.3;
        }
        .diagram-note {
            margin: 6px 0 0;
            font-size: 0.8125rem;
        }
    `;
	}
	constructor() {
		super(), this._draft = {}, this._errors = {}, this._busy = !1, this.thermostatId = "", this._payload = void 0, this._notice = void 0, this._loadError = void 0;
	}
	connectedCallback() {
		super.connectedCallback(), this._load();
	}
	updated(e) {
		super.updated(e), e.has("hass") && this._payload === void 0 && this._load(), e.has("thermostatId") && this._payload !== void 0 && this._load();
	}
	get _isGeneral() {
		return this.thermostatId === "";
	}
	get _readOnly() {
		return this._payload === void 0 || this._payload.entry_id === null || !this._isGeneral && this._payload.scope === "global";
	}
	get _values() {
		return this._payload?.values ?? {};
	}
	get _changes() {
		let e = {};
		for (let [t, n] of Object.entries(this._draft)) n !== this._values[t] && (e[t] = n);
		return e;
	}
	get _dirty() {
		return Object.keys(this._changes).length > 0;
	}
	render() {
		if (this.hass === void 0) return N``;
		if (this._loadError !== void 0) return N`<ha-card>
                <div class="card-content"><p class="error">${this._loadError}</p></div>
            </ha-card>`;
		let e = this._payload;
		return e === void 0 ? N`` : e.entry_id === null ? N`<ha-card>
                <div class="card-content">
                    <h2>${W("config.title")}</h2>
                    <p>${W("config.no_entry")}</p>
                </div>
            </ha-card>` : N`
            <ha-card>
                <div class="card-content">
                    <h2>${W("config.title")}</h2>
                    ${this._renderScope(e)} ${this._renderNotice()}
                    ${this._renderFields(e)}
                    ${this._renderDiagram(e)}
                </div>
                ${this._renderActions()}
            </ha-card>
        `;
	}
	_renderScope(e) {
		let t = e.scope === "global", n = W(t ? "config.scope.global" : "config.scope.dedicated");
		return this._isGeneral ? N`
                <h3>${W("config.scope")}</h3>
                <p>${n}</p>
            ` : N`
            <h3>${W("config.scope")}</h3>
            <p>${n}</p>
            ${t ? N`<p>
                      <a href="/config/integrations/integration/${ts}"
                          >${W("config.scope.open_global")}</a
                      >
                  </p>` : F}
            <p>${W("config.readonly")}</p>
            <div class="actions">
                <button
                    ?disabled=${this._busy}
                    @click=${() => this._toggleScope(e.scope)}
                >
                    ${this._busy ? W("config.scope.pending") : W(t ? "config.scope.enable" : "config.scope.disable")}
                </button>
            </div>
            <p>${W("config.scope.immediate")}</p>
        `;
	}
	_renderFields(e) {
		let t = new Map(e.fields.map((e) => [e.key, e])), n = function(e) {
			let t = new Set(e), n = [];
			for (let e of oo) {
				let r = e.keys.filter((e) => t.has(e));
				r.length > 0 && n.push({
					...e,
					keys: r
				});
			}
			let r = e.filter((e) => !so.includes(e));
			return r.length > 0 && n.push({
				title: ao,
				keys: r
			}), n;
		}(e.fields.map((e) => e.key)), r = (e) => N`
            <div class="fields">
                ${e.keys.map((e) => {
			let n = t.get(e);
			return n === void 0 ? F : this._renderField(n);
		})}
            </div>
        `;
		return N`
            ${n.map((e) => e.advanced === !0 ? N`<details class="advanced">
                          <summary>
                              ${W("config.advanced", { count: e.keys.length })}
                          </summary>
                          ${r(e)}
                      </details>` : N`<h3>${W(e.title)}</h3>${r(e)}`)}
        `;
	}
	_renderField(e) {
		let t = this.hass;
		if (t === void 0) return N``;
		let n = function(e) {
			let t = `field.${e}.helper`;
			return G(t) ? t : void 0;
		}(e.key), r = this._errors[e.key], i = function(e, t) {
			return lo.includes(e) ? t[co] === !1 : !1;
		}(e.key, this._draft), a = e.placeholder ?? "";
		return N`
            <div class="field">
                <ha-selector
                    .hass=${t}
                    .selector=${function(e, t) {
			return function(e) {
				switch (e.type) {
					case "boolean": return { boolean: {} };
					case "number":
					case "integer": return { number: {
						...v("min", e.min),
						...v("max", e.max),
						step: e.step ?? (e.type === "integer" ? 1 : "any"),
						mode: "box",
						...v("unit_of_measurement", e.unit)
					} };
					case "text": return { text: e.multiline === !0 ? { multiline: !0 } : {} };
					case "text_list": return { text: { multiple: !0 } };
					case "entity": return { entity: { ...v("filter", le(e)) } };
					case "entity_list": return { entity: {
						multiple: !0,
						reorder: e.reorder ?? !0,
						...v("filter", le(e))
					} };
					case "select": return { select: {
						options: e.options.map((e) => ({
							value: e.value,
							label: e.label
						})),
						mode: e.mode ?? "dropdown"
					} };
					case "duration": return { duration: {} };
					case "time": return { time: {} };
					case "template": return { template: {} };
				}
			}((
			// src/fields.ts
			function(e, t) {
				if (uo(e.kind)) return {
					type: e.kind === "integer" ? "integer" : "number",
					key: e.key,
					...e.min === void 0 ? {} : { min: e.min },
					...e.max === void 0 ? {} : { max: e.max },
					...e.step === void 0 ? {} : { step: e.step },
					...e.unit === void 0 ? {} : { unit: e.unit }
				};
				switch (e.kind) {
					case "boolean": return {
						type: "boolean",
						key: e.key
					};
					case "select": return {
						type: "select",
						key: e.key,
						options: es(e, t)
					};
					case "template": return {
						type: "template",
						key: e.key
					};
					default: return {
						type: "text",
						key: e.key
					};
				}
			})(e, t));
		}(e, (e) => {
			var t = `option.${e}`;
			return (G(t) ? W(t) : void 0) ?? e;
		})}
                    .value=${this._draft[e.key]}
                    .label=${function(e, t) {
			let n = function(e) {
				return `field.${e}`;
			}(e);
			return G(n) ? t(n) : e;
		}(e.key, W)}
                    .helper=${n === void 0 ? "" : W(n)}
                    .placeholder=${a}
                    .disabled=${this._readOnly || this._busy || i}
                    @value-changed=${(t) => this._onFieldChanged(e, t)}
                ></ha-selector>
                ${r === void 0 ? F : N`<div class="error">
                          ${K(`error.${r}`, "error.unknown")}
                      </div>`}
            </div>
        `;
	}
	_renderDiagram(e) {
		let t = function(e) {
			let t = io(e.delay_minutes), n = io(e.temperature_delta);
			if (t !== void 0 && n !== void 0) return {
				delayMinutes: t,
				temperatureDelta: n,
				heatingThreshold: io(e.heating_percent_threshold)
			};
		}(this._draft), n = e.fields.find((e) => e.key === "temperature_delta")?.unit ?? (this.hass?.config)?.unit_system?.temperature ?? "°C";
		return N`
            <h3>${W("diagram.title")}</h3>
            <div class="diagram">
                ${t === void 0 || !(t.delayMinutes >= 1 && t.temperatureDelta >= 0) ? N`<p class="diagram-note">${W("diagram.none")}</p>` : function(e, t) {
			let n = Math.max(e.delayMinutes * 1.45, 2), r = Math.max(e.temperatureDelta * 1.7, .2), i = (e) => Y + e / n * 480, a = (e) => 148 - e / r * to, o = e.delayMinutes, s = e.temperatureDelta, c = i(o), l = [
				{
					minutes: 0,
					change: 0
				},
				{
					minutes: o * .3,
					change: s * .85
				},
				{
					minutes: o * .55,
					change: s * 1.12
				},
				{
					minutes: n,
					change: s * 1.35
				}
			], u = [
				{
					minutes: 0,
					change: 0
				},
				{
					minutes: o * .5,
					change: s * .14
				},
				{
					minutes: o,
					change: s * .22
				},
				{
					minutes: n,
					change: s * .3
				}
			], d = (e) => e.map((e) => `${i(e.minutes)},${a(e.change)}`).join(" ");
			return N`
        <svg
            class="detection"
            viewBox="0 0 ${ua} ${da}"
            role="img"
            aria-label=${W("diagram.title")}
        >
            ${ai`
                <rect
                    class="window"
                    x=${Y} y=${eo}
                    width=${c - Y} height=${to}
                />
                <line class="axis" x1=${Y} x2=${Y} y1=${eo} y2=${148} />
                <line class="axis" x1=${Y} x2=${542} y1=${148} y2=${148} />
                <line
                    class="expected"
                    x1=${Y} x2=${542}
                    y1=${a(s)} y2=${a(s)}
                />
                <line
                    class="delay"
                    x1=${c} x2=${c}
                    y1=${eo} y2=${148}
                />
                <text class="label" x=${55} y=${a(s) + 3} text-anchor="end">
                    ${ro(s, t)}
                </text>
                <text class="label" x=${55} y=${151} text-anchor="end">
                    0
                </text>
                <polyline class="curve working" points=${d(l)} />
                <polyline class="curve failing" points=${d(u)} />
                <circle
                    class="detection"
                    cx=${c} cy=${a(s * .22)} r="4"
                />
                <text
                    class="label detection-label"
                    x=${c + 8} y=${a(s * .22) - 8}
                >${W("diagram.detection")}</text>
                <text class="label" x=${c} y=${no} text-anchor="middle">
                    ${W("diagram.delay", { minutes: Math.round(o) })}
                </text>
                <text class="label" x=${542} y=${no} text-anchor="end">
                    ${Math.round(n)} min
                </text>
                <text class="label" x=${55} y=${26} text-anchor="end">
                    ${W("diagram.axis_change")}
                </text>
            `}
            ${ai`
                <text
                    class="label"
                    x=${302} y=${232}
                    text-anchor="middle"
                >${W("diagram.axis_time")}</text>
            `}
        </svg>
        <div class="diagram-legend">
            <span>
                <i class="swatch expected"></i>${W("diagram.expected")}: ${ro(s, t)}
            </span>
            <span><i class="swatch working"></i>${W("diagram.normal")}</span>
            <span><i class="swatch failing"></i>${W("diagram.failure")}</span>
            <span><i class="swatch window"></i>${W("diagram.window")}</span>
        </div>
        <p class="diagram-note">${W("diagram.note")}</p>
        ${e.heatingThreshold === void 0 ? N`` : N`<p class="diagram-note">
                  ${W("diagram.condition", { threshold: Math.round(e.heatingThreshold * 100) })}
              </p>`}
    `;
		}(t, n)}
            </div>
        `;
	}
	_onFieldChanged(e, t) {
		if (t.stopPropagation(), this._draft = {
			...this._draft,
			[e.key]: function(e, t) {
				if (!uo(e.kind)) return t;
				if (typeof t == "number") return e.kind === "integer" ? Math.round(t) : t;
				if (typeof t == "string") {
					let n = t.trim();
					if (n === "") return;
					let r = Number(n);
					if (Number.isFinite(r)) return e.kind === "integer" ? Math.round(r) : r;
				}
				return t;
			}(e, t.detail.value)
		}, this._errors[e.key] !== void 0) {
			let t = { ...this._errors };
			delete t[e.key], this._errors = t;
		}
		this._notice = void 0, this.requestUpdate();
	}
	_renderNotice() {
		let e = this._notice;
		return e === void 0 ? F : N`<div class="notice ${e.kind}">${e.text}</div>`;
	}
	_renderActions() {
		let e = !this._readOnly && this._dirty && !this._busy;
		return N`
            <div class="card-actions actions">
                <button
                    ?disabled=${!this._dirty || this._busy}
                    @click=${() => this._discard()}
                >
                    ${W("config.discard")}
                </button>
                <button
                    class="primary"
                    ?disabled=${!e}
                    @click=${() => this._save()}
                >
                    ${this._busy ? W("config.saving") : W("config.save")}
                </button>
            </div>
            ${this._dirty ? N`<p>${W("config.dirty")}</p>` : F}
        `;
	}
	async _load() {
		let e = this.hass;
		if (e !== void 0) {
			this._loadError = void 0;
			try {
				this._apply(await sa(e, this._isGeneral ? void 0 : this.thermostatId));
			} catch (e) {
				this._loadError = K(`error.${J(e) ?? ""}`, "error.unknown"), this.requestUpdate();
			}
		}
	}
	_apply(e) {
		this._payload = e, this._draft = { ...e.values }, this._errors = {}, this.requestUpdate();
	}
	async _save() {
		let e = this.hass;
		if (e === void 0 || this._payload === void 0) return;
		let t = this._changes;
		if (Object.keys(t).length !== 0) {
			this._busy = !0, this._notice = void 0, this.requestUpdate();
			try {
				let n = await ca(e, this._isGeneral ? void 0 : this.thermostatId, t);
				n.saved ? (this._apply(n), this._notice = {
					kind: "success",
					text: W("config.saved")
				}) : (this._payload = n, this._errors = n.errors);
			} catch (e) {
				this._notice = {
					kind: "error",
					text: K(`error.${J(e) ?? ""}`, "error.unknown")
				};
			} finally {
				this._busy = !1, this.requestUpdate();
			}
		}
	}
	_discard() {
		this._draft = { ...this._values }, this._errors = {}, this._notice = void 0, this.requestUpdate();
	}
	async _toggleScope(e) {
		let t = this.hass;
		if (t === void 0) return;
		let n = e === "global" ? "dedicated" : "global";
		this._busy = !0, this._notice = void 0, this.requestUpdate();
		try {
			this._apply(await la(t, this.thermostatId, n));
		} catch (e) {
			this._notice = {
				kind: "error",
				text: K(`error.${J(e) ?? ""}`, "error.unknown")
			};
		} finally {
			this._busy = !1, this.requestUpdate();
		}
	}
}, 
// src/entities.ts
rs = "heating_failure_state", is = "heating_failure_detection_manager", as = "heating_tracking", os = "cooling_tracking", ss = "detection_delay_min";
function cs(e, t) {
	try {
		return se(e, t);
	} catch {
		return {
			deviceId: void 0,
			entities: [],
			climate: void 0,
			byKey: {}
		};
	}
}
function ls(e, t) {
	return t !== "" && cs(e, t).byKey[rs] !== void 0;
}
function X(e, t) {
	let n = cs(e, t).climate;
	if (n === void 0) return;
	let r = e.states[n]?.attributes?.[is];
	if (typeof r == "object" && r) return r;
}
function us(e, t) {
	let n = e?.[t];
	return typeof n == "string" ? n : void 0;
}
var ds = {
	isTracking: !1,
	remainingMinutes: void 0,
	elapsedMinutes: void 0
};
function ec(e, t) {
	let n = e?.[t];
	return typeof n == "number" && Number.isFinite(n) ? n : void 0;
}
function Z(e, t) {
	let n = e?.[t];
	return typeof n != "object" || !n || n.is_tracking !== !0 ? ds : {
		isTracking: !0,
		remainingMinutes: ec(n, "remaining_time_min"),
		elapsedMinutes: ec(n, "elapsed_time_min")
	};
}
// src/widget.ts
var tc = {
	heating: "widget.heating",
	cooling: "widget.cooling",
	healthy: "widget.healthy",
	unconfigured: "widget.unconfigured"
}, nc = {
	heating: "mdi:radiator-off",
	cooling: "mdi:snowflake-off",
	healthy: "mdi:radiator",
	unconfigured: "mdi:help-circle-outline"
}, rc = {
	heating: "widget.watch.heating",
	cooling: "widget.watch.cooling",
	none: "widget.watch.none"
}, ic = class extends q {
	static {
		this.properties = {
			...q.properties,
			thermostatId: {
				attribute: !1,
				type: String
			}
		};
	}
	static {
		this.styles = tn`
        /* The dashboard draws the card around a widget: this element only adds
           the padding of that card, so that the title of the widget sits at the
           same distance from the border as the title of a native one. */
        :host {
            display: block;
            box-sizing: border-box;
            padding: 16px;
            color: var(--primary-text-color);
        }
        h2 {
            font-size: 1rem;
            font-weight: 500;
            margin: 0 0 8px;
        }
        .state {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.95rem;
        }
        .state.problem {
            color: var(--error-color);
        }
        .state.healthy {
            color: var(--success-color, var(--primary-color));
        }
        .state.unconfigured {
            color: var(--secondary-text-color);
        }
        ha-icon {
            --mdc-icon-size: 20px;
        }
        dl {
            display: grid;
            grid-template-columns: max-content 1fr;
            gap: 4px 12px;
            margin: 8px 0 0;
        }
        dt {
            color: var(--secondary-text-color);
        }
        dd {
            margin: 0;
            text-align: right;
        }
    `;
	}
	constructor() {
		super(), this.thermostatId = "";
	}
	render() {
		let e = this.hass;
		if (e === void 0 || this.thermostatId === "") return N``;
		if (!ls(e, this.thermostatId)) return N`<p class="state unconfigured">
                ${W("widget.unconfigured")}
            </p>`;
		let t = function(e, t) {
			let n = X(e, t);
			return n === void 0 ? "unconfigured" : us(n, "heating_failure_state") === "on" ? "heating" : us(n, "cooling_failure_state") === "on" ? "cooling" : "healthy";
		}(e, this.thermostatId), n = function(e, t) {
			let n = X(e, t);
			return n === void 0 ? "none" : Z(n, "heating_tracking").isTracking ? "heating" : Z(n, "cooling_tracking").isTracking ? "cooling" : "none";
		}(e, this.thermostatId);
		return N`
            <h2>${W("widget.title")}</h2>
            ${this._renderState(t)}
            <dl>
                ${this._entry(W("widget.heating"), this._marker(t === "heating"))}
                ${this._entry(W("widget.cooling"), this._marker(t === "cooling"))}
                ${this._entry(W("widget.watch"), W(rc[n]))}
                ${this._renderCountdown(n)}
            </dl>
        `;
	}
	_renderState(e) {
		return N`
            <p class="state ${e === "healthy" ? "healthy" : "problem"}">
                <ha-icon icon=${nc[e]}></ha-icon>
                <span>${W(tc[e])}</span>
            </p>
        `;
	}
	_marker(e) {
		return W(e ? "widget.active" : "widget.inactive");
	}
	_renderCountdown(e) {
		let t = this.hass;
		if (e === "none" || t === void 0) return F;
		let n = function(e, t) {
			let n = Z(X(e, t), as);
			return n.isTracking ? n : Z(X(e, t), os);
		}(t, this.thermostatId).remainingMinutes, r = function(e, t) {
			return ec(X(e, t), ss);
		}(t, this.thermostatId), i = n === void 0 ? W("widget.countdown.unknown") : r === void 0 ? W("widget.countdown", { minutes: Q(n) }) : W("widget.countdown.of", {
			minutes: Q(n),
			total: Q(r)
		});
		return N`${this._entry(W("widget.countdown.label"), i)}`;
	}
	_entry(e, t) {
		return N`
            <dt>${e}</dt>
            <dd>${t}</dd>
        `;
	}
};
function Q(e) {
	return Math.max(1, Math.round(e));
}
// src/main.ts
var $ = "vtherm_heating_failure_detection";
function ac(e, t) {
	customElements.get(e) === void 0 && customElements.define(e, t);
}
ac("vtherm-heating-failure-widget", ic), ac("vtherm-heating-failure-config", ns), function(e = {}) {
	return rt ??= st(e.registry ?? customElements, e.timeout ?? 1e4);
}(), function(e) {
	(function(e) {
		let t = function(e) {
			let t = [];
			if (!c(e)) return [{
				path: "definition",
				message: "The definition must be an object with an 'id' and 'contributions'"
			}];
			let n = e.id;
			l(n) || t.push({
				path: "id",
				message: "'id' is required and must be a non-empty string"
			});
			let r = e.translations;
			c(r) && c(r.english) || t.push({
				path: "translations",
				message: "'translations' is required and must be made with defineTranslations: a plugin needs at least an English catalog"
			});
			let i = e.contributions;
			if (!c(i)) return t.push({
				path: "contributions",
				message: "'contributions' is required and must be an object with the contributions by hook"
			}), t;
			for (let [e, r] of Object.entries(i)) {
				if (!dn.includes(e)) {
					t.push({
						path: `contributions.${e}`,
						message: `Unknown hook '${e}', expected one of ${dn.join(", ")}`
					});
					continue;
				}
				if (!Array.isArray(r)) {
					t.push({
						path: `contributions.${e}`,
						message: "The contributions of a hook must be a list"
					});
					continue;
				}
				let i = /* @__PURE__ */ new Map();
				r.forEach((r, a) => {
					let o = `contributions.${e}[${a}]`, s = m(l(n) ? n : "", e, r, o, t);
					if (s !== void 0) {
						let n = i.get(s);
						n === void 0 ? i.set(s, a) : t.push({
							path: `${o}.id`,
							message: `The identifier ${u(s)} is already used by contributions.${e}[${n}]`
						});
					}
				});
			}
			return t;
		}(e);
		if (t.length > 0) throw new ar(t);
	})(e), function() {
		let e = globalThis.VThermUiPluginRegistry;
		if (e === void 0) throw new h();
		return e;
	}().register(e);
}({
	id: $,
	translations: U,
	contributions: {
		thermostat_widget: [{
			id: `${$}.widget.failure_state`,
			component: "vtherm-heating-failure-widget",
			size: {
				columns: 1,
				rows: 2
			},
			placement: { last: !0 },
			visible: ({ hass: e, thermostatId: t }) => ls(e, t)
		}],
		thermostat_config: [{
			id: `${$}.tab.settings`,
			title: "contribution.card.title",
			icon: "mdi:radiator-off",
			component: "vtherm-heating-failure-config",
			group: "core:features",
			placement: { last: !0 },
			save_actions: "component",
			visible: ({ hass: e, thermostatId: t }) => ls(e, t)
		}],
		general_config: [{
			id: `${$}.tab.global`,
			title: "contribution.card.title",
			icon: "mdi:radiator-off",
			component: "vtherm-heating-failure-config",
			group: "core:features",
			placement: { last: !0 },
			save_actions: "component"
		}]
	}
});
