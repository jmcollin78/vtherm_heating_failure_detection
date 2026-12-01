const ge = ["top_tab", "tab_page", "global_page", "global_widget", "general_config", "thermostat_config", "thermostat_widget"], Qe = [1, 2, 3, "full"], Xe = [1, 2, 3];
class et extends Error {
  /** The problems of the definition. */
  issues;
  /**
   * @param issues - The problems of the definition.
   */
  constructor(e) {
    super(`The plugin definition is not valid:
${e.map((t) => `  ${t.path}: ${t.message}`).join(`
`)}`), this.name = "UiPluginValidationError", this.issues = e;
  }
}
const tt = ["top_tab", "tab_page", "global_page", "general_config", "thermostat_config"], nt = ["tab_page", "global_page", "global_widget", "general_config", "thermostat_config", "thermostat_widget"], Y = ["first", "last", "before", "after", "replace", "remove"], it = ["order", "priority", "position", "weight"];
function $(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n);
}
function w(n) {
  return typeof n == "string" && n.trim() !== "";
}
function _(n) {
  return typeof n == "string" ? JSON.stringify(n) : String(n);
}
function ot(n, e, t) {
  if (!$(n))
    return t.push({ path: e, message: "The placement must be an object with one form: first, last, before, after, replace or remove" }), !1;
  const i = Object.keys(n), o = i.filter((a) => !Y.includes(a));
  for (const a of o)
    t.push({ path: `${e}.${a}`, message: `Unknown placement form '${a}', expected one of ${Y.join(", ")}. A numeric order is not supported` });
  const r = i.filter((a) => Y.includes(a));
  if (r.length !== 1)
    return t.push({ path: e, message: `A placement has exactly one form, found ${r.length === 0 ? "none" : r.join(" and ")}` }), !1;
  const s = r[0], d = n[s];
  return (s === "first" || s === "last") && d !== !0 ? (t.push({ path: `${e}.${s}`, message: `The value of '${s}' must be true, got ${_(d)}` }), !1) : s !== "first" && s !== "last" && !w(d) ? (t.push({ path: `${e}.${s}`, message: `The value of '${s}' must be the identifier of a contribution, got ${_(d)}` }), !1) : o.length === 0;
}
function fe(n, e, t, i) {
  e in n && !w(n[e]) && i.push({ path: `${t}.${e}`, message: `'${e}' must be a non-empty string, got ${_(n[e])}` });
}
function J(n, e, t, i, o) {
  w(n[e]) || i.push({ path: `${t}.${e}`, message: `'${e}' is required: ${o}` });
}
const H = ["general_config", "thermostat_config"];
function rt(n, e, t, i) {
  H.includes(n) ? e !== "component" && e !== "dashboard" && i.push({ path: t, message: `'save_actions' must be "component" or "dashboard", got ${_(e)}` }) : i.push({ path: t, message: `'save_actions' is only accepted by the contributions of ${H.join(" and ")}` });
}
function me(n, e, t, i, o) {
  H.includes(n) ? o !== void 0 && i.push({ path: `${t}.${e}`, message: o }) : i.push({ path: `${t}.${e}`, message: `'${e}' is only accepted by the contributions of ${H.join(" and ")}` });
}
const _e = ["global_widget", "thermostat_widget"], ye = ["columns", "rows"];
function st(n, e, t, i) {
  if (!_e.includes(n)) {
    i.push({ path: t, message: `'size' is only accepted by the contributions of ${_e.join(" and ")}` });
    return;
  }
  if (!$(e)) {
    i.push({ path: t, message: `'size' must be an object with 'columns' and 'rows', got ${_(e)}` });
    return;
  }
  for (const o of Object.keys(e).filter((r) => !ye.includes(r)))
    i.push({ path: `${t}.${o}`, message: `Unknown key '${o}' of 'size', expected ${ye.join(" or ")}` });
  "columns" in e && !Qe.includes(e.columns) && i.push({ path: `${t}.columns`, message: `'columns' must be 1, 2, 3 or "full", got ${_(e.columns)}` }), "rows" in e && !Xe.includes(e.rows) && i.push({ path: `${t}.rows`, message: `'rows' must be 1, 2 or 3, got ${_(e.rows)}` });
}
function at(n, e, t, i, o) {
  if (!$(t)) {
    o.push({ path: i, message: "A contribution must be an object" });
    return;
  }
  const r = `${n}.`, s = t.id;
  w(s) ? (!s.startsWith(r) || s.length === r.length) && o.push({ path: `${i}.id`, message: `The identifier ${_(s)} must start with the identifier of the plugin and a dot, followed by a name (${r}<name>)` }) : o.push({ path: `${i}.id`, message: "'id' is required and must be a non-empty string" });
  for (const a of it)
    a in t && o.push({ path: `${i}.${a}`, message: "A numeric order is not supported, declare the position with 'placement'" });
  let d = !1;
  return "placement" in t && (ot(t.placement, `${i}.placement`, o), d = $(t.placement) && "remove" in t.placement), "on_missing" in t && t.on_missing !== "last" && t.on_missing !== "skip" && o.push({ path: `${i}.on_missing`, message: `'on_missing' must be "last" or "skip", got ${_(t.on_missing)}` }), "visible" in t && typeof t.visible != "function" && o.push({ path: `${i}.visible`, message: "'visible' must be a function" }), d || (tt.includes(e) && J(t, "title", i, o, "the key of the title in the translation catalog of the plugin"), nt.includes(e) && J(t, "component", i, o, "the tag name of the custom element"), e === "tab_page" && J(t, "tab", i, o, "the identifier of the top tab where the entry is shown"), e === "top_tab" && "zone" in t && t.zone !== "start" && t.zone !== "end" && o.push({ path: `${i}.zone`, message: `'zone' must be "start" or "end", got ${_(t.zone)}` }), "save_actions" in t && rt(e, t.save_actions, `${i}.save_actions`, o), "status" in t && me(e, "status", i, o, typeof t.status == "function" ? void 0 : "'status' must be a function"), "feature" in t && me(e, "feature", i, o, w(t.feature) ? void 0 : "'feature' must be a non-empty string: the key of the value that turns the feature on"), "size" in t && st(e, t.size, `${i}.size`, o), fe(t, "icon", i, o), fe(t, "group", i, o)), w(s) ? s : void 0;
}
function ct(n) {
  const e = [];
  if (!$(n))
    return [{ path: "definition", message: "The definition must be an object with an 'id' and 'contributions'" }];
  const t = n.id;
  w(t) || e.push({ path: "id", message: "'id' is required and must be a non-empty string" });
  const i = n.translations;
  (!$(i) || !$(i.english)) && e.push({ path: "translations", message: "'translations' is required and must be made with defineTranslations: a plugin needs at least an English catalog" });
  const o = n.contributions;
  if (!$(o))
    return e.push({ path: "contributions", message: "'contributions' is required and must be an object with the contributions by hook" }), e;
  for (const [r, s] of Object.entries(o)) {
    if (!ge.includes(r)) {
      e.push({ path: `contributions.${r}`, message: `Unknown hook '${r}', expected one of ${ge.join(", ")}` });
      continue;
    }
    if (!Array.isArray(s)) {
      e.push({ path: `contributions.${r}`, message: "The contributions of a hook must be a list" });
      continue;
    }
    const d = /* @__PURE__ */ new Map();
    s.forEach((a, l) => {
      const c = `contributions.${r}[${l}]`, h = at(w(t) ? t : "", r, a, c, e);
      if (h !== void 0) {
        const f = d.get(h);
        f !== void 0 ? e.push({ path: `${c}.id`, message: `The identifier ${_(h)} is already used by contributions.${r}[${f}]` }) : d.set(h, l);
      }
    });
  }
  return e;
}
function lt(n) {
  const e = ct(n);
  if (e.length > 0)
    throw new et(e);
}
class dt extends Error {
  constructor() {
    super("The Versatile Thermostat dashboard was not found in this page: window.VThermUiPluginRegistry is missing. A plugin module must be loaded by the dashboard."), this.name = "DashboardNotFoundError";
  }
}
const ht = "VThermUiPluginRegistry";
function ut() {
  const n = globalThis[ht];
  if (n === void 0)
    throw new dt();
  return n;
}
function pt(n) {
  lt(n), ut().register(n);
}
function te(n) {
  return n.trim().toLowerCase().replace(/_/g, "-");
}
function ve(n) {
  const e = te(n), t = e.split("-")[0] ?? e;
  return [...new Set([e, t, "en"].filter((i) => i !== ""))];
}
function gt(n) {
  return typeof n == "function";
}
function ft(n) {
  const e = Object.keys(n), t = n.default, i = Object.prototype.toString.call(n) === "[object Module]" && "default" in n, o = e.length === 1 && e[0] === "default" && typeof t == "object" && t !== null && typeof t.other != "string";
  return i || o ? t : n;
}
function mt(n, e, t) {
  const i = new Intl.PluralRules(e).select(t);
  return n[i] ?? n.other;
}
function _t(n, e = {}) {
  const t = /* @__PURE__ */ new Map([["en", n]]), i = /* @__PURE__ */ new Map();
  for (const [l, c] of Object.entries(e))
    gt(c) ? i.set(te(l), c) : t.set(te(l), c);
  const o = [], r = /* @__PURE__ */ new Set();
  let s = "en";
  const d = (l) => {
    const c = `${l.code}|${l.language}|${l.key}|${l.detail ?? ""}`;
    r.has(c) || (r.add(c), o.push(l));
  }, a = (l, c, h = {}) => {
    const f = ve(l);
    for (const m of f) {
      const y = t.get(m)?.[c];
      if (y === void 0)
        continue;
      m === "en" && f.some((v) => v !== "en" && t.has(v)) && d({ code: "fallback", language: l, key: c });
      let Z;
      if (typeof y == "string")
        Z = y;
      else {
        const v = h.count;
        typeof v != "number" && d({ code: "missing_param", language: l, key: c, detail: "count" }), Z = mt(y, m, typeof v == "number" ? v : Number.NaN);
      }
      return Z.replace(/\{(\w+)\}/g, (v, ue) => {
        const pe = h[ue];
        return pe === void 0 ? (d({ code: "missing_param", language: l, key: c, detail: ue }), v) : String(pe);
      });
    }
    return d({ code: "missing_key", language: l, key: c }), c;
  };
  return {
    english: n,
    catalogs: e,
    t: (l, c) => a(s, l, c),
    get language() {
      return s;
    },
    async setLanguage(l) {
      s = l, await Promise.all(ve(l).filter((c) => i.has(c) && !t.has(c)).map(async (c) => {
        try {
          const h = await i.get(c)();
          t.set(c, ft(h));
        } catch (h) {
          i.delete(c), d({ code: "load_failed", language: c, key: "", detail: h instanceof Error ? h.message : String(h) });
        }
      }));
    },
    resolve: a,
    get warnings() {
      return o;
    }
  };
}
const be = {
  features: "core:features"
}, yt = "versatile_thermostat", $e = Object.freeze({ deviceId: void 0, entities: Object.freeze([]), climate: void 0, byKey: Object.freeze({}) });
function vt(n, e) {
  const t = n.devices, i = n.entities;
  if (t === void 0 || i === void 0 || typeof e != "string" || e === "")
    return $e;
  const o = Object.values(t).find((a) => (a.identifiers ?? []).some((l) => l[0] === yt && l[1] === e));
  if (o === void 0)
    return $e;
  const r = [], s = {};
  let d;
  for (const a of Object.values(i)) {
    if (a.device_id !== o.id)
      continue;
    const l = a.entity_id.slice(0, Math.max(0, a.entity_id.indexOf("."))), c = typeof a.translation_key == "string" && a.translation_key !== "" ? a.translation_key : void 0;
    r.push({ entityId: a.entity_id, domain: l, translationKey: c, platform: a.platform }), c !== void 0 && !(c in s) && (s[c] = a.entity_id), l === "climate" && d === void 0 && (d = a.entity_id);
  }
  return { deviceId: o.id, entities: r, climate: d, byKey: s };
}
const bt = ["sensor", "binary_sensor"];
function we(n) {
  const e = n.domains ?? [], t = n.device_classes ?? [];
  if (t.length === 0)
    return e.length === 0 ? void 0 : [{ domain: [...e] }];
  const i = n.device_class_domains ?? bt, o = e.length === 0 ? [...i] : e.filter((s) => i.includes(s)), r = e.filter((s) => !i.includes(s));
  return [
    ...o.length === 0 ? [] : [{ domain: o, device_class: [...t] }],
    ...r.length === 0 ? [] : [{ domain: r }]
  ];
}
function O(n, e) {
  return e === void 0 ? {} : { [n]: e };
}
function $t(n) {
  switch (n.type) {
    case "boolean":
      return { boolean: {} };
    case "number":
    case "integer":
      return {
        number: {
          ...O("min", n.min),
          ...O("max", n.max),
          step: n.step ?? (n.type === "integer" ? 1 : "any"),
          mode: "box",
          ...O("unit_of_measurement", n.unit)
        }
      };
    case "text":
      return { text: n.multiline === !0 ? { multiline: !0 } : {} };
    case "text_list":
      return { text: { multiple: !0 } };
    case "entity":
      return { entity: { ...O("filter", we(n)) } };
    case "entity_list":
      return { entity: { multiple: !0, reorder: n.reorder ?? !0, ...O("filter", we(n)) } };
    case "select":
      return { select: { options: n.options.map((e) => ({ value: e.value, label: e.label })), mode: n.mode ?? "dropdown" } };
    case "duration":
      return { duration: {} };
    case "time":
      return { time: {} };
    case "template":
      return { template: {} };
  }
}
const Ie = [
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
  "ha-md-list-item",
  "ha-progress-button"
], wt = /* @__PURE__ */ new Set(["ha-progress-button"]), Me = () => Ie.filter((n) => !wt.has(n)), ke = ["ha-spinner", "ha-circular-progress"], kt = ["home-assistant", "home-assistant-main", "partial-panel-resolver"];
let Ae;
function Q(n = customElements) {
  const e = [...Ie, ...ke], t = Object.fromEntries(e.map((i) => [i, n.get(i) !== void 0]));
  return { loaded: t["ha-selector"], defined: t, spinner: ke.find((i) => t[i]) };
}
const At = (n) => Me().every((e) => n.defined[e]) && n.spinner !== void 0, Ee = (n) => new Promise((e) => setTimeout(e, n));
async function Et(n) {
  try {
    const e = document.createElement("partial-panel-resolver");
    if (typeof e.getRoutes != "function")
      return;
    await e.getRoutes([{ component_name: "config", url_path: "a" }]).routes?.a?.load?.(), await n.whenDefined("ha-panel-config"), await document.createElement("ha-panel-config").routerOptions?.routes?.automation?.load?.();
  } catch {
  }
}
async function zt(n, e) {
  const t = Q(n);
  if (At(t) || !kt.some((r) => n.get(r) !== void 0))
    return t;
  const i = Me().filter((r) => !t.defined[r]), o = Promise.all(i.map((r) => n.whenDefined(r)));
  return await Promise.race([o, Ee(e)]), Q(n).loaded || (await Et(n), await Promise.race([n.whenDefined("ha-selector"), Ee(e / 2)])), Q(n);
}
function St(n = {}) {
  return Ae ??= zt(n.registry ?? customElements, n.timeout ?? 1e4), Ae;
}
const L = globalThis, se = L.ShadowRoot && (L.ShadyCSS === void 0 || L.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, ae = /* @__PURE__ */ Symbol(), ze = /* @__PURE__ */ new WeakMap();
let Le = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== ae) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (se && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = ze.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && ze.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const xt = (n) => new Le(typeof n == "string" ? n : n + "", void 0, ae), He = (n, ...e) => {
  const t = n.length === 1 ? n[0] : e.reduce((i, o, r) => i + ((s) => {
    if (s._$cssResult$ === !0) return s.cssText;
    if (typeof s == "number") return s;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + s + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + n[r + 1], n[0]);
  return new Le(t, n, ae);
}, Tt = (n, e) => {
  if (se) n.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), o = L.litNonce;
    o !== void 0 && i.setAttribute("nonce", o), i.textContent = t.cssText, n.appendChild(i);
  }
}, Se = se ? (n) => n : (n) => n instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return xt(t);
})(n) : n;
const { is: Ot, defineProperty: Pt, getOwnPropertyDescriptor: jt, getOwnPropertyNames: Ct, getOwnPropertySymbols: Nt, getPrototypeOf: Ut } = Object, V = globalThis, xe = V.trustedTypes, Dt = xe ? xe.emptyScript : "", Rt = V.reactiveElementPolyfillSupport, j = (n, e) => n, ne = { toAttribute(n, e) {
  switch (e) {
    case Boolean:
      n = n ? Dt : null;
      break;
    case Object:
    case Array:
      n = n == null ? n : JSON.stringify(n);
  }
  return n;
}, fromAttribute(n, e) {
  let t = n;
  switch (e) {
    case Boolean:
      t = n !== null;
      break;
    case Number:
      t = n === null ? null : Number(n);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(n);
      } catch {
        t = null;
      }
  }
  return t;
} }, We = (n, e) => !Ot(n, e), Te = { attribute: !0, type: String, converter: ne, reflect: !1, useDefault: !1, hasChanged: We };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), V.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let z = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Te) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = /* @__PURE__ */ Symbol(), o = this.getPropertyDescriptor(e, i, t);
      o !== void 0 && Pt(this.prototype, e, o);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: o, set: r } = jt(this.prototype, e) ?? { get() {
      return this[t];
    }, set(s) {
      this[t] = s;
    } };
    return { get: o, set(s) {
      const d = o?.call(this);
      r?.call(this, s), this.requestUpdate(e, d, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Te;
  }
  static _$Ei() {
    if (this.hasOwnProperty(j("elementProperties"))) return;
    const e = Ut(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(j("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(j("properties"))) {
      const t = this.properties, i = [...Ct(t), ...Nt(t)];
      for (const o of i) this.createProperty(o, t[o]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, o] of t) this.elementProperties.set(i, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const o = this._$Eu(t, i);
      o !== void 0 && this._$Eh.set(o, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const o of i) t.unshift(Se(o));
    } else e !== void 0 && t.push(Se(e));
    return t;
  }
  static _$Eu(e, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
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
    const e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const i of t.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Tt(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, i) {
    this._$AK(e, i);
  }
  _$ET(e, t) {
    const i = this.constructor.elementProperties.get(e), o = this.constructor._$Eu(e, i);
    if (o !== void 0 && i.reflect === !0) {
      const r = (i.converter?.toAttribute !== void 0 ? i.converter : ne).toAttribute(t, i.type);
      this._$Em = e, r == null ? this.removeAttribute(o) : this.setAttribute(o, r), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, o = i._$Eh.get(e);
    if (o !== void 0 && this._$Em !== o) {
      const r = i.getPropertyOptions(o), s = typeof r.converter == "function" ? { fromAttribute: r.converter } : r.converter?.fromAttribute !== void 0 ? r.converter : ne;
      this._$Em = o;
      const d = s.fromAttribute(t, r.type);
      this[o] = d ?? this._$Ej?.get(o) ?? d, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, o = !1, r) {
    if (e !== void 0) {
      const s = this.constructor;
      if (o === !1 && (r = this[e]), i ??= s.getPropertyOptions(e), !((i.hasChanged ?? We)(r, t) || i.useDefault && i.reflect && r === this._$Ej?.get(e) && !this.hasAttribute(s._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: o, wrapped: r }, s) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, s ?? t ?? this[e]), r !== !0 || s !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), o === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [o, r] of this._$Ep) this[o] = r;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [o, r] of i) {
        const { wrapped: s } = r, d = this[o];
        s !== !0 || this._$AL.has(o) || d === void 0 || this.C(o, void 0, r, d);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
    }
    e && this._$AE(t);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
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
    this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
z.elementStyles = [], z.shadowRootOptions = { mode: "open" }, z[j("elementProperties")] = /* @__PURE__ */ new Map(), z[j("finalized")] = /* @__PURE__ */ new Map(), Rt?.({ ReactiveElement: z }), (V.reactiveElementVersions ??= []).push("2.1.2");
const ce = globalThis, Oe = (n) => n, W = ce.trustedTypes, Pe = W ? W.createPolicy("lit-html", { createHTML: (n) => n }) : void 0, Ke = "$lit$", b = `lit$${Math.random().toFixed(9).slice(2)}$`, qe = "?" + b, It = `<${qe}>`, E = document, N = () => E.createComment(""), U = (n) => n === null || typeof n != "object" && typeof n != "function", le = Array.isArray, Mt = (n) => le(n) || typeof n?.[Symbol.iterator] == "function", X = `[ 	
\f\r]`, P = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, je = /-->/g, Ce = />/g, k = RegExp(`>|${X}(?:([^\\s"'>=/]+)(${X}*=${X}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Ne = /'/g, Ue = /"/g, Ge = /^(?:script|style|textarea|title)$/i, Lt = (n) => (e, ...t) => ({ _$litType$: n, strings: e, values: t }), p = Lt(1), S = /* @__PURE__ */ Symbol.for("lit-noChange"), g = /* @__PURE__ */ Symbol.for("lit-nothing"), De = /* @__PURE__ */ new WeakMap(), A = E.createTreeWalker(E, 129);
function Ve(n, e) {
  if (!le(n) || !n.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Pe !== void 0 ? Pe.createHTML(e) : e;
}
const Ht = (n, e) => {
  const t = n.length - 1, i = [];
  let o, r = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", s = P;
  for (let d = 0; d < t; d++) {
    const a = n[d];
    let l, c, h = -1, f = 0;
    for (; f < a.length && (s.lastIndex = f, c = s.exec(a), c !== null); ) f = s.lastIndex, s === P ? c[1] === "!--" ? s = je : c[1] !== void 0 ? s = Ce : c[2] !== void 0 ? (Ge.test(c[2]) && (o = RegExp("</" + c[2], "g")), s = k) : c[3] !== void 0 && (s = k) : s === k ? c[0] === ">" ? (s = o ?? P, h = -1) : c[1] === void 0 ? h = -2 : (h = s.lastIndex - c[2].length, l = c[1], s = c[3] === void 0 ? k : c[3] === '"' ? Ue : Ne) : s === Ue || s === Ne ? s = k : s === je || s === Ce ? s = P : (s = k, o = void 0);
    const m = s === k && n[d + 1].startsWith("/>") ? " " : "";
    r += s === P ? a + It : h >= 0 ? (i.push(l), a.slice(0, h) + Ke + a.slice(h) + b + m) : a + b + (h === -2 ? d : m);
  }
  return [Ve(n, r + (n[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class D {
  constructor({ strings: e, _$litType$: t }, i) {
    let o;
    this.parts = [];
    let r = 0, s = 0;
    const d = e.length - 1, a = this.parts, [l, c] = Ht(e, t);
    if (this.el = D.createElement(l, i), A.currentNode = this.el.content, t === 2 || t === 3) {
      const h = this.el.content.firstChild;
      h.replaceWith(...h.childNodes);
    }
    for (; (o = A.nextNode()) !== null && a.length < d; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const h of o.getAttributeNames()) if (h.endsWith(Ke)) {
          const f = c[s++], m = o.getAttribute(h).split(b), y = /([.?@])?(.*)/.exec(f);
          a.push({ type: 1, index: r, name: y[2], strings: m, ctor: y[1] === "." ? Kt : y[1] === "?" ? qt : y[1] === "@" ? Gt : B }), o.removeAttribute(h);
        } else h.startsWith(b) && (a.push({ type: 6, index: r }), o.removeAttribute(h));
        if (Ge.test(o.tagName)) {
          const h = o.textContent.split(b), f = h.length - 1;
          if (f > 0) {
            o.textContent = W ? W.emptyScript : "";
            for (let m = 0; m < f; m++) o.append(h[m], N()), A.nextNode(), a.push({ type: 2, index: ++r });
            o.append(h[f], N());
          }
        }
      } else if (o.nodeType === 8) if (o.data === qe) a.push({ type: 2, index: r });
      else {
        let h = -1;
        for (; (h = o.data.indexOf(b, h + 1)) !== -1; ) a.push({ type: 7, index: r }), h += b.length - 1;
      }
      r++;
    }
  }
  static createElement(e, t) {
    const i = E.createElement("template");
    return i.innerHTML = e, i;
  }
}
function x(n, e, t = n, i) {
  if (e === S) return e;
  let o = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const r = U(e) ? void 0 : e._$litDirective$;
  return o?.constructor !== r && (o?._$AO?.(!1), r === void 0 ? o = void 0 : (o = new r(n), o._$AT(n, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = o : t._$Cl = o), o !== void 0 && (e = x(n, o._$AS(n, e.values), o, i)), e;
}
class Wt {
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
    const { el: { content: t }, parts: i } = this._$AD, o = (e?.creationScope ?? E).importNode(t, !0);
    A.currentNode = o;
    let r = A.nextNode(), s = 0, d = 0, a = i[0];
    for (; a !== void 0; ) {
      if (s === a.index) {
        let l;
        a.type === 2 ? l = new R(r, r.nextSibling, this, e) : a.type === 1 ? l = new a.ctor(r, a.name, a.strings, this, e) : a.type === 6 && (l = new Vt(r, this, e)), this._$AV.push(l), a = i[++d];
      }
      s !== a?.index && (r = A.nextNode(), s++);
    }
    return A.currentNode = E, o;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class R {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, o) {
    this.type = 2, this._$AH = g, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, t = this) {
    e = x(this, e, t), U(e) ? e === g || e == null || e === "" ? (this._$AH !== g && this._$AR(), this._$AH = g) : e !== this._$AH && e !== S && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Mt(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== g && U(this._$AH) ? this._$AA.nextSibling.data = e : this.T(E.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, o = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = D.createElement(Ve(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === o) this._$AH.p(t);
    else {
      const r = new Wt(o, this), s = r.u(this.options);
      r.p(t), this.T(s), this._$AH = r;
    }
  }
  _$AC(e) {
    let t = De.get(e.strings);
    return t === void 0 && De.set(e.strings, t = new D(e)), t;
  }
  k(e) {
    le(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, o = 0;
    for (const r of e) o === t.length ? t.push(i = new R(this.O(N()), this.O(N()), this, this.options)) : i = t[o], i._$AI(r), o++;
    o < t.length && (this._$AR(i && i._$AB.nextSibling, o), t.length = o);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = Oe(e).nextSibling;
      Oe(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class B {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, o, r) {
    this.type = 1, this._$AH = g, this._$AN = void 0, this.element = e, this.name = t, this._$AM = o, this.options = r, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = g;
  }
  _$AI(e, t = this, i, o) {
    const r = this.strings;
    let s = !1;
    if (r === void 0) e = x(this, e, t, 0), s = !U(e) || e !== this._$AH && e !== S, s && (this._$AH = e);
    else {
      const d = e;
      let a, l;
      for (e = r[0], a = 0; a < r.length - 1; a++) l = x(this, d[i + a], t, a), l === S && (l = this._$AH[a]), s ||= !U(l) || l !== this._$AH[a], l === g ? e = g : e !== g && (e += (l ?? "") + r[a + 1]), this._$AH[a] = l;
    }
    s && !o && this.j(e);
  }
  j(e) {
    e === g ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Kt extends B {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === g ? void 0 : e;
  }
}
class qt extends B {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== g);
  }
}
class Gt extends B {
  constructor(e, t, i, o, r) {
    super(e, t, i, o, r), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = x(this, e, t, 0) ?? g) === S) return;
    const i = this._$AH, o = e === g && i !== g || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, r = e !== g && (i === g || o);
    o && this.element.removeEventListener(this.name, this, i), r && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Vt {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    x(this, e);
  }
}
const Bt = ce.litHtmlPolyfillSupport;
Bt?.(D, R), (ce.litHtmlVersions ??= []).push("3.3.3");
const Ft = (n, e, t) => {
  const i = t?.renderBefore ?? e;
  let o = i._$litPart$;
  if (o === void 0) {
    const r = t?.renderBefore ?? null;
    i._$litPart$ = o = new R(e.insertBefore(N(), r), r, void 0, t ?? {});
  }
  return o._$AI(n), o;
};
const de = globalThis;
class C extends z {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ft(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return S;
  }
}
C._$litElement$ = !0, C.finalized = !0, de.litElementHydrateSupport?.({ LitElement: C });
const Zt = de.litElementPolyfillSupport;
Zt?.({ LitElement: C });
(de.litElementVersions ??= []).push("4.2.2");
const Be = {
  // -- Contribution titles ------------------------------------------------
  "contribution.card.title": "Heating failure",
  "contribution.widget.title": "Failure detection",
  // -- Widget -------------------------------------------------------------
  "widget.title": "Failure detection",
  "widget.heating": "Heating failure",
  "widget.cooling": "Cooling failure",
  "widget.healthy": "No failure detected",
  "widget.unconfigured": "Detection is not configured for this thermostat.",
  "widget.active": "Active",
  "widget.inactive": "None",
  "widget.open": "Open the settings",
  // -- Configuration card -------------------------------------------------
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
  // -- Groups of fields ---------------------------------------------------
  "group.detection": "Detection",
  "group.thresholds": "Failure thresholds",
  "group.behaviour": "Detection behaviour",
  "group.advanced": "Advanced settings",
  "group.more": "Other settings",
  // -- Field labels -------------------------------------------------------
  "field.enabled": "Enable the detection",
  "field.heating_percent_threshold": "Heating failure threshold (share of the cycle)",
  "field.cooling_percent_threshold": "Cooling failure threshold (share of the cycle)",
  "field.delay_minutes": "Detection delay",
  "field.temperature_delta": "Temperature change tolerance",
  "field.activation_template": "Activation template",
  // -- Field helpers ------------------------------------------------------
  "field.enabled.helper": "When off, the thermostat is not watched at all and no failure is declared.",
  "field.heating_percent_threshold.helper": "The share of the cycle below which heating is considered ineffective.",
  "field.cooling_percent_threshold.helper": "The share of the cycle below which cooling is considered ineffective.",
  "field.delay_minutes.helper": "How long the failure must last before it is declared.",
  "field.temperature_delta.helper": "The smallest temperature change that counts as a real change rather than noise.",
  "field.activation_template.helper": "Empty means no restriction. A template evaluating to false suspends the detection.",
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "The value is outside the accepted range.",
  "error.invalid_type": "This value is not of the expected type.",
  "error.unknown_field": "This setting is not known to the integration.",
  "error.no_config_entry": "No configuration entry owns the settings of this thermostat.",
  "error.no_global_entry": "The global entry does not exist yet. Reload the integration to create it.",
  "error.forbidden": "Only an administrator may change the settings.",
  "error.unknown": "The integration refused the change."
}, Yt = {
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
  "field.activation_template": "Gabarit d'activation",
  "field.enabled.helper": "Désactivée, le thermostat n'est pas surveillé et aucune panne n'est déclarée.",
  "field.heating_percent_threshold.helper": "La part du cycle sous laquelle le chauffage est considéré comme inefficace.",
  "field.cooling_percent_threshold.helper": "La part du cycle sous laquelle le refroidissement est considéré comme inefficace.",
  "field.delay_minutes.helper": "Durée pendant laquelle la panne doit persister avant d'être déclarée.",
  "field.temperature_delta.helper": "La plus petite variation de température qui compte comme réelle plutôt que comme bruit.",
  "field.activation_template.helper": "Vide signifie aucune restriction. Un gabarit faux suspend la détection.",
  "error.out_of_range": "La valeur est en dehors de la plage admise.",
  "error.invalid_type": "Cette valeur n'est pas du type attendu.",
  "error.unknown_field": "Ce réglage n'est pas connu de l'intégration.",
  "error.no_config_entry": "Aucune entrée de configuration ne détient les réglages de ce thermostat.",
  "error.no_global_entry": "L'entrée globale n'existe pas encore. Rechargez l'intégration pour la créer.",
  "error.forbidden": "Seul un administrateur peut modifier les réglages.",
  "error.unknown": "L'intégration a refusé la modification."
}, Jt = {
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
  "error.out_of_range": "Der Wert liegt außerhalb des zulässigen Bereichs.",
  "error.invalid_type": "Dieser Wert hat nicht den erwarteten Typ.",
  "error.unknown_field": "Diese Einstellung ist der Integration nicht bekannt.",
  "error.no_config_entry": "Kein Konfigurationseintrag besitzt die Einstellungen dieses Thermostats.",
  "error.no_global_entry": "Der globale Eintrag existiert noch nicht. Laden Sie die Integration neu.",
  "error.forbidden": "Nur ein Administrator darf die Einstellungen ändern.",
  "error.unknown": "Die Integration hat die Änderung abgelehnt."
}, Qt = {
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
  "error.out_of_range": "Hodnota je mimo povolený rozsah.",
  "error.invalid_type": "Tato hodnota nemá očekávaný typ.",
  "error.unknown_field": "Toto nastavení integrace nezná.",
  "error.no_config_entry": "Žádná konfigurační položka nevlastní nastavení tohoto termostatu.",
  "error.no_global_entry": "Globální položka zatím neexistuje. Znovu načtěte integraci.",
  "error.forbidden": "Nastavení může měnit pouze správce.",
  "error.unknown": "Integrace změnu odmítla."
}, Xt = {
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
  "field.temperature_delta": "Tolerancja zmiany temperatury",
  "field.activation_template": "Szablon aktywacji",
  "field.enabled.helper": "Po wyłączeniu termostat nie jest obserwowany i żadna awaria nie jest zgłaszana.",
  "field.heating_percent_threshold.helper": "Udział cyklu, poniżej którego grzanie uznaje się za nieskuteczne.",
  "field.cooling_percent_threshold.helper": "Udział cyklu, poniżej którego chłodzenie uznaje się za nieskuteczne.",
  "field.delay_minutes.helper": "Jak długo awaria musi trwać, zanim zostanie zgłoszona.",
  "field.temperature_delta.helper": "Najmniejsza zmiana temperatury, która liczy się jako rzeczywista, a nie jako szum.",
  "field.activation_template.helper": "Puste oznacza brak ograniczeń. Fałszywy szablon wstrzymuje wykrywanie.",
  "error.out_of_range": "Wartość jest poza dozwolonym zakresem.",
  "error.invalid_type": "Ta wartość nie ma oczekiwanego typu.",
  "error.unknown_field": "To ustawienie nie jest znane integracji.",
  "error.no_config_entry": "Żaden wpis konfiguracji nie posiada ustawień tego termostatu.",
  "error.no_global_entry": "Wpis globalny jeszcze nie istnieje. Przeładuj integrację.",
  "error.forbidden": "Tylko administrator może zmieniać ustawienia.",
  "error.unknown": "Integracja odrzuciła zmianę."
}, K = _t(Be, { fr: Yt, de: Jt, cs: Qt, pl: Xt }), u = K.t;
function F(n) {
  return n in Be;
}
function I(n, e) {
  return F(n) ? u(n) : u(e);
}
function en(n) {
  return F(n) ? u(n) : void 0;
}
const he = class he extends C {
  constructor() {
    super(), this.narrow = !1;
  }
  connectedCallback() {
    super.connectedCallback(), this._syncLanguage();
  }
  updated(e) {
    super.updated(e), e.has("hass") && this._syncLanguage();
  }
  /**
   * Adopt the language of the dashboard.
   *
   * `setLanguage` is asynchronous so that a catalog declared as a lazy loader
   * is fetched, which is why the redraw waits for it.
   */
  _syncLanguage() {
    const e = this.hass?.language;
    e === void 0 || e === K.language || K.setLanguage(e).then(() => {
      this.requestUpdate();
    });
  }
};
he.properties = {
  hass: { attribute: !1 },
  narrow: { attribute: !1, type: Boolean }
};
let T = he;
const tn = "vtherm_heating_failure_detection/config/get", nn = "vtherm_heating_failure_detection/config/save", on = "vtherm_heating_failure_detection/config/scope";
async function rn(n, e) {
  return n.callWS({
    type: tn,
    thermostat: e ?? null
  });
}
async function sn(n, e, t) {
  return n.callWS({
    type: nn,
    thermostat: e ?? null,
    values: t
  });
}
async function an(n, e, t) {
  return n.callWS({
    type: on,
    thermostat: e,
    scope: t
  });
}
function ee(n) {
  if (typeof n != "object" || n === null)
    return;
  const e = n, t = e.code;
  if (typeof t == "string" && t !== "")
    return t;
  const i = e.data;
  if (typeof i == "object" && i !== null) {
    const o = i.code;
    if (typeof o == "string" && o !== "")
      return o;
  }
}
const cn = "group.more", Fe = [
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
], ln = Fe.flatMap(
  (n) => n.keys
), dn = "enabled", hn = [
  "heating_percent_threshold",
  "cooling_percent_threshold",
  "delay_minutes",
  "temperature_delta",
  "activation_template"
];
function un(n) {
  const e = new Set(n), t = [];
  for (const o of Fe) {
    const r = o.keys.filter((s) => e.has(s));
    r.length > 0 && t.push({ ...o, keys: r });
  }
  const i = n.filter((o) => !ln.includes(o));
  return i.length > 0 && t.push({ title: cn, keys: i }), t;
}
function pn(n) {
  return `field.${n}`;
}
function gn(n) {
  const e = `field.${n}.helper`;
  return F(e) ? e : void 0;
}
function fn(n, e) {
  const t = pn(n);
  return F(t) ? e(t) : n;
}
function Ze(n) {
  return n === "number" || n === "integer";
}
function mn(n, e) {
  return hn.includes(n) ? e[dn] === !1 : !1;
}
function _n(n, e) {
  if (Ze(n.kind))
    return {
      type: n.kind === "integer" ? "integer" : "number",
      key: n.key,
      ...n.min === void 0 ? {} : { min: n.min },
      ...n.max === void 0 ? {} : { max: n.max },
      ...n.step === void 0 ? {} : { step: n.step },
      ...n.unit === void 0 ? {} : { unit: n.unit }
    };
  switch (n.kind) {
    case "boolean":
      return { type: "boolean", key: n.key };
    case "select":
      return {
        type: "select",
        key: n.key,
        options: yn(n, e)
      };
    case "text":
      return { type: "text", key: n.key };
    default:
      return { type: "text", key: n.key };
  }
}
function yn(n, e) {
  return (n.options ?? []).map((t) => ({ value: t, label: e(t) }));
}
function vn(n, e) {
  return $t(_n(n, e));
}
const bn = "vtherm_heating_failure_detection", q = class q extends T {
  constructor() {
    super(), this._draft = {}, this._errors = {}, this._busy = !1, this.thermostatId = "", this._payload = void 0, this._notice = void 0, this._loadError = void 0;
  }
  connectedCallback() {
    super.connectedCallback(), this._load();
  }
  updated(e) {
    super.updated(e), e.has("hass") && this._payload === void 0 && this._load(), e.has("thermostatId") && this._payload !== void 0 && this._load();
  }
  /** Whether the card is the general one, which edits the global entry. */
  get _isGeneral() {
    return this.thermostatId === "";
  }
  /** Whether the fields may be edited. */
  get _readOnly() {
    return this._payload === void 0 || this._payload.entry_id === null ? !0 : !this._isGeneral && this._payload.scope === "global";
  }
  /** The values the card shows. */
  get _values() {
    return this._payload?.values ?? {};
  }
  /** The config keys that differ from the saved values. */
  get _changes() {
    const e = {};
    for (const [t, i] of Object.entries(this._draft))
      i !== this._values[t] && (e[t] = i);
    return e;
  }
  /** Whether the draft holds unsaved changes. */
  get _dirty() {
    return Object.keys(this._changes).length > 0;
  }
  render() {
    if (this.hass === void 0)
      return p``;
    if (this._loadError !== void 0)
      return p`<ha-card>
                <div class="card-content"><p class="error">${this._loadError}</p></div>
            </ha-card>`;
    const e = this._payload;
    return e === void 0 ? p`` : e.entry_id === null ? p`<ha-card>
                <div class="card-content">
                    <h2>${u("config.title")}</h2>
                    <p>${u("config.no_entry")}</p>
                </div>
            </ha-card>` : p`
            <ha-card>
                <div class="card-content">
                    <h2>${u("config.title")}</h2>
                    ${this._renderScope(e)} ${this._renderNotice()}
                    ${this._renderFields(e)}
                </div>
                ${this._renderActions()}
            </ha-card>
        `;
  }
  // -----------------------------------------------------------------
  // Scope
  // -----------------------------------------------------------------
  /** Tell where the values come from, and offer the one immediate action. */
  _renderScope(e) {
    const t = e.scope === "global", i = u(
      t ? "config.scope.global" : "config.scope.dedicated"
    );
    return this._isGeneral ? p`
                <h3>${u("config.scope")}</h3>
                <p>${i}</p>
            ` : p`
            <h3>${u("config.scope")}</h3>
            <p>${i}</p>
            ${t ? p`<p>
                      <a href="/config/integrations/integration/${bn}"
                          >${u("config.scope.open_global")}</a
                      >
                  </p>` : g}
            <p>${u("config.readonly")}</p>
            <div class="actions">
                <button
                    ?disabled=${this._busy}
                    @click=${() => this._toggleScope(e.scope)}
                >
                    ${this._busy ? u("config.scope.pending") : u(
      t ? "config.scope.enable" : "config.scope.disable"
    )}
                </button>
            </div>
            <p>${u("config.scope.immediate")}</p>
        `;
  }
  // -----------------------------------------------------------------
  // Fields
  // -----------------------------------------------------------------
  /** Draw the fields, grouped, in the order the integration sent them. */
  _renderFields(e) {
    const t = new Map(
      e.fields.map((r) => [r.key, r])
    ), i = un(e.fields.map((r) => r.key)), o = (r) => p`
            <div class="fields">
                ${r.keys.map((s) => {
      const d = t.get(s);
      return d === void 0 ? g : this._renderField(d);
    })}
            </div>
        `;
    return p`
            ${i.map(
      (r) => r.advanced === !0 ? p`<details class="advanced">
                          <summary>
                              ${u("config.advanced", {
        count: r.keys.length
      })}
                          </summary>
                          ${o(r)}
                      </details>` : p`<h3>${u(r.title)}</h3>${o(r)}`
    )}
        `;
  }
  /** Draw one field with its selector, its helper and its refusal. */
  _renderField(e) {
    const t = this.hass;
    if (t === void 0)
      return p``;
    const i = gn(e.key), o = this._errors[e.key], r = mn(e.key, this._draft);
    return p`
            <div class="field">
                <ha-selector
                    .hass=${t}
                    .selector=${vn(
      e,
      (s) => en(`option.${s}`) ?? s
    )}
                    .value=${this._draft[e.key]}
                    .label=${fn(e.key, u)}
                    .helper=${i === void 0 ? "" : u(i)}
                    .disabled=${this._readOnly || this._busy || r}
                    @value-changed=${(s) => this._onFieldChanged(e, s)}
                ></ha-selector>
                ${o === void 0 ? g : p`<div class="error">
                          ${I(`error.${o}`, "error.unknown")}
                      </div>`}
            </div>
        `;
  }
  /** Record a change in the draft. Nothing is written before the save action. */
  _onFieldChanged(e, t) {
    if (t.stopPropagation(), this._draft = {
      ...this._draft,
      [e.key]: $n(e, t.detail.value)
    }, this._errors[e.key] !== void 0) {
      const i = { ...this._errors };
      delete i[e.key], this._errors = i;
    }
    this._notice = void 0, this.requestUpdate();
  }
  // -----------------------------------------------------------------
  // Actions
  // -----------------------------------------------------------------
  /** The notice, when there is one. */
  _renderNotice() {
    const e = this._notice;
    return e === void 0 ? g : p`<div class="notice ${e.kind}">${e.text}</div>`;
  }
  /** The actions of the card: discard, then save. */
  _renderActions() {
    const e = !this._readOnly && this._dirty && !this._busy;
    return p`
            <div class="card-actions actions">
                <button
                    ?disabled=${!this._dirty || this._busy}
                    @click=${() => this._discard()}
                >
                    ${u("config.discard")}
                </button>
                <button
                    class="primary"
                    ?disabled=${!e}
                    @click=${() => this._save()}
                >
                    ${this._busy ? u("config.saving") : u("config.save")}
                </button>
            </div>
            ${this._dirty ? p`<p>${u("config.dirty")}</p>` : g}
        `;
  }
  // -----------------------------------------------------------------
  // Commands
  // -----------------------------------------------------------------
  /** Read the effective values and reset the draft from them. */
  async _load() {
    const e = this.hass;
    if (e !== void 0) {
      this._loadError = void 0;
      try {
        this._apply(
          await rn(
            e,
            this._isGeneral ? void 0 : this.thermostatId
          )
        );
      } catch (t) {
        this._loadError = I(
          `error.${ee(t) ?? ""}`,
          "error.unknown"
        ), this.requestUpdate();
      }
    }
  }
  /** Adopt a payload: the saved values become the new draft. */
  _apply(e) {
    this._payload = e, this._draft = { ...e.values }, this._errors = {}, this.requestUpdate();
  }
  /** Write the changed values, in one batch. */
  async _save() {
    const e = this.hass;
    if (e === void 0 || this._payload === void 0)
      return;
    const t = this._changes;
    if (Object.keys(t).length !== 0) {
      this._busy = !0, this._notice = void 0, this.requestUpdate();
      try {
        const i = await sn(
          e,
          this._isGeneral ? void 0 : this.thermostatId,
          t
        );
        i.saved ? (this._apply(i), this._notice = { kind: "success", text: u("config.saved") }) : (this._payload = i, this._errors = i.errors);
      } catch (i) {
        this._notice = {
          kind: "error",
          text: I(
            `error.${ee(i) ?? ""}`,
            "error.unknown"
          )
        };
      } finally {
        this._busy = !1, this.requestUpdate();
      }
    }
  }
  /** Drop the draft, without confirmation: nothing has been written yet. */
  _discard() {
    this._draft = { ...this._values }, this._errors = {}, this._notice = void 0, this.requestUpdate();
  }
  /** Switch between the global entry and a dedicated entry, at once. */
  async _toggleScope(e) {
    const t = this.hass;
    if (t === void 0)
      return;
    const i = e === "global" ? "dedicated" : "global";
    this._busy = !0, this._notice = void 0, this.requestUpdate();
    try {
      this._apply(await an(t, this.thermostatId, i));
    } catch (o) {
      this._notice = {
        kind: "error",
        text: I(
          `error.${ee(o) ?? ""}`,
          "error.unknown"
        )
      };
    } finally {
      this._busy = !1, this.requestUpdate();
    }
  }
};
q.properties = {
  ...T.properties,
  thermostatId: { attribute: !1, type: String }
}, q.styles = He`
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
    `;
let ie = q;
function $n(n, e) {
  if (!Ze(n.kind))
    return e;
  if (typeof e == "number")
    return n.kind === "integer" ? Math.round(e) : e;
  if (typeof e == "string") {
    const t = e.trim();
    if (t === "")
      return;
    const i = Number(t);
    if (Number.isFinite(i))
      return n.kind === "integer" ? Math.round(i) : i;
  }
  return e;
}
const wn = "heating_failure_state", kn = "heating_failure_detection_manager", An = "heating_failure_state", En = "cooling_failure_state";
function Ye(n, e) {
  try {
    return vt(n, e);
  } catch {
    return {
      deviceId: void 0,
      entities: [],
      climate: void 0,
      byKey: {}
    };
  }
}
function zn(n, e) {
  return Ye(n, e).climate;
}
function Sn(n, e) {
  return Ye(n, e).byKey[wn];
}
function oe(n, e) {
  return e === "" ? !1 : Sn(n, e) !== void 0;
}
function xn(n, e) {
  const t = zn(n, e);
  if (t === void 0)
    return;
  const o = n.states[t]?.attributes?.[kn];
  if (!(typeof o != "object" || o === null))
    return o;
}
function Re(n, e) {
  const t = n?.[e];
  return typeof t == "string" ? t : void 0;
}
function Tn(n, e) {
  const t = xn(n, e);
  return t === void 0 ? "unconfigured" : Re(t, An) === "on" ? "heating" : Re(t, En) === "on" ? "cooling" : "healthy";
}
const On = {
  heating: "widget.heating",
  cooling: "widget.cooling",
  healthy: "widget.healthy",
  unconfigured: "widget.unconfigured"
}, Pn = {
  heating: "mdi:radiator-off",
  cooling: "mdi:snowflake-off",
  healthy: "mdi:radiator",
  unconfigured: "mdi:help-circle-outline"
}, G = class G extends T {
  constructor() {
    super(), this.thermostatId = "";
  }
  render() {
    const e = this.hass;
    if (e === void 0 || this.thermostatId === "")
      return p``;
    if (!oe(e, this.thermostatId))
      return p`<p class="state unconfigured">
                ${u("widget.unconfigured")}
            </p>`;
    const t = Tn(e, this.thermostatId);
    return p`
            <h2>${u("widget.title")}</h2>
            ${this._renderState(t)}
            <dl>
                ${this._entry(
      u("widget.heating"),
      this._marker(t === "heating")
    )}
                ${this._entry(
      u("widget.cooling"),
      this._marker(t === "cooling")
    )}
            </dl>
        `;
  }
  /** The headline of the state, with its icon and its severity. */
  _renderState(e) {
    return p`
            <p class="state ${e === "healthy" ? "healthy" : "problem"}">
                <ha-icon icon=${Pn[e]}></ha-icon>
                <span>${u(On[e])}</span>
            </p>
        `;
  }
  /** A failure marker: active or absent, never a healthy claim on its own. */
  _marker(e) {
    return u(e ? "widget.active" : "widget.inactive");
  }
  /** One label-value pair. */
  _entry(e, t) {
    return p`
            <dt>${e}</dt>
            <dd>${t}</dd>
        `;
  }
};
G.properties = {
  ...T.properties,
  thermostatId: { attribute: !1, type: String }
}, G.styles = He`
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
let re = G;
const M = "vtherm_heating_failure_detection";
function Je(n, e) {
  customElements.get(n) === void 0 && customElements.define(n, e);
}
Je("vtherm-heating-failure-widget", re);
Je("vtherm-heating-failure-config", ie);
St();
pt({
  id: M,
  translations: K,
  contributions: {
    thermostat_widget: [
      {
        id: `${M}.widget.failure_state`,
        component: "vtherm-heating-failure-widget",
        size: { columns: 1, rows: 2 },
        placement: { last: !0 },
        // The failure sensor exists only for a covered thermostat, so
        // the condition is exact without reading the configuration.
        visible: ({ hass: n, thermostatId: e }) => oe(n, e)
      }
    ],
    thermostat_config: [
      {
        id: `${M}.tab.settings`,
        title: "contribution.card.title",
        icon: "mdi:radiator-off",
        component: "vtherm-heating-failure-config",
        group: be.features,
        placement: { last: !0 },
        // The card owns its cycle: the dashboard's draft cannot save our
        // fields, so it must draw no save bar of its own.
        save_actions: "component",
        visible: ({ hass: n, thermostatId: e }) => oe(n, e)
      }
    ],
    general_config: [
      {
        id: `${M}.tab.global`,
        title: "contribution.card.title",
        icon: "mdi:radiator-off",
        component: "vtherm-heating-failure-config",
        group: be.features,
        placement: { last: !0 },
        save_actions: "component"
      }
    ]
  }
});
