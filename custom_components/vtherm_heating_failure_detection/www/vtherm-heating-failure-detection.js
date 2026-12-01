const be = ["top_tab", "tab_page", "global_page", "global_widget", "general_config", "thermostat_config", "thermostat_widget"], ft = [1, 2, 3, "full"], mt = [1, 2, 3];
class yt extends Error {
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
const _t = ["top_tab", "tab_page", "global_page", "general_config", "thermostat_config"], wt = ["tab_page", "global_page", "global_widget", "general_config", "thermostat_config", "thermostat_widget"], te = ["first", "last", "before", "after", "replace", "remove"], vt = ["order", "priority", "position", "weight"];
function b(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n);
}
function k(n) {
  return typeof n == "string" && n.trim() !== "";
}
function w(n) {
  return typeof n == "string" ? JSON.stringify(n) : String(n);
}
function $t(n, e, t) {
  if (!b(n))
    return t.push({ path: e, message: "The placement must be an object with one form: first, last, before, after, replace or remove" }), !1;
  const i = Object.keys(n), a = i.filter((s) => !te.includes(s));
  for (const s of a)
    t.push({ path: `${e}.${s}`, message: `Unknown placement form '${s}', expected one of ${te.join(", ")}. A numeric order is not supported` });
  const o = i.filter((s) => te.includes(s));
  if (o.length !== 1)
    return t.push({ path: e, message: `A placement has exactly one form, found ${o.length === 0 ? "none" : o.join(" and ")}` }), !1;
  const r = o[0], d = n[r];
  return (r === "first" || r === "last") && d !== !0 ? (t.push({ path: `${e}.${r}`, message: `The value of '${r}' must be true, got ${w(d)}` }), !1) : r !== "first" && r !== "last" && !k(d) ? (t.push({ path: `${e}.${r}`, message: `The value of '${r}' must be the identifier of a contribution, got ${w(d)}` }), !1) : a.length === 0;
}
function ke(n, e, t, i) {
  e in n && !k(n[e]) && i.push({ path: `${t}.${e}`, message: `'${e}' must be a non-empty string, got ${w(n[e])}` });
}
function ne(n, e, t, i, a) {
  k(n[e]) || i.push({ path: `${t}.${e}`, message: `'${e}' is required: ${a}` });
}
const F = ["general_config", "thermostat_config"];
function bt(n, e, t, i) {
  F.includes(n) ? e !== "component" && e !== "dashboard" && i.push({ path: t, message: `'save_actions' must be "component" or "dashboard", got ${w(e)}` }) : i.push({ path: t, message: `'save_actions' is only accepted by the contributions of ${F.join(" and ")}` });
}
function xe(n, e, t, i, a) {
  F.includes(n) ? a !== void 0 && i.push({ path: `${t}.${e}`, message: a }) : i.push({ path: `${t}.${e}`, message: `'${e}' is only accepted by the contributions of ${F.join(" and ")}` });
}
const Ae = ["global_widget", "thermostat_widget"], ze = ["columns", "rows"];
function kt(n, e, t, i) {
  if (!Ae.includes(n)) {
    i.push({ path: t, message: `'size' is only accepted by the contributions of ${Ae.join(" and ")}` });
    return;
  }
  if (!b(e)) {
    i.push({ path: t, message: `'size' must be an object with 'columns' and 'rows', got ${w(e)}` });
    return;
  }
  for (const a of Object.keys(e).filter((o) => !ze.includes(o)))
    i.push({ path: `${t}.${a}`, message: `Unknown key '${a}' of 'size', expected ${ze.join(" or ")}` });
  "columns" in e && !ft.includes(e.columns) && i.push({ path: `${t}.columns`, message: `'columns' must be 1, 2, 3 or "full", got ${w(e.columns)}` }), "rows" in e && !mt.includes(e.rows) && i.push({ path: `${t}.rows`, message: `'rows' must be 1, 2 or 3, got ${w(e.rows)}` });
}
function xt(n, e, t, i, a) {
  if (!b(t)) {
    a.push({ path: i, message: "A contribution must be an object" });
    return;
  }
  const o = `${n}.`, r = t.id;
  k(r) ? (!r.startsWith(o) || r.length === o.length) && a.push({ path: `${i}.id`, message: `The identifier ${w(r)} must start with the identifier of the plugin and a dot, followed by a name (${o}<name>)` }) : a.push({ path: `${i}.id`, message: "'id' is required and must be a non-empty string" });
  for (const s of vt)
    s in t && a.push({ path: `${i}.${s}`, message: "A numeric order is not supported, declare the position with 'placement'" });
  let d = !1;
  return "placement" in t && ($t(t.placement, `${i}.placement`, a), d = b(t.placement) && "remove" in t.placement), "on_missing" in t && t.on_missing !== "last" && t.on_missing !== "skip" && a.push({ path: `${i}.on_missing`, message: `'on_missing' must be "last" or "skip", got ${w(t.on_missing)}` }), "visible" in t && typeof t.visible != "function" && a.push({ path: `${i}.visible`, message: "'visible' must be a function" }), d || (_t.includes(e) && ne(t, "title", i, a, "the key of the title in the translation catalog of the plugin"), wt.includes(e) && ne(t, "component", i, a, "the tag name of the custom element"), e === "tab_page" && ne(t, "tab", i, a, "the identifier of the top tab where the entry is shown"), e === "top_tab" && "zone" in t && t.zone !== "start" && t.zone !== "end" && a.push({ path: `${i}.zone`, message: `'zone' must be "start" or "end", got ${w(t.zone)}` }), "save_actions" in t && bt(e, t.save_actions, `${i}.save_actions`, a), "status" in t && xe(e, "status", i, a, typeof t.status == "function" ? void 0 : "'status' must be a function"), "feature" in t && xe(e, "feature", i, a, k(t.feature) ? void 0 : "'feature' must be a non-empty string: the key of the value that turns the feature on"), "size" in t && kt(e, t.size, `${i}.size`, a), ke(t, "icon", i, a), ke(t, "group", i, a)), k(r) ? r : void 0;
}
function At(n) {
  const e = [];
  if (!b(n))
    return [{ path: "definition", message: "The definition must be an object with an 'id' and 'contributions'" }];
  const t = n.id;
  k(t) || e.push({ path: "id", message: "'id' is required and must be a non-empty string" });
  const i = n.translations;
  (!b(i) || !b(i.english)) && e.push({ path: "translations", message: "'translations' is required and must be made with defineTranslations: a plugin needs at least an English catalog" });
  const a = n.contributions;
  if (!b(a))
    return e.push({ path: "contributions", message: "'contributions' is required and must be an object with the contributions by hook" }), e;
  for (const [o, r] of Object.entries(a)) {
    if (!be.includes(o)) {
      e.push({ path: `contributions.${o}`, message: `Unknown hook '${o}', expected one of ${be.join(", ")}` });
      continue;
    }
    if (!Array.isArray(r)) {
      e.push({ path: `contributions.${o}`, message: "The contributions of a hook must be a list" });
      continue;
    }
    const d = /* @__PURE__ */ new Map();
    r.forEach((s, c) => {
      const l = `contributions.${o}[${c}]`, u = xt(k(t) ? t : "", o, s, l, e);
      if (u !== void 0) {
        const f = d.get(u);
        f !== void 0 ? e.push({ path: `${l}.id`, message: `The identifier ${w(u)} is already used by contributions.${o}[${f}]` }) : d.set(u, c);
      }
    });
  }
  return e;
}
function zt(n) {
  const e = At(n);
  if (e.length > 0)
    throw new yt(e);
}
class Et extends Error {
  constructor() {
    super("The Versatile Thermostat dashboard was not found in this page: window.VThermUiPluginRegistry is missing. A plugin module must be loaded by the dashboard."), this.name = "DashboardNotFoundError";
  }
}
const St = "VThermUiPluginRegistry";
function Tt() {
  const n = globalThis[St];
  if (n === void 0)
    throw new Et();
  return n;
}
function Ot(n) {
  zt(n), Tt().register(n);
}
function ce(n) {
  return n.trim().toLowerCase().replace(/_/g, "-");
}
function Ee(n) {
  const e = ce(n), t = e.split("-")[0] ?? e;
  return [...new Set([e, t, "en"].filter((i) => i !== ""))];
}
function jt(n) {
  return typeof n == "function";
}
function Pt(n) {
  const e = Object.keys(n), t = n.default, i = Object.prototype.toString.call(n) === "[object Module]" && "default" in n, a = e.length === 1 && e[0] === "default" && typeof t == "object" && t !== null && typeof t.other != "string";
  return i || a ? t : n;
}
function Nt(n, e, t) {
  const i = new Intl.PluralRules(e).select(t);
  return n[i] ?? n.other;
}
function Ct(n, e = {}) {
  const t = /* @__PURE__ */ new Map([["en", n]]), i = /* @__PURE__ */ new Map();
  for (const [c, l] of Object.entries(e))
    jt(l) ? i.set(ce(c), l) : t.set(ce(c), l);
  const a = [], o = /* @__PURE__ */ new Set();
  let r = "en";
  const d = (c) => {
    const l = `${c.code}|${c.language}|${c.key}|${c.detail ?? ""}`;
    o.has(l) || (o.add(l), a.push(c));
  }, s = (c, l, u = {}) => {
    const f = Ee(c);
    for (const m of f) {
      const y = t.get(m)?.[l];
      if (y === void 0)
        continue;
      m === "en" && f.some((v) => v !== "en" && t.has(v)) && d({ code: "fallback", language: c, key: l });
      let E;
      if (typeof y == "string")
        E = y;
      else {
        const v = u.count;
        typeof v != "number" && d({ code: "missing_param", language: c, key: l, detail: "count" }), E = Nt(y, m, typeof v == "number" ? v : Number.NaN);
      }
      return E.replace(/\{(\w+)\}/g, (v, ve) => {
        const $e = u[ve];
        return $e === void 0 ? (d({ code: "missing_param", language: c, key: l, detail: ve }), v) : String($e);
      });
    }
    return d({ code: "missing_key", language: c, key: l }), l;
  };
  return {
    english: n,
    catalogs: e,
    t: (c, l) => s(r, c, l),
    get language() {
      return r;
    },
    async setLanguage(c) {
      r = c, await Promise.all(Ee(c).filter((l) => i.has(l) && !t.has(l)).map(async (l) => {
        try {
          const u = await i.get(l)();
          t.set(l, Pt(u));
        } catch (u) {
          i.delete(l), d({ code: "load_failed", language: l, key: "", detail: u instanceof Error ? u.message : String(u) });
        }
      }));
    },
    resolve: s,
    get warnings() {
      return a;
    }
  };
}
const Se = {
  features: "core:features"
}, Dt = "versatile_thermostat", Te = Object.freeze({ deviceId: void 0, entities: Object.freeze([]), climate: void 0, byKey: Object.freeze({}) });
function Ut(n, e) {
  const t = n.devices, i = n.entities;
  if (t === void 0 || i === void 0 || typeof e != "string" || e === "")
    return Te;
  const a = Object.values(t).find((s) => (s.identifiers ?? []).some((c) => c[0] === Dt && c[1] === e));
  if (a === void 0)
    return Te;
  const o = [], r = {};
  let d;
  for (const s of Object.values(i)) {
    if (s.device_id !== a.id)
      continue;
    const c = s.entity_id.slice(0, Math.max(0, s.entity_id.indexOf("."))), l = typeof s.translation_key == "string" && s.translation_key !== "" ? s.translation_key : void 0;
    o.push({ entityId: s.entity_id, domain: c, translationKey: l, platform: s.platform }), l !== void 0 && !(l in r) && (r[l] = s.entity_id), c === "climate" && d === void 0 && (d = s.entity_id);
  }
  return { deviceId: a.id, entities: o, climate: d, byKey: r };
}
const Mt = ["sensor", "binary_sensor"];
function Oe(n) {
  const e = n.domains ?? [], t = n.device_classes ?? [];
  if (t.length === 0)
    return e.length === 0 ? void 0 : [{ domain: [...e] }];
  const i = n.device_class_domains ?? Mt, a = e.length === 0 ? [...i] : e.filter((r) => i.includes(r)), o = e.filter((r) => !i.includes(r));
  return [
    ...a.length === 0 ? [] : [{ domain: a, device_class: [...t] }],
    ...o.length === 0 ? [] : [{ domain: o }]
  ];
}
function N(n, e) {
  return e === void 0 ? {} : { [n]: e };
}
function It(n) {
  switch (n.type) {
    case "boolean":
      return { boolean: {} };
    case "number":
    case "integer":
      return {
        number: {
          ...N("min", n.min),
          ...N("max", n.max),
          step: n.step ?? (n.type === "integer" ? 1 : "any"),
          mode: "box",
          ...N("unit_of_measurement", n.unit)
        }
      };
    case "text":
      return { text: n.multiline === !0 ? { multiline: !0 } : {} };
    case "text_list":
      return { text: { multiple: !0 } };
    case "entity":
      return { entity: { ...N("filter", Oe(n)) } };
    case "entity_list":
      return { entity: { multiple: !0, reorder: n.reorder ?? !0, ...N("filter", Oe(n)) } };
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
const Xe = [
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
], Rt = /* @__PURE__ */ new Set(["ha-progress-button"]), Qe = () => Xe.filter((n) => !Rt.has(n)), je = ["ha-spinner", "ha-circular-progress"], Ht = ["home-assistant", "home-assistant-main", "partial-panel-resolver"];
let Pe;
function ie(n = customElements) {
  const e = [...Xe, ...je], t = Object.fromEntries(e.map((i) => [i, n.get(i) !== void 0]));
  return { loaded: t["ha-selector"], defined: t, spinner: je.find((i) => t[i]) };
}
const Lt = (n) => Qe().every((e) => n.defined[e]) && n.spinner !== void 0, Ne = (n) => new Promise((e) => setTimeout(e, n));
async function Wt(n) {
  try {
    const e = document.createElement("partial-panel-resolver");
    if (typeof e.getRoutes != "function")
      return;
    await e.getRoutes([{ component_name: "config", url_path: "a" }]).routes?.a?.load?.(), await n.whenDefined("ha-panel-config"), await document.createElement("ha-panel-config").routerOptions?.routes?.automation?.load?.();
  } catch {
  }
}
async function Kt(n, e) {
  const t = ie(n);
  if (Lt(t) || !Ht.some((o) => n.get(o) !== void 0))
    return t;
  const i = Qe().filter((o) => !t.defined[o]), a = Promise.all(i.map((o) => n.whenDefined(o)));
  return await Promise.race([a, Ne(e)]), ie(n).loaded || (await Wt(n), await Promise.race([n.whenDefined("ha-selector"), Ne(e / 2)])), ie(n);
}
function Gt(n = {}) {
  return Pe ??= Kt(n.registry ?? customElements, n.timeout ?? 1e4), Pe;
}
const G = globalThis, pe = G.ShadowRoot && (G.ShadyCSS === void 0 || G.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, fe = /* @__PURE__ */ Symbol(), Ce = /* @__PURE__ */ new WeakMap();
let et = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== fe) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (pe && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = Ce.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && Ce.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const qt = (n) => new et(typeof n == "string" ? n : n + "", void 0, fe), tt = (n, ...e) => {
  const t = n.length === 1 ? n[0] : e.reduce((i, a, o) => i + ((r) => {
    if (r._$cssResult$ === !0) return r.cssText;
    if (typeof r == "number") return r;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + r + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(a) + n[o + 1], n[0]);
  return new et(t, n, fe);
}, Ft = (n, e) => {
  if (pe) n.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), a = G.litNonce;
    a !== void 0 && i.setAttribute("nonce", a), i.textContent = t.cssText, n.appendChild(i);
  }
}, De = pe ? (n) => n : (n) => n instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return qt(t);
})(n) : n;
const { is: Bt, defineProperty: Vt, getOwnPropertyDescriptor: Zt, getOwnPropertyNames: Yt, getOwnPropertySymbols: Jt, getPrototypeOf: Xt } = Object, X = globalThis, Ue = X.trustedTypes, Qt = Ue ? Ue.emptyScript : "", en = X.reactiveElementPolyfillSupport, D = (n, e) => n, de = { toAttribute(n, e) {
  switch (e) {
    case Boolean:
      n = n ? Qt : null;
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
} }, nt = (n, e) => !Bt(n, e), Me = { attribute: !0, type: String, converter: de, reflect: !1, useDefault: !1, hasChanged: nt };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), X.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let S = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Me) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = /* @__PURE__ */ Symbol(), a = this.getPropertyDescriptor(e, i, t);
      a !== void 0 && Vt(this.prototype, e, a);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: a, set: o } = Zt(this.prototype, e) ?? { get() {
      return this[t];
    }, set(r) {
      this[t] = r;
    } };
    return { get: a, set(r) {
      const d = a?.call(this);
      o?.call(this, r), this.requestUpdate(e, d, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Me;
  }
  static _$Ei() {
    if (this.hasOwnProperty(D("elementProperties"))) return;
    const e = Xt(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(D("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(D("properties"))) {
      const t = this.properties, i = [...Yt(t), ...Jt(t)];
      for (const a of i) this.createProperty(a, t[a]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, a] of t) this.elementProperties.set(i, a);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const a = this._$Eu(t, i);
      a !== void 0 && this._$Eh.set(a, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const a of i) t.unshift(De(a));
    } else e !== void 0 && t.push(De(e));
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
    return Ft(e, this.constructor.elementStyles), e;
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
    const i = this.constructor.elementProperties.get(e), a = this.constructor._$Eu(e, i);
    if (a !== void 0 && i.reflect === !0) {
      const o = (i.converter?.toAttribute !== void 0 ? i.converter : de).toAttribute(t, i.type);
      this._$Em = e, o == null ? this.removeAttribute(a) : this.setAttribute(a, o), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, a = i._$Eh.get(e);
    if (a !== void 0 && this._$Em !== a) {
      const o = i.getPropertyOptions(a), r = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : de;
      this._$Em = a;
      const d = r.fromAttribute(t, o.type);
      this[a] = d ?? this._$Ej?.get(a) ?? d, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, a = !1, o) {
    if (e !== void 0) {
      const r = this.constructor;
      if (a === !1 && (o = this[e]), i ??= r.getPropertyOptions(e), !((i.hasChanged ?? nt)(o, t) || i.useDefault && i.reflect && o === this._$Ej?.get(e) && !this.hasAttribute(r._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: a, wrapped: o }, r) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, r ?? t ?? this[e]), o !== !0 || r !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), a === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
        for (const [a, o] of this._$Ep) this[a] = o;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [a, o] of i) {
        const { wrapped: r } = o, d = this[a];
        r !== !0 || this._$AL.has(a) || d === void 0 || this.C(a, void 0, o, d);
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
S.elementStyles = [], S.shadowRootOptions = { mode: "open" }, S[D("elementProperties")] = /* @__PURE__ */ new Map(), S[D("finalized")] = /* @__PURE__ */ new Map(), en?.({ ReactiveElement: S }), (X.reactiveElementVersions ??= []).push("2.1.2");
const me = globalThis, Ie = (n) => n, B = me.trustedTypes, Re = B ? B.createPolicy("lit-html", { createHTML: (n) => n }) : void 0, it = "$lit$", $ = `lit$${Math.random().toFixed(9).slice(2)}$`, at = "?" + $, tn = `<${at}>`, z = document, M = () => z.createComment(""), I = (n) => n === null || typeof n != "object" && typeof n != "function", ye = Array.isArray, nn = (n) => ye(n) || typeof n?.[Symbol.iterator] == "function", ae = `[ 	
\f\r]`, C = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, He = /-->/g, Le = />/g, x = RegExp(`>|${ae}(?:([^\\s"'>=/]+)(${ae}*=${ae}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), We = /'/g, Ke = /"/g, ot = /^(?:script|style|textarea|title)$/i, rt = (n) => (e, ...t) => ({ _$litType$: n, strings: e, values: t }), g = rt(1), Ge = rt(2), O = /* @__PURE__ */ Symbol.for("lit-noChange"), p = /* @__PURE__ */ Symbol.for("lit-nothing"), qe = /* @__PURE__ */ new WeakMap(), A = z.createTreeWalker(z, 129);
function st(n, e) {
  if (!ye(n) || !n.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Re !== void 0 ? Re.createHTML(e) : e;
}
const an = (n, e) => {
  const t = n.length - 1, i = [];
  let a, o = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", r = C;
  for (let d = 0; d < t; d++) {
    const s = n[d];
    let c, l, u = -1, f = 0;
    for (; f < s.length && (r.lastIndex = f, l = r.exec(s), l !== null); ) f = r.lastIndex, r === C ? l[1] === "!--" ? r = He : l[1] !== void 0 ? r = Le : l[2] !== void 0 ? (ot.test(l[2]) && (a = RegExp("</" + l[2], "g")), r = x) : l[3] !== void 0 && (r = x) : r === x ? l[0] === ">" ? (r = a ?? C, u = -1) : l[1] === void 0 ? u = -2 : (u = r.lastIndex - l[2].length, c = l[1], r = l[3] === void 0 ? x : l[3] === '"' ? Ke : We) : r === Ke || r === We ? r = x : r === He || r === Le ? r = C : (r = x, a = void 0);
    const m = r === x && n[d + 1].startsWith("/>") ? " " : "";
    o += r === C ? s + tn : u >= 0 ? (i.push(c), s.slice(0, u) + it + s.slice(u) + $ + m) : s + $ + (u === -2 ? d : m);
  }
  return [st(n, o + (n[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class R {
  constructor({ strings: e, _$litType$: t }, i) {
    let a;
    this.parts = [];
    let o = 0, r = 0;
    const d = e.length - 1, s = this.parts, [c, l] = an(e, t);
    if (this.el = R.createElement(c, i), A.currentNode = this.el.content, t === 2 || t === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (a = A.nextNode()) !== null && s.length < d; ) {
      if (a.nodeType === 1) {
        if (a.hasAttributes()) for (const u of a.getAttributeNames()) if (u.endsWith(it)) {
          const f = l[r++], m = a.getAttribute(u).split($), y = /([.?@])?(.*)/.exec(f);
          s.push({ type: 1, index: o, name: y[2], strings: m, ctor: y[1] === "." ? rn : y[1] === "?" ? sn : y[1] === "@" ? cn : Q }), a.removeAttribute(u);
        } else u.startsWith($) && (s.push({ type: 6, index: o }), a.removeAttribute(u));
        if (ot.test(a.tagName)) {
          const u = a.textContent.split($), f = u.length - 1;
          if (f > 0) {
            a.textContent = B ? B.emptyScript : "";
            for (let m = 0; m < f; m++) a.append(u[m], M()), A.nextNode(), s.push({ type: 2, index: ++o });
            a.append(u[f], M());
          }
        }
      } else if (a.nodeType === 8) if (a.data === at) s.push({ type: 2, index: o });
      else {
        let u = -1;
        for (; (u = a.data.indexOf($, u + 1)) !== -1; ) s.push({ type: 7, index: o }), u += $.length - 1;
      }
      o++;
    }
  }
  static createElement(e, t) {
    const i = z.createElement("template");
    return i.innerHTML = e, i;
  }
}
function j(n, e, t = n, i) {
  if (e === O) return e;
  let a = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const o = I(e) ? void 0 : e._$litDirective$;
  return a?.constructor !== o && (a?._$AO?.(!1), o === void 0 ? a = void 0 : (a = new o(n), a._$AT(n, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = a : t._$Cl = a), a !== void 0 && (e = j(n, a._$AS(n, e.values), a, i)), e;
}
class on {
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
    const { el: { content: t }, parts: i } = this._$AD, a = (e?.creationScope ?? z).importNode(t, !0);
    A.currentNode = a;
    let o = A.nextNode(), r = 0, d = 0, s = i[0];
    for (; s !== void 0; ) {
      if (r === s.index) {
        let c;
        s.type === 2 ? c = new H(o, o.nextSibling, this, e) : s.type === 1 ? c = new s.ctor(o, s.name, s.strings, this, e) : s.type === 6 && (c = new dn(o, this, e)), this._$AV.push(c), s = i[++d];
      }
      r !== s?.index && (o = A.nextNode(), r++);
    }
    return A.currentNode = z, a;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class H {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, a) {
    this.type = 2, this._$AH = p, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = a, this._$Cv = a?.isConnected ?? !0;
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
    e = j(this, e, t), I(e) ? e === p || e == null || e === "" ? (this._$AH !== p && this._$AR(), this._$AH = p) : e !== this._$AH && e !== O && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : nn(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== p && I(this._$AH) ? this._$AA.nextSibling.data = e : this.T(z.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, a = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = R.createElement(st(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === a) this._$AH.p(t);
    else {
      const o = new on(a, this), r = o.u(this.options);
      o.p(t), this.T(r), this._$AH = o;
    }
  }
  _$AC(e) {
    let t = qe.get(e.strings);
    return t === void 0 && qe.set(e.strings, t = new R(e)), t;
  }
  k(e) {
    ye(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, a = 0;
    for (const o of e) a === t.length ? t.push(i = new H(this.O(M()), this.O(M()), this, this.options)) : i = t[a], i._$AI(o), a++;
    a < t.length && (this._$AR(i && i._$AB.nextSibling, a), t.length = a);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = Ie(e).nextSibling;
      Ie(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class Q {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, a, o) {
    this.type = 1, this._$AH = p, this._$AN = void 0, this.element = e, this.name = t, this._$AM = a, this.options = o, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = p;
  }
  _$AI(e, t = this, i, a) {
    const o = this.strings;
    let r = !1;
    if (o === void 0) e = j(this, e, t, 0), r = !I(e) || e !== this._$AH && e !== O, r && (this._$AH = e);
    else {
      const d = e;
      let s, c;
      for (e = o[0], s = 0; s < o.length - 1; s++) c = j(this, d[i + s], t, s), c === O && (c = this._$AH[s]), r ||= !I(c) || c !== this._$AH[s], c === p ? e = p : e !== p && (e += (c ?? "") + o[s + 1]), this._$AH[s] = c;
    }
    r && !a && this.j(e);
  }
  j(e) {
    e === p ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class rn extends Q {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === p ? void 0 : e;
  }
}
class sn extends Q {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== p);
  }
}
class cn extends Q {
  constructor(e, t, i, a, o) {
    super(e, t, i, a, o), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = j(this, e, t, 0) ?? p) === O) return;
    const i = this._$AH, a = e === p && i !== p || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, o = e !== p && (i === p || a);
    a && this.element.removeEventListener(this.name, this, i), o && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class dn {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    j(this, e);
  }
}
const ln = me.litHtmlPolyfillSupport;
ln?.(R, H), (me.litHtmlVersions ??= []).push("3.3.3");
const hn = (n, e, t) => {
  const i = t?.renderBefore ?? e;
  let a = i._$litPart$;
  if (a === void 0) {
    const o = t?.renderBefore ?? null;
    i._$litPart$ = a = new H(e.insertBefore(M(), o), o, void 0, t ?? {});
  }
  return a._$AI(n), a;
};
const _e = globalThis;
class U extends S {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = hn(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return O;
  }
}
U._$litElement$ = !0, U.finalized = !0, _e.litElementHydrateSupport?.({ LitElement: U });
const un = _e.litElementPolyfillSupport;
un?.({ LitElement: U });
(_e.litElementVersions ??= []).push("4.2.2");
const ct = {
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
  "widget.watch": "Tracking",
  "widget.watch.heating": "Heating tracking active",
  "widget.watch.cooling": "Cooling tracking active",
  "widget.watch.none": "Nothing tracked",
  "widget.countdown.label": "Next detection",
  "widget.countdown": "in {minutes} min",
  "widget.countdown.of": "in {minutes} min, out of {total} min",
  "widget.countdown.unknown": "pending",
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
  // -- Detection diagram --------------------------------------------------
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
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "The value is outside the accepted range.",
  "error.invalid_type": "This value is not of the expected type.",
  "error.unknown_field": "This setting is not known to the integration.",
  "error.no_config_entry": "No configuration entry owns the settings of this thermostat.",
  "error.no_global_entry": "The global entry does not exist yet. Reload the integration to create it.",
  "error.forbidden": "Only an administrator may change the settings.",
  "error.unknown": "The integration refused the change."
}, gn = {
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
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "La valeur est en dehors de la plage admise.",
  "error.invalid_type": "Cette valeur n'est pas du type attendu.",
  "error.unknown_field": "Ce réglage n'est pas connu de l'intégration.",
  "error.no_config_entry": "Aucune entrée de configuration ne détient les réglages de ce thermostat.",
  "error.no_global_entry": "L'entrée globale n'existe pas encore. Rechargez l'intégration pour la créer.",
  "error.forbidden": "Seul un administrateur peut modifier les réglages.",
  "error.unknown": "L'intégration a refusé la modification."
}, pn = {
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
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "Der Wert liegt außerhalb des zulässigen Bereichs.",
  "error.invalid_type": "Dieser Wert hat nicht den erwarteten Typ.",
  "error.unknown_field": "Diese Einstellung ist der Integration nicht bekannt.",
  "error.no_config_entry": "Kein Konfigurationseintrag besitzt die Einstellungen dieses Thermostats.",
  "error.no_global_entry": "Der globale Eintrag existiert noch nicht. Laden Sie die Integration neu.",
  "error.forbidden": "Nur ein Administrator darf die Einstellungen ändern.",
  "error.unknown": "Die Integration hat die Änderung abgelehnt."
}, fn = {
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
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "Hodnota je mimo povolený rozsah.",
  "error.invalid_type": "Tato hodnota nemá očekávaný typ.",
  "error.unknown_field": "Toto nastavení integrace nezná.",
  "error.no_config_entry": "Žádná konfigurační položka nevlastní nastavení tohoto termostatu.",
  "error.no_global_entry": "Globální položka zatím neexistuje. Znovu načtěte integraci.",
  "error.forbidden": "Nastavení může měnit pouze správce.",
  "error.unknown": "Integrace změnu odmítla."
}, mn = {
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
  // -- Refusals -----------------------------------------------------------
  "error.out_of_range": "Wartość jest poza dozwolonym zakresem.",
  "error.invalid_type": "Ta wartość nie ma oczekiwanego typu.",
  "error.unknown_field": "To ustawienie nie jest znane integracji.",
  "error.no_config_entry": "Żaden wpis konfiguracji nie posiada ustawień tego termostatu.",
  "error.no_global_entry": "Wpis globalny jeszcze nie istnieje. Przeładuj integrację.",
  "error.forbidden": "Tylko administrator może zmieniać ustawienia.",
  "error.unknown": "Integracja odrzuciła zmianę."
}, V = Ct(ct, { fr: gn, de: pn, cs: fn, pl: mn }), h = V.t;
function ee(n) {
  return n in ct;
}
function W(n, e) {
  return ee(n) ? h(n) : h(e);
}
function yn(n) {
  return ee(n) ? h(n) : void 0;
}
const we = class we extends U {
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
    e === void 0 || e === V.language || V.setLanguage(e).then(() => {
      this.requestUpdate();
    });
  }
};
we.properties = {
  hass: { attribute: !1 },
  narrow: { attribute: !1, type: Boolean }
};
let P = we;
const _n = "vtherm_heating_failure_detection/config/get", wn = "vtherm_heating_failure_detection/config/save", vn = "vtherm_heating_failure_detection/config/scope";
async function $n(n, e) {
  return n.callWS({
    type: _n,
    thermostat: e ?? null
  });
}
async function bn(n, e, t) {
  return n.callWS({
    type: wn,
    thermostat: e ?? null,
    values: t
  });
}
async function kn(n, e, t) {
  return n.callWS({
    type: vn,
    thermostat: e,
    scope: t
  });
}
function oe(n) {
  if (typeof n != "object" || n === null)
    return;
  const e = n, t = e.code;
  if (typeof t == "string" && t !== "")
    return t;
  const i = e.data;
  if (typeof i == "object" && i !== null) {
    const a = i.code;
    if (typeof a == "string" && a !== "")
      return a;
  }
}
const Fe = 560, Be = 236, _ = 62, xn = 18, T = 16, q = 132, Ve = T + q + 18;
function An(n) {
  const e = re(n.delay_minutes), t = re(n.temperature_delta);
  if (!(e === void 0 || t === void 0))
    return {
      delayMinutes: e,
      temperatureDelta: t,
      heatingThreshold: re(n.heating_percent_threshold)
    };
}
function zn(n) {
  return n.delayMinutes >= 1 && n.temperatureDelta >= 0;
}
function En(n, e) {
  const t = Math.max(n.delayMinutes * 1.45, 2), i = Math.max(n.temperatureDelta * 1.7, 0.2), a = Fe - _ - xn, o = T + q, r = (y) => _ + y / t * a, d = (y) => o - y / i * q, s = n.delayMinutes, c = n.temperatureDelta, l = r(s), u = [
    { minutes: 0, change: 0 },
    { minutes: s * 0.3, change: c * 0.85 },
    { minutes: s * 0.55, change: c * 1.12 },
    { minutes: t, change: c * 1.35 }
  ], f = [
    { minutes: 0, change: 0 },
    { minutes: s * 0.5, change: c * 0.14 },
    { minutes: s, change: c * 0.22 },
    { minutes: t, change: c * 0.3 }
  ], m = (y) => y.map((E) => `${r(E.minutes)},${d(E.change)}`).join(" ");
  return g`
        <svg
            class="detection"
            viewBox="0 0 ${Fe} ${Be}"
            role="img"
            aria-label=${h("diagram.title")}
        >
            ${Ge`
                <rect
                    class="window"
                    x=${_} y=${T}
                    width=${l - _} height=${q}
                />
                <line class="axis" x1=${_} x2=${_} y1=${T} y2=${o} />
                <line class="axis" x1=${_} x2=${_ + a} y1=${o} y2=${o} />
                <line
                    class="expected"
                    x1=${_} x2=${_ + a}
                    y1=${d(c)} y2=${d(c)}
                />
                <line
                    class="delay"
                    x1=${l} x2=${l}
                    y1=${T} y2=${o}
                />
                <text class="label" x=${_ - 7} y=${d(c) + 3} text-anchor="end">
                    ${Ze(c, e)}
                </text>
                <text class="label" x=${_ - 7} y=${o + 3} text-anchor="end">
                    0
                </text>
                <polyline class="curve working" points=${m(u)} />
                <polyline class="curve failing" points=${m(f)} />
                <circle
                    class="detection"
                    cx=${l} cy=${d(c * 0.22)} r="4"
                />
                <text
                    class="label detection-label"
                    x=${l + 8} y=${d(c * 0.22) - 8}
                >${h("diagram.detection")}</text>
                <text class="label" x=${l} y=${Ve} text-anchor="middle">
                    ${h("diagram.delay", { minutes: Math.round(s) })}
                </text>
                <text class="label" x=${_ + a} y=${Ve} text-anchor="end">
                    ${Math.round(t)} min
                </text>
                <text class="label" x=${_ - 7} y=${T + 10} text-anchor="end">
                    ${h("diagram.axis_change")}
                </text>
            `}
            ${Ge`
                <text
                    class="label"
                    x=${_ + a / 2} y=${Be - 4}
                    text-anchor="middle"
                >${h("diagram.axis_time")}</text>
            `}
        </svg>
        <div class="diagram-legend">
            <span>
                <i class="swatch expected"></i>${h("diagram.expected")}: ${Ze(c, e)}
            </span>
            <span><i class="swatch working"></i>${h("diagram.normal")}</span>
            <span><i class="swatch failing"></i>${h("diagram.failure")}</span>
            <span><i class="swatch window"></i>${h("diagram.window")}</span>
        </div>
        <p class="diagram-note">${h("diagram.note")}</p>
        ${n.heatingThreshold === void 0 ? g`` : g`<p class="diagram-note">
                  ${h("diagram.condition", {
    threshold: Math.round(n.heatingThreshold * 100)
  })}
              </p>`}
    `;
}
function Sn() {
  return g`<p class="diagram-note">${h("diagram.none")}</p>`;
}
function Ze(n, e) {
  return `${Math.round(Math.abs(n) * 100) / 100} ${e}`;
}
function re(n) {
  if (typeof n == "number")
    return Number.isFinite(n) ? n : void 0;
  if (typeof n == "string" && n.trim() !== "") {
    const e = Number(n.trim().replace(",", "."));
    return Number.isFinite(e) ? e : void 0;
  }
}
const Tn = "group.more", dt = [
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
], On = dt.flatMap(
  (n) => n.keys
), jn = "enabled", Pn = [
  "heating_percent_threshold",
  "cooling_percent_threshold",
  "delay_minutes",
  "temperature_delta",
  "activation_template"
];
function Nn(n) {
  const e = new Set(n), t = [];
  for (const a of dt) {
    const o = a.keys.filter((r) => e.has(r));
    o.length > 0 && t.push({ ...a, keys: o });
  }
  const i = n.filter((a) => !On.includes(a));
  return i.length > 0 && t.push({ title: Tn, keys: i }), t;
}
function Cn(n) {
  return `field.${n}`;
}
function Dn(n) {
  const e = `field.${n}.helper`;
  return ee(e) ? e : void 0;
}
function Un(n, e) {
  const t = Cn(n);
  return ee(t) ? e(t) : n;
}
function lt(n) {
  return n === "number" || n === "integer";
}
function Mn(n, e) {
  return Pn.includes(n) ? e[jn] === !1 : !1;
}
function In(n, e) {
  if (lt(n.kind))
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
        options: Rn(n, e)
      };
    case "template":
      return { type: "template", key: n.key };
    case "text":
      return { type: "text", key: n.key };
    default:
      return { type: "text", key: n.key };
  }
}
function Rn(n, e) {
  return (n.options ?? []).map((t) => ({ value: t, label: e(t) }));
}
function Hn(n, e) {
  return It(In(n, e));
}
const Ln = "vtherm_heating_failure_detection", Y = class Y extends P {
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
      return g``;
    if (this._loadError !== void 0)
      return g`<ha-card>
                <div class="card-content"><p class="error">${this._loadError}</p></div>
            </ha-card>`;
    const e = this._payload;
    return e === void 0 ? g`` : e.entry_id === null ? g`<ha-card>
                <div class="card-content">
                    <h2>${h("config.title")}</h2>
                    <p>${h("config.no_entry")}</p>
                </div>
            </ha-card>` : g`
            <ha-card>
                <div class="card-content">
                    <h2>${h("config.title")}</h2>
                    ${this._renderScope(e)} ${this._renderNotice()}
                    ${this._renderFields(e)}
                    ${this._renderDiagram(e)}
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
    const t = e.scope === "global", i = h(
      t ? "config.scope.global" : "config.scope.dedicated"
    );
    return this._isGeneral ? g`
                <h3>${h("config.scope")}</h3>
                <p>${i}</p>
            ` : g`
            <h3>${h("config.scope")}</h3>
            <p>${i}</p>
            ${t ? g`<p>
                      <a href="/config/integrations/integration/${Ln}"
                          >${h("config.scope.open_global")}</a
                      >
                  </p>` : p}
            <p>${h("config.readonly")}</p>
            <div class="actions">
                <button
                    ?disabled=${this._busy}
                    @click=${() => this._toggleScope(e.scope)}
                >
                    ${this._busy ? h("config.scope.pending") : h(
      t ? "config.scope.enable" : "config.scope.disable"
    )}
                </button>
            </div>
            <p>${h("config.scope.immediate")}</p>
        `;
  }
  // -----------------------------------------------------------------
  // Fields
  // -----------------------------------------------------------------
  /** Draw the fields, grouped, in the order the integration sent them. */
  _renderFields(e) {
    const t = new Map(
      e.fields.map((o) => [o.key, o])
    ), i = Nn(e.fields.map((o) => o.key)), a = (o) => g`
            <div class="fields">
                ${o.keys.map((r) => {
      const d = t.get(r);
      return d === void 0 ? p : this._renderField(d);
    })}
            </div>
        `;
    return g`
            ${i.map(
      (o) => o.advanced === !0 ? g`<details class="advanced">
                          <summary>
                              ${h("config.advanced", {
        count: o.keys.length
      })}
                          </summary>
                          ${a(o)}
                      </details>` : g`<h3>${h(o.title)}</h3>${a(o)}`
    )}
        `;
  }
  /** Draw one field with its selector, its helper and its refusal. */
  _renderField(e) {
    const t = this.hass;
    if (t === void 0)
      return g``;
    const i = Dn(e.key), a = this._errors[e.key], o = Mn(e.key, this._draft), r = e.placeholder ?? "";
    return g`
            <div class="field">
                <ha-selector
                    .hass=${t}
                    .selector=${Hn(
      e,
      (d) => yn(`option.${d}`) ?? d
    )}
                    .value=${this._draft[e.key]}
                    .label=${Un(e.key, h)}
                    .helper=${i === void 0 ? "" : h(i)}
                    .placeholder=${r}
                    .disabled=${this._readOnly || this._busy || o}
                    @value-changed=${(d) => this._onFieldChanged(e, d)}
                ></ha-selector>
                ${a === void 0 ? p : g`<div class="error">
                          ${W(`error.${a}`, "error.unknown")}
                      </div>`}
            </div>
        `;
  }
  /**
   * Draw the window of the detection from the current draft.
   *
   * The picture follows the draft rather than the saved values, so the user
   * sees the effect of an edit before saving it. The temperature unit is read
   * from the field that carries one, and falls back to the unit of the
   * installation.
   */
  _renderDiagram(e) {
    const t = An(this._draft), i = e.fields.find((a) => a.key === "temperature_delta")?.unit ?? this.hass?.config?.unit_system?.temperature ?? "°C";
    return g`
            <h3>${h("diagram.title")}</h3>
            <div class="diagram">
                ${t === void 0 || !zn(t) ? Sn() : En(t, i)}
            </div>
        `;
  }
  /** Record a change in the draft. Nothing is written before the save action. */
  _onFieldChanged(e, t) {
    if (t.stopPropagation(), this._draft = {
      ...this._draft,
      [e.key]: Wn(e, t.detail.value)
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
    return e === void 0 ? p : g`<div class="notice ${e.kind}">${e.text}</div>`;
  }
  /** The actions of the card: discard, then save. */
  _renderActions() {
    const e = !this._readOnly && this._dirty && !this._busy;
    return g`
            <div class="card-actions actions">
                <button
                    ?disabled=${!this._dirty || this._busy}
                    @click=${() => this._discard()}
                >
                    ${h("config.discard")}
                </button>
                <button
                    class="primary"
                    ?disabled=${!e}
                    @click=${() => this._save()}
                >
                    ${this._busy ? h("config.saving") : h("config.save")}
                </button>
            </div>
            ${this._dirty ? g`<p>${h("config.dirty")}</p>` : p}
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
          await $n(
            e,
            this._isGeneral ? void 0 : this.thermostatId
          )
        );
      } catch (t) {
        this._loadError = W(
          `error.${oe(t) ?? ""}`,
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
        const i = await bn(
          e,
          this._isGeneral ? void 0 : this.thermostatId,
          t
        );
        i.saved ? (this._apply(i), this._notice = { kind: "success", text: h("config.saved") }) : (this._payload = i, this._errors = i.errors);
      } catch (i) {
        this._notice = {
          kind: "error",
          text: W(
            `error.${oe(i) ?? ""}`,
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
      this._apply(await kn(t, this.thermostatId, i));
    } catch (a) {
      this._notice = {
        kind: "error",
        text: W(
          `error.${oe(a) ?? ""}`,
          "error.unknown"
        )
      };
    } finally {
      this._busy = !1, this.requestUpdate();
    }
  }
};
Y.properties = {
  ...P.properties,
  thermostatId: { attribute: !1, type: String }
}, Y.styles = tt`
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
let le = Y;
function Wn(n, e) {
  if (!lt(n.kind))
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
const Kn = "heating_failure_state", Gn = "heating_failure_detection_manager", qn = "heating_failure_state", Fn = "cooling_failure_state", ht = "heating_tracking", ut = "cooling_tracking", Bn = "detection_delay_min";
function gt(n, e) {
  try {
    return Ut(n, e);
  } catch {
    return {
      deviceId: void 0,
      entities: [],
      climate: void 0,
      byKey: {}
    };
  }
}
function Vn(n, e) {
  return gt(n, e).climate;
}
function Zn(n, e) {
  return gt(n, e).byKey[Kn];
}
function he(n, e) {
  return e === "" ? !1 : Zn(n, e) !== void 0;
}
function L(n, e) {
  const t = Vn(n, e);
  if (t === void 0)
    return;
  const a = n.states[t]?.attributes?.[Gn];
  if (!(typeof a != "object" || a === null))
    return a;
}
function Ye(n, e) {
  const t = n?.[e];
  return typeof t == "string" ? t : void 0;
}
function Yn(n, e) {
  const t = L(n, e);
  return t === void 0 ? "unconfigured" : Ye(t, qn) === "on" ? "heating" : Ye(t, Fn) === "on" ? "cooling" : "healthy";
}
const Je = {
  isTracking: !1,
  remainingMinutes: void 0,
  elapsedMinutes: void 0
};
function ue(n, e) {
  const t = n?.[e];
  return typeof t == "number" && Number.isFinite(t) ? t : void 0;
}
function Z(n, e) {
  const t = n?.[e];
  if (typeof t != "object" || t === null)
    return Je;
  const i = t;
  return i.is_tracking !== !0 ? Je : {
    isTracking: !0,
    remainingMinutes: ue(i, "remaining_time_min"),
    elapsedMinutes: ue(i, "elapsed_time_min")
  };
}
function Jn(n, e) {
  return Z(
    L(n, e),
    ht
  );
}
function Xn(n, e) {
  return Z(
    L(n, e),
    ut
  );
}
function Qn(n, e) {
  const t = Jn(n, e);
  return t.isTracking ? t : Xn(n, e);
}
function ei(n, e) {
  const t = L(n, e);
  return t === void 0 ? "none" : Z(t, ht).isTracking ? "heating" : Z(t, ut).isTracking ? "cooling" : "none";
}
function ti(n, e) {
  return ue(L(n, e), Bn);
}
const ni = {
  heating: "widget.heating",
  cooling: "widget.cooling",
  healthy: "widget.healthy",
  unconfigured: "widget.unconfigured"
}, ii = {
  heating: "mdi:radiator-off",
  cooling: "mdi:snowflake-off",
  healthy: "mdi:radiator",
  unconfigured: "mdi:help-circle-outline"
}, ai = {
  heating: "widget.watch.heating",
  cooling: "widget.watch.cooling",
  none: "widget.watch.none"
}, J = class J extends P {
  constructor() {
    super(), this.thermostatId = "";
  }
  render() {
    const e = this.hass;
    if (e === void 0 || this.thermostatId === "")
      return g``;
    if (!he(e, this.thermostatId))
      return g`<p class="state unconfigured">
                ${h("widget.unconfigured")}
            </p>`;
    const t = Yn(e, this.thermostatId), i = ei(e, this.thermostatId);
    return g`
            <h2>${h("widget.title")}</h2>
            ${this._renderState(t)}
            <dl>
                ${this._entry(
      h("widget.heating"),
      this._marker(t === "heating")
    )}
                ${this._entry(
      h("widget.cooling"),
      this._marker(t === "cooling")
    )}
                ${this._entry(h("widget.watch"), h(ai[i]))}
                ${this._renderCountdown(i)}
            </dl>
        `;
  }
  /** The headline of the state, with its icon and its severity. */
  _renderState(e) {
    return g`
            <p class="state ${e === "healthy" ? "healthy" : "problem"}">
                <ha-icon icon=${ii[e]}></ha-icon>
                <span>${h(ni[e])}</span>
            </p>
        `;
  }
  /** A failure marker: active or absent, never a healthy claim on its own. */
  _marker(e) {
    return h(e ? "widget.active" : "widget.inactive");
  }
  /**
   * The time left before the next detection, when a period is running.
   *
   * The row is omitted rather than shown empty when nothing is watched: a
   * "—" would suggest a delay that is not counting, while the absence says
   * plainly that no verdict is pending.
   */
  _renderCountdown(e) {
    const t = this.hass;
    if (e === "none" || t === void 0)
      return p;
    const a = Qn(t, this.thermostatId).remainingMinutes, o = ti(t, this.thermostatId), r = a === void 0 ? h("widget.countdown.unknown") : o === void 0 ? h("widget.countdown", {
      minutes: se(a)
    }) : h("widget.countdown.of", {
      minutes: se(a),
      total: se(o)
    });
    return g`${this._entry(h("widget.countdown.label"), r)}`;
  }
  /** One label-value pair. */
  _entry(e, t) {
    return g`
            <dt>${e}</dt>
            <dd>${t}</dd>
        `;
  }
};
J.properties = {
  ...P.properties,
  thermostatId: { attribute: !1, type: String }
}, J.styles = tt`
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
let ge = J;
function se(n) {
  return Math.max(1, Math.round(n));
}
const K = "vtherm_heating_failure_detection";
function pt(n, e) {
  customElements.get(n) === void 0 && customElements.define(n, e);
}
pt("vtherm-heating-failure-widget", ge);
pt("vtherm-heating-failure-config", le);
Gt();
Ot({
  id: K,
  translations: V,
  contributions: {
    thermostat_widget: [
      {
        id: `${K}.widget.failure_state`,
        component: "vtherm-heating-failure-widget",
        size: { columns: 1, rows: 2 },
        placement: { last: !0 },
        // The failure sensor exists only for a covered thermostat, so
        // the condition is exact without reading the configuration.
        visible: ({ hass: n, thermostatId: e }) => he(n, e)
      }
    ],
    thermostat_config: [
      {
        id: `${K}.tab.settings`,
        title: "contribution.card.title",
        icon: "mdi:radiator-off",
        component: "vtherm-heating-failure-config",
        group: Se.features,
        placement: { last: !0 },
        // The card owns its cycle: the dashboard's draft cannot save our
        // fields, so it must draw no save bar of its own.
        save_actions: "component",
        visible: ({ hass: n, thermostatId: e }) => he(n, e)
      }
    ],
    general_config: [
      {
        id: `${K}.tab.global`,
        title: "contribution.card.title",
        icon: "mdi:radiator-off",
        component: "vtherm-heating-failure-config",
        group: Se.features,
        placement: { last: !0 },
        save_actions: "component"
      }
    ]
  }
});
