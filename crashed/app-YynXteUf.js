var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
function flatHooks(configHooks, hooks = {}, parentName) {
  for (const key in configHooks) {
    const subHook = configHooks[key];
    const name = parentName ? `${parentName}:${key}` : key;
    if (typeof subHook === "object" && subHook !== null) {
      flatHooks(subHook, hooks, name);
    } else if (typeof subHook === "function") {
      hooks[name] = subHook;
    }
  }
  return hooks;
}
const defaultTask = { run: (function_) => function_() };
const _createTask = () => defaultTask;
const createTask = typeof console.createTask !== "undefined" ? console.createTask : _createTask;
function serialTaskCaller(hooks, args) {
  const name = args.shift();
  const task = createTask(name);
  return hooks.reduce(
    (promise, hookFunction) => promise.then(() => task.run(() => hookFunction(...args))),
    Promise.resolve()
  );
}
function parallelTaskCaller(hooks, args) {
  const name = args.shift();
  const task = createTask(name);
  return Promise.all(hooks.map((hook) => task.run(() => hook(...args))));
}
function callEachWith(callbacks, arg0) {
  for (const callback of [...callbacks]) {
    callback(arg0);
  }
}
class Hookable {
  constructor() {
    this._hooks = {};
    this._before = void 0;
    this._after = void 0;
    this._deprecatedMessages = void 0;
    this._deprecatedHooks = {};
    this.hook = this.hook.bind(this);
    this.callHook = this.callHook.bind(this);
    this.callHookWith = this.callHookWith.bind(this);
  }
  hook(name, function_, options = {}) {
    if (!name || typeof function_ !== "function") {
      return () => {
      };
    }
    const originalName = name;
    let dep;
    while (this._deprecatedHooks[name]) {
      dep = this._deprecatedHooks[name];
      name = dep.to;
    }
    if (dep && !options.allowDeprecated) {
      let message = dep.message;
      if (!message) {
        message = `${originalName} hook has been deprecated` + (dep.to ? `, please use ${dep.to}` : "");
      }
      if (!this._deprecatedMessages) {
        this._deprecatedMessages = /* @__PURE__ */ new Set();
      }
      if (!this._deprecatedMessages.has(message)) {
        console.warn(message);
        this._deprecatedMessages.add(message);
      }
    }
    if (!function_.name) {
      try {
        Object.defineProperty(function_, "name", {
          get: () => "_" + name.replace(/\W+/g, "_") + "_hook_cb",
          configurable: true
        });
      } catch {
      }
    }
    this._hooks[name] = this._hooks[name] || [];
    this._hooks[name].push(function_);
    return () => {
      if (function_) {
        this.removeHook(name, function_);
        function_ = void 0;
      }
    };
  }
  hookOnce(name, function_) {
    let _unreg;
    let _function = (...arguments_) => {
      if (typeof _unreg === "function") {
        _unreg();
      }
      _unreg = void 0;
      _function = void 0;
      return function_(...arguments_);
    };
    _unreg = this.hook(name, _function);
    return _unreg;
  }
  removeHook(name, function_) {
    if (this._hooks[name]) {
      const index = this._hooks[name].indexOf(function_);
      if (index !== -1) {
        this._hooks[name].splice(index, 1);
      }
      if (this._hooks[name].length === 0) {
        delete this._hooks[name];
      }
    }
  }
  deprecateHook(name, deprecated) {
    this._deprecatedHooks[name] = typeof deprecated === "string" ? { to: deprecated } : deprecated;
    const _hooks = this._hooks[name] || [];
    delete this._hooks[name];
    for (const hook of _hooks) {
      this.hook(name, hook);
    }
  }
  deprecateHooks(deprecatedHooks) {
    Object.assign(this._deprecatedHooks, deprecatedHooks);
    for (const name in deprecatedHooks) {
      this.deprecateHook(name, deprecatedHooks[name]);
    }
  }
  addHooks(configHooks) {
    const hooks = flatHooks(configHooks);
    const removeFns = Object.keys(hooks).map(
      (key) => this.hook(key, hooks[key])
    );
    return () => {
      for (const unreg of removeFns.splice(0, removeFns.length)) {
        unreg();
      }
    };
  }
  removeHooks(configHooks) {
    const hooks = flatHooks(configHooks);
    for (const key in hooks) {
      this.removeHook(key, hooks[key]);
    }
  }
  removeAllHooks() {
    for (const key in this._hooks) {
      delete this._hooks[key];
    }
  }
  callHook(name, ...arguments_) {
    arguments_.unshift(name);
    return this.callHookWith(serialTaskCaller, name, ...arguments_);
  }
  callHookParallel(name, ...arguments_) {
    arguments_.unshift(name);
    return this.callHookWith(parallelTaskCaller, name, ...arguments_);
  }
  callHookWith(caller, name, ...arguments_) {
    const event = this._before || this._after ? { name, args: arguments_, context: {} } : void 0;
    if (this._before) {
      callEachWith(this._before, event);
    }
    const result = caller(
      name in this._hooks ? [...this._hooks[name]] : [],
      arguments_
    );
    if (result instanceof Promise) {
      return result.finally(() => {
        if (this._after && event) {
          callEachWith(this._after, event);
        }
      });
    }
    if (this._after && event) {
      callEachWith(this._after, event);
    }
    return result;
  }
  beforeEach(function_) {
    this._before = this._before || [];
    this._before.push(function_);
    return () => {
      if (this._before !== void 0) {
        const index = this._before.indexOf(function_);
        if (index !== -1) {
          this._before.splice(index, 1);
        }
      }
    };
  }
  afterEach(function_) {
    this._after = this._after || [];
    this._after.push(function_);
    return () => {
      if (this._after !== void 0) {
        const index = this._after.indexOf(function_);
        if (index !== -1) {
          this._after.splice(index, 1);
        }
      }
    };
  }
}
function createHooks() {
  return new Hookable();
}
const DupeableTags = /* @__PURE__ */ new Set(["link", "style", "script", "noscript"]);
const TagsWithInnerContent = /* @__PURE__ */ new Set(["title", "titleTemplate", "script", "style", "noscript"]);
const HasElementTags = /* @__PURE__ */ new Set([
  "base",
  "meta",
  "link",
  "style",
  "script",
  "noscript"
]);
const ValidHeadTags = /* @__PURE__ */ new Set([
  "title",
  "base",
  "htmlAttrs",
  "bodyAttrs",
  "meta",
  "link",
  "style",
  "script",
  "noscript"
]);
const UniqueTags = /* @__PURE__ */ new Set(["base", "title", "titleTemplate", "bodyAttrs", "htmlAttrs", "templateParams"]);
const TagConfigKeys = /* @__PURE__ */ new Set(["key", "tagPosition", "tagPriority", "tagDuplicateStrategy", "innerHTML", "textContent", "processTemplateParams"]);
const UsesMergeStrategy = /* @__PURE__ */ new Set(["templateParams", "htmlAttrs", "bodyAttrs"]);
const MetaTagsArrayable = /* @__PURE__ */ new Set([
  "theme-color",
  "google-site-verification",
  "og",
  "article",
  "book",
  "profile",
  "twitter",
  "author"
]);
const allowedMetaProperties = ["name", "property", "http-equiv"];
const StandardSingleMetaTags = /* @__PURE__ */ new Set([
  "viewport",
  "description",
  "keywords",
  "robots"
]);
function isMetaArrayDupeKey(v) {
  const parts = v.split(":");
  if (!parts.length)
    return false;
  return MetaTagsArrayable.has(parts[1]);
}
function dedupeKey(tag) {
  const { props, tag: name } = tag;
  if (UniqueTags.has(name))
    return name;
  if (name === "link" && props.rel === "canonical")
    return "canonical";
  if (props.charset)
    return "charset";
  if (tag.tag === "meta") {
    for (const n of allowedMetaProperties) {
      if (props[n] !== void 0) {
        const propValue = props[n];
        const isStructured = propValue.includes(":");
        const isStandardSingle = StandardSingleMetaTags.has(propValue);
        const shouldAlwaysDedupe = isStructured || isStandardSingle;
        const keyPart = !shouldAlwaysDedupe && tag.key ? `:key:${tag.key}` : "";
        return `${name}:${propValue}${keyPart}`;
      }
    }
  }
  if (tag.key) {
    return `${name}:key:${tag.key}`;
  }
  if (props.id) {
    return `${name}:id:${props.id}`;
  }
  if (TagsWithInnerContent.has(name)) {
    const v = tag.textContent || tag.innerHTML;
    if (v) {
      return `${name}:content:${v}`;
    }
  }
}
function hashTag(tag) {
  const dedupe = tag._h || tag._d;
  if (dedupe)
    return dedupe;
  const inner = tag.textContent || tag.innerHTML;
  if (inner)
    return inner;
  return `${tag.tag}:${Object.entries(tag.props).map(([k, v]) => `${k}:${String(v)}`).join(",")}`;
}
function walkResolver(val, resolve2, key) {
  const type = typeof val;
  if (type === "function") {
    if (!key || key !== "titleTemplate" && !(key[0] === "o" && key[1] === "n")) {
      val = val();
    }
  }
  let v;
  if (resolve2) {
    v = resolve2(key, val);
  }
  if (Array.isArray(v)) {
    return v.map((r) => walkResolver(r, resolve2));
  }
  if ((v == null ? void 0 : v.constructor) === Object) {
    const next = {};
    for (const key2 of Object.keys(v)) {
      next[key2] = walkResolver(v[key2], resolve2, key2);
    }
    return next;
  }
  return v;
}
function normalizeStyleClassProps(key, value) {
  const store = key === "style" ? /* @__PURE__ */ new Map() : /* @__PURE__ */ new Set();
  function processValue(rawValue) {
    const value2 = rawValue.trim();
    if (!value2)
      return;
    if (key === "style") {
      const [k, ...v] = value2.split(":").map((s) => s.trim());
      if (k && v.length)
        store.set(k, v.join(":"));
    } else {
      value2.split(" ").filter(Boolean).forEach((c) => store.add(c));
    }
  }
  if (typeof value === "string") {
    key === "style" ? value.split(";").forEach(processValue) : processValue(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => processValue(item));
  } else if (value && typeof value === "object") {
    Object.entries(value).forEach(([k, v]) => {
      if (v && v !== "false") {
        key === "style" ? store.set(k.trim(), v) : processValue(k);
      }
    });
  }
  return store;
}
function normalizeProps(tag, input) {
  tag.props = tag.props || {};
  if (!input) {
    return tag;
  }
  Object.entries(input).forEach(([key, value]) => {
    if (value === null) {
      tag.props[key] = null;
      return;
    }
    if (key === "class" || key === "style") {
      tag.props[key] = normalizeStyleClassProps(key, value);
      return;
    }
    if (TagConfigKeys.has(key)) {
      if (["textContent", "innerHTML"].includes(key) && typeof value === "object") {
        let type = input.type;
        if (!input.type) {
          type = "application/json";
        }
        if (!(type == null ? void 0 : type.endsWith("json")) && type !== "speculationrules") {
          return;
        }
        input.type = type;
        tag.props.type = type;
        tag[key] = JSON.stringify(value);
      } else {
        tag[key] = value;
      }
      return;
    }
    const strValue = String(value);
    const isDataKey = key.startsWith("data-");
    if (strValue === "true" || strValue === "") {
      tag.props[key] = isDataKey ? strValue : true;
    } else if (!value && isDataKey && strValue === "false") {
      tag.props[key] = "false";
    } else if (value !== void 0) {
      tag.props[key] = value;
    }
  });
  return tag;
}
function normalizeTag(tagName, _input) {
  const input = typeof _input === "object" && typeof _input !== "function" ? _input : { [tagName === "script" || tagName === "noscript" || tagName === "style" ? "innerHTML" : "textContent"]: _input };
  const tag = normalizeProps({ tag: tagName, props: {} }, input);
  if (tag.key && DupeableTags.has(tag.tag)) {
    tag.props["data-hid"] = tag._h = tag.key;
  }
  if (tag.tag === "script" && typeof tag.innerHTML === "object") {
    tag.innerHTML = JSON.stringify(tag.innerHTML);
    tag.props.type = tag.props.type || "application/json";
  }
  return Array.isArray(tag.props.content) ? tag.props.content.map((v) => ({ ...tag, props: { ...tag.props, content: v } })) : tag;
}
function normalizeEntryToTags(input, propResolvers) {
  if (!input) {
    return [];
  }
  if (typeof input === "function") {
    input = input();
  }
  const resolvers = (key, val) => {
    for (let i = 0; i < propResolvers.length; i++) {
      val = propResolvers[i](key, val);
    }
    return val;
  };
  input = resolvers(void 0, input);
  const tags = [];
  input = walkResolver(input, resolvers);
  Object.entries(input || {}).forEach(([key, value]) => {
    if (value === void 0)
      return;
    for (const v of Array.isArray(value) ? value : [value])
      tags.push(normalizeTag(key, v));
  });
  return tags.flat();
}
const sortTags = (a, b) => a._w === b._w ? a._p - b._p : a._w - b._w;
const TAG_WEIGHTS = {
  base: -10,
  title: 10
};
const TAG_ALIASES = {
  critical: -8,
  high: -1,
  low: 2
};
const WEIGHT_MAP = {
  meta: {
    "content-security-policy": -30,
    "charset": -20,
    "viewport": -15
  },
  link: {
    "preconnect": 20,
    "stylesheet": 60,
    "preload": 70,
    "modulepreload": 70,
    "prefetch": 90,
    "dns-prefetch": 90,
    "prerender": 90
  },
  script: {
    async: 30,
    defer: 80,
    sync: 50
  },
  style: {
    imported: 40,
    sync: 60
  }
};
const ImportStyleRe = /@import/;
const isTruthy = (val) => val === "" || val === true;
function tagWeight(head, tag) {
  var _a;
  if (typeof tag.tagPriority === "number")
    return tag.tagPriority;
  let weight = 100;
  const offset = TAG_ALIASES[tag.tagPriority] || 0;
  const weightMap = head.resolvedOptions.disableCapoSorting ? {
    link: {},
    script: {},
    style: {}
  } : WEIGHT_MAP;
  if (tag.tag in TAG_WEIGHTS) {
    weight = TAG_WEIGHTS[tag.tag];
  } else if (tag.tag === "meta") {
    const metaType = tag.props["http-equiv"] === "content-security-policy" ? "content-security-policy" : tag.props.charset ? "charset" : tag.props.name === "viewport" ? "viewport" : null;
    if (metaType)
      weight = WEIGHT_MAP.meta[metaType];
  } else if (tag.tag === "link" && tag.props.rel) {
    weight = weightMap.link[tag.props.rel];
  } else if (tag.tag === "script") {
    if (isTruthy(tag.props.async)) {
      weight = weightMap.script.async;
    } else if (tag.props.src && !isTruthy(tag.props.defer) && !isTruthy(tag.props.async) && tag.props.type !== "module" && !((_a = tag.props.type) == null ? void 0 : _a.endsWith("json"))) {
      weight = weightMap.script.sync;
    } else if (isTruthy(tag.props.defer) && tag.props.src && !isTruthy(tag.props.async)) {
      weight = weightMap.script.defer;
    }
  } else if (tag.tag === "style") {
    weight = tag.innerHTML && ImportStyleRe.test(tag.innerHTML) ? weightMap.style.imported : weightMap.style.sync;
  }
  return (weight || 100) + offset;
}
function registerPlugin(head, p2) {
  const plugin = typeof p2 === "function" ? p2(head) : p2;
  const key = plugin.key || String(head.plugins.size + 1);
  const exists = head.plugins.get(key);
  if (!exists) {
    head.plugins.set(key, plugin);
    head.hooks.addHooks(plugin.hooks || {});
  }
}
// @__NO_SIDE_EFFECTS__
function createUnhead(resolvedOptions = {}) {
  var _a;
  const hooks = createHooks();
  hooks.addHooks(resolvedOptions.hooks || {});
  const ssr = !resolvedOptions.document;
  const entries = /* @__PURE__ */ new Map();
  const plugins = /* @__PURE__ */ new Map();
  const normalizeQueue = [];
  const head = {
    _entryCount: 1,
    // 0 is reserved for internal use
    plugins,
    dirty: false,
    resolvedOptions,
    hooks,
    ssr,
    entries,
    headEntries() {
      return [...entries.values()];
    },
    use: (p2) => registerPlugin(head, p2),
    push(input, _options) {
      const options = { ..._options || {} };
      delete options.head;
      const _i = options._index ?? head._entryCount++;
      const inst = { _i, input, options };
      const _ = {
        _poll(rm = false) {
          head.dirty = true;
          !rm && normalizeQueue.push(_i);
          hooks.callHook("entries:updated", head);
        },
        dispose() {
          if (entries.delete(_i)) {
            _._poll(true);
          }
        },
        // a patch is the same as creating a new entry, just a nice DX
        patch(input2) {
          if (!options.mode || options.mode === "server" && ssr || options.mode === "client" && !ssr) {
            inst.input = input2;
            entries.set(_i, inst);
            _._poll();
          }
        }
      };
      _.patch(input);
      return _;
    },
    async resolveTags() {
      var _a2;
      const ctx = {
        tagMap: /* @__PURE__ */ new Map(),
        tags: [],
        entries: [...head.entries.values()]
      };
      await hooks.callHook("entries:resolve", ctx);
      while (normalizeQueue.length) {
        const i = normalizeQueue.shift();
        const e = entries.get(i);
        if (e) {
          const normalizeCtx = {
            tags: normalizeEntryToTags(e.input, resolvedOptions.propResolvers || []).map((t) => Object.assign(t, e.options)),
            entry: e
          };
          await hooks.callHook("entries:normalize", normalizeCtx);
          e._tags = normalizeCtx.tags.map((t, i2) => {
            t._w = tagWeight(head, t);
            t._p = (e._i << 10) + i2;
            t._d = dedupeKey(t);
            return t;
          });
        }
      }
      let hasFlatMeta = false;
      ctx.entries.flatMap((e) => (e._tags || []).map((t) => ({ ...t, props: { ...t.props } }))).sort(sortTags).reduce((acc, next) => {
        const k = String(next._d || next._p);
        if (!acc.has(k))
          return acc.set(k, next);
        const prev = acc.get(k);
        const strategy = (next == null ? void 0 : next.tagDuplicateStrategy) || (UsesMergeStrategy.has(next.tag) ? "merge" : null) || (next.key && next.key === prev.key ? "merge" : null);
        if (strategy === "merge") {
          const newProps = { ...prev.props };
          Object.entries(next.props).forEach(([p2, v]) => (
            // @ts-expect-error untyped
            newProps[p2] = p2 === "style" ? new Map([...prev.props.style || /* @__PURE__ */ new Map(), ...v]) : p2 === "class" ? /* @__PURE__ */ new Set([...prev.props.class || /* @__PURE__ */ new Set(), ...v]) : v
          ));
          acc.set(k, { ...next, props: newProps });
        } else if (next._p >> 10 === prev._p >> 10 && next.tag === "meta" && isMetaArrayDupeKey(k)) {
          acc.set(k, Object.assign([...Array.isArray(prev) ? prev : [prev], next], next));
          hasFlatMeta = true;
        } else if (next._w === prev._w ? next._p > prev._p : (next == null ? void 0 : next._w) < (prev == null ? void 0 : prev._w)) {
          acc.set(k, next);
        }
        return acc;
      }, ctx.tagMap);
      const title = ctx.tagMap.get("title");
      const titleTemplate = ctx.tagMap.get("titleTemplate");
      head._title = title == null ? void 0 : title.textContent;
      if (titleTemplate) {
        const titleTemplateFn = titleTemplate == null ? void 0 : titleTemplate.textContent;
        head._titleTemplate = titleTemplateFn;
        if (titleTemplateFn) {
          let newTitle = typeof titleTemplateFn === "function" ? titleTemplateFn(title == null ? void 0 : title.textContent) : titleTemplateFn;
          if (typeof newTitle === "string" && !head.plugins.has("template-params")) {
            newTitle = newTitle.replace("%s", (title == null ? void 0 : title.textContent) || "");
          }
          if (title) {
            newTitle === null ? ctx.tagMap.delete("title") : ctx.tagMap.set("title", { ...title, textContent: newTitle });
          } else {
            titleTemplate.tag = "title";
            titleTemplate.textContent = newTitle;
          }
        }
      }
      ctx.tags = Array.from(ctx.tagMap.values());
      if (hasFlatMeta) {
        ctx.tags = ctx.tags.flat().sort(sortTags);
      }
      await hooks.callHook("tags:beforeResolve", ctx);
      await hooks.callHook("tags:resolve", ctx);
      await hooks.callHook("tags:afterResolve", ctx);
      const finalTags = [];
      for (const t of ctx.tags) {
        const { innerHTML, tag, props } = t;
        if (!ValidHeadTags.has(tag)) {
          continue;
        }
        if (Object.keys(props).length === 0 && !t.innerHTML && !t.textContent) {
          continue;
        }
        if (tag === "meta" && !props.content && !props["http-equiv"] && !props.charset) {
          continue;
        }
        if (tag === "script" && innerHTML) {
          if ((_a2 = props.type) == null ? void 0 : _a2.endsWith("json")) {
            const v = typeof innerHTML === "string" ? innerHTML : JSON.stringify(innerHTML);
            t.innerHTML = v.replace(/</g, "\\u003C");
          } else if (typeof innerHTML === "string") {
            t.innerHTML = innerHTML.replace(new RegExp(`</${tag}`, "g"), `<\\/${tag}`);
          }
          t._d = dedupeKey(t);
        }
        finalTags.push(t);
      }
      return finalTags;
    }
  };
  ((resolvedOptions == null ? void 0 : resolvedOptions.plugins) || []).forEach((p2) => registerPlugin(head, p2));
  head.hooks.callHook("init", head);
  (_a = resolvedOptions.init) == null ? void 0 : _a.forEach((e) => e && head.push(e));
  return head;
}
async function renderDOMHead(head, options = {}) {
  const dom = options.document || head.resolvedOptions.document;
  if (!dom || !head.dirty)
    return;
  const beforeRenderCtx = { shouldRender: true, tags: [] };
  await head.hooks.callHook("dom:beforeRender", beforeRenderCtx);
  if (!beforeRenderCtx.shouldRender)
    return;
  if (head._domUpdatePromise) {
    return head._domUpdatePromise;
  }
  head._domUpdatePromise = new Promise(async (resolve2) => {
    var _a;
    const dupeKeyCounter = /* @__PURE__ */ new Map();
    const resolveTagPromise = new Promise((resolve22) => {
      head.resolveTags().then((tags2) => {
        resolve22(
          tags2.map((tag) => {
            const count = dupeKeyCounter.get(tag._d) || 0;
            const res = {
              tag,
              id: (count ? `${tag._d}:${count}` : tag._d) || hashTag(tag),
              shouldRender: true
            };
            if (tag._d && isMetaArrayDupeKey(tag._d)) {
              dupeKeyCounter.set(tag._d, count + 1);
            }
            return res;
          })
        );
      });
    });
    let state = head._dom;
    if (!state) {
      state = {
        title: dom.title,
        elMap: (/* @__PURE__ */ new Map()).set("htmlAttrs", dom.documentElement).set("bodyAttrs", dom.body)
      };
      for (const key of ["body", "head"]) {
        const children = (_a = dom[key]) == null ? void 0 : _a.children;
        for (const c of children) {
          const tag = c.tagName.toLowerCase();
          if (!HasElementTags.has(tag)) {
            continue;
          }
          const next = normalizeProps({ tag, props: {} }, {
            innerHTML: c.innerHTML,
            ...c.getAttributeNames().reduce((props, name) => {
              props[name] = c.getAttribute(name);
              return props;
            }, {}) || {}
          });
          next.key = c.getAttribute("data-hid") || void 0;
          next._d = dedupeKey(next) || hashTag(next);
          if (state.elMap.has(next._d)) {
            let count = 1;
            let k = next._d;
            while (state.elMap.has(k)) {
              k = `${next._d}:${count++}`;
            }
            state.elMap.set(k, c);
          } else {
            state.elMap.set(next._d, c);
          }
        }
      }
    }
    state.pendingSideEffects = { ...state.sideEffects };
    state.sideEffects = {};
    function track2(id, scope, fn) {
      const k = `${id}:${scope}`;
      state.sideEffects[k] = fn;
      delete state.pendingSideEffects[k];
    }
    function trackCtx({ id, $el, tag }) {
      const isAttrTag = tag.tag.endsWith("Attrs");
      state.elMap.set(id, $el);
      if (!isAttrTag) {
        if (tag.textContent && tag.textContent !== $el.textContent) {
          $el.textContent = tag.textContent;
        }
        if (tag.innerHTML && tag.innerHTML !== $el.innerHTML) {
          $el.innerHTML = tag.innerHTML;
        }
        track2(id, "el", () => {
          $el == null ? void 0 : $el.remove();
          state.elMap.delete(id);
        });
      }
      for (const k in tag.props) {
        if (!Object.prototype.hasOwnProperty.call(tag.props, k))
          continue;
        const value = tag.props[k];
        if (k.startsWith("on") && typeof value === "function") {
          const dataset = $el == null ? void 0 : $el.dataset;
          if (dataset && dataset[`${k}fired`]) {
            const ek = k.slice(0, -5);
            value.call($el, new Event(ek.substring(2)));
          }
          if ($el.getAttribute(`data-${k}`) !== "") {
            (tag.tag === "bodyAttrs" ? dom.defaultView : $el).addEventListener(
              // onload -> load
              k.substring(2),
              value.bind($el)
            );
            $el.setAttribute(`data-${k}`, "");
          }
          continue;
        }
        const ck = `attr:${k}`;
        if (k === "class") {
          if (!value) {
            continue;
          }
          for (const c of value) {
            isAttrTag && track2(id, `${ck}:${c}`, () => $el.classList.remove(c));
            !$el.classList.contains(c) && $el.classList.add(c);
          }
        } else if (k === "style") {
          if (!value) {
            continue;
          }
          for (const [k2, v] of value) {
            track2(id, `${ck}:${k2}`, () => {
              $el.style.removeProperty(k2);
            });
            $el.style.setProperty(k2, v);
          }
        } else if (value !== false && value !== null) {
          $el.getAttribute(k) !== value && $el.setAttribute(k, value === true ? "" : String(value));
          isAttrTag && track2(id, ck, () => $el.removeAttribute(k));
        }
      }
    }
    const pending = [];
    const frag = {
      bodyClose: void 0,
      bodyOpen: void 0,
      head: void 0
    };
    const tags = await resolveTagPromise;
    for (const ctx of tags) {
      const { tag, shouldRender, id } = ctx;
      if (!shouldRender)
        continue;
      if (tag.tag === "title") {
        dom.title = tag.textContent;
        track2("title", "", () => dom.title = state.title);
        continue;
      }
      ctx.$el = ctx.$el || state.elMap.get(id);
      if (ctx.$el) {
        trackCtx(ctx);
      } else if (HasElementTags.has(tag.tag)) {
        pending.push(ctx);
      }
    }
    for (const ctx of pending) {
      const pos = ctx.tag.tagPosition || "head";
      ctx.$el = dom.createElement(ctx.tag.tag);
      trackCtx(ctx);
      frag[pos] = frag[pos] || dom.createDocumentFragment();
      frag[pos].appendChild(ctx.$el);
    }
    for (const ctx of tags)
      await head.hooks.callHook("dom:renderTag", ctx, dom, track2);
    frag.head && dom.head.appendChild(frag.head);
    frag.bodyOpen && dom.body.insertBefore(frag.bodyOpen, dom.body.firstChild);
    frag.bodyClose && dom.body.appendChild(frag.bodyClose);
    for (const k in state.pendingSideEffects) {
      state.pendingSideEffects[k]();
    }
    head._dom = state;
    await head.hooks.callHook("dom:rendered", { renders: tags });
    resolve2();
  }).finally(() => {
    head._domUpdatePromise = void 0;
    head.dirty = false;
  });
  return head._domUpdatePromise;
}
function createHead$1(options = {}) {
  var _a, _b, _c;
  const render = ((_a = options.domOptions) == null ? void 0 : _a.render) || renderDOMHead;
  options.document = options.document || (typeof window !== "undefined" ? document : void 0);
  const initialPayload = ((_c = (_b = options.document) == null ? void 0 : _b.head.querySelector('script[id="unhead:payload"]')) == null ? void 0 : _c.innerHTML) || false;
  return /* @__PURE__ */ createUnhead({
    ...options,
    plugins: [
      ...options.plugins || [],
      {
        key: "client",
        hooks: {
          "entries:updated": render
        }
      }
    ],
    init: [
      initialPayload ? JSON.parse(initialPayload) : false,
      ...options.init || []
    ]
  });
}
function createDebouncedFn(callee, delayer) {
  let ctxId = 0;
  return () => {
    const delayFnCtxId = ++ctxId;
    delayer(() => {
      if (ctxId === delayFnCtxId) {
        callee();
      }
    });
  };
}
/**
* @vue/shared v3.5.17
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
/*! #__NO_SIDE_EFFECTS__ */
// @__NO_SIDE_EFFECTS__
function makeMap(str) {
  const map = /* @__PURE__ */ Object.create(null);
  for (const key of str.split(",")) map[key] = 1;
  return (val) => val in map;
}
const EMPTY_OBJ = {};
const EMPTY_ARR = [];
const NOOP = () => {
};
const NO = () => false;
const isOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && // uppercase letter
(key.charCodeAt(2) > 122 || key.charCodeAt(2) < 97);
const isModelListener = (key) => key.startsWith("onUpdate:");
const extend = Object.assign;
const remove = (arr, el) => {
  const i = arr.indexOf(el);
  if (i > -1) {
    arr.splice(i, 1);
  }
};
const hasOwnProperty$1 = Object.prototype.hasOwnProperty;
const hasOwn = (val, key) => hasOwnProperty$1.call(val, key);
const isArray = Array.isArray;
const isMap = (val) => toTypeString(val) === "[object Map]";
const isSet = (val) => toTypeString(val) === "[object Set]";
const isFunction = (val) => typeof val === "function";
const isString = (val) => typeof val === "string";
const isSymbol = (val) => typeof val === "symbol";
const isObject = (val) => val !== null && typeof val === "object";
const isPromise = (val) => {
  return (isObject(val) || isFunction(val)) && isFunction(val.then) && isFunction(val.catch);
};
const objectToString = Object.prototype.toString;
const toTypeString = (value) => objectToString.call(value);
const toRawType = (value) => {
  return toTypeString(value).slice(8, -1);
};
const isPlainObject = (val) => toTypeString(val) === "[object Object]";
const isIntegerKey = (key) => isString(key) && key !== "NaN" && key[0] !== "-" && "" + parseInt(key, 10) === key;
const isReservedProp = /* @__PURE__ */ makeMap(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
);
const cacheStringFunction = (fn) => {
  const cache = /* @__PURE__ */ Object.create(null);
  return (str) => {
    const hit = cache[str];
    return hit || (cache[str] = fn(str));
  };
};
const camelizeRE = /-(\w)/g;
const camelize = cacheStringFunction(
  (str) => {
    return str.replace(camelizeRE, (_, c) => c ? c.toUpperCase() : "");
  }
);
const hyphenateRE = /\B([A-Z])/g;
const hyphenate = cacheStringFunction(
  (str) => str.replace(hyphenateRE, "-$1").toLowerCase()
);
const capitalize = cacheStringFunction((str) => {
  return str.charAt(0).toUpperCase() + str.slice(1);
});
const toHandlerKey = cacheStringFunction(
  (str) => {
    const s = str ? `on${capitalize(str)}` : ``;
    return s;
  }
);
const hasChanged = (value, oldValue) => !Object.is(value, oldValue);
const invokeArrayFns = (fns, ...arg) => {
  for (let i = 0; i < fns.length; i++) {
    fns[i](...arg);
  }
};
const def = (obj, key, value, writable = false) => {
  Object.defineProperty(obj, key, {
    configurable: true,
    enumerable: false,
    writable,
    value
  });
};
const looseToNumber = (val) => {
  const n = parseFloat(val);
  return isNaN(n) ? val : n;
};
let _globalThis;
const getGlobalThis = () => {
  return _globalThis || (_globalThis = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
};
function normalizeStyle(value) {
  if (isArray(value)) {
    const res = {};
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      const normalized = isString(item) ? parseStringStyle(item) : normalizeStyle(item);
      if (normalized) {
        for (const key in normalized) {
          res[key] = normalized[key];
        }
      }
    }
    return res;
  } else if (isString(value) || isObject(value)) {
    return value;
  }
}
const listDelimiterRE = /;(?![^(]*\))/g;
const propertyDelimiterRE = /:([^]+)/;
const styleCommentRE = /\/\*[^]*?\*\//g;
function parseStringStyle(cssText) {
  const ret = {};
  cssText.replace(styleCommentRE, "").split(listDelimiterRE).forEach((item) => {
    if (item) {
      const tmp = item.split(propertyDelimiterRE);
      tmp.length > 1 && (ret[tmp[0].trim()] = tmp[1].trim());
    }
  });
  return ret;
}
function normalizeClass(value) {
  let res = "";
  if (isString(value)) {
    res = value;
  } else if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const normalized = normalizeClass(value[i]);
      if (normalized) {
        res += normalized + " ";
      }
    }
  } else if (isObject(value)) {
    for (const name in value) {
      if (value[name]) {
        res += name + " ";
      }
    }
  }
  return res.trim();
}
const specialBooleanAttrs = `itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly`;
const isSpecialBooleanAttr = /* @__PURE__ */ makeMap(specialBooleanAttrs);
function includeBooleanAttr(value) {
  return !!value || value === "";
}
const isRef$1 = (val) => {
  return !!(val && val["__v_isRef"] === true);
};
const toDisplayString = (val) => {
  return isString(val) ? val : val == null ? "" : isArray(val) || isObject(val) && (val.toString === objectToString || !isFunction(val.toString)) ? isRef$1(val) ? toDisplayString(val.value) : JSON.stringify(val, replacer, 2) : String(val);
};
const replacer = (_key, val) => {
  if (isRef$1(val)) {
    return replacer(_key, val.value);
  } else if (isMap(val)) {
    return {
      [`Map(${val.size})`]: [...val.entries()].reduce(
        (entries, [key, val2], i) => {
          entries[stringifySymbol(key, i) + " =>"] = val2;
          return entries;
        },
        {}
      )
    };
  } else if (isSet(val)) {
    return {
      [`Set(${val.size})`]: [...val.values()].map((v) => stringifySymbol(v))
    };
  } else if (isSymbol(val)) {
    return stringifySymbol(val);
  } else if (isObject(val) && !isArray(val) && !isPlainObject(val)) {
    return String(val);
  }
  return val;
};
const stringifySymbol = (v, i = "") => {
  var _a;
  return (
    // Symbol.description in es2019+ so we need to cast here to pass
    // the lib: es2016 check
    isSymbol(v) ? `Symbol(${(_a = v.description) != null ? _a : i})` : v
  );
};
/**
* @vue/reactivity v3.5.17
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let activeEffectScope;
class EffectScope {
  constructor(detached = false) {
    this.detached = detached;
    this._active = true;
    this._on = 0;
    this.effects = [];
    this.cleanups = [];
    this._isPaused = false;
    this.parent = activeEffectScope;
    if (!detached && activeEffectScope) {
      this.index = (activeEffectScope.scopes || (activeEffectScope.scopes = [])).push(
        this
      ) - 1;
    }
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = true;
      let i, l;
      if (this.scopes) {
        for (i = 0, l = this.scopes.length; i < l; i++) {
          this.scopes[i].pause();
        }
      }
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].pause();
      }
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active) {
      if (this._isPaused) {
        this._isPaused = false;
        let i, l;
        if (this.scopes) {
          for (i = 0, l = this.scopes.length; i < l; i++) {
            this.scopes[i].resume();
          }
        }
        for (i = 0, l = this.effects.length; i < l; i++) {
          this.effects[i].resume();
        }
      }
    }
  }
  run(fn) {
    if (this._active) {
      const currentEffectScope = activeEffectScope;
      try {
        activeEffectScope = this;
        return fn();
      } finally {
        activeEffectScope = currentEffectScope;
      }
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    if (++this._on === 1) {
      this.prevScope = activeEffectScope;
      activeEffectScope = this;
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    if (this._on > 0 && --this._on === 0) {
      activeEffectScope = this.prevScope;
      this.prevScope = void 0;
    }
  }
  stop(fromParent) {
    if (this._active) {
      this._active = false;
      let i, l;
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].stop();
      }
      this.effects.length = 0;
      for (i = 0, l = this.cleanups.length; i < l; i++) {
        this.cleanups[i]();
      }
      this.cleanups.length = 0;
      if (this.scopes) {
        for (i = 0, l = this.scopes.length; i < l; i++) {
          this.scopes[i].stop(true);
        }
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !fromParent) {
        const last = this.parent.scopes.pop();
        if (last && last !== this) {
          this.parent.scopes[this.index] = last;
          last.index = this.index;
        }
      }
      this.parent = void 0;
    }
  }
}
function getCurrentScope() {
  return activeEffectScope;
}
let activeSub;
const pausedQueueEffects = /* @__PURE__ */ new WeakSet();
class ReactiveEffect {
  constructor(fn) {
    this.fn = fn;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 1 | 4;
    this.next = void 0;
    this.cleanup = void 0;
    this.scheduler = void 0;
    if (activeEffectScope && activeEffectScope.active) {
      activeEffectScope.effects.push(this);
    }
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    if (this.flags & 64) {
      this.flags &= -65;
      if (pausedQueueEffects.has(this)) {
        pausedQueueEffects.delete(this);
        this.trigger();
      }
    }
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags & 2 && !(this.flags & 32)) {
      return;
    }
    if (!(this.flags & 8)) {
      batch(this);
    }
  }
  run() {
    if (!(this.flags & 1)) {
      return this.fn();
    }
    this.flags |= 2;
    cleanupEffect(this);
    prepareDeps(this);
    const prevEffect = activeSub;
    const prevShouldTrack = shouldTrack;
    activeSub = this;
    shouldTrack = true;
    try {
      return this.fn();
    } finally {
      cleanupDeps(this);
      activeSub = prevEffect;
      shouldTrack = prevShouldTrack;
      this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let link = this.deps; link; link = link.nextDep) {
        removeSub(link);
      }
      this.deps = this.depsTail = void 0;
      cleanupEffect(this);
      this.onStop && this.onStop();
      this.flags &= -2;
    }
  }
  trigger() {
    if (this.flags & 64) {
      pausedQueueEffects.add(this);
    } else if (this.scheduler) {
      this.scheduler();
    } else {
      this.runIfDirty();
    }
  }
  /**
   * @internal
   */
  runIfDirty() {
    if (isDirty(this)) {
      this.run();
    }
  }
  get dirty() {
    return isDirty(this);
  }
}
let batchDepth = 0;
let batchedSub;
let batchedComputed;
function batch(sub, isComputed = false) {
  sub.flags |= 8;
  if (isComputed) {
    sub.next = batchedComputed;
    batchedComputed = sub;
    return;
  }
  sub.next = batchedSub;
  batchedSub = sub;
}
function startBatch() {
  batchDepth++;
}
function endBatch() {
  if (--batchDepth > 0) {
    return;
  }
  if (batchedComputed) {
    let e = batchedComputed;
    batchedComputed = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      e = next;
    }
  }
  let error;
  while (batchedSub) {
    let e = batchedSub;
    batchedSub = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      if (e.flags & 1) {
        try {
          ;
          e.trigger();
        } catch (err) {
          if (!error) error = err;
        }
      }
      e = next;
    }
  }
  if (error) throw error;
}
function prepareDeps(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    link.version = -1;
    link.prevActiveLink = link.dep.activeLink;
    link.dep.activeLink = link;
  }
}
function cleanupDeps(sub) {
  let head;
  let tail = sub.depsTail;
  let link = tail;
  while (link) {
    const prev = link.prevDep;
    if (link.version === -1) {
      if (link === tail) tail = prev;
      removeSub(link);
      removeDep(link);
    } else {
      head = link;
    }
    link.dep.activeLink = link.prevActiveLink;
    link.prevActiveLink = void 0;
    link = prev;
  }
  sub.deps = head;
  sub.depsTail = tail;
}
function isDirty(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    if (link.dep.version !== link.version || link.dep.computed && (refreshComputed(link.dep.computed) || link.dep.version !== link.version)) {
      return true;
    }
  }
  if (sub._dirty) {
    return true;
  }
  return false;
}
function refreshComputed(computed2) {
  if (computed2.flags & 4 && !(computed2.flags & 16)) {
    return;
  }
  computed2.flags &= -17;
  if (computed2.globalVersion === globalVersion) {
    return;
  }
  computed2.globalVersion = globalVersion;
  if (!computed2.isSSR && computed2.flags & 128 && (!computed2.deps && !computed2._dirty || !isDirty(computed2))) {
    return;
  }
  computed2.flags |= 2;
  const dep = computed2.dep;
  const prevSub = activeSub;
  const prevShouldTrack = shouldTrack;
  activeSub = computed2;
  shouldTrack = true;
  try {
    prepareDeps(computed2);
    const value = computed2.fn(computed2._value);
    if (dep.version === 0 || hasChanged(value, computed2._value)) {
      computed2.flags |= 128;
      computed2._value = value;
      dep.version++;
    }
  } catch (err) {
    dep.version++;
    throw err;
  } finally {
    activeSub = prevSub;
    shouldTrack = prevShouldTrack;
    cleanupDeps(computed2);
    computed2.flags &= -3;
  }
}
function removeSub(link, soft = false) {
  const { dep, prevSub, nextSub } = link;
  if (prevSub) {
    prevSub.nextSub = nextSub;
    link.prevSub = void 0;
  }
  if (nextSub) {
    nextSub.prevSub = prevSub;
    link.nextSub = void 0;
  }
  if (dep.subs === link) {
    dep.subs = prevSub;
    if (!prevSub && dep.computed) {
      dep.computed.flags &= -5;
      for (let l = dep.computed.deps; l; l = l.nextDep) {
        removeSub(l, true);
      }
    }
  }
  if (!soft && !--dep.sc && dep.map) {
    dep.map.delete(dep.key);
  }
}
function removeDep(link) {
  const { prevDep, nextDep } = link;
  if (prevDep) {
    prevDep.nextDep = nextDep;
    link.prevDep = void 0;
  }
  if (nextDep) {
    nextDep.prevDep = prevDep;
    link.nextDep = void 0;
  }
}
let shouldTrack = true;
const trackStack = [];
function pauseTracking() {
  trackStack.push(shouldTrack);
  shouldTrack = false;
}
function resetTracking() {
  const last = trackStack.pop();
  shouldTrack = last === void 0 ? true : last;
}
function cleanupEffect(e) {
  const { cleanup } = e;
  e.cleanup = void 0;
  if (cleanup) {
    const prevSub = activeSub;
    activeSub = void 0;
    try {
      cleanup();
    } finally {
      activeSub = prevSub;
    }
  }
}
let globalVersion = 0;
class Link {
  constructor(sub, dep) {
    this.sub = sub;
    this.dep = dep;
    this.version = dep.version;
    this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Dep {
  // TODO isolatedDeclarations "__v_skip"
  constructor(computed2) {
    this.computed = computed2;
    this.version = 0;
    this.activeLink = void 0;
    this.subs = void 0;
    this.map = void 0;
    this.key = void 0;
    this.sc = 0;
    this.__v_skip = true;
  }
  track(debugInfo) {
    if (!activeSub || !shouldTrack || activeSub === this.computed) {
      return;
    }
    let link = this.activeLink;
    if (link === void 0 || link.sub !== activeSub) {
      link = this.activeLink = new Link(activeSub, this);
      if (!activeSub.deps) {
        activeSub.deps = activeSub.depsTail = link;
      } else {
        link.prevDep = activeSub.depsTail;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
      }
      addSub(link);
    } else if (link.version === -1) {
      link.version = this.version;
      if (link.nextDep) {
        const next = link.nextDep;
        next.prevDep = link.prevDep;
        if (link.prevDep) {
          link.prevDep.nextDep = next;
        }
        link.prevDep = activeSub.depsTail;
        link.nextDep = void 0;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
        if (activeSub.deps === link) {
          activeSub.deps = next;
        }
      }
    }
    return link;
  }
  trigger(debugInfo) {
    this.version++;
    globalVersion++;
    this.notify(debugInfo);
  }
  notify(debugInfo) {
    startBatch();
    try {
      if (false) ;
      for (let link = this.subs; link; link = link.prevSub) {
        if (link.sub.notify()) {
          ;
          link.sub.dep.notify();
        }
      }
    } finally {
      endBatch();
    }
  }
}
function addSub(link) {
  link.dep.sc++;
  if (link.sub.flags & 4) {
    const computed2 = link.dep.computed;
    if (computed2 && !link.dep.subs) {
      computed2.flags |= 4 | 16;
      for (let l = computed2.deps; l; l = l.nextDep) {
        addSub(l);
      }
    }
    const currentTail = link.dep.subs;
    if (currentTail !== link) {
      link.prevSub = currentTail;
      if (currentTail) currentTail.nextSub = link;
    }
    link.dep.subs = link;
  }
}
const targetMap = /* @__PURE__ */ new WeakMap();
const ITERATE_KEY = Symbol(
  ""
);
const MAP_KEY_ITERATE_KEY = Symbol(
  ""
);
const ARRAY_ITERATE_KEY = Symbol(
  ""
);
function track(target, type, key) {
  if (shouldTrack && activeSub) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
      targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(key, dep = new Dep());
      dep.map = depsMap;
      dep.key = key;
    }
    {
      dep.track();
    }
  }
}
function trigger(target, type, key, newValue, oldValue, oldTarget) {
  const depsMap = targetMap.get(target);
  if (!depsMap) {
    globalVersion++;
    return;
  }
  const run = (dep) => {
    if (dep) {
      {
        dep.trigger();
      }
    }
  };
  startBatch();
  if (type === "clear") {
    depsMap.forEach(run);
  } else {
    const targetIsArray = isArray(target);
    const isArrayIndex = targetIsArray && isIntegerKey(key);
    if (targetIsArray && key === "length") {
      const newLength = Number(newValue);
      depsMap.forEach((dep, key2) => {
        if (key2 === "length" || key2 === ARRAY_ITERATE_KEY || !isSymbol(key2) && key2 >= newLength) {
          run(dep);
        }
      });
    } else {
      if (key !== void 0 || depsMap.has(void 0)) {
        run(depsMap.get(key));
      }
      if (isArrayIndex) {
        run(depsMap.get(ARRAY_ITERATE_KEY));
      }
      switch (type) {
        case "add":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          } else if (isArrayIndex) {
            run(depsMap.get("length"));
          }
          break;
        case "delete":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          }
          break;
        case "set":
          if (isMap(target)) {
            run(depsMap.get(ITERATE_KEY));
          }
          break;
      }
    }
  }
  endBatch();
}
function reactiveReadArray(array) {
  const raw = toRaw(array);
  if (raw === array) return raw;
  track(raw, "iterate", ARRAY_ITERATE_KEY);
  return isShallow(array) ? raw : raw.map(toReactive);
}
function shallowReadArray(arr) {
  track(arr = toRaw(arr), "iterate", ARRAY_ITERATE_KEY);
  return arr;
}
const arrayInstrumentations = {
  __proto__: null,
  [Symbol.iterator]() {
    return iterator(this, Symbol.iterator, toReactive);
  },
  concat(...args) {
    return reactiveReadArray(this).concat(
      ...args.map((x) => isArray(x) ? reactiveReadArray(x) : x)
    );
  },
  entries() {
    return iterator(this, "entries", (value) => {
      value[1] = toReactive(value[1]);
      return value;
    });
  },
  every(fn, thisArg) {
    return apply(this, "every", fn, thisArg, void 0, arguments);
  },
  filter(fn, thisArg) {
    return apply(this, "filter", fn, thisArg, (v) => v.map(toReactive), arguments);
  },
  find(fn, thisArg) {
    return apply(this, "find", fn, thisArg, toReactive, arguments);
  },
  findIndex(fn, thisArg) {
    return apply(this, "findIndex", fn, thisArg, void 0, arguments);
  },
  findLast(fn, thisArg) {
    return apply(this, "findLast", fn, thisArg, toReactive, arguments);
  },
  findLastIndex(fn, thisArg) {
    return apply(this, "findLastIndex", fn, thisArg, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(fn, thisArg) {
    return apply(this, "forEach", fn, thisArg, void 0, arguments);
  },
  includes(...args) {
    return searchProxy(this, "includes", args);
  },
  indexOf(...args) {
    return searchProxy(this, "indexOf", args);
  },
  join(separator) {
    return reactiveReadArray(this).join(separator);
  },
  // keys() iterator only reads `length`, no optimisation required
  lastIndexOf(...args) {
    return searchProxy(this, "lastIndexOf", args);
  },
  map(fn, thisArg) {
    return apply(this, "map", fn, thisArg, void 0, arguments);
  },
  pop() {
    return noTracking(this, "pop");
  },
  push(...args) {
    return noTracking(this, "push", args);
  },
  reduce(fn, ...args) {
    return reduce(this, "reduce", fn, args);
  },
  reduceRight(fn, ...args) {
    return reduce(this, "reduceRight", fn, args);
  },
  shift() {
    return noTracking(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(fn, thisArg) {
    return apply(this, "some", fn, thisArg, void 0, arguments);
  },
  splice(...args) {
    return noTracking(this, "splice", args);
  },
  toReversed() {
    return reactiveReadArray(this).toReversed();
  },
  toSorted(comparer) {
    return reactiveReadArray(this).toSorted(comparer);
  },
  toSpliced(...args) {
    return reactiveReadArray(this).toSpliced(...args);
  },
  unshift(...args) {
    return noTracking(this, "unshift", args);
  },
  values() {
    return iterator(this, "values", toReactive);
  }
};
function iterator(self2, method, wrapValue) {
  const arr = shallowReadArray(self2);
  const iter = arr[method]();
  if (arr !== self2 && !isShallow(self2)) {
    iter._next = iter.next;
    iter.next = () => {
      const result = iter._next();
      if (result.value) {
        result.value = wrapValue(result.value);
      }
      return result;
    };
  }
  return iter;
}
const arrayProto = Array.prototype;
function apply(self2, method, fn, thisArg, wrappedRetFn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !isShallow(self2);
  const methodFn = arr[method];
  if (methodFn !== arrayProto[method]) {
    const result2 = methodFn.apply(self2, args);
    return needsWrap ? toReactive(result2) : result2;
  }
  let wrappedFn = fn;
  if (arr !== self2) {
    if (needsWrap) {
      wrappedFn = function(item, index) {
        return fn.call(this, toReactive(item), index, self2);
      };
    } else if (fn.length > 2) {
      wrappedFn = function(item, index) {
        return fn.call(this, item, index, self2);
      };
    }
  }
  const result = methodFn.call(arr, wrappedFn, thisArg);
  return needsWrap && wrappedRetFn ? wrappedRetFn(result) : result;
}
function reduce(self2, method, fn, args) {
  const arr = shallowReadArray(self2);
  let wrappedFn = fn;
  if (arr !== self2) {
    if (!isShallow(self2)) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, toReactive(item), index, self2);
      };
    } else if (fn.length > 3) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, item, index, self2);
      };
    }
  }
  return arr[method](wrappedFn, ...args);
}
function searchProxy(self2, method, args) {
  const arr = toRaw(self2);
  track(arr, "iterate", ARRAY_ITERATE_KEY);
  const res = arr[method](...args);
  if ((res === -1 || res === false) && isProxy(args[0])) {
    args[0] = toRaw(args[0]);
    return arr[method](...args);
  }
  return res;
}
function noTracking(self2, method, args = []) {
  pauseTracking();
  startBatch();
  const res = toRaw(self2)[method].apply(self2, args);
  endBatch();
  resetTracking();
  return res;
}
const isNonTrackableKeys = /* @__PURE__ */ makeMap(`__proto__,__v_isRef,__isVue`);
const builtInSymbols = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((key) => key !== "arguments" && key !== "caller").map((key) => Symbol[key]).filter(isSymbol)
);
function hasOwnProperty(key) {
  if (!isSymbol(key)) key = String(key);
  const obj = toRaw(this);
  track(obj, "has", key);
  return obj.hasOwnProperty(key);
}
class BaseReactiveHandler {
  constructor(_isReadonly = false, _isShallow = false) {
    this._isReadonly = _isReadonly;
    this._isShallow = _isShallow;
  }
  get(target, key, receiver) {
    if (key === "__v_skip") return target["__v_skip"];
    const isReadonly2 = this._isReadonly, isShallow2 = this._isShallow;
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_isShallow") {
      return isShallow2;
    } else if (key === "__v_raw") {
      if (receiver === (isReadonly2 ? isShallow2 ? shallowReadonlyMap : readonlyMap : isShallow2 ? shallowReactiveMap : reactiveMap).get(target) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(target) === Object.getPrototypeOf(receiver)) {
        return target;
      }
      return;
    }
    const targetIsArray = isArray(target);
    if (!isReadonly2) {
      let fn;
      if (targetIsArray && (fn = arrayInstrumentations[key])) {
        return fn;
      }
      if (key === "hasOwnProperty") {
        return hasOwnProperty;
      }
    }
    const res = Reflect.get(
      target,
      key,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      isRef(target) ? target : receiver
    );
    if (isSymbol(key) ? builtInSymbols.has(key) : isNonTrackableKeys(key)) {
      return res;
    }
    if (!isReadonly2) {
      track(target, "get", key);
    }
    if (isShallow2) {
      return res;
    }
    if (isRef(res)) {
      return targetIsArray && isIntegerKey(key) ? res : res.value;
    }
    if (isObject(res)) {
      return isReadonly2 ? readonly(res) : reactive(res);
    }
    return res;
  }
}
class MutableReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(false, isShallow2);
  }
  set(target, key, value, receiver) {
    let oldValue = target[key];
    if (!this._isShallow) {
      const isOldValueReadonly = isReadonly(oldValue);
      if (!isShallow(value) && !isReadonly(value)) {
        oldValue = toRaw(oldValue);
        value = toRaw(value);
      }
      if (!isArray(target) && isRef(oldValue) && !isRef(value)) {
        if (isOldValueReadonly) {
          return false;
        } else {
          oldValue.value = value;
          return true;
        }
      }
    }
    const hadKey = isArray(target) && isIntegerKey(key) ? Number(key) < target.length : hasOwn(target, key);
    const result = Reflect.set(
      target,
      key,
      value,
      isRef(target) ? target : receiver
    );
    if (target === toRaw(receiver)) {
      if (!hadKey) {
        trigger(target, "add", key, value);
      } else if (hasChanged(value, oldValue)) {
        trigger(target, "set", key, value);
      }
    }
    return result;
  }
  deleteProperty(target, key) {
    const hadKey = hasOwn(target, key);
    target[key];
    const result = Reflect.deleteProperty(target, key);
    if (result && hadKey) {
      trigger(target, "delete", key, void 0);
    }
    return result;
  }
  has(target, key) {
    const result = Reflect.has(target, key);
    if (!isSymbol(key) || !builtInSymbols.has(key)) {
      track(target, "has", key);
    }
    return result;
  }
  ownKeys(target) {
    track(
      target,
      "iterate",
      isArray(target) ? "length" : ITERATE_KEY
    );
    return Reflect.ownKeys(target);
  }
}
class ReadonlyReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(true, isShallow2);
  }
  set(target, key) {
    return true;
  }
  deleteProperty(target, key) {
    return true;
  }
}
const mutableHandlers = /* @__PURE__ */ new MutableReactiveHandler();
const readonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler();
const shallowReactiveHandlers = /* @__PURE__ */ new MutableReactiveHandler(true);
const shallowReadonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler(true);
const toShallow = (value) => value;
const getProto = (v) => Reflect.getPrototypeOf(v);
function createIterableMethod(method, isReadonly2, isShallow2) {
  return function(...args) {
    const target = this["__v_raw"];
    const rawTarget = toRaw(target);
    const targetIsMap = isMap(rawTarget);
    const isPair = method === "entries" || method === Symbol.iterator && targetIsMap;
    const isKeyOnly = method === "keys" && targetIsMap;
    const innerIterator = target[method](...args);
    const wrap = isShallow2 ? toShallow : isReadonly2 ? toReadonly : toReactive;
    !isReadonly2 && track(
      rawTarget,
      "iterate",
      isKeyOnly ? MAP_KEY_ITERATE_KEY : ITERATE_KEY
    );
    return {
      // iterator protocol
      next() {
        const { value, done } = innerIterator.next();
        return done ? { value, done } : {
          value: isPair ? [wrap(value[0]), wrap(value[1])] : wrap(value),
          done
        };
      },
      // iterable protocol
      [Symbol.iterator]() {
        return this;
      }
    };
  };
}
function createReadonlyMethod(type) {
  return function(...args) {
    return type === "delete" ? false : type === "clear" ? void 0 : this;
  };
}
function createInstrumentations(readonly2, shallow) {
  const instrumentations = {
    get(key) {
      const target = this["__v_raw"];
      const rawTarget = toRaw(target);
      const rawKey = toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "get", key);
        }
        track(rawTarget, "get", rawKey);
      }
      const { has } = getProto(rawTarget);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      if (has.call(rawTarget, key)) {
        return wrap(target.get(key));
      } else if (has.call(rawTarget, rawKey)) {
        return wrap(target.get(rawKey));
      } else if (target !== rawTarget) {
        target.get(key);
      }
    },
    get size() {
      const target = this["__v_raw"];
      !readonly2 && track(toRaw(target), "iterate", ITERATE_KEY);
      return Reflect.get(target, "size", target);
    },
    has(key) {
      const target = this["__v_raw"];
      const rawTarget = toRaw(target);
      const rawKey = toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "has", key);
        }
        track(rawTarget, "has", rawKey);
      }
      return key === rawKey ? target.has(key) : target.has(key) || target.has(rawKey);
    },
    forEach(callback, thisArg) {
      const observed = this;
      const target = observed["__v_raw"];
      const rawTarget = toRaw(target);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      !readonly2 && track(rawTarget, "iterate", ITERATE_KEY);
      return target.forEach((value, key) => {
        return callback.call(thisArg, wrap(value), wrap(key), observed);
      });
    }
  };
  extend(
    instrumentations,
    readonly2 ? {
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear")
    } : {
      add(value) {
        if (!shallow && !isShallow(value) && !isReadonly(value)) {
          value = toRaw(value);
        }
        const target = toRaw(this);
        const proto = getProto(target);
        const hadKey = proto.has.call(target, value);
        if (!hadKey) {
          target.add(value);
          trigger(target, "add", value, value);
        }
        return this;
      },
      set(key, value) {
        if (!shallow && !isShallow(value) && !isReadonly(value)) {
          value = toRaw(value);
        }
        const target = toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = toRaw(key);
          hadKey = has.call(target, key);
        }
        const oldValue = get.call(target, key);
        target.set(key, value);
        if (!hadKey) {
          trigger(target, "add", key, value);
        } else if (hasChanged(value, oldValue)) {
          trigger(target, "set", key, value);
        }
        return this;
      },
      delete(key) {
        const target = toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = toRaw(key);
          hadKey = has.call(target, key);
        }
        get ? get.call(target, key) : void 0;
        const result = target.delete(key);
        if (hadKey) {
          trigger(target, "delete", key, void 0);
        }
        return result;
      },
      clear() {
        const target = toRaw(this);
        const hadItems = target.size !== 0;
        const result = target.clear();
        if (hadItems) {
          trigger(
            target,
            "clear",
            void 0,
            void 0
          );
        }
        return result;
      }
    }
  );
  const iteratorMethods = [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ];
  iteratorMethods.forEach((method) => {
    instrumentations[method] = createIterableMethod(method, readonly2, shallow);
  });
  return instrumentations;
}
function createInstrumentationGetter(isReadonly2, shallow) {
  const instrumentations = createInstrumentations(isReadonly2, shallow);
  return (target, key, receiver) => {
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_raw") {
      return target;
    }
    return Reflect.get(
      hasOwn(instrumentations, key) && key in target ? instrumentations : target,
      key,
      receiver
    );
  };
}
const mutableCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, false)
};
const shallowCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, true)
};
const readonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, false)
};
const shallowReadonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, true)
};
const reactiveMap = /* @__PURE__ */ new WeakMap();
const shallowReactiveMap = /* @__PURE__ */ new WeakMap();
const readonlyMap = /* @__PURE__ */ new WeakMap();
const shallowReadonlyMap = /* @__PURE__ */ new WeakMap();
function targetTypeMap(rawType) {
  switch (rawType) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
function getTargetType(value) {
  return value["__v_skip"] || !Object.isExtensible(value) ? 0 : targetTypeMap(toRawType(value));
}
function reactive(target) {
  if (isReadonly(target)) {
    return target;
  }
  return createReactiveObject(
    target,
    false,
    mutableHandlers,
    mutableCollectionHandlers,
    reactiveMap
  );
}
function shallowReactive(target) {
  return createReactiveObject(
    target,
    false,
    shallowReactiveHandlers,
    shallowCollectionHandlers,
    shallowReactiveMap
  );
}
function readonly(target) {
  return createReactiveObject(
    target,
    true,
    readonlyHandlers,
    readonlyCollectionHandlers,
    readonlyMap
  );
}
function shallowReadonly(target) {
  return createReactiveObject(
    target,
    true,
    shallowReadonlyHandlers,
    shallowReadonlyCollectionHandlers,
    shallowReadonlyMap
  );
}
function createReactiveObject(target, isReadonly2, baseHandlers, collectionHandlers, proxyMap) {
  if (!isObject(target)) {
    return target;
  }
  if (target["__v_raw"] && !(isReadonly2 && target["__v_isReactive"])) {
    return target;
  }
  const targetType = getTargetType(target);
  if (targetType === 0) {
    return target;
  }
  const existingProxy = proxyMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const proxy = new Proxy(
    target,
    targetType === 2 ? collectionHandlers : baseHandlers
  );
  proxyMap.set(target, proxy);
  return proxy;
}
function isReactive(value) {
  if (isReadonly(value)) {
    return isReactive(value["__v_raw"]);
  }
  return !!(value && value["__v_isReactive"]);
}
function isReadonly(value) {
  return !!(value && value["__v_isReadonly"]);
}
function isShallow(value) {
  return !!(value && value["__v_isShallow"]);
}
function isProxy(value) {
  return value ? !!value["__v_raw"] : false;
}
function toRaw(observed) {
  const raw = observed && observed["__v_raw"];
  return raw ? toRaw(raw) : observed;
}
function markRaw(value) {
  if (!hasOwn(value, "__v_skip") && Object.isExtensible(value)) {
    def(value, "__v_skip", true);
  }
  return value;
}
const toReactive = (value) => isObject(value) ? reactive(value) : value;
const toReadonly = (value) => isObject(value) ? readonly(value) : value;
function isRef(r) {
  return r ? r["__v_isRef"] === true : false;
}
function ref(value) {
  return createRef(value, false);
}
function createRef(rawValue, shallow) {
  if (isRef(rawValue)) {
    return rawValue;
  }
  return new RefImpl(rawValue, shallow);
}
class RefImpl {
  constructor(value, isShallow2) {
    this.dep = new Dep();
    this["__v_isRef"] = true;
    this["__v_isShallow"] = false;
    this._rawValue = isShallow2 ? value : toRaw(value);
    this._value = isShallow2 ? value : toReactive(value);
    this["__v_isShallow"] = isShallow2;
  }
  get value() {
    {
      this.dep.track();
    }
    return this._value;
  }
  set value(newValue) {
    const oldValue = this._rawValue;
    const useDirectValue = this["__v_isShallow"] || isShallow(newValue) || isReadonly(newValue);
    newValue = useDirectValue ? newValue : toRaw(newValue);
    if (hasChanged(newValue, oldValue)) {
      this._rawValue = newValue;
      this._value = useDirectValue ? newValue : toReactive(newValue);
      {
        this.dep.trigger();
      }
    }
  }
}
function unref(ref2) {
  return isRef(ref2) ? ref2.value : ref2;
}
const shallowUnwrapHandlers = {
  get: (target, key, receiver) => key === "__v_raw" ? target : unref(Reflect.get(target, key, receiver)),
  set: (target, key, value, receiver) => {
    const oldValue = target[key];
    if (isRef(oldValue) && !isRef(value)) {
      oldValue.value = value;
      return true;
    } else {
      return Reflect.set(target, key, value, receiver);
    }
  }
};
function proxyRefs(objectWithRefs) {
  return isReactive(objectWithRefs) ? objectWithRefs : new Proxy(objectWithRefs, shallowUnwrapHandlers);
}
class ComputedRefImpl {
  constructor(fn, setter, isSSR) {
    this.fn = fn;
    this.setter = setter;
    this._value = void 0;
    this.dep = new Dep(this);
    this.__v_isRef = true;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 16;
    this.globalVersion = globalVersion - 1;
    this.next = void 0;
    this.effect = this;
    this["__v_isReadonly"] = !setter;
    this.isSSR = isSSR;
  }
  /**
   * @internal
   */
  notify() {
    this.flags |= 16;
    if (!(this.flags & 8) && // avoid infinite self recursion
    activeSub !== this) {
      batch(this, true);
      return true;
    }
  }
  get value() {
    const link = this.dep.track();
    refreshComputed(this);
    if (link) {
      link.version = this.dep.version;
    }
    return this._value;
  }
  set value(newValue) {
    if (this.setter) {
      this.setter(newValue);
    }
  }
}
function computed$1(getterOrOptions, debugOptions, isSSR = false) {
  let getter;
  let setter;
  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions;
  } else {
    getter = getterOrOptions.get;
    setter = getterOrOptions.set;
  }
  const cRef = new ComputedRefImpl(getter, setter, isSSR);
  return cRef;
}
const INITIAL_WATCHER_VALUE = {};
const cleanupMap = /* @__PURE__ */ new WeakMap();
let activeWatcher = void 0;
function onWatcherCleanup(cleanupFn, failSilently = false, owner = activeWatcher) {
  if (owner) {
    let cleanups = cleanupMap.get(owner);
    if (!cleanups) cleanupMap.set(owner, cleanups = []);
    cleanups.push(cleanupFn);
  }
}
function watch$1(source, cb, options = EMPTY_OBJ) {
  const { immediate, deep, once, scheduler, augmentJob, call } = options;
  const reactiveGetter = (source2) => {
    if (deep) return source2;
    if (isShallow(source2) || deep === false || deep === 0)
      return traverse(source2, 1);
    return traverse(source2);
  };
  let effect2;
  let getter;
  let cleanup;
  let boundCleanup;
  let forceTrigger = false;
  let isMultiSource = false;
  if (isRef(source)) {
    getter = () => source.value;
    forceTrigger = isShallow(source);
  } else if (isReactive(source)) {
    getter = () => reactiveGetter(source);
    forceTrigger = true;
  } else if (isArray(source)) {
    isMultiSource = true;
    forceTrigger = source.some((s) => isReactive(s) || isShallow(s));
    getter = () => source.map((s) => {
      if (isRef(s)) {
        return s.value;
      } else if (isReactive(s)) {
        return reactiveGetter(s);
      } else if (isFunction(s)) {
        return call ? call(s, 2) : s();
      } else ;
    });
  } else if (isFunction(source)) {
    if (cb) {
      getter = call ? () => call(source, 2) : source;
    } else {
      getter = () => {
        if (cleanup) {
          pauseTracking();
          try {
            cleanup();
          } finally {
            resetTracking();
          }
        }
        const currentEffect = activeWatcher;
        activeWatcher = effect2;
        try {
          return call ? call(source, 3, [boundCleanup]) : source(boundCleanup);
        } finally {
          activeWatcher = currentEffect;
        }
      };
    }
  } else {
    getter = NOOP;
  }
  if (cb && deep) {
    const baseGetter = getter;
    const depth = deep === true ? Infinity : deep;
    getter = () => traverse(baseGetter(), depth);
  }
  const scope = getCurrentScope();
  const watchHandle = () => {
    effect2.stop();
    if (scope && scope.active) {
      remove(scope.effects, effect2);
    }
  };
  if (once && cb) {
    const _cb = cb;
    cb = (...args) => {
      _cb(...args);
      watchHandle();
    };
  }
  let oldValue = isMultiSource ? new Array(source.length).fill(INITIAL_WATCHER_VALUE) : INITIAL_WATCHER_VALUE;
  const job = (immediateFirstRun) => {
    if (!(effect2.flags & 1) || !effect2.dirty && !immediateFirstRun) {
      return;
    }
    if (cb) {
      const newValue = effect2.run();
      if (deep || forceTrigger || (isMultiSource ? newValue.some((v, i) => hasChanged(v, oldValue[i])) : hasChanged(newValue, oldValue))) {
        if (cleanup) {
          cleanup();
        }
        const currentWatcher = activeWatcher;
        activeWatcher = effect2;
        try {
          const args = [
            newValue,
            // pass undefined as the old value when it's changed for the first time
            oldValue === INITIAL_WATCHER_VALUE ? void 0 : isMultiSource && oldValue[0] === INITIAL_WATCHER_VALUE ? [] : oldValue,
            boundCleanup
          ];
          oldValue = newValue;
          call ? call(cb, 3, args) : (
            // @ts-expect-error
            cb(...args)
          );
        } finally {
          activeWatcher = currentWatcher;
        }
      }
    } else {
      effect2.run();
    }
  };
  if (augmentJob) {
    augmentJob(job);
  }
  effect2 = new ReactiveEffect(getter);
  effect2.scheduler = scheduler ? () => scheduler(job, false) : job;
  boundCleanup = (fn) => onWatcherCleanup(fn, false, effect2);
  cleanup = effect2.onStop = () => {
    const cleanups = cleanupMap.get(effect2);
    if (cleanups) {
      if (call) {
        call(cleanups, 4);
      } else {
        for (const cleanup2 of cleanups) cleanup2();
      }
      cleanupMap.delete(effect2);
    }
  };
  if (cb) {
    if (immediate) {
      job(true);
    } else {
      oldValue = effect2.run();
    }
  } else if (scheduler) {
    scheduler(job.bind(null, true), true);
  } else {
    effect2.run();
  }
  watchHandle.pause = effect2.pause.bind(effect2);
  watchHandle.resume = effect2.resume.bind(effect2);
  watchHandle.stop = watchHandle;
  return watchHandle;
}
function traverse(value, depth = Infinity, seen) {
  if (depth <= 0 || !isObject(value) || value["__v_skip"]) {
    return value;
  }
  seen = seen || /* @__PURE__ */ new Set();
  if (seen.has(value)) {
    return value;
  }
  seen.add(value);
  depth--;
  if (isRef(value)) {
    traverse(value.value, depth, seen);
  } else if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      traverse(value[i], depth, seen);
    }
  } else if (isSet(value) || isMap(value)) {
    value.forEach((v) => {
      traverse(v, depth, seen);
    });
  } else if (isPlainObject(value)) {
    for (const key in value) {
      traverse(value[key], depth, seen);
    }
    for (const key of Object.getOwnPropertySymbols(value)) {
      if (Object.prototype.propertyIsEnumerable.call(value, key)) {
        traverse(value[key], depth, seen);
      }
    }
  }
  return value;
}
/**
* @vue/runtime-core v3.5.17
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
const stack = [];
let isWarning = false;
function warn$1(msg, ...args) {
  if (isWarning) return;
  isWarning = true;
  pauseTracking();
  const instance = stack.length ? stack[stack.length - 1].component : null;
  const appWarnHandler = instance && instance.appContext.config.warnHandler;
  const trace = getComponentTrace();
  if (appWarnHandler) {
    callWithErrorHandling(
      appWarnHandler,
      instance,
      11,
      [
        // eslint-disable-next-line no-restricted-syntax
        msg + args.map((a) => {
          var _a, _b;
          return (_b = (_a = a.toString) == null ? void 0 : _a.call(a)) != null ? _b : JSON.stringify(a);
        }).join(""),
        instance && instance.proxy,
        trace.map(
          ({ vnode }) => `at <${formatComponentName(instance, vnode.type)}>`
        ).join("\n"),
        trace
      ]
    );
  } else {
    const warnArgs = [`[Vue warn]: ${msg}`, ...args];
    if (trace.length && // avoid spamming console during tests
    true) {
      warnArgs.push(`
`, ...formatTrace(trace));
    }
    console.warn(...warnArgs);
  }
  resetTracking();
  isWarning = false;
}
function getComponentTrace() {
  let currentVNode = stack[stack.length - 1];
  if (!currentVNode) {
    return [];
  }
  const normalizedStack = [];
  while (currentVNode) {
    const last = normalizedStack[0];
    if (last && last.vnode === currentVNode) {
      last.recurseCount++;
    } else {
      normalizedStack.push({
        vnode: currentVNode,
        recurseCount: 0
      });
    }
    const parentInstance = currentVNode.component && currentVNode.component.parent;
    currentVNode = parentInstance && parentInstance.vnode;
  }
  return normalizedStack;
}
function formatTrace(trace) {
  const logs = [];
  trace.forEach((entry, i) => {
    logs.push(...i === 0 ? [] : [`
`], ...formatTraceEntry(entry));
  });
  return logs;
}
function formatTraceEntry({ vnode, recurseCount }) {
  const postfix = recurseCount > 0 ? `... (${recurseCount} recursive calls)` : ``;
  const isRoot = vnode.component ? vnode.component.parent == null : false;
  const open = ` at <${formatComponentName(
    vnode.component,
    vnode.type,
    isRoot
  )}`;
  const close = `>` + postfix;
  return vnode.props ? [open, ...formatProps(vnode.props), close] : [open + close];
}
function formatProps(props) {
  const res = [];
  const keys = Object.keys(props);
  keys.slice(0, 3).forEach((key) => {
    res.push(...formatProp(key, props[key]));
  });
  if (keys.length > 3) {
    res.push(` ...`);
  }
  return res;
}
function formatProp(key, value, raw) {
  if (isString(value)) {
    value = JSON.stringify(value);
    return raw ? value : [`${key}=${value}`];
  } else if (typeof value === "number" || typeof value === "boolean" || value == null) {
    return raw ? value : [`${key}=${value}`];
  } else if (isRef(value)) {
    value = formatProp(key, toRaw(value.value), true);
    return raw ? value : [`${key}=Ref<`, value, `>`];
  } else if (isFunction(value)) {
    return [`${key}=fn${value.name ? `<${value.name}>` : ``}`];
  } else {
    value = toRaw(value);
    return raw ? value : [`${key}=`, value];
  }
}
function callWithErrorHandling(fn, instance, type, args) {
  try {
    return args ? fn(...args) : fn();
  } catch (err) {
    handleError(err, instance, type);
  }
}
function callWithAsyncErrorHandling(fn, instance, type, args) {
  if (isFunction(fn)) {
    const res = callWithErrorHandling(fn, instance, type, args);
    if (res && isPromise(res)) {
      res.catch((err) => {
        handleError(err, instance, type);
      });
    }
    return res;
  }
  if (isArray(fn)) {
    const values = [];
    for (let i = 0; i < fn.length; i++) {
      values.push(callWithAsyncErrorHandling(fn[i], instance, type, args));
    }
    return values;
  }
}
function handleError(err, instance, type, throwInDev = true) {
  const contextVNode = instance ? instance.vnode : null;
  const { errorHandler, throwUnhandledErrorInProduction } = instance && instance.appContext.config || EMPTY_OBJ;
  if (instance) {
    let cur = instance.parent;
    const exposedInstance = instance.proxy;
    const errorInfo = `https://vuejs.org/error-reference/#runtime-${type}`;
    while (cur) {
      const errorCapturedHooks = cur.ec;
      if (errorCapturedHooks) {
        for (let i = 0; i < errorCapturedHooks.length; i++) {
          if (errorCapturedHooks[i](err, exposedInstance, errorInfo) === false) {
            return;
          }
        }
      }
      cur = cur.parent;
    }
    if (errorHandler) {
      pauseTracking();
      callWithErrorHandling(errorHandler, null, 10, [
        err,
        exposedInstance,
        errorInfo
      ]);
      resetTracking();
      return;
    }
  }
  logError(err, type, contextVNode, throwInDev, throwUnhandledErrorInProduction);
}
function logError(err, type, contextVNode, throwInDev = true, throwInProd = false) {
  if (throwInProd) {
    throw err;
  } else {
    console.error(err);
  }
}
const queue = [];
let flushIndex = -1;
const pendingPostFlushCbs = [];
let activePostFlushCbs = null;
let postFlushIndex = 0;
const resolvedPromise = /* @__PURE__ */ Promise.resolve();
let currentFlushPromise = null;
function nextTick(fn) {
  const p2 = currentFlushPromise || resolvedPromise;
  return fn ? p2.then(this ? fn.bind(this) : fn) : p2;
}
function findInsertionIndex(id) {
  let start = flushIndex + 1;
  let end = queue.length;
  while (start < end) {
    const middle = start + end >>> 1;
    const middleJob = queue[middle];
    const middleJobId = getId(middleJob);
    if (middleJobId < id || middleJobId === id && middleJob.flags & 2) {
      start = middle + 1;
    } else {
      end = middle;
    }
  }
  return start;
}
function queueJob(job) {
  if (!(job.flags & 1)) {
    const jobId = getId(job);
    const lastJob = queue[queue.length - 1];
    if (!lastJob || // fast path when the job id is larger than the tail
    !(job.flags & 2) && jobId >= getId(lastJob)) {
      queue.push(job);
    } else {
      queue.splice(findInsertionIndex(jobId), 0, job);
    }
    job.flags |= 1;
    queueFlush();
  }
}
function queueFlush() {
  if (!currentFlushPromise) {
    currentFlushPromise = resolvedPromise.then(flushJobs);
  }
}
function queuePostFlushCb(cb) {
  if (!isArray(cb)) {
    if (activePostFlushCbs && cb.id === -1) {
      activePostFlushCbs.splice(postFlushIndex + 1, 0, cb);
    } else if (!(cb.flags & 1)) {
      pendingPostFlushCbs.push(cb);
      cb.flags |= 1;
    }
  } else {
    pendingPostFlushCbs.push(...cb);
  }
  queueFlush();
}
function flushPreFlushCbs(instance, seen, i = flushIndex + 1) {
  for (; i < queue.length; i++) {
    const cb = queue[i];
    if (cb && cb.flags & 2) {
      if (instance && cb.id !== instance.uid) {
        continue;
      }
      queue.splice(i, 1);
      i--;
      if (cb.flags & 4) {
        cb.flags &= -2;
      }
      cb();
      if (!(cb.flags & 4)) {
        cb.flags &= -2;
      }
    }
  }
}
function flushPostFlushCbs(seen) {
  if (pendingPostFlushCbs.length) {
    const deduped = [...new Set(pendingPostFlushCbs)].sort(
      (a, b) => getId(a) - getId(b)
    );
    pendingPostFlushCbs.length = 0;
    if (activePostFlushCbs) {
      activePostFlushCbs.push(...deduped);
      return;
    }
    activePostFlushCbs = deduped;
    for (postFlushIndex = 0; postFlushIndex < activePostFlushCbs.length; postFlushIndex++) {
      const cb = activePostFlushCbs[postFlushIndex];
      if (cb.flags & 4) {
        cb.flags &= -2;
      }
      if (!(cb.flags & 8)) cb();
      cb.flags &= -2;
    }
    activePostFlushCbs = null;
    postFlushIndex = 0;
  }
}
const getId = (job) => job.id == null ? job.flags & 2 ? -1 : Infinity : job.id;
function flushJobs(seen) {
  try {
    for (flushIndex = 0; flushIndex < queue.length; flushIndex++) {
      const job = queue[flushIndex];
      if (job && !(job.flags & 8)) {
        if (false) ;
        if (job.flags & 4) {
          job.flags &= ~1;
        }
        callWithErrorHandling(
          job,
          job.i,
          job.i ? 15 : 14
        );
        if (!(job.flags & 4)) {
          job.flags &= ~1;
        }
      }
    }
  } finally {
    for (; flushIndex < queue.length; flushIndex++) {
      const job = queue[flushIndex];
      if (job) {
        job.flags &= -2;
      }
    }
    flushIndex = -1;
    queue.length = 0;
    flushPostFlushCbs();
    currentFlushPromise = null;
    if (queue.length || pendingPostFlushCbs.length) {
      flushJobs();
    }
  }
}
let currentRenderingInstance = null;
let currentScopeId = null;
function setCurrentRenderingInstance(instance) {
  const prev = currentRenderingInstance;
  currentRenderingInstance = instance;
  currentScopeId = instance && instance.type.__scopeId || null;
  return prev;
}
function withCtx(fn, ctx = currentRenderingInstance, isNonScopedSlot) {
  if (!ctx) return fn;
  if (fn._n) {
    return fn;
  }
  const renderFnWithContext = (...args) => {
    if (renderFnWithContext._d) {
      setBlockTracking(-1);
    }
    const prevInstance = setCurrentRenderingInstance(ctx);
    let res;
    try {
      res = fn(...args);
    } finally {
      setCurrentRenderingInstance(prevInstance);
      if (renderFnWithContext._d) {
        setBlockTracking(1);
      }
    }
    return res;
  };
  renderFnWithContext._n = true;
  renderFnWithContext._c = true;
  renderFnWithContext._d = true;
  return renderFnWithContext;
}
function invokeDirectiveHook(vnode, prevVNode, instance, name) {
  const bindings = vnode.dirs;
  const oldBindings = prevVNode && prevVNode.dirs;
  for (let i = 0; i < bindings.length; i++) {
    const binding = bindings[i];
    if (oldBindings) {
      binding.oldValue = oldBindings[i].value;
    }
    let hook = binding.dir[name];
    if (hook) {
      pauseTracking();
      callWithAsyncErrorHandling(hook, instance, 8, [
        vnode.el,
        binding,
        vnode,
        prevVNode
      ]);
      resetTracking();
    }
  }
}
const TeleportEndKey = Symbol("_vte");
const isTeleport = (type) => type.__isTeleport;
function setTransitionHooks(vnode, hooks) {
  if (vnode.shapeFlag & 6 && vnode.component) {
    vnode.transition = hooks;
    setTransitionHooks(vnode.component.subTree, hooks);
  } else if (vnode.shapeFlag & 128) {
    vnode.ssContent.transition = hooks.clone(vnode.ssContent);
    vnode.ssFallback.transition = hooks.clone(vnode.ssFallback);
  } else {
    vnode.transition = hooks;
  }
}
/*! #__NO_SIDE_EFFECTS__ */
// @__NO_SIDE_EFFECTS__
function defineComponent(options, extraOptions) {
  return isFunction(options) ? (
    // #8236: extend call and options.name access are considered side-effects
    // by Rollup, so we have to wrap it in a pure-annotated IIFE.
    /* @__PURE__ */ (() => extend({ name: options.name }, extraOptions, { setup: options }))()
  ) : options;
}
function markAsyncBoundary(instance) {
  instance.ids = [instance.ids[0] + instance.ids[2]++ + "-", 0, 0];
}
function setRef(rawRef, oldRawRef, parentSuspense, vnode, isUnmount = false) {
  if (isArray(rawRef)) {
    rawRef.forEach(
      (r, i) => setRef(
        r,
        oldRawRef && (isArray(oldRawRef) ? oldRawRef[i] : oldRawRef),
        parentSuspense,
        vnode,
        isUnmount
      )
    );
    return;
  }
  if (isAsyncWrapper(vnode) && !isUnmount) {
    if (vnode.shapeFlag & 512 && vnode.type.__asyncResolved && vnode.component.subTree.component) {
      setRef(rawRef, oldRawRef, parentSuspense, vnode.component.subTree);
    }
    return;
  }
  const refValue = vnode.shapeFlag & 4 ? getComponentPublicInstance(vnode.component) : vnode.el;
  const value = isUnmount ? null : refValue;
  const { i: owner, r: ref3 } = rawRef;
  const oldRef = oldRawRef && oldRawRef.r;
  const refs = owner.refs === EMPTY_OBJ ? owner.refs = {} : owner.refs;
  const setupState = owner.setupState;
  const rawSetupState = toRaw(setupState);
  const canSetSetupRef = setupState === EMPTY_OBJ ? () => false : (key) => {
    return hasOwn(rawSetupState, key);
  };
  if (oldRef != null && oldRef !== ref3) {
    if (isString(oldRef)) {
      refs[oldRef] = null;
      if (canSetSetupRef(oldRef)) {
        setupState[oldRef] = null;
      }
    } else if (isRef(oldRef)) {
      oldRef.value = null;
    }
  }
  if (isFunction(ref3)) {
    callWithErrorHandling(ref3, owner, 12, [value, refs]);
  } else {
    const _isString = isString(ref3);
    const _isRef = isRef(ref3);
    if (_isString || _isRef) {
      const doSet = () => {
        if (rawRef.f) {
          const existing = _isString ? canSetSetupRef(ref3) ? setupState[ref3] : refs[ref3] : ref3.value;
          if (isUnmount) {
            isArray(existing) && remove(existing, refValue);
          } else {
            if (!isArray(existing)) {
              if (_isString) {
                refs[ref3] = [refValue];
                if (canSetSetupRef(ref3)) {
                  setupState[ref3] = refs[ref3];
                }
              } else {
                ref3.value = [refValue];
                if (rawRef.k) refs[rawRef.k] = ref3.value;
              }
            } else if (!existing.includes(refValue)) {
              existing.push(refValue);
            }
          }
        } else if (_isString) {
          refs[ref3] = value;
          if (canSetSetupRef(ref3)) {
            setupState[ref3] = value;
          }
        } else if (_isRef) {
          ref3.value = value;
          if (rawRef.k) refs[rawRef.k] = value;
        } else ;
      };
      if (value) {
        doSet.id = -1;
        queuePostRenderEffect(doSet, parentSuspense);
      } else {
        doSet();
      }
    }
  }
}
getGlobalThis().requestIdleCallback || ((cb) => setTimeout(cb, 1));
getGlobalThis().cancelIdleCallback || ((id) => clearTimeout(id));
const isAsyncWrapper = (i) => !!i.type.__asyncLoader;
const isKeepAlive = (vnode) => vnode.type.__isKeepAlive;
function onActivated(hook, target) {
  registerKeepAliveHook(hook, "a", target);
}
function onDeactivated(hook, target) {
  registerKeepAliveHook(hook, "da", target);
}
function registerKeepAliveHook(hook, type, target = currentInstance) {
  const wrappedHook = hook.__wdc || (hook.__wdc = () => {
    let current = target;
    while (current) {
      if (current.isDeactivated) {
        return;
      }
      current = current.parent;
    }
    return hook();
  });
  injectHook(type, wrappedHook, target);
  if (target) {
    let current = target.parent;
    while (current && current.parent) {
      if (isKeepAlive(current.parent.vnode)) {
        injectToKeepAliveRoot(wrappedHook, type, target, current);
      }
      current = current.parent;
    }
  }
}
function injectToKeepAliveRoot(hook, type, target, keepAliveRoot) {
  const injected = injectHook(
    type,
    hook,
    keepAliveRoot,
    true
    /* prepend */
  );
  onUnmounted(() => {
    remove(keepAliveRoot[type], injected);
  }, target);
}
function injectHook(type, hook, target = currentInstance, prepend = false) {
  if (target) {
    const hooks = target[type] || (target[type] = []);
    const wrappedHook = hook.__weh || (hook.__weh = (...args) => {
      pauseTracking();
      const reset = setCurrentInstance(target);
      const res = callWithAsyncErrorHandling(hook, target, type, args);
      reset();
      resetTracking();
      return res;
    });
    if (prepend) {
      hooks.unshift(wrappedHook);
    } else {
      hooks.push(wrappedHook);
    }
    return wrappedHook;
  }
}
const createHook = (lifecycle) => (hook, target = currentInstance) => {
  if (!isInSSRComponentSetup || lifecycle === "sp") {
    injectHook(lifecycle, (...args) => hook(...args), target);
  }
};
const onBeforeMount = createHook("bm");
const onMounted = createHook("m");
const onBeforeUpdate = createHook(
  "bu"
);
const onUpdated = createHook("u");
const onBeforeUnmount = createHook(
  "bum"
);
const onUnmounted = createHook("um");
const onServerPrefetch = createHook(
  "sp"
);
const onRenderTriggered = createHook("rtg");
const onRenderTracked = createHook("rtc");
function onErrorCaptured(hook, target = currentInstance) {
  injectHook("ec", hook, target);
}
const COMPONENTS = "components";
function resolveComponent(name, maybeSelfReference) {
  return resolveAsset(COMPONENTS, name, true, maybeSelfReference) || name;
}
const NULL_DYNAMIC_COMPONENT = Symbol.for("v-ndc");
function resolveAsset(type, name, warnMissing = true, maybeSelfReference = false) {
  const instance = currentRenderingInstance || currentInstance;
  if (instance) {
    const Component = instance.type;
    {
      const selfName = getComponentName(
        Component,
        false
      );
      if (selfName && (selfName === name || selfName === camelize(name) || selfName === capitalize(camelize(name)))) {
        return Component;
      }
    }
    const res = (
      // local registration
      // check instance[type] first which is resolved for options API
      resolve(instance[type] || Component[type], name) || // global registration
      resolve(instance.appContext[type], name)
    );
    if (!res && maybeSelfReference) {
      return Component;
    }
    return res;
  }
}
function resolve(registry, name) {
  return registry && (registry[name] || registry[camelize(name)] || registry[capitalize(camelize(name))]);
}
function renderSlot(slots, name, props = {}, fallback, noSlotted) {
  if (currentRenderingInstance.ce || currentRenderingInstance.parent && isAsyncWrapper(currentRenderingInstance.parent) && currentRenderingInstance.parent.ce) {
    return openBlock(), createBlock(
      Fragment,
      null,
      [createVNode("slot", props, fallback)],
      64
    );
  }
  let slot = slots[name];
  if (slot && slot._c) {
    slot._d = false;
  }
  openBlock();
  const validSlotContent = slot && ensureValidVNode(slot(props));
  const slotKey = props.key || // slot content array of a dynamic conditional slot may have a branch
  // key attached in the `createSlots` helper, respect that
  validSlotContent && validSlotContent.key;
  const rendered = createBlock(
    Fragment,
    {
      key: (slotKey && !isSymbol(slotKey) ? slotKey : `_${name}`) + // #7256 force differentiate fallback content from actual content
      ""
    },
    validSlotContent || [],
    validSlotContent && slots._ === 1 ? 64 : -2
  );
  if (slot && slot._c) {
    slot._d = true;
  }
  return rendered;
}
function ensureValidVNode(vnodes) {
  return vnodes.some((child) => {
    if (!isVNode(child)) return true;
    if (child.type === Comment) return false;
    if (child.type === Fragment && !ensureValidVNode(child.children))
      return false;
    return true;
  }) ? vnodes : null;
}
const getPublicInstance = (i) => {
  if (!i) return null;
  if (isStatefulComponent(i)) return getComponentPublicInstance(i);
  return getPublicInstance(i.parent);
};
const publicPropertiesMap = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ extend(/* @__PURE__ */ Object.create(null), {
    $: (i) => i,
    $el: (i) => i.vnode.el,
    $data: (i) => i.data,
    $props: (i) => i.props,
    $attrs: (i) => i.attrs,
    $slots: (i) => i.slots,
    $refs: (i) => i.refs,
    $parent: (i) => getPublicInstance(i.parent),
    $root: (i) => getPublicInstance(i.root),
    $host: (i) => i.ce,
    $emit: (i) => i.emit,
    $options: (i) => resolveMergedOptions(i),
    $forceUpdate: (i) => i.f || (i.f = () => {
      queueJob(i.update);
    }),
    $nextTick: (i) => i.n || (i.n = nextTick.bind(i.proxy)),
    $watch: (i) => instanceWatch.bind(i)
  })
);
const hasSetupBinding = (state, key) => state !== EMPTY_OBJ && !state.__isScriptSetup && hasOwn(state, key);
const PublicInstanceProxyHandlers = {
  get({ _: instance }, key) {
    if (key === "__v_skip") {
      return true;
    }
    const { ctx, setupState, data, props, accessCache, type, appContext } = instance;
    let normalizedProps;
    if (key[0] !== "$") {
      const n = accessCache[key];
      if (n !== void 0) {
        switch (n) {
          case 1:
            return setupState[key];
          case 2:
            return data[key];
          case 4:
            return ctx[key];
          case 3:
            return props[key];
        }
      } else if (hasSetupBinding(setupState, key)) {
        accessCache[key] = 1;
        return setupState[key];
      } else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
        accessCache[key] = 2;
        return data[key];
      } else if (
        // only cache other properties when instance has declared (thus stable)
        // props
        (normalizedProps = instance.propsOptions[0]) && hasOwn(normalizedProps, key)
      ) {
        accessCache[key] = 3;
        return props[key];
      } else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
        accessCache[key] = 4;
        return ctx[key];
      } else if (shouldCacheAccess) {
        accessCache[key] = 0;
      }
    }
    const publicGetter = publicPropertiesMap[key];
    let cssModule, globalProperties;
    if (publicGetter) {
      if (key === "$attrs") {
        track(instance.attrs, "get", "");
      }
      return publicGetter(instance);
    } else if (
      // css module (injected by vue-loader)
      (cssModule = type.__cssModules) && (cssModule = cssModule[key])
    ) {
      return cssModule;
    } else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
      accessCache[key] = 4;
      return ctx[key];
    } else if (
      // global properties
      globalProperties = appContext.config.globalProperties, hasOwn(globalProperties, key)
    ) {
      {
        return globalProperties[key];
      }
    } else ;
  },
  set({ _: instance }, key, value) {
    const { data, setupState, ctx } = instance;
    if (hasSetupBinding(setupState, key)) {
      setupState[key] = value;
      return true;
    } else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
      data[key] = value;
      return true;
    } else if (hasOwn(instance.props, key)) {
      return false;
    }
    if (key[0] === "$" && key.slice(1) in instance) {
      return false;
    } else {
      {
        ctx[key] = value;
      }
    }
    return true;
  },
  has({
    _: { data, setupState, accessCache, ctx, appContext, propsOptions }
  }, key) {
    let normalizedProps;
    return !!accessCache[key] || data !== EMPTY_OBJ && hasOwn(data, key) || hasSetupBinding(setupState, key) || (normalizedProps = propsOptions[0]) && hasOwn(normalizedProps, key) || hasOwn(ctx, key) || hasOwn(publicPropertiesMap, key) || hasOwn(appContext.config.globalProperties, key);
  },
  defineProperty(target, key, descriptor) {
    if (descriptor.get != null) {
      target._.accessCache[key] = 0;
    } else if (hasOwn(descriptor, "value")) {
      this.set(target, key, descriptor.value, null);
    }
    return Reflect.defineProperty(target, key, descriptor);
  }
};
function normalizePropsOrEmits(props) {
  return isArray(props) ? props.reduce(
    (normalized, p2) => (normalized[p2] = null, normalized),
    {}
  ) : props;
}
let shouldCacheAccess = true;
function applyOptions(instance) {
  const options = resolveMergedOptions(instance);
  const publicThis = instance.proxy;
  const ctx = instance.ctx;
  shouldCacheAccess = false;
  if (options.beforeCreate) {
    callHook(options.beforeCreate, instance, "bc");
  }
  const {
    // state
    data: dataOptions,
    computed: computedOptions,
    methods,
    watch: watchOptions,
    provide: provideOptions,
    inject: injectOptions,
    // lifecycle
    created,
    beforeMount,
    mounted,
    beforeUpdate,
    updated,
    activated,
    deactivated,
    beforeDestroy,
    beforeUnmount,
    destroyed,
    unmounted,
    render,
    renderTracked,
    renderTriggered,
    errorCaptured,
    serverPrefetch,
    // public API
    expose,
    inheritAttrs,
    // assets
    components,
    directives,
    filters
  } = options;
  const checkDuplicateProperties = null;
  if (injectOptions) {
    resolveInjections(injectOptions, ctx, checkDuplicateProperties);
  }
  if (methods) {
    for (const key in methods) {
      const methodHandler = methods[key];
      if (isFunction(methodHandler)) {
        {
          ctx[key] = methodHandler.bind(publicThis);
        }
      }
    }
  }
  if (dataOptions) {
    const data = dataOptions.call(publicThis, publicThis);
    if (!isObject(data)) ;
    else {
      instance.data = reactive(data);
    }
  }
  shouldCacheAccess = true;
  if (computedOptions) {
    for (const key in computedOptions) {
      const opt = computedOptions[key];
      const get = isFunction(opt) ? opt.bind(publicThis, publicThis) : isFunction(opt.get) ? opt.get.bind(publicThis, publicThis) : NOOP;
      const set = !isFunction(opt) && isFunction(opt.set) ? opt.set.bind(publicThis) : NOOP;
      const c = computed({
        get,
        set
      });
      Object.defineProperty(ctx, key, {
        enumerable: true,
        configurable: true,
        get: () => c.value,
        set: (v) => c.value = v
      });
    }
  }
  if (watchOptions) {
    for (const key in watchOptions) {
      createWatcher(watchOptions[key], ctx, publicThis, key);
    }
  }
  if (provideOptions) {
    const provides = isFunction(provideOptions) ? provideOptions.call(publicThis) : provideOptions;
    Reflect.ownKeys(provides).forEach((key) => {
      provide(key, provides[key]);
    });
  }
  if (created) {
    callHook(created, instance, "c");
  }
  function registerLifecycleHook(register, hook) {
    if (isArray(hook)) {
      hook.forEach((_hook) => register(_hook.bind(publicThis)));
    } else if (hook) {
      register(hook.bind(publicThis));
    }
  }
  registerLifecycleHook(onBeforeMount, beforeMount);
  registerLifecycleHook(onMounted, mounted);
  registerLifecycleHook(onBeforeUpdate, beforeUpdate);
  registerLifecycleHook(onUpdated, updated);
  registerLifecycleHook(onActivated, activated);
  registerLifecycleHook(onDeactivated, deactivated);
  registerLifecycleHook(onErrorCaptured, errorCaptured);
  registerLifecycleHook(onRenderTracked, renderTracked);
  registerLifecycleHook(onRenderTriggered, renderTriggered);
  registerLifecycleHook(onBeforeUnmount, beforeUnmount);
  registerLifecycleHook(onUnmounted, unmounted);
  registerLifecycleHook(onServerPrefetch, serverPrefetch);
  if (isArray(expose)) {
    if (expose.length) {
      const exposed = instance.exposed || (instance.exposed = {});
      expose.forEach((key) => {
        Object.defineProperty(exposed, key, {
          get: () => publicThis[key],
          set: (val) => publicThis[key] = val
        });
      });
    } else if (!instance.exposed) {
      instance.exposed = {};
    }
  }
  if (render && instance.render === NOOP) {
    instance.render = render;
  }
  if (inheritAttrs != null) {
    instance.inheritAttrs = inheritAttrs;
  }
  if (components) instance.components = components;
  if (directives) instance.directives = directives;
  if (serverPrefetch) {
    markAsyncBoundary(instance);
  }
}
function resolveInjections(injectOptions, ctx, checkDuplicateProperties = NOOP) {
  if (isArray(injectOptions)) {
    injectOptions = normalizeInject(injectOptions);
  }
  for (const key in injectOptions) {
    const opt = injectOptions[key];
    let injected;
    if (isObject(opt)) {
      if ("default" in opt) {
        injected = inject(
          opt.from || key,
          opt.default,
          true
        );
      } else {
        injected = inject(opt.from || key);
      }
    } else {
      injected = inject(opt);
    }
    if (isRef(injected)) {
      Object.defineProperty(ctx, key, {
        enumerable: true,
        configurable: true,
        get: () => injected.value,
        set: (v) => injected.value = v
      });
    } else {
      ctx[key] = injected;
    }
  }
}
function callHook(hook, instance, type) {
  callWithAsyncErrorHandling(
    isArray(hook) ? hook.map((h2) => h2.bind(instance.proxy)) : hook.bind(instance.proxy),
    instance,
    type
  );
}
function createWatcher(raw, ctx, publicThis, key) {
  let getter = key.includes(".") ? createPathGetter(publicThis, key) : () => publicThis[key];
  if (isString(raw)) {
    const handler = ctx[raw];
    if (isFunction(handler)) {
      {
        watch(getter, handler);
      }
    }
  } else if (isFunction(raw)) {
    {
      watch(getter, raw.bind(publicThis));
    }
  } else if (isObject(raw)) {
    if (isArray(raw)) {
      raw.forEach((r) => createWatcher(r, ctx, publicThis, key));
    } else {
      const handler = isFunction(raw.handler) ? raw.handler.bind(publicThis) : ctx[raw.handler];
      if (isFunction(handler)) {
        watch(getter, handler, raw);
      }
    }
  } else ;
}
function resolveMergedOptions(instance) {
  const base = instance.type;
  const { mixins, extends: extendsOptions } = base;
  const {
    mixins: globalMixins,
    optionsCache: cache,
    config: { optionMergeStrategies }
  } = instance.appContext;
  const cached = cache.get(base);
  let resolved;
  if (cached) {
    resolved = cached;
  } else if (!globalMixins.length && !mixins && !extendsOptions) {
    {
      resolved = base;
    }
  } else {
    resolved = {};
    if (globalMixins.length) {
      globalMixins.forEach(
        (m) => mergeOptions(resolved, m, optionMergeStrategies, true)
      );
    }
    mergeOptions(resolved, base, optionMergeStrategies);
  }
  if (isObject(base)) {
    cache.set(base, resolved);
  }
  return resolved;
}
function mergeOptions(to, from, strats, asMixin = false) {
  const { mixins, extends: extendsOptions } = from;
  if (extendsOptions) {
    mergeOptions(to, extendsOptions, strats, true);
  }
  if (mixins) {
    mixins.forEach(
      (m) => mergeOptions(to, m, strats, true)
    );
  }
  for (const key in from) {
    if (asMixin && key === "expose") ;
    else {
      const strat = internalOptionMergeStrats[key] || strats && strats[key];
      to[key] = strat ? strat(to[key], from[key]) : from[key];
    }
  }
  return to;
}
const internalOptionMergeStrats = {
  data: mergeDataFn,
  props: mergeEmitsOrPropsOptions,
  emits: mergeEmitsOrPropsOptions,
  // objects
  methods: mergeObjectOptions,
  computed: mergeObjectOptions,
  // lifecycle
  beforeCreate: mergeAsArray,
  created: mergeAsArray,
  beforeMount: mergeAsArray,
  mounted: mergeAsArray,
  beforeUpdate: mergeAsArray,
  updated: mergeAsArray,
  beforeDestroy: mergeAsArray,
  beforeUnmount: mergeAsArray,
  destroyed: mergeAsArray,
  unmounted: mergeAsArray,
  activated: mergeAsArray,
  deactivated: mergeAsArray,
  errorCaptured: mergeAsArray,
  serverPrefetch: mergeAsArray,
  // assets
  components: mergeObjectOptions,
  directives: mergeObjectOptions,
  // watch
  watch: mergeWatchOptions,
  // provide / inject
  provide: mergeDataFn,
  inject: mergeInject
};
function mergeDataFn(to, from) {
  if (!from) {
    return to;
  }
  if (!to) {
    return from;
  }
  return function mergedDataFn() {
    return extend(
      isFunction(to) ? to.call(this, this) : to,
      isFunction(from) ? from.call(this, this) : from
    );
  };
}
function mergeInject(to, from) {
  return mergeObjectOptions(normalizeInject(to), normalizeInject(from));
}
function normalizeInject(raw) {
  if (isArray(raw)) {
    const res = {};
    for (let i = 0; i < raw.length; i++) {
      res[raw[i]] = raw[i];
    }
    return res;
  }
  return raw;
}
function mergeAsArray(to, from) {
  return to ? [...new Set([].concat(to, from))] : from;
}
function mergeObjectOptions(to, from) {
  return to ? extend(/* @__PURE__ */ Object.create(null), to, from) : from;
}
function mergeEmitsOrPropsOptions(to, from) {
  if (to) {
    if (isArray(to) && isArray(from)) {
      return [.../* @__PURE__ */ new Set([...to, ...from])];
    }
    return extend(
      /* @__PURE__ */ Object.create(null),
      normalizePropsOrEmits(to),
      normalizePropsOrEmits(from != null ? from : {})
    );
  } else {
    return from;
  }
}
function mergeWatchOptions(to, from) {
  if (!to) return from;
  if (!from) return to;
  const merged = extend(/* @__PURE__ */ Object.create(null), to);
  for (const key in from) {
    merged[key] = mergeAsArray(to[key], from[key]);
  }
  return merged;
}
function createAppContext() {
  return {
    app: null,
    config: {
      isNativeTag: NO,
      performance: false,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let uid$1 = 0;
function createAppAPI(render, hydrate) {
  return function createApp2(rootComponent, rootProps = null) {
    if (!isFunction(rootComponent)) {
      rootComponent = extend({}, rootComponent);
    }
    if (rootProps != null && !isObject(rootProps)) {
      rootProps = null;
    }
    const context = createAppContext();
    const installedPlugins = /* @__PURE__ */ new WeakSet();
    const pluginCleanupFns = [];
    let isMounted = false;
    const app = context.app = {
      _uid: uid$1++,
      _component: rootComponent,
      _props: rootProps,
      _container: null,
      _context: context,
      _instance: null,
      version,
      get config() {
        return context.config;
      },
      set config(v) {
      },
      use(plugin, ...options) {
        if (installedPlugins.has(plugin)) ;
        else if (plugin && isFunction(plugin.install)) {
          installedPlugins.add(plugin);
          plugin.install(app, ...options);
        } else if (isFunction(plugin)) {
          installedPlugins.add(plugin);
          plugin(app, ...options);
        } else ;
        return app;
      },
      mixin(mixin) {
        {
          if (!context.mixins.includes(mixin)) {
            context.mixins.push(mixin);
          }
        }
        return app;
      },
      component(name, component) {
        if (!component) {
          return context.components[name];
        }
        context.components[name] = component;
        return app;
      },
      directive(name, directive) {
        if (!directive) {
          return context.directives[name];
        }
        context.directives[name] = directive;
        return app;
      },
      mount(rootContainer, isHydrate, namespace) {
        if (!isMounted) {
          const vnode = app._ceVNode || createVNode(rootComponent, rootProps);
          vnode.appContext = context;
          if (namespace === true) {
            namespace = "svg";
          } else if (namespace === false) {
            namespace = void 0;
          }
          {
            render(vnode, rootContainer, namespace);
          }
          isMounted = true;
          app._container = rootContainer;
          rootContainer.__vue_app__ = app;
          return getComponentPublicInstance(vnode.component);
        }
      },
      onUnmount(cleanupFn) {
        pluginCleanupFns.push(cleanupFn);
      },
      unmount() {
        if (isMounted) {
          callWithAsyncErrorHandling(
            pluginCleanupFns,
            app._instance,
            16
          );
          render(null, app._container);
          delete app._container.__vue_app__;
        }
      },
      provide(key, value) {
        context.provides[key] = value;
        return app;
      },
      runWithContext(fn) {
        const lastApp = currentApp;
        currentApp = app;
        try {
          return fn();
        } finally {
          currentApp = lastApp;
        }
      }
    };
    return app;
  };
}
let currentApp = null;
function provide(key, value) {
  if (!currentInstance) ;
  else {
    let provides = currentInstance.provides;
    const parentProvides = currentInstance.parent && currentInstance.parent.provides;
    if (parentProvides === provides) {
      provides = currentInstance.provides = Object.create(parentProvides);
    }
    provides[key] = value;
  }
}
function inject(key, defaultValue, treatDefaultAsFactory = false) {
  const instance = currentInstance || currentRenderingInstance;
  if (instance || currentApp) {
    let provides = currentApp ? currentApp._context.provides : instance ? instance.parent == null || instance.ce ? instance.vnode.appContext && instance.vnode.appContext.provides : instance.parent.provides : void 0;
    if (provides && key in provides) {
      return provides[key];
    } else if (arguments.length > 1) {
      return treatDefaultAsFactory && isFunction(defaultValue) ? defaultValue.call(instance && instance.proxy) : defaultValue;
    } else ;
  }
}
const internalObjectProto = {};
const createInternalObject = () => Object.create(internalObjectProto);
const isInternalObject = (obj) => Object.getPrototypeOf(obj) === internalObjectProto;
function initProps(instance, rawProps, isStateful, isSSR = false) {
  const props = {};
  const attrs = createInternalObject();
  instance.propsDefaults = /* @__PURE__ */ Object.create(null);
  setFullProps(instance, rawProps, props, attrs);
  for (const key in instance.propsOptions[0]) {
    if (!(key in props)) {
      props[key] = void 0;
    }
  }
  if (isStateful) {
    instance.props = isSSR ? props : shallowReactive(props);
  } else {
    if (!instance.type.props) {
      instance.props = attrs;
    } else {
      instance.props = props;
    }
  }
  instance.attrs = attrs;
}
function updateProps(instance, rawProps, rawPrevProps, optimized) {
  const {
    props,
    attrs,
    vnode: { patchFlag }
  } = instance;
  const rawCurrentProps = toRaw(props);
  const [options] = instance.propsOptions;
  let hasAttrsChanged = false;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    (optimized || patchFlag > 0) && !(patchFlag & 16)
  ) {
    if (patchFlag & 8) {
      const propsToUpdate = instance.vnode.dynamicProps;
      for (let i = 0; i < propsToUpdate.length; i++) {
        let key = propsToUpdate[i];
        if (isEmitListener(instance.emitsOptions, key)) {
          continue;
        }
        const value = rawProps[key];
        if (options) {
          if (hasOwn(attrs, key)) {
            if (value !== attrs[key]) {
              attrs[key] = value;
              hasAttrsChanged = true;
            }
          } else {
            const camelizedKey = camelize(key);
            props[camelizedKey] = resolvePropValue(
              options,
              rawCurrentProps,
              camelizedKey,
              value,
              instance,
              false
            );
          }
        } else {
          if (value !== attrs[key]) {
            attrs[key] = value;
            hasAttrsChanged = true;
          }
        }
      }
    }
  } else {
    if (setFullProps(instance, rawProps, props, attrs)) {
      hasAttrsChanged = true;
    }
    let kebabKey;
    for (const key in rawCurrentProps) {
      if (!rawProps || // for camelCase
      !hasOwn(rawProps, key) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((kebabKey = hyphenate(key)) === key || !hasOwn(rawProps, kebabKey))) {
        if (options) {
          if (rawPrevProps && // for camelCase
          (rawPrevProps[key] !== void 0 || // for kebab-case
          rawPrevProps[kebabKey] !== void 0)) {
            props[key] = resolvePropValue(
              options,
              rawCurrentProps,
              key,
              void 0,
              instance,
              true
            );
          }
        } else {
          delete props[key];
        }
      }
    }
    if (attrs !== rawCurrentProps) {
      for (const key in attrs) {
        if (!rawProps || !hasOwn(rawProps, key) && true) {
          delete attrs[key];
          hasAttrsChanged = true;
        }
      }
    }
  }
  if (hasAttrsChanged) {
    trigger(instance.attrs, "set", "");
  }
}
function setFullProps(instance, rawProps, props, attrs) {
  const [options, needCastKeys] = instance.propsOptions;
  let hasAttrsChanged = false;
  let rawCastValues;
  if (rawProps) {
    for (let key in rawProps) {
      if (isReservedProp(key)) {
        continue;
      }
      const value = rawProps[key];
      let camelKey;
      if (options && hasOwn(options, camelKey = camelize(key))) {
        if (!needCastKeys || !needCastKeys.includes(camelKey)) {
          props[camelKey] = value;
        } else {
          (rawCastValues || (rawCastValues = {}))[camelKey] = value;
        }
      } else if (!isEmitListener(instance.emitsOptions, key)) {
        if (!(key in attrs) || value !== attrs[key]) {
          attrs[key] = value;
          hasAttrsChanged = true;
        }
      }
    }
  }
  if (needCastKeys) {
    const rawCurrentProps = toRaw(props);
    const castValues = rawCastValues || EMPTY_OBJ;
    for (let i = 0; i < needCastKeys.length; i++) {
      const key = needCastKeys[i];
      props[key] = resolvePropValue(
        options,
        rawCurrentProps,
        key,
        castValues[key],
        instance,
        !hasOwn(castValues, key)
      );
    }
  }
  return hasAttrsChanged;
}
function resolvePropValue(options, props, key, value, instance, isAbsent) {
  const opt = options[key];
  if (opt != null) {
    const hasDefault = hasOwn(opt, "default");
    if (hasDefault && value === void 0) {
      const defaultValue = opt.default;
      if (opt.type !== Function && !opt.skipFactory && isFunction(defaultValue)) {
        const { propsDefaults } = instance;
        if (key in propsDefaults) {
          value = propsDefaults[key];
        } else {
          const reset = setCurrentInstance(instance);
          value = propsDefaults[key] = defaultValue.call(
            null,
            props
          );
          reset();
        }
      } else {
        value = defaultValue;
      }
      if (instance.ce) {
        instance.ce._setProp(key, value);
      }
    }
    if (opt[
      0
      /* shouldCast */
    ]) {
      if (isAbsent && !hasDefault) {
        value = false;
      } else if (opt[
        1
        /* shouldCastTrue */
      ] && (value === "" || value === hyphenate(key))) {
        value = true;
      }
    }
  }
  return value;
}
const mixinPropsCache = /* @__PURE__ */ new WeakMap();
function normalizePropsOptions(comp, appContext, asMixin = false) {
  const cache = asMixin ? mixinPropsCache : appContext.propsCache;
  const cached = cache.get(comp);
  if (cached) {
    return cached;
  }
  const raw = comp.props;
  const normalized = {};
  const needCastKeys = [];
  let hasExtends = false;
  if (!isFunction(comp)) {
    const extendProps = (raw2) => {
      hasExtends = true;
      const [props, keys] = normalizePropsOptions(raw2, appContext, true);
      extend(normalized, props);
      if (keys) needCastKeys.push(...keys);
    };
    if (!asMixin && appContext.mixins.length) {
      appContext.mixins.forEach(extendProps);
    }
    if (comp.extends) {
      extendProps(comp.extends);
    }
    if (comp.mixins) {
      comp.mixins.forEach(extendProps);
    }
  }
  if (!raw && !hasExtends) {
    if (isObject(comp)) {
      cache.set(comp, EMPTY_ARR);
    }
    return EMPTY_ARR;
  }
  if (isArray(raw)) {
    for (let i = 0; i < raw.length; i++) {
      const normalizedKey = camelize(raw[i]);
      if (validatePropName(normalizedKey)) {
        normalized[normalizedKey] = EMPTY_OBJ;
      }
    }
  } else if (raw) {
    for (const key in raw) {
      const normalizedKey = camelize(key);
      if (validatePropName(normalizedKey)) {
        const opt = raw[key];
        const prop = normalized[normalizedKey] = isArray(opt) || isFunction(opt) ? { type: opt } : extend({}, opt);
        const propType = prop.type;
        let shouldCast = false;
        let shouldCastTrue = true;
        if (isArray(propType)) {
          for (let index = 0; index < propType.length; ++index) {
            const type = propType[index];
            const typeName = isFunction(type) && type.name;
            if (typeName === "Boolean") {
              shouldCast = true;
              break;
            } else if (typeName === "String") {
              shouldCastTrue = false;
            }
          }
        } else {
          shouldCast = isFunction(propType) && propType.name === "Boolean";
        }
        prop[
          0
          /* shouldCast */
        ] = shouldCast;
        prop[
          1
          /* shouldCastTrue */
        ] = shouldCastTrue;
        if (shouldCast || hasOwn(prop, "default")) {
          needCastKeys.push(normalizedKey);
        }
      }
    }
  }
  const res = [normalized, needCastKeys];
  if (isObject(comp)) {
    cache.set(comp, res);
  }
  return res;
}
function validatePropName(key) {
  if (key[0] !== "$" && !isReservedProp(key)) {
    return true;
  }
  return false;
}
const isInternalKey = (key) => key[0] === "_" || key === "$stable";
const normalizeSlotValue = (value) => isArray(value) ? value.map(normalizeVNode) : [normalizeVNode(value)];
const normalizeSlot = (key, rawSlot, ctx) => {
  if (rawSlot._n) {
    return rawSlot;
  }
  const normalized = withCtx((...args) => {
    if (false) ;
    return normalizeSlotValue(rawSlot(...args));
  }, ctx);
  normalized._c = false;
  return normalized;
};
const normalizeObjectSlots = (rawSlots, slots, instance) => {
  const ctx = rawSlots._ctx;
  for (const key in rawSlots) {
    if (isInternalKey(key)) continue;
    const value = rawSlots[key];
    if (isFunction(value)) {
      slots[key] = normalizeSlot(key, value, ctx);
    } else if (value != null) {
      const normalized = normalizeSlotValue(value);
      slots[key] = () => normalized;
    }
  }
};
const normalizeVNodeSlots = (instance, children) => {
  const normalized = normalizeSlotValue(children);
  instance.slots.default = () => normalized;
};
const assignSlots = (slots, children, optimized) => {
  for (const key in children) {
    if (optimized || !isInternalKey(key)) {
      slots[key] = children[key];
    }
  }
};
const initSlots = (instance, children, optimized) => {
  const slots = instance.slots = createInternalObject();
  if (instance.vnode.shapeFlag & 32) {
    const cacheIndexes = children.__;
    if (cacheIndexes) def(slots, "__", cacheIndexes, true);
    const type = children._;
    if (type) {
      assignSlots(slots, children, optimized);
      if (optimized) {
        def(slots, "_", type, true);
      }
    } else {
      normalizeObjectSlots(children, slots);
    }
  } else if (children) {
    normalizeVNodeSlots(instance, children);
  }
};
const updateSlots = (instance, children, optimized) => {
  const { vnode, slots } = instance;
  let needDeletionCheck = true;
  let deletionComparisonTarget = EMPTY_OBJ;
  if (vnode.shapeFlag & 32) {
    const type = children._;
    if (type) {
      if (optimized && type === 1) {
        needDeletionCheck = false;
      } else {
        assignSlots(slots, children, optimized);
      }
    } else {
      needDeletionCheck = !children.$stable;
      normalizeObjectSlots(children, slots);
    }
    deletionComparisonTarget = children;
  } else if (children) {
    normalizeVNodeSlots(instance, children);
    deletionComparisonTarget = { default: 1 };
  }
  if (needDeletionCheck) {
    for (const key in slots) {
      if (!isInternalKey(key) && deletionComparisonTarget[key] == null) {
        delete slots[key];
      }
    }
  }
};
const queuePostRenderEffect = queueEffectWithSuspense;
function createRenderer(options) {
  return baseCreateRenderer(options);
}
function baseCreateRenderer(options, createHydrationFns) {
  const target = getGlobalThis();
  target.__VUE__ = true;
  const {
    insert: hostInsert,
    remove: hostRemove,
    patchProp: hostPatchProp,
    createElement: hostCreateElement,
    createText: hostCreateText,
    createComment: hostCreateComment,
    setText: hostSetText,
    setElementText: hostSetElementText,
    parentNode: hostParentNode,
    nextSibling: hostNextSibling,
    setScopeId: hostSetScopeId = NOOP,
    insertStaticContent: hostInsertStaticContent
  } = options;
  const patch = (n1, n2, container, anchor = null, parentComponent = null, parentSuspense = null, namespace = void 0, slotScopeIds = null, optimized = !!n2.dynamicChildren) => {
    if (n1 === n2) {
      return;
    }
    if (n1 && !isSameVNodeType(n1, n2)) {
      anchor = getNextHostNode(n1);
      unmount(n1, parentComponent, parentSuspense, true);
      n1 = null;
    }
    if (n2.patchFlag === -2) {
      optimized = false;
      n2.dynamicChildren = null;
    }
    const { type, ref: ref3, shapeFlag } = n2;
    switch (type) {
      case Text:
        processText(n1, n2, container, anchor);
        break;
      case Comment:
        processCommentNode(n1, n2, container, anchor);
        break;
      case Static:
        if (n1 == null) {
          mountStaticNode(n2, container, anchor, namespace);
        }
        break;
      case Fragment:
        processFragment(
          n1,
          n2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        break;
      default:
        if (shapeFlag & 1) {
          processElement(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (shapeFlag & 6) {
          processComponent(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (shapeFlag & 64) {
          type.process(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized,
            internals
          );
        } else if (shapeFlag & 128) {
          type.process(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized,
            internals
          );
        } else ;
    }
    if (ref3 != null && parentComponent) {
      setRef(ref3, n1 && n1.ref, parentSuspense, n2 || n1, !n2);
    } else if (ref3 == null && n1 && n1.ref != null) {
      setRef(n1.ref, null, parentSuspense, n1, true);
    }
  };
  const processText = (n1, n2, container, anchor) => {
    if (n1 == null) {
      hostInsert(
        n2.el = hostCreateText(n2.children),
        container,
        anchor
      );
    } else {
      const el = n2.el = n1.el;
      if (n2.children !== n1.children) {
        hostSetText(el, n2.children);
      }
    }
  };
  const processCommentNode = (n1, n2, container, anchor) => {
    if (n1 == null) {
      hostInsert(
        n2.el = hostCreateComment(n2.children || ""),
        container,
        anchor
      );
    } else {
      n2.el = n1.el;
    }
  };
  const mountStaticNode = (n2, container, anchor, namespace) => {
    [n2.el, n2.anchor] = hostInsertStaticContent(
      n2.children,
      container,
      anchor,
      namespace,
      n2.el,
      n2.anchor
    );
  };
  const moveStaticNode = ({ el, anchor }, container, nextSibling) => {
    let next;
    while (el && el !== anchor) {
      next = hostNextSibling(el);
      hostInsert(el, container, nextSibling);
      el = next;
    }
    hostInsert(anchor, container, nextSibling);
  };
  const removeStaticNode = ({ el, anchor }) => {
    let next;
    while (el && el !== anchor) {
      next = hostNextSibling(el);
      hostRemove(el);
      el = next;
    }
    hostRemove(anchor);
  };
  const processElement = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    if (n2.type === "svg") {
      namespace = "svg";
    } else if (n2.type === "math") {
      namespace = "mathml";
    }
    if (n1 == null) {
      mountElement(
        n2,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    } else {
      patchElement(
        n1,
        n2,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    }
  };
  const mountElement = (vnode, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    let el;
    let vnodeHook;
    const { props, shapeFlag, transition, dirs } = vnode;
    el = vnode.el = hostCreateElement(
      vnode.type,
      namespace,
      props && props.is,
      props
    );
    if (shapeFlag & 8) {
      hostSetElementText(el, vnode.children);
    } else if (shapeFlag & 16) {
      mountChildren(
        vnode.children,
        el,
        null,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(vnode, namespace),
        slotScopeIds,
        optimized
      );
    }
    if (dirs) {
      invokeDirectiveHook(vnode, null, parentComponent, "created");
    }
    setScopeId(el, vnode, vnode.scopeId, slotScopeIds, parentComponent);
    if (props) {
      for (const key in props) {
        if (key !== "value" && !isReservedProp(key)) {
          hostPatchProp(el, key, null, props[key], namespace, parentComponent);
        }
      }
      if ("value" in props) {
        hostPatchProp(el, "value", null, props.value, namespace);
      }
      if (vnodeHook = props.onVnodeBeforeMount) {
        invokeVNodeHook(vnodeHook, parentComponent, vnode);
      }
    }
    if (dirs) {
      invokeDirectiveHook(vnode, null, parentComponent, "beforeMount");
    }
    const needCallTransitionHooks = needTransition(parentSuspense, transition);
    if (needCallTransitionHooks) {
      transition.beforeEnter(el);
    }
    hostInsert(el, container, anchor);
    if ((vnodeHook = props && props.onVnodeMounted) || needCallTransitionHooks || dirs) {
      queuePostRenderEffect(() => {
        vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
        needCallTransitionHooks && transition.enter(el);
        dirs && invokeDirectiveHook(vnode, null, parentComponent, "mounted");
      }, parentSuspense);
    }
  };
  const setScopeId = (el, vnode, scopeId, slotScopeIds, parentComponent) => {
    if (scopeId) {
      hostSetScopeId(el, scopeId);
    }
    if (slotScopeIds) {
      for (let i = 0; i < slotScopeIds.length; i++) {
        hostSetScopeId(el, slotScopeIds[i]);
      }
    }
    if (parentComponent) {
      let subTree = parentComponent.subTree;
      if (vnode === subTree || isSuspense(subTree.type) && (subTree.ssContent === vnode || subTree.ssFallback === vnode)) {
        const parentVNode = parentComponent.vnode;
        setScopeId(
          el,
          parentVNode,
          parentVNode.scopeId,
          parentVNode.slotScopeIds,
          parentComponent.parent
        );
      }
    }
  };
  const mountChildren = (children, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, start = 0) => {
    for (let i = start; i < children.length; i++) {
      const child = children[i] = optimized ? cloneIfMounted(children[i]) : normalizeVNode(children[i]);
      patch(
        null,
        child,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    }
  };
  const patchElement = (n1, n2, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    const el = n2.el = n1.el;
    let { patchFlag, dynamicChildren, dirs } = n2;
    patchFlag |= n1.patchFlag & 16;
    const oldProps = n1.props || EMPTY_OBJ;
    const newProps = n2.props || EMPTY_OBJ;
    let vnodeHook;
    parentComponent && toggleRecurse(parentComponent, false);
    if (vnodeHook = newProps.onVnodeBeforeUpdate) {
      invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
    }
    if (dirs) {
      invokeDirectiveHook(n2, n1, parentComponent, "beforeUpdate");
    }
    parentComponent && toggleRecurse(parentComponent, true);
    if (oldProps.innerHTML && newProps.innerHTML == null || oldProps.textContent && newProps.textContent == null) {
      hostSetElementText(el, "");
    }
    if (dynamicChildren) {
      patchBlockChildren(
        n1.dynamicChildren,
        dynamicChildren,
        el,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(n2, namespace),
        slotScopeIds
      );
    } else if (!optimized) {
      patchChildren(
        n1,
        n2,
        el,
        null,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(n2, namespace),
        slotScopeIds,
        false
      );
    }
    if (patchFlag > 0) {
      if (patchFlag & 16) {
        patchProps(el, oldProps, newProps, parentComponent, namespace);
      } else {
        if (patchFlag & 2) {
          if (oldProps.class !== newProps.class) {
            hostPatchProp(el, "class", null, newProps.class, namespace);
          }
        }
        if (patchFlag & 4) {
          hostPatchProp(el, "style", oldProps.style, newProps.style, namespace);
        }
        if (patchFlag & 8) {
          const propsToUpdate = n2.dynamicProps;
          for (let i = 0; i < propsToUpdate.length; i++) {
            const key = propsToUpdate[i];
            const prev = oldProps[key];
            const next = newProps[key];
            if (next !== prev || key === "value") {
              hostPatchProp(el, key, prev, next, namespace, parentComponent);
            }
          }
        }
      }
      if (patchFlag & 1) {
        if (n1.children !== n2.children) {
          hostSetElementText(el, n2.children);
        }
      }
    } else if (!optimized && dynamicChildren == null) {
      patchProps(el, oldProps, newProps, parentComponent, namespace);
    }
    if ((vnodeHook = newProps.onVnodeUpdated) || dirs) {
      queuePostRenderEffect(() => {
        vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
        dirs && invokeDirectiveHook(n2, n1, parentComponent, "updated");
      }, parentSuspense);
    }
  };
  const patchBlockChildren = (oldChildren, newChildren, fallbackContainer, parentComponent, parentSuspense, namespace, slotScopeIds) => {
    for (let i = 0; i < newChildren.length; i++) {
      const oldVNode = oldChildren[i];
      const newVNode = newChildren[i];
      const container = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        oldVNode.el && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (oldVNode.type === Fragment || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !isSameVNodeType(oldVNode, newVNode) || // - In the case of a component, it could contain anything.
        oldVNode.shapeFlag & (6 | 64 | 128)) ? hostParentNode(oldVNode.el) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          fallbackContainer
        )
      );
      patch(
        oldVNode,
        newVNode,
        container,
        null,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        true
      );
    }
  };
  const patchProps = (el, oldProps, newProps, parentComponent, namespace) => {
    if (oldProps !== newProps) {
      if (oldProps !== EMPTY_OBJ) {
        for (const key in oldProps) {
          if (!isReservedProp(key) && !(key in newProps)) {
            hostPatchProp(
              el,
              key,
              oldProps[key],
              null,
              namespace,
              parentComponent
            );
          }
        }
      }
      for (const key in newProps) {
        if (isReservedProp(key)) continue;
        const next = newProps[key];
        const prev = oldProps[key];
        if (next !== prev && key !== "value") {
          hostPatchProp(el, key, prev, next, namespace, parentComponent);
        }
      }
      if ("value" in newProps) {
        hostPatchProp(el, "value", oldProps.value, newProps.value, namespace);
      }
    }
  };
  const processFragment = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    const fragmentStartAnchor = n2.el = n1 ? n1.el : hostCreateText("");
    const fragmentEndAnchor = n2.anchor = n1 ? n1.anchor : hostCreateText("");
    let { patchFlag, dynamicChildren, slotScopeIds: fragmentSlotScopeIds } = n2;
    if (fragmentSlotScopeIds) {
      slotScopeIds = slotScopeIds ? slotScopeIds.concat(fragmentSlotScopeIds) : fragmentSlotScopeIds;
    }
    if (n1 == null) {
      hostInsert(fragmentStartAnchor, container, anchor);
      hostInsert(fragmentEndAnchor, container, anchor);
      mountChildren(
        // #10007
        // such fragment like `<></>` will be compiled into
        // a fragment which doesn't have a children.
        // In this case fallback to an empty array
        n2.children || [],
        container,
        fragmentEndAnchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    } else {
      if (patchFlag > 0 && patchFlag & 64 && dynamicChildren && // #2715 the previous fragment could've been a BAILed one as a result
      // of renderSlot() with no valid children
      n1.dynamicChildren) {
        patchBlockChildren(
          n1.dynamicChildren,
          dynamicChildren,
          container,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds
        );
        if (
          // #2080 if the stable fragment has a key, it's a <template v-for> that may
          //  get moved around. Make sure all root level vnodes inherit el.
          // #2134 or if it's a component root, it may also get moved around
          // as the component is being moved.
          n2.key != null || parentComponent && n2 === parentComponent.subTree
        ) {
          traverseStaticChildren(
            n1,
            n2,
            true
            /* shallow */
          );
        }
      } else {
        patchChildren(
          n1,
          n2,
          container,
          fragmentEndAnchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      }
    }
  };
  const processComponent = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    n2.slotScopeIds = slotScopeIds;
    if (n1 == null) {
      if (n2.shapeFlag & 512) {
        parentComponent.ctx.activate(
          n2,
          container,
          anchor,
          namespace,
          optimized
        );
      } else {
        mountComponent(
          n2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          optimized
        );
      }
    } else {
      updateComponent(n1, n2, optimized);
    }
  };
  const mountComponent = (initialVNode, container, anchor, parentComponent, parentSuspense, namespace, optimized) => {
    const instance = initialVNode.component = createComponentInstance(
      initialVNode,
      parentComponent,
      parentSuspense
    );
    if (isKeepAlive(initialVNode)) {
      instance.ctx.renderer = internals;
    }
    {
      setupComponent(instance, false, optimized);
    }
    if (instance.asyncDep) {
      parentSuspense && parentSuspense.registerDep(instance, setupRenderEffect, optimized);
      if (!initialVNode.el) {
        const placeholder = instance.subTree = createVNode(Comment);
        processCommentNode(null, placeholder, container, anchor);
      }
    } else {
      setupRenderEffect(
        instance,
        initialVNode,
        container,
        anchor,
        parentSuspense,
        namespace,
        optimized
      );
    }
  };
  const updateComponent = (n1, n2, optimized) => {
    const instance = n2.component = n1.component;
    if (shouldUpdateComponent(n1, n2, optimized)) {
      if (instance.asyncDep && !instance.asyncResolved) {
        updateComponentPreRender(instance, n2, optimized);
        return;
      } else {
        instance.next = n2;
        instance.update();
      }
    } else {
      n2.el = n1.el;
      instance.vnode = n2;
    }
  };
  const setupRenderEffect = (instance, initialVNode, container, anchor, parentSuspense, namespace, optimized) => {
    const componentUpdateFn = () => {
      if (!instance.isMounted) {
        let vnodeHook;
        const { el, props } = initialVNode;
        const { bm, m, parent, root, type } = instance;
        const isAsyncWrapperVNode = isAsyncWrapper(initialVNode);
        toggleRecurse(instance, false);
        if (bm) {
          invokeArrayFns(bm);
        }
        if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeBeforeMount)) {
          invokeVNodeHook(vnodeHook, parent, initialVNode);
        }
        toggleRecurse(instance, true);
        {
          if (root.ce && // @ts-expect-error _def is private
          root.ce._def.shadowRoot !== false) {
            root.ce._injectChildStyle(type);
          }
          const subTree = instance.subTree = renderComponentRoot(instance);
          patch(
            null,
            subTree,
            container,
            anchor,
            instance,
            parentSuspense,
            namespace
          );
          initialVNode.el = subTree.el;
        }
        if (m) {
          queuePostRenderEffect(m, parentSuspense);
        }
        if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeMounted)) {
          const scopedInitialVNode = initialVNode;
          queuePostRenderEffect(
            () => invokeVNodeHook(vnodeHook, parent, scopedInitialVNode),
            parentSuspense
          );
        }
        if (initialVNode.shapeFlag & 256 || parent && isAsyncWrapper(parent.vnode) && parent.vnode.shapeFlag & 256) {
          instance.a && queuePostRenderEffect(instance.a, parentSuspense);
        }
        instance.isMounted = true;
        initialVNode = container = anchor = null;
      } else {
        let { next, bu, u, parent, vnode } = instance;
        {
          const nonHydratedAsyncRoot = locateNonHydratedAsyncRoot(instance);
          if (nonHydratedAsyncRoot) {
            if (next) {
              next.el = vnode.el;
              updateComponentPreRender(instance, next, optimized);
            }
            nonHydratedAsyncRoot.asyncDep.then(() => {
              if (!instance.isUnmounted) {
                componentUpdateFn();
              }
            });
            return;
          }
        }
        let originNext = next;
        let vnodeHook;
        toggleRecurse(instance, false);
        if (next) {
          next.el = vnode.el;
          updateComponentPreRender(instance, next, optimized);
        } else {
          next = vnode;
        }
        if (bu) {
          invokeArrayFns(bu);
        }
        if (vnodeHook = next.props && next.props.onVnodeBeforeUpdate) {
          invokeVNodeHook(vnodeHook, parent, next, vnode);
        }
        toggleRecurse(instance, true);
        const nextTree = renderComponentRoot(instance);
        const prevTree = instance.subTree;
        instance.subTree = nextTree;
        patch(
          prevTree,
          nextTree,
          // parent may have changed if it's in a teleport
          hostParentNode(prevTree.el),
          // anchor may have changed if it's in a fragment
          getNextHostNode(prevTree),
          instance,
          parentSuspense,
          namespace
        );
        next.el = nextTree.el;
        if (originNext === null) {
          updateHOCHostEl(instance, nextTree.el);
        }
        if (u) {
          queuePostRenderEffect(u, parentSuspense);
        }
        if (vnodeHook = next.props && next.props.onVnodeUpdated) {
          queuePostRenderEffect(
            () => invokeVNodeHook(vnodeHook, parent, next, vnode),
            parentSuspense
          );
        }
      }
    };
    instance.scope.on();
    const effect2 = instance.effect = new ReactiveEffect(componentUpdateFn);
    instance.scope.off();
    const update = instance.update = effect2.run.bind(effect2);
    const job = instance.job = effect2.runIfDirty.bind(effect2);
    job.i = instance;
    job.id = instance.uid;
    effect2.scheduler = () => queueJob(job);
    toggleRecurse(instance, true);
    update();
  };
  const updateComponentPreRender = (instance, nextVNode, optimized) => {
    nextVNode.component = instance;
    const prevProps = instance.vnode.props;
    instance.vnode = nextVNode;
    instance.next = null;
    updateProps(instance, nextVNode.props, prevProps, optimized);
    updateSlots(instance, nextVNode.children, optimized);
    pauseTracking();
    flushPreFlushCbs(instance);
    resetTracking();
  };
  const patchChildren = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized = false) => {
    const c1 = n1 && n1.children;
    const prevShapeFlag = n1 ? n1.shapeFlag : 0;
    const c2 = n2.children;
    const { patchFlag, shapeFlag } = n2;
    if (patchFlag > 0) {
      if (patchFlag & 128) {
        patchKeyedChildren(
          c1,
          c2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        return;
      } else if (patchFlag & 256) {
        patchUnkeyedChildren(
          c1,
          c2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        return;
      }
    }
    if (shapeFlag & 8) {
      if (prevShapeFlag & 16) {
        unmountChildren(c1, parentComponent, parentSuspense);
      }
      if (c2 !== c1) {
        hostSetElementText(container, c2);
      }
    } else {
      if (prevShapeFlag & 16) {
        if (shapeFlag & 16) {
          patchKeyedChildren(
            c1,
            c2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else {
          unmountChildren(c1, parentComponent, parentSuspense, true);
        }
      } else {
        if (prevShapeFlag & 8) {
          hostSetElementText(container, "");
        }
        if (shapeFlag & 16) {
          mountChildren(
            c2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        }
      }
    }
  };
  const patchUnkeyedChildren = (c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    c1 = c1 || EMPTY_ARR;
    c2 = c2 || EMPTY_ARR;
    const oldLength = c1.length;
    const newLength = c2.length;
    const commonLength = Math.min(oldLength, newLength);
    let i;
    for (i = 0; i < commonLength; i++) {
      const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
      patch(
        c1[i],
        nextChild,
        container,
        null,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    }
    if (oldLength > newLength) {
      unmountChildren(
        c1,
        parentComponent,
        parentSuspense,
        true,
        false,
        commonLength
      );
    } else {
      mountChildren(
        c2,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized,
        commonLength
      );
    }
  };
  const patchKeyedChildren = (c1, c2, container, parentAnchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    let i = 0;
    const l2 = c2.length;
    let e1 = c1.length - 1;
    let e2 = l2 - 1;
    while (i <= e1 && i <= e2) {
      const n1 = c1[i];
      const n2 = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
      if (isSameVNodeType(n1, n2)) {
        patch(
          n1,
          n2,
          container,
          null,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      } else {
        break;
      }
      i++;
    }
    while (i <= e1 && i <= e2) {
      const n1 = c1[e1];
      const n2 = c2[e2] = optimized ? cloneIfMounted(c2[e2]) : normalizeVNode(c2[e2]);
      if (isSameVNodeType(n1, n2)) {
        patch(
          n1,
          n2,
          container,
          null,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      } else {
        break;
      }
      e1--;
      e2--;
    }
    if (i > e1) {
      if (i <= e2) {
        const nextPos = e2 + 1;
        const anchor = nextPos < l2 ? c2[nextPos].el : parentAnchor;
        while (i <= e2) {
          patch(
            null,
            c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]),
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
          i++;
        }
      }
    } else if (i > e2) {
      while (i <= e1) {
        unmount(c1[i], parentComponent, parentSuspense, true);
        i++;
      }
    } else {
      const s1 = i;
      const s2 = i;
      const keyToNewIndexMap = /* @__PURE__ */ new Map();
      for (i = s2; i <= e2; i++) {
        const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
        if (nextChild.key != null) {
          keyToNewIndexMap.set(nextChild.key, i);
        }
      }
      let j;
      let patched = 0;
      const toBePatched = e2 - s2 + 1;
      let moved = false;
      let maxNewIndexSoFar = 0;
      const newIndexToOldIndexMap = new Array(toBePatched);
      for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0;
      for (i = s1; i <= e1; i++) {
        const prevChild = c1[i];
        if (patched >= toBePatched) {
          unmount(prevChild, parentComponent, parentSuspense, true);
          continue;
        }
        let newIndex;
        if (prevChild.key != null) {
          newIndex = keyToNewIndexMap.get(prevChild.key);
        } else {
          for (j = s2; j <= e2; j++) {
            if (newIndexToOldIndexMap[j - s2] === 0 && isSameVNodeType(prevChild, c2[j])) {
              newIndex = j;
              break;
            }
          }
        }
        if (newIndex === void 0) {
          unmount(prevChild, parentComponent, parentSuspense, true);
        } else {
          newIndexToOldIndexMap[newIndex - s2] = i + 1;
          if (newIndex >= maxNewIndexSoFar) {
            maxNewIndexSoFar = newIndex;
          } else {
            moved = true;
          }
          patch(
            prevChild,
            c2[newIndex],
            container,
            null,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
          patched++;
        }
      }
      const increasingNewIndexSequence = moved ? getSequence(newIndexToOldIndexMap) : EMPTY_ARR;
      j = increasingNewIndexSequence.length - 1;
      for (i = toBePatched - 1; i >= 0; i--) {
        const nextIndex = s2 + i;
        const nextChild = c2[nextIndex];
        const anchor = nextIndex + 1 < l2 ? c2[nextIndex + 1].el : parentAnchor;
        if (newIndexToOldIndexMap[i] === 0) {
          patch(
            null,
            nextChild,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (moved) {
          if (j < 0 || i !== increasingNewIndexSequence[j]) {
            move(nextChild, container, anchor, 2);
          } else {
            j--;
          }
        }
      }
    }
  };
  const move = (vnode, container, anchor, moveType, parentSuspense = null) => {
    const { el, type, transition, children, shapeFlag } = vnode;
    if (shapeFlag & 6) {
      move(vnode.component.subTree, container, anchor, moveType);
      return;
    }
    if (shapeFlag & 128) {
      vnode.suspense.move(container, anchor, moveType);
      return;
    }
    if (shapeFlag & 64) {
      type.move(vnode, container, anchor, internals);
      return;
    }
    if (type === Fragment) {
      hostInsert(el, container, anchor);
      for (let i = 0; i < children.length; i++) {
        move(children[i], container, anchor, moveType);
      }
      hostInsert(vnode.anchor, container, anchor);
      return;
    }
    if (type === Static) {
      moveStaticNode(vnode, container, anchor);
      return;
    }
    const needTransition2 = moveType !== 2 && shapeFlag & 1 && transition;
    if (needTransition2) {
      if (moveType === 0) {
        transition.beforeEnter(el);
        hostInsert(el, container, anchor);
        queuePostRenderEffect(() => transition.enter(el), parentSuspense);
      } else {
        const { leave, delayLeave, afterLeave } = transition;
        const remove22 = () => {
          if (vnode.ctx.isUnmounted) {
            hostRemove(el);
          } else {
            hostInsert(el, container, anchor);
          }
        };
        const performLeave = () => {
          leave(el, () => {
            remove22();
            afterLeave && afterLeave();
          });
        };
        if (delayLeave) {
          delayLeave(el, remove22, performLeave);
        } else {
          performLeave();
        }
      }
    } else {
      hostInsert(el, container, anchor);
    }
  };
  const unmount = (vnode, parentComponent, parentSuspense, doRemove = false, optimized = false) => {
    const {
      type,
      props,
      ref: ref3,
      children,
      dynamicChildren,
      shapeFlag,
      patchFlag,
      dirs,
      cacheIndex
    } = vnode;
    if (patchFlag === -2) {
      optimized = false;
    }
    if (ref3 != null) {
      pauseTracking();
      setRef(ref3, null, parentSuspense, vnode, true);
      resetTracking();
    }
    if (cacheIndex != null) {
      parentComponent.renderCache[cacheIndex] = void 0;
    }
    if (shapeFlag & 256) {
      parentComponent.ctx.deactivate(vnode);
      return;
    }
    const shouldInvokeDirs = shapeFlag & 1 && dirs;
    const shouldInvokeVnodeHook = !isAsyncWrapper(vnode);
    let vnodeHook;
    if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeBeforeUnmount)) {
      invokeVNodeHook(vnodeHook, parentComponent, vnode);
    }
    if (shapeFlag & 6) {
      unmountComponent(vnode.component, parentSuspense, doRemove);
    } else {
      if (shapeFlag & 128) {
        vnode.suspense.unmount(parentSuspense, doRemove);
        return;
      }
      if (shouldInvokeDirs) {
        invokeDirectiveHook(vnode, null, parentComponent, "beforeUnmount");
      }
      if (shapeFlag & 64) {
        vnode.type.remove(
          vnode,
          parentComponent,
          parentSuspense,
          internals,
          doRemove
        );
      } else if (dynamicChildren && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !dynamicChildren.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (type !== Fragment || patchFlag > 0 && patchFlag & 64)) {
        unmountChildren(
          dynamicChildren,
          parentComponent,
          parentSuspense,
          false,
          true
        );
      } else if (type === Fragment && patchFlag & (128 | 256) || !optimized && shapeFlag & 16) {
        unmountChildren(children, parentComponent, parentSuspense);
      }
      if (doRemove) {
        remove2(vnode);
      }
    }
    if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeUnmounted) || shouldInvokeDirs) {
      queuePostRenderEffect(() => {
        vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
        shouldInvokeDirs && invokeDirectiveHook(vnode, null, parentComponent, "unmounted");
      }, parentSuspense);
    }
  };
  const remove2 = (vnode) => {
    const { type, el, anchor, transition } = vnode;
    if (type === Fragment) {
      {
        removeFragment(el, anchor);
      }
      return;
    }
    if (type === Static) {
      removeStaticNode(vnode);
      return;
    }
    const performRemove = () => {
      hostRemove(el);
      if (transition && !transition.persisted && transition.afterLeave) {
        transition.afterLeave();
      }
    };
    if (vnode.shapeFlag & 1 && transition && !transition.persisted) {
      const { leave, delayLeave } = transition;
      const performLeave = () => leave(el, performRemove);
      if (delayLeave) {
        delayLeave(vnode.el, performRemove, performLeave);
      } else {
        performLeave();
      }
    } else {
      performRemove();
    }
  };
  const removeFragment = (cur, end) => {
    let next;
    while (cur !== end) {
      next = hostNextSibling(cur);
      hostRemove(cur);
      cur = next;
    }
    hostRemove(end);
  };
  const unmountComponent = (instance, parentSuspense, doRemove) => {
    const {
      bum,
      scope,
      job,
      subTree,
      um,
      m,
      a,
      parent,
      slots: { __: slotCacheKeys }
    } = instance;
    invalidateMount(m);
    invalidateMount(a);
    if (bum) {
      invokeArrayFns(bum);
    }
    if (parent && isArray(slotCacheKeys)) {
      slotCacheKeys.forEach((v) => {
        parent.renderCache[v] = void 0;
      });
    }
    scope.stop();
    if (job) {
      job.flags |= 8;
      unmount(subTree, instance, parentSuspense, doRemove);
    }
    if (um) {
      queuePostRenderEffect(um, parentSuspense);
    }
    queuePostRenderEffect(() => {
      instance.isUnmounted = true;
    }, parentSuspense);
    if (parentSuspense && parentSuspense.pendingBranch && !parentSuspense.isUnmounted && instance.asyncDep && !instance.asyncResolved && instance.suspenseId === parentSuspense.pendingId) {
      parentSuspense.deps--;
      if (parentSuspense.deps === 0) {
        parentSuspense.resolve();
      }
    }
  };
  const unmountChildren = (children, parentComponent, parentSuspense, doRemove = false, optimized = false, start = 0) => {
    for (let i = start; i < children.length; i++) {
      unmount(children[i], parentComponent, parentSuspense, doRemove, optimized);
    }
  };
  const getNextHostNode = (vnode) => {
    if (vnode.shapeFlag & 6) {
      return getNextHostNode(vnode.component.subTree);
    }
    if (vnode.shapeFlag & 128) {
      return vnode.suspense.next();
    }
    const el = hostNextSibling(vnode.anchor || vnode.el);
    const teleportEnd = el && el[TeleportEndKey];
    return teleportEnd ? hostNextSibling(teleportEnd) : el;
  };
  let isFlushing = false;
  const render = (vnode, container, namespace) => {
    if (vnode == null) {
      if (container._vnode) {
        unmount(container._vnode, null, null, true);
      }
    } else {
      patch(
        container._vnode || null,
        vnode,
        container,
        null,
        null,
        null,
        namespace
      );
    }
    container._vnode = vnode;
    if (!isFlushing) {
      isFlushing = true;
      flushPreFlushCbs();
      flushPostFlushCbs();
      isFlushing = false;
    }
  };
  const internals = {
    p: patch,
    um: unmount,
    m: move,
    r: remove2,
    mt: mountComponent,
    mc: mountChildren,
    pc: patchChildren,
    pbc: patchBlockChildren,
    n: getNextHostNode,
    o: options
  };
  let hydrate;
  return {
    render,
    hydrate,
    createApp: createAppAPI(render)
  };
}
function resolveChildrenNamespace({ type, props }, currentNamespace) {
  return currentNamespace === "svg" && type === "foreignObject" || currentNamespace === "mathml" && type === "annotation-xml" && props && props.encoding && props.encoding.includes("html") ? void 0 : currentNamespace;
}
function toggleRecurse({ effect: effect2, job }, allowed) {
  if (allowed) {
    effect2.flags |= 32;
    job.flags |= 4;
  } else {
    effect2.flags &= -33;
    job.flags &= -5;
  }
}
function needTransition(parentSuspense, transition) {
  return (!parentSuspense || parentSuspense && !parentSuspense.pendingBranch) && transition && !transition.persisted;
}
function traverseStaticChildren(n1, n2, shallow = false) {
  const ch1 = n1.children;
  const ch2 = n2.children;
  if (isArray(ch1) && isArray(ch2)) {
    for (let i = 0; i < ch1.length; i++) {
      const c1 = ch1[i];
      let c2 = ch2[i];
      if (c2.shapeFlag & 1 && !c2.dynamicChildren) {
        if (c2.patchFlag <= 0 || c2.patchFlag === 32) {
          c2 = ch2[i] = cloneIfMounted(ch2[i]);
          c2.el = c1.el;
        }
        if (!shallow && c2.patchFlag !== -2)
          traverseStaticChildren(c1, c2);
      }
      if (c2.type === Text) {
        c2.el = c1.el;
      }
      if (c2.type === Comment && !c2.el) {
        c2.el = c1.el;
      }
    }
  }
}
function getSequence(arr) {
  const p2 = arr.slice();
  const result = [0];
  let i, j, u, v, c;
  const len = arr.length;
  for (i = 0; i < len; i++) {
    const arrI = arr[i];
    if (arrI !== 0) {
      j = result[result.length - 1];
      if (arr[j] < arrI) {
        p2[i] = j;
        result.push(i);
        continue;
      }
      u = 0;
      v = result.length - 1;
      while (u < v) {
        c = u + v >> 1;
        if (arr[result[c]] < arrI) {
          u = c + 1;
        } else {
          v = c;
        }
      }
      if (arrI < arr[result[u]]) {
        if (u > 0) {
          p2[i] = result[u - 1];
        }
        result[u] = i;
      }
    }
  }
  u = result.length;
  v = result[u - 1];
  while (u-- > 0) {
    result[u] = v;
    v = p2[v];
  }
  return result;
}
function locateNonHydratedAsyncRoot(instance) {
  const subComponent = instance.subTree.component;
  if (subComponent) {
    if (subComponent.asyncDep && !subComponent.asyncResolved) {
      return subComponent;
    } else {
      return locateNonHydratedAsyncRoot(subComponent);
    }
  }
}
function invalidateMount(hooks) {
  if (hooks) {
    for (let i = 0; i < hooks.length; i++)
      hooks[i].flags |= 8;
  }
}
const ssrContextKey = Symbol.for("v-scx");
const useSSRContext = () => {
  {
    const ctx = inject(ssrContextKey);
    return ctx;
  }
};
function watchEffect(effect2, options) {
  return doWatch(effect2, null, options);
}
function watch(source, cb, options) {
  return doWatch(source, cb, options);
}
function doWatch(source, cb, options = EMPTY_OBJ) {
  const { immediate, deep, flush, once } = options;
  const baseWatchOptions = extend({}, options);
  const runsImmediately = cb && immediate || !cb && flush !== "post";
  let ssrCleanup;
  if (isInSSRComponentSetup) {
    if (flush === "sync") {
      const ctx = useSSRContext();
      ssrCleanup = ctx.__watcherHandles || (ctx.__watcherHandles = []);
    } else if (!runsImmediately) {
      const watchStopHandle = () => {
      };
      watchStopHandle.stop = NOOP;
      watchStopHandle.resume = NOOP;
      watchStopHandle.pause = NOOP;
      return watchStopHandle;
    }
  }
  const instance = currentInstance;
  baseWatchOptions.call = (fn, type, args) => callWithAsyncErrorHandling(fn, instance, type, args);
  let isPre = false;
  if (flush === "post") {
    baseWatchOptions.scheduler = (job) => {
      queuePostRenderEffect(job, instance && instance.suspense);
    };
  } else if (flush !== "sync") {
    isPre = true;
    baseWatchOptions.scheduler = (job, isFirstRun) => {
      if (isFirstRun) {
        job();
      } else {
        queueJob(job);
      }
    };
  }
  baseWatchOptions.augmentJob = (job) => {
    if (cb) {
      job.flags |= 4;
    }
    if (isPre) {
      job.flags |= 2;
      if (instance) {
        job.id = instance.uid;
        job.i = instance;
      }
    }
  };
  const watchHandle = watch$1(source, cb, baseWatchOptions);
  if (isInSSRComponentSetup) {
    if (ssrCleanup) {
      ssrCleanup.push(watchHandle);
    } else if (runsImmediately) {
      watchHandle();
    }
  }
  return watchHandle;
}
function instanceWatch(source, value, options) {
  const publicThis = this.proxy;
  const getter = isString(source) ? source.includes(".") ? createPathGetter(publicThis, source) : () => publicThis[source] : source.bind(publicThis, publicThis);
  let cb;
  if (isFunction(value)) {
    cb = value;
  } else {
    cb = value.handler;
    options = value;
  }
  const reset = setCurrentInstance(this);
  const res = doWatch(getter, cb.bind(publicThis), options);
  reset();
  return res;
}
function createPathGetter(ctx, path) {
  const segments = path.split(".");
  return () => {
    let cur = ctx;
    for (let i = 0; i < segments.length && cur; i++) {
      cur = cur[segments[i]];
    }
    return cur;
  };
}
const getModelModifiers = (props, modelName) => {
  return modelName === "modelValue" || modelName === "model-value" ? props.modelModifiers : props[`${modelName}Modifiers`] || props[`${camelize(modelName)}Modifiers`] || props[`${hyphenate(modelName)}Modifiers`];
};
function emit(instance, event, ...rawArgs) {
  if (instance.isUnmounted) return;
  const props = instance.vnode.props || EMPTY_OBJ;
  let args = rawArgs;
  const isModelListener2 = event.startsWith("update:");
  const modifiers = isModelListener2 && getModelModifiers(props, event.slice(7));
  if (modifiers) {
    if (modifiers.trim) {
      args = rawArgs.map((a) => isString(a) ? a.trim() : a);
    }
    if (modifiers.number) {
      args = rawArgs.map(looseToNumber);
    }
  }
  let handlerName;
  let handler = props[handlerName = toHandlerKey(event)] || // also try camelCase event handler (#2249)
  props[handlerName = toHandlerKey(camelize(event))];
  if (!handler && isModelListener2) {
    handler = props[handlerName = toHandlerKey(hyphenate(event))];
  }
  if (handler) {
    callWithAsyncErrorHandling(
      handler,
      instance,
      6,
      args
    );
  }
  const onceHandler = props[handlerName + `Once`];
  if (onceHandler) {
    if (!instance.emitted) {
      instance.emitted = {};
    } else if (instance.emitted[handlerName]) {
      return;
    }
    instance.emitted[handlerName] = true;
    callWithAsyncErrorHandling(
      onceHandler,
      instance,
      6,
      args
    );
  }
}
function normalizeEmitsOptions(comp, appContext, asMixin = false) {
  const cache = appContext.emitsCache;
  const cached = cache.get(comp);
  if (cached !== void 0) {
    return cached;
  }
  const raw = comp.emits;
  let normalized = {};
  let hasExtends = false;
  if (!isFunction(comp)) {
    const extendEmits = (raw2) => {
      const normalizedFromExtend = normalizeEmitsOptions(raw2, appContext, true);
      if (normalizedFromExtend) {
        hasExtends = true;
        extend(normalized, normalizedFromExtend);
      }
    };
    if (!asMixin && appContext.mixins.length) {
      appContext.mixins.forEach(extendEmits);
    }
    if (comp.extends) {
      extendEmits(comp.extends);
    }
    if (comp.mixins) {
      comp.mixins.forEach(extendEmits);
    }
  }
  if (!raw && !hasExtends) {
    if (isObject(comp)) {
      cache.set(comp, null);
    }
    return null;
  }
  if (isArray(raw)) {
    raw.forEach((key) => normalized[key] = null);
  } else {
    extend(normalized, raw);
  }
  if (isObject(comp)) {
    cache.set(comp, normalized);
  }
  return normalized;
}
function isEmitListener(options, key) {
  if (!options || !isOn(key)) {
    return false;
  }
  key = key.slice(2).replace(/Once$/, "");
  return hasOwn(options, key[0].toLowerCase() + key.slice(1)) || hasOwn(options, hyphenate(key)) || hasOwn(options, key);
}
function markAttrsAccessed() {
}
function renderComponentRoot(instance) {
  const {
    type: Component,
    vnode,
    proxy,
    withProxy,
    propsOptions: [propsOptions],
    slots,
    attrs,
    emit: emit2,
    render,
    renderCache,
    props,
    data,
    setupState,
    ctx,
    inheritAttrs
  } = instance;
  const prev = setCurrentRenderingInstance(instance);
  let result;
  let fallthroughAttrs;
  try {
    if (vnode.shapeFlag & 4) {
      const proxyToUse = withProxy || proxy;
      const thisProxy = false ? new Proxy(proxyToUse, {
        get(target, key, receiver) {
          warn$1(
            `Property '${String(
              key
            )}' was accessed via 'this'. Avoid using 'this' in templates.`
          );
          return Reflect.get(target, key, receiver);
        }
      }) : proxyToUse;
      result = normalizeVNode(
        render.call(
          thisProxy,
          proxyToUse,
          renderCache,
          false ? shallowReadonly(props) : props,
          setupState,
          data,
          ctx
        )
      );
      fallthroughAttrs = attrs;
    } else {
      const render2 = Component;
      if (false) ;
      result = normalizeVNode(
        render2.length > 1 ? render2(
          false ? shallowReadonly(props) : props,
          false ? {
            get attrs() {
              markAttrsAccessed();
              return shallowReadonly(attrs);
            },
            slots,
            emit: emit2
          } : { attrs, slots, emit: emit2 }
        ) : render2(
          false ? shallowReadonly(props) : props,
          null
        )
      );
      fallthroughAttrs = Component.props ? attrs : getFunctionalFallthrough(attrs);
    }
  } catch (err) {
    blockStack.length = 0;
    handleError(err, instance, 1);
    result = createVNode(Comment);
  }
  let root = result;
  if (fallthroughAttrs && inheritAttrs !== false) {
    const keys = Object.keys(fallthroughAttrs);
    const { shapeFlag } = root;
    if (keys.length) {
      if (shapeFlag & (1 | 6)) {
        if (propsOptions && keys.some(isModelListener)) {
          fallthroughAttrs = filterModelListeners(
            fallthroughAttrs,
            propsOptions
          );
        }
        root = cloneVNode(root, fallthroughAttrs, false, true);
      }
    }
  }
  if (vnode.dirs) {
    root = cloneVNode(root, null, false, true);
    root.dirs = root.dirs ? root.dirs.concat(vnode.dirs) : vnode.dirs;
  }
  if (vnode.transition) {
    setTransitionHooks(root, vnode.transition);
  }
  {
    result = root;
  }
  setCurrentRenderingInstance(prev);
  return result;
}
const getFunctionalFallthrough = (attrs) => {
  let res;
  for (const key in attrs) {
    if (key === "class" || key === "style" || isOn(key)) {
      (res || (res = {}))[key] = attrs[key];
    }
  }
  return res;
};
const filterModelListeners = (attrs, props) => {
  const res = {};
  for (const key in attrs) {
    if (!isModelListener(key) || !(key.slice(9) in props)) {
      res[key] = attrs[key];
    }
  }
  return res;
};
function shouldUpdateComponent(prevVNode, nextVNode, optimized) {
  const { props: prevProps, children: prevChildren, component } = prevVNode;
  const { props: nextProps, children: nextChildren, patchFlag } = nextVNode;
  const emits = component.emitsOptions;
  if (nextVNode.dirs || nextVNode.transition) {
    return true;
  }
  if (optimized && patchFlag >= 0) {
    if (patchFlag & 1024) {
      return true;
    }
    if (patchFlag & 16) {
      if (!prevProps) {
        return !!nextProps;
      }
      return hasPropsChanged(prevProps, nextProps, emits);
    } else if (patchFlag & 8) {
      const dynamicProps = nextVNode.dynamicProps;
      for (let i = 0; i < dynamicProps.length; i++) {
        const key = dynamicProps[i];
        if (nextProps[key] !== prevProps[key] && !isEmitListener(emits, key)) {
          return true;
        }
      }
    }
  } else {
    if (prevChildren || nextChildren) {
      if (!nextChildren || !nextChildren.$stable) {
        return true;
      }
    }
    if (prevProps === nextProps) {
      return false;
    }
    if (!prevProps) {
      return !!nextProps;
    }
    if (!nextProps) {
      return true;
    }
    return hasPropsChanged(prevProps, nextProps, emits);
  }
  return false;
}
function hasPropsChanged(prevProps, nextProps, emitsOptions) {
  const nextKeys = Object.keys(nextProps);
  if (nextKeys.length !== Object.keys(prevProps).length) {
    return true;
  }
  for (let i = 0; i < nextKeys.length; i++) {
    const key = nextKeys[i];
    if (nextProps[key] !== prevProps[key] && !isEmitListener(emitsOptions, key)) {
      return true;
    }
  }
  return false;
}
function updateHOCHostEl({ vnode, parent }, el) {
  while (parent) {
    const root = parent.subTree;
    if (root.suspense && root.suspense.activeBranch === vnode) {
      root.el = vnode.el;
    }
    if (root === vnode) {
      (vnode = parent.vnode).el = el;
      parent = parent.parent;
    } else {
      break;
    }
  }
}
const isSuspense = (type) => type.__isSuspense;
function queueEffectWithSuspense(fn, suspense) {
  if (suspense && suspense.pendingBranch) {
    if (isArray(fn)) {
      suspense.effects.push(...fn);
    } else {
      suspense.effects.push(fn);
    }
  } else {
    queuePostFlushCb(fn);
  }
}
const Fragment = Symbol.for("v-fgt");
const Text = Symbol.for("v-txt");
const Comment = Symbol.for("v-cmt");
const Static = Symbol.for("v-stc");
const blockStack = [];
let currentBlock = null;
function openBlock(disableTracking = false) {
  blockStack.push(currentBlock = disableTracking ? null : []);
}
function closeBlock() {
  blockStack.pop();
  currentBlock = blockStack[blockStack.length - 1] || null;
}
let isBlockTreeEnabled = 1;
function setBlockTracking(value, inVOnce = false) {
  isBlockTreeEnabled += value;
  if (value < 0 && currentBlock && inVOnce) {
    currentBlock.hasOnce = true;
  }
}
function setupBlock(vnode) {
  vnode.dynamicChildren = isBlockTreeEnabled > 0 ? currentBlock || EMPTY_ARR : null;
  closeBlock();
  if (isBlockTreeEnabled > 0 && currentBlock) {
    currentBlock.push(vnode);
  }
  return vnode;
}
function createElementBlock(type, props, children, patchFlag, dynamicProps, shapeFlag) {
  return setupBlock(
    createBaseVNode(
      type,
      props,
      children,
      patchFlag,
      dynamicProps,
      shapeFlag,
      true
    )
  );
}
function createBlock(type, props, children, patchFlag, dynamicProps) {
  return setupBlock(
    createVNode(
      type,
      props,
      children,
      patchFlag,
      dynamicProps,
      true
    )
  );
}
function isVNode(value) {
  return value ? value.__v_isVNode === true : false;
}
function isSameVNodeType(n1, n2) {
  return n1.type === n2.type && n1.key === n2.key;
}
const normalizeKey = ({ key }) => key != null ? key : null;
const normalizeRef = ({
  ref: ref3,
  ref_key,
  ref_for
}) => {
  if (typeof ref3 === "number") {
    ref3 = "" + ref3;
  }
  return ref3 != null ? isString(ref3) || isRef(ref3) || isFunction(ref3) ? { i: currentRenderingInstance, r: ref3, k: ref_key, f: !!ref_for } : ref3 : null;
};
function createBaseVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, shapeFlag = type === Fragment ? 0 : 1, isBlockNode = false, needFullChildrenNormalization = false) {
  const vnode = {
    __v_isVNode: true,
    __v_skip: true,
    type,
    props,
    key: props && normalizeKey(props),
    ref: props && normalizeRef(props),
    scopeId: currentScopeId,
    slotScopeIds: null,
    children,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag,
    patchFlag,
    dynamicProps,
    dynamicChildren: null,
    appContext: null,
    ctx: currentRenderingInstance
  };
  if (needFullChildrenNormalization) {
    normalizeChildren(vnode, children);
    if (shapeFlag & 128) {
      type.normalize(vnode);
    }
  } else if (children) {
    vnode.shapeFlag |= isString(children) ? 8 : 16;
  }
  if (isBlockTreeEnabled > 0 && // avoid a block node from tracking itself
  !isBlockNode && // has current parent block
  currentBlock && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (vnode.patchFlag > 0 || shapeFlag & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  vnode.patchFlag !== 32) {
    currentBlock.push(vnode);
  }
  return vnode;
}
const createVNode = _createVNode;
function _createVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, isBlockNode = false) {
  if (!type || type === NULL_DYNAMIC_COMPONENT) {
    type = Comment;
  }
  if (isVNode(type)) {
    const cloned = cloneVNode(
      type,
      props,
      true
      /* mergeRef: true */
    );
    if (children) {
      normalizeChildren(cloned, children);
    }
    if (isBlockTreeEnabled > 0 && !isBlockNode && currentBlock) {
      if (cloned.shapeFlag & 6) {
        currentBlock[currentBlock.indexOf(type)] = cloned;
      } else {
        currentBlock.push(cloned);
      }
    }
    cloned.patchFlag = -2;
    return cloned;
  }
  if (isClassComponent(type)) {
    type = type.__vccOpts;
  }
  if (props) {
    props = guardReactiveProps(props);
    let { class: klass, style } = props;
    if (klass && !isString(klass)) {
      props.class = normalizeClass(klass);
    }
    if (isObject(style)) {
      if (isProxy(style) && !isArray(style)) {
        style = extend({}, style);
      }
      props.style = normalizeStyle(style);
    }
  }
  const shapeFlag = isString(type) ? 1 : isSuspense(type) ? 128 : isTeleport(type) ? 64 : isObject(type) ? 4 : isFunction(type) ? 2 : 0;
  return createBaseVNode(
    type,
    props,
    children,
    patchFlag,
    dynamicProps,
    shapeFlag,
    isBlockNode,
    true
  );
}
function guardReactiveProps(props) {
  if (!props) return null;
  return isProxy(props) || isInternalObject(props) ? extend({}, props) : props;
}
function cloneVNode(vnode, extraProps, mergeRef = false, cloneTransition = false) {
  const { props, ref: ref3, patchFlag, children, transition } = vnode;
  const mergedProps = extraProps ? mergeProps(props || {}, extraProps) : props;
  const cloned = {
    __v_isVNode: true,
    __v_skip: true,
    type: vnode.type,
    props: mergedProps,
    key: mergedProps && normalizeKey(mergedProps),
    ref: extraProps && extraProps.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      mergeRef && ref3 ? isArray(ref3) ? ref3.concat(normalizeRef(extraProps)) : [ref3, normalizeRef(extraProps)] : normalizeRef(extraProps)
    ) : ref3,
    scopeId: vnode.scopeId,
    slotScopeIds: vnode.slotScopeIds,
    children,
    target: vnode.target,
    targetStart: vnode.targetStart,
    targetAnchor: vnode.targetAnchor,
    staticCount: vnode.staticCount,
    shapeFlag: vnode.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: extraProps && vnode.type !== Fragment ? patchFlag === -1 ? 16 : patchFlag | 16 : patchFlag,
    dynamicProps: vnode.dynamicProps,
    dynamicChildren: vnode.dynamicChildren,
    appContext: vnode.appContext,
    dirs: vnode.dirs,
    transition,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: vnode.component,
    suspense: vnode.suspense,
    ssContent: vnode.ssContent && cloneVNode(vnode.ssContent),
    ssFallback: vnode.ssFallback && cloneVNode(vnode.ssFallback),
    el: vnode.el,
    anchor: vnode.anchor,
    ctx: vnode.ctx,
    ce: vnode.ce
  };
  if (transition && cloneTransition) {
    setTransitionHooks(
      cloned,
      transition.clone(cloned)
    );
  }
  return cloned;
}
function createTextVNode(text = " ", flag = 0) {
  return createVNode(Text, null, text, flag);
}
function createCommentVNode(text = "", asBlock = false) {
  return asBlock ? (openBlock(), createBlock(Comment, null, text)) : createVNode(Comment, null, text);
}
function normalizeVNode(child) {
  if (child == null || typeof child === "boolean") {
    return createVNode(Comment);
  } else if (isArray(child)) {
    return createVNode(
      Fragment,
      null,
      // #3666, avoid reference pollution when reusing vnode
      child.slice()
    );
  } else if (isVNode(child)) {
    return cloneIfMounted(child);
  } else {
    return createVNode(Text, null, String(child));
  }
}
function cloneIfMounted(child) {
  return child.el === null && child.patchFlag !== -1 || child.memo ? child : cloneVNode(child);
}
function normalizeChildren(vnode, children) {
  let type = 0;
  const { shapeFlag } = vnode;
  if (children == null) {
    children = null;
  } else if (isArray(children)) {
    type = 16;
  } else if (typeof children === "object") {
    if (shapeFlag & (1 | 64)) {
      const slot = children.default;
      if (slot) {
        slot._c && (slot._d = false);
        normalizeChildren(vnode, slot());
        slot._c && (slot._d = true);
      }
      return;
    } else {
      type = 32;
      const slotFlag = children._;
      if (!slotFlag && !isInternalObject(children)) {
        children._ctx = currentRenderingInstance;
      } else if (slotFlag === 3 && currentRenderingInstance) {
        if (currentRenderingInstance.slots._ === 1) {
          children._ = 1;
        } else {
          children._ = 2;
          vnode.patchFlag |= 1024;
        }
      }
    }
  } else if (isFunction(children)) {
    children = { default: children, _ctx: currentRenderingInstance };
    type = 32;
  } else {
    children = String(children);
    if (shapeFlag & 64) {
      type = 16;
      children = [createTextVNode(children)];
    } else {
      type = 8;
    }
  }
  vnode.children = children;
  vnode.shapeFlag |= type;
}
function mergeProps(...args) {
  const ret = {};
  for (let i = 0; i < args.length; i++) {
    const toMerge = args[i];
    for (const key in toMerge) {
      if (key === "class") {
        if (ret.class !== toMerge.class) {
          ret.class = normalizeClass([ret.class, toMerge.class]);
        }
      } else if (key === "style") {
        ret.style = normalizeStyle([ret.style, toMerge.style]);
      } else if (isOn(key)) {
        const existing = ret[key];
        const incoming = toMerge[key];
        if (incoming && existing !== incoming && !(isArray(existing) && existing.includes(incoming))) {
          ret[key] = existing ? [].concat(existing, incoming) : incoming;
        }
      } else if (key !== "") {
        ret[key] = toMerge[key];
      }
    }
  }
  return ret;
}
function invokeVNodeHook(hook, instance, vnode, prevVNode = null) {
  callWithAsyncErrorHandling(hook, instance, 7, [
    vnode,
    prevVNode
  ]);
}
const emptyAppContext = createAppContext();
let uid = 0;
function createComponentInstance(vnode, parent, suspense) {
  const type = vnode.type;
  const appContext = (parent ? parent.appContext : vnode.appContext) || emptyAppContext;
  const instance = {
    uid: uid++,
    vnode,
    type,
    parent,
    appContext,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new EffectScope(
      true
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: parent ? parent.provides : Object.create(appContext.provides),
    ids: parent ? parent.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: normalizePropsOptions(type, appContext),
    emitsOptions: normalizeEmitsOptions(type, appContext),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: EMPTY_OBJ,
    // inheritAttrs
    inheritAttrs: type.inheritAttrs,
    // state
    ctx: EMPTY_OBJ,
    data: EMPTY_OBJ,
    props: EMPTY_OBJ,
    attrs: EMPTY_OBJ,
    slots: EMPTY_OBJ,
    refs: EMPTY_OBJ,
    setupState: EMPTY_OBJ,
    setupContext: null,
    // suspense related
    suspense,
    suspenseId: suspense ? suspense.pendingId : 0,
    asyncDep: null,
    asyncResolved: false,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: false,
    isUnmounted: false,
    isDeactivated: false,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  {
    instance.ctx = { _: instance };
  }
  instance.root = parent ? parent.root : instance;
  instance.emit = emit.bind(null, instance);
  if (vnode.ce) {
    vnode.ce(instance);
  }
  return instance;
}
let currentInstance = null;
const getCurrentInstance = () => currentInstance || currentRenderingInstance;
let internalSetCurrentInstance;
let setInSSRSetupState;
{
  const g = getGlobalThis();
  const registerGlobalSetter = (key, setter) => {
    let setters;
    if (!(setters = g[key])) setters = g[key] = [];
    setters.push(setter);
    return (v) => {
      if (setters.length > 1) setters.forEach((set) => set(v));
      else setters[0](v);
    };
  };
  internalSetCurrentInstance = registerGlobalSetter(
    `__VUE_INSTANCE_SETTERS__`,
    (v) => currentInstance = v
  );
  setInSSRSetupState = registerGlobalSetter(
    `__VUE_SSR_SETTERS__`,
    (v) => isInSSRComponentSetup = v
  );
}
const setCurrentInstance = (instance) => {
  const prev = currentInstance;
  internalSetCurrentInstance(instance);
  instance.scope.on();
  return () => {
    instance.scope.off();
    internalSetCurrentInstance(prev);
  };
};
const unsetCurrentInstance = () => {
  currentInstance && currentInstance.scope.off();
  internalSetCurrentInstance(null);
};
function isStatefulComponent(instance) {
  return instance.vnode.shapeFlag & 4;
}
let isInSSRComponentSetup = false;
function setupComponent(instance, isSSR = false, optimized = false) {
  isSSR && setInSSRSetupState(isSSR);
  const { props, children } = instance.vnode;
  const isStateful = isStatefulComponent(instance);
  initProps(instance, props, isStateful, isSSR);
  initSlots(instance, children, optimized || isSSR);
  const setupResult = isStateful ? setupStatefulComponent(instance, isSSR) : void 0;
  isSSR && setInSSRSetupState(false);
  return setupResult;
}
function setupStatefulComponent(instance, isSSR) {
  const Component = instance.type;
  instance.accessCache = /* @__PURE__ */ Object.create(null);
  instance.proxy = new Proxy(instance.ctx, PublicInstanceProxyHandlers);
  const { setup } = Component;
  if (setup) {
    pauseTracking();
    const setupContext = instance.setupContext = setup.length > 1 ? createSetupContext(instance) : null;
    const reset = setCurrentInstance(instance);
    const setupResult = callWithErrorHandling(
      setup,
      instance,
      0,
      [
        instance.props,
        setupContext
      ]
    );
    const isAsyncSetup = isPromise(setupResult);
    resetTracking();
    reset();
    if ((isAsyncSetup || instance.sp) && !isAsyncWrapper(instance)) {
      markAsyncBoundary(instance);
    }
    if (isAsyncSetup) {
      setupResult.then(unsetCurrentInstance, unsetCurrentInstance);
      if (isSSR) {
        return setupResult.then((resolvedResult) => {
          handleSetupResult(instance, resolvedResult);
        }).catch((e) => {
          handleError(e, instance, 0);
        });
      } else {
        instance.asyncDep = setupResult;
      }
    } else {
      handleSetupResult(instance, setupResult);
    }
  } else {
    finishComponentSetup(instance);
  }
}
function handleSetupResult(instance, setupResult, isSSR) {
  if (isFunction(setupResult)) {
    if (instance.type.__ssrInlineRender) {
      instance.ssrRender = setupResult;
    } else {
      instance.render = setupResult;
    }
  } else if (isObject(setupResult)) {
    instance.setupState = proxyRefs(setupResult);
  } else ;
  finishComponentSetup(instance);
}
function finishComponentSetup(instance, isSSR, skipOptions) {
  const Component = instance.type;
  if (!instance.render) {
    instance.render = Component.render || NOOP;
  }
  {
    const reset = setCurrentInstance(instance);
    pauseTracking();
    try {
      applyOptions(instance);
    } finally {
      resetTracking();
      reset();
    }
  }
}
const attrsProxyHandlers = {
  get(target, key) {
    track(target, "get", "");
    return target[key];
  }
};
function createSetupContext(instance) {
  const expose = (exposed) => {
    instance.exposed = exposed || {};
  };
  {
    return {
      attrs: new Proxy(instance.attrs, attrsProxyHandlers),
      slots: instance.slots,
      emit: instance.emit,
      expose
    };
  }
}
function getComponentPublicInstance(instance) {
  if (instance.exposed) {
    return instance.exposeProxy || (instance.exposeProxy = new Proxy(proxyRefs(markRaw(instance.exposed)), {
      get(target, key) {
        if (key in target) {
          return target[key];
        } else if (key in publicPropertiesMap) {
          return publicPropertiesMap[key](instance);
        }
      },
      has(target, key) {
        return key in target || key in publicPropertiesMap;
      }
    }));
  } else {
    return instance.proxy;
  }
}
const classifyRE = /(?:^|[-_])(\w)/g;
const classify = (str) => str.replace(classifyRE, (c) => c.toUpperCase()).replace(/[-_]/g, "");
function getComponentName(Component, includeInferred = true) {
  return isFunction(Component) ? Component.displayName || Component.name : Component.name || includeInferred && Component.__name;
}
function formatComponentName(instance, Component, isRoot = false) {
  let name = getComponentName(Component);
  if (!name && Component.__file) {
    const match = Component.__file.match(/([^/\\]+)\.\w+$/);
    if (match) {
      name = match[1];
    }
  }
  if (!name && instance && instance.parent) {
    const inferFromRegistry = (registry) => {
      for (const key in registry) {
        if (registry[key] === Component) {
          return key;
        }
      }
    };
    name = inferFromRegistry(
      instance.components || instance.parent.type.components
    ) || inferFromRegistry(instance.appContext.components);
  }
  return name ? classify(name) : isRoot ? `App` : `Anonymous`;
}
function isClassComponent(value) {
  return isFunction(value) && "__vccOpts" in value;
}
const computed = (getterOrOptions, debugOptions) => {
  const c = computed$1(getterOrOptions, debugOptions, isInSSRComponentSetup);
  return c;
};
const version = "3.5.17";
/**
* @vue/runtime-dom v3.5.17
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let policy = void 0;
const tt = typeof window !== "undefined" && window.trustedTypes;
if (tt) {
  try {
    policy = /* @__PURE__ */ tt.createPolicy("vue", {
      createHTML: (val) => val
    });
  } catch (e) {
  }
}
const unsafeToTrustedHTML = policy ? (val) => policy.createHTML(val) : (val) => val;
const svgNS = "http://www.w3.org/2000/svg";
const mathmlNS = "http://www.w3.org/1998/Math/MathML";
const doc = typeof document !== "undefined" ? document : null;
const templateContainer = doc && /* @__PURE__ */ doc.createElement("template");
const nodeOps = {
  insert: (child, parent, anchor) => {
    parent.insertBefore(child, anchor || null);
  },
  remove: (child) => {
    const parent = child.parentNode;
    if (parent) {
      parent.removeChild(child);
    }
  },
  createElement: (tag, namespace, is, props) => {
    const el = namespace === "svg" ? doc.createElementNS(svgNS, tag) : namespace === "mathml" ? doc.createElementNS(mathmlNS, tag) : is ? doc.createElement(tag, { is }) : doc.createElement(tag);
    if (tag === "select" && props && props.multiple != null) {
      el.setAttribute("multiple", props.multiple);
    }
    return el;
  },
  createText: (text) => doc.createTextNode(text),
  createComment: (text) => doc.createComment(text),
  setText: (node, text) => {
    node.nodeValue = text;
  },
  setElementText: (el, text) => {
    el.textContent = text;
  },
  parentNode: (node) => node.parentNode,
  nextSibling: (node) => node.nextSibling,
  querySelector: (selector) => doc.querySelector(selector),
  setScopeId(el, id) {
    el.setAttribute(id, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(content, parent, anchor, namespace, start, end) {
    const before = anchor ? anchor.previousSibling : parent.lastChild;
    if (start && (start === end || start.nextSibling)) {
      while (true) {
        parent.insertBefore(start.cloneNode(true), anchor);
        if (start === end || !(start = start.nextSibling)) break;
      }
    } else {
      templateContainer.innerHTML = unsafeToTrustedHTML(
        namespace === "svg" ? `<svg>${content}</svg>` : namespace === "mathml" ? `<math>${content}</math>` : content
      );
      const template = templateContainer.content;
      if (namespace === "svg" || namespace === "mathml") {
        const wrapper = template.firstChild;
        while (wrapper.firstChild) {
          template.appendChild(wrapper.firstChild);
        }
        template.removeChild(wrapper);
      }
      parent.insertBefore(template, anchor);
    }
    return [
      // first
      before ? before.nextSibling : parent.firstChild,
      // last
      anchor ? anchor.previousSibling : parent.lastChild
    ];
  }
};
const vtcKey = Symbol("_vtc");
function patchClass(el, value, isSVG) {
  const transitionClasses = el[vtcKey];
  if (transitionClasses) {
    value = (value ? [value, ...transitionClasses] : [...transitionClasses]).join(" ");
  }
  if (value == null) {
    el.removeAttribute("class");
  } else if (isSVG) {
    el.setAttribute("class", value);
  } else {
    el.className = value;
  }
}
const vShowOriginalDisplay = Symbol("_vod");
const vShowHidden = Symbol("_vsh");
const CSS_VAR_TEXT = Symbol("");
const displayRE = /(^|;)\s*display\s*:/;
function patchStyle(el, prev, next) {
  const style = el.style;
  const isCssString = isString(next);
  let hasControlledDisplay = false;
  if (next && !isCssString) {
    if (prev) {
      if (!isString(prev)) {
        for (const key in prev) {
          if (next[key] == null) {
            setStyle(style, key, "");
          }
        }
      } else {
        for (const prevStyle of prev.split(";")) {
          const key = prevStyle.slice(0, prevStyle.indexOf(":")).trim();
          if (next[key] == null) {
            setStyle(style, key, "");
          }
        }
      }
    }
    for (const key in next) {
      if (key === "display") {
        hasControlledDisplay = true;
      }
      setStyle(style, key, next[key]);
    }
  } else {
    if (isCssString) {
      if (prev !== next) {
        const cssVarText = style[CSS_VAR_TEXT];
        if (cssVarText) {
          next += ";" + cssVarText;
        }
        style.cssText = next;
        hasControlledDisplay = displayRE.test(next);
      }
    } else if (prev) {
      el.removeAttribute("style");
    }
  }
  if (vShowOriginalDisplay in el) {
    el[vShowOriginalDisplay] = hasControlledDisplay ? style.display : "";
    if (el[vShowHidden]) {
      style.display = "none";
    }
  }
}
const importantRE = /\s*!important$/;
function setStyle(style, name, val) {
  if (isArray(val)) {
    val.forEach((v) => setStyle(style, name, v));
  } else {
    if (val == null) val = "";
    if (name.startsWith("--")) {
      style.setProperty(name, val);
    } else {
      const prefixed = autoPrefix(style, name);
      if (importantRE.test(val)) {
        style.setProperty(
          hyphenate(prefixed),
          val.replace(importantRE, ""),
          "important"
        );
      } else {
        style[prefixed] = val;
      }
    }
  }
}
const prefixes = ["Webkit", "Moz", "ms"];
const prefixCache = {};
function autoPrefix(style, rawName) {
  const cached = prefixCache[rawName];
  if (cached) {
    return cached;
  }
  let name = camelize(rawName);
  if (name !== "filter" && name in style) {
    return prefixCache[rawName] = name;
  }
  name = capitalize(name);
  for (let i = 0; i < prefixes.length; i++) {
    const prefixed = prefixes[i] + name;
    if (prefixed in style) {
      return prefixCache[rawName] = prefixed;
    }
  }
  return rawName;
}
const xlinkNS = "http://www.w3.org/1999/xlink";
function patchAttr(el, key, value, isSVG, instance, isBoolean = isSpecialBooleanAttr(key)) {
  if (isSVG && key.startsWith("xlink:")) {
    if (value == null) {
      el.removeAttributeNS(xlinkNS, key.slice(6, key.length));
    } else {
      el.setAttributeNS(xlinkNS, key, value);
    }
  } else {
    if (value == null || isBoolean && !includeBooleanAttr(value)) {
      el.removeAttribute(key);
    } else {
      el.setAttribute(
        key,
        isBoolean ? "" : isSymbol(value) ? String(value) : value
      );
    }
  }
}
function patchDOMProp(el, key, value, parentComponent, attrName) {
  if (key === "innerHTML" || key === "textContent") {
    if (value != null) {
      el[key] = key === "innerHTML" ? unsafeToTrustedHTML(value) : value;
    }
    return;
  }
  const tag = el.tagName;
  if (key === "value" && tag !== "PROGRESS" && // custom elements may use _value internally
  !tag.includes("-")) {
    const oldValue = tag === "OPTION" ? el.getAttribute("value") || "" : el.value;
    const newValue = value == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      el.type === "checkbox" ? "on" : ""
    ) : String(value);
    if (oldValue !== newValue || !("_value" in el)) {
      el.value = newValue;
    }
    if (value == null) {
      el.removeAttribute(key);
    }
    el._value = value;
    return;
  }
  let needRemove = false;
  if (value === "" || value == null) {
    const type = typeof el[key];
    if (type === "boolean") {
      value = includeBooleanAttr(value);
    } else if (value == null && type === "string") {
      value = "";
      needRemove = true;
    } else if (type === "number") {
      value = 0;
      needRemove = true;
    }
  }
  try {
    el[key] = value;
  } catch (e) {
  }
  needRemove && el.removeAttribute(attrName || key);
}
function addEventListener(el, event, handler, options) {
  el.addEventListener(event, handler, options);
}
function removeEventListener(el, event, handler, options) {
  el.removeEventListener(event, handler, options);
}
const veiKey = Symbol("_vei");
function patchEvent(el, rawName, prevValue, nextValue, instance = null) {
  const invokers = el[veiKey] || (el[veiKey] = {});
  const existingInvoker = invokers[rawName];
  if (nextValue && existingInvoker) {
    existingInvoker.value = nextValue;
  } else {
    const [name, options] = parseName(rawName);
    if (nextValue) {
      const invoker = invokers[rawName] = createInvoker(
        nextValue,
        instance
      );
      addEventListener(el, name, invoker, options);
    } else if (existingInvoker) {
      removeEventListener(el, name, existingInvoker, options);
      invokers[rawName] = void 0;
    }
  }
}
const optionsModifierRE = /(?:Once|Passive|Capture)$/;
function parseName(name) {
  let options;
  if (optionsModifierRE.test(name)) {
    options = {};
    let m;
    while (m = name.match(optionsModifierRE)) {
      name = name.slice(0, name.length - m[0].length);
      options[m[0].toLowerCase()] = true;
    }
  }
  const event = name[2] === ":" ? name.slice(3) : hyphenate(name.slice(2));
  return [event, options];
}
let cachedNow = 0;
const p = /* @__PURE__ */ Promise.resolve();
const getNow = () => cachedNow || (p.then(() => cachedNow = 0), cachedNow = Date.now());
function createInvoker(initialValue, instance) {
  const invoker = (e) => {
    if (!e._vts) {
      e._vts = Date.now();
    } else if (e._vts <= invoker.attached) {
      return;
    }
    callWithAsyncErrorHandling(
      patchStopImmediatePropagation(e, invoker.value),
      instance,
      5,
      [e]
    );
  };
  invoker.value = initialValue;
  invoker.attached = getNow();
  return invoker;
}
function patchStopImmediatePropagation(e, value) {
  if (isArray(value)) {
    const originalStop = e.stopImmediatePropagation;
    e.stopImmediatePropagation = () => {
      originalStop.call(e);
      e._stopped = true;
    };
    return value.map(
      (fn) => (e2) => !e2._stopped && fn && fn(e2)
    );
  } else {
    return value;
  }
}
const isNativeOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && // lowercase letter
key.charCodeAt(2) > 96 && key.charCodeAt(2) < 123;
const patchProp = (el, key, prevValue, nextValue, namespace, parentComponent) => {
  const isSVG = namespace === "svg";
  if (key === "class") {
    patchClass(el, nextValue, isSVG);
  } else if (key === "style") {
    patchStyle(el, prevValue, nextValue);
  } else if (isOn(key)) {
    if (!isModelListener(key)) {
      patchEvent(el, key, prevValue, nextValue, parentComponent);
    }
  } else if (key[0] === "." ? (key = key.slice(1), true) : key[0] === "^" ? (key = key.slice(1), false) : shouldSetAsProp(el, key, nextValue, isSVG)) {
    patchDOMProp(el, key, nextValue);
    if (!el.tagName.includes("-") && (key === "value" || key === "checked" || key === "selected")) {
      patchAttr(el, key, nextValue, isSVG, parentComponent, key !== "value");
    }
  } else if (
    // #11081 force set props for possible async custom element
    el._isVueCE && (/[A-Z]/.test(key) || !isString(nextValue))
  ) {
    patchDOMProp(el, camelize(key), nextValue, parentComponent, key);
  } else {
    if (key === "true-value") {
      el._trueValue = nextValue;
    } else if (key === "false-value") {
      el._falseValue = nextValue;
    }
    patchAttr(el, key, nextValue, isSVG);
  }
};
function shouldSetAsProp(el, key, value, isSVG) {
  if (isSVG) {
    if (key === "innerHTML" || key === "textContent") {
      return true;
    }
    if (key in el && isNativeOn(key) && isFunction(value)) {
      return true;
    }
    return false;
  }
  if (key === "spellcheck" || key === "draggable" || key === "translate" || key === "autocorrect") {
    return false;
  }
  if (key === "form") {
    return false;
  }
  if (key === "list" && el.tagName === "INPUT") {
    return false;
  }
  if (key === "type" && el.tagName === "TEXTAREA") {
    return false;
  }
  if (key === "width" || key === "height") {
    const tag = el.tagName;
    if (tag === "IMG" || tag === "VIDEO" || tag === "CANVAS" || tag === "SOURCE") {
      return false;
    }
  }
  if (isNativeOn(key) && isString(value)) {
    return false;
  }
  return key in el;
}
const rendererOptions = /* @__PURE__ */ extend({ patchProp }, nodeOps);
let renderer;
function ensureRenderer() {
  return renderer || (renderer = createRenderer(rendererOptions));
}
const createApp = (...args) => {
  const app = ensureRenderer().createApp(...args);
  const { mount } = app;
  app.mount = (containerOrSelector) => {
    const container = normalizeContainer(containerOrSelector);
    if (!container) return;
    const component = app._component;
    if (!isFunction(component) && !component.render && !component.template) {
      component.template = container.innerHTML;
    }
    if (container.nodeType === 1) {
      container.textContent = "";
    }
    const proxy = mount(container, false, resolveRootNamespace(container));
    if (container instanceof Element) {
      container.removeAttribute("v-cloak");
      container.setAttribute("data-v-app", "");
    }
    return proxy;
  };
  return app;
};
function resolveRootNamespace(container) {
  if (container instanceof SVGElement) {
    return "svg";
  }
  if (typeof MathMLElement === "function" && container instanceof MathMLElement) {
    return "mathml";
  }
}
function normalizeContainer(container) {
  if (isString(container)) {
    const res = document.querySelector(container);
    return res;
  }
  return container;
}
const headSymbol$1 = "usehead";
function vueInstall(head) {
  const plugin = {
    install(app) {
      app.config.globalProperties.$unhead = head;
      app.config.globalProperties.$head = head;
      app.provide(headSymbol$1, head);
    }
  };
  return plugin.install;
}
function createHead(options = {}) {
  const head = createHead$1({
    domOptions: {
      render: createDebouncedFn(() => renderDOMHead(head), (fn) => setTimeout(fn, 0))
    },
    ...options
  });
  head.install = vueInstall(head);
  return head;
}
function documentReady(_passThrough) {
  if (document.readyState === "loading") {
    return new Promise((resolve2) => {
      document.addEventListener("DOMContentLoaded", () => resolve2(_passThrough));
    });
  }
  return Promise.resolve(_passThrough);
}
const ClientOnly = /* @__PURE__ */ defineComponent({
  setup(props, { slots }) {
    const mounted = ref(false);
    onMounted(() => mounted.value = true);
    return () => {
      if (!mounted.value)
        return slots.placeholder && slots.placeholder({});
      return slots.default && slots.default({});
    };
  }
});
function deserializeState(state) {
  try {
    return JSON.parse(state || "{}");
  } catch (error) {
    console.error("[SSG] On state deserialization -", error, state);
    return {};
  }
}
function ViteSSG(App2, fn, options) {
  const {
    transformState,
    registerComponents = true,
    useHead: useHead2 = true,
    rootContainer = "#app"
  } = {};
  async function createApp$1() {
    const app = createApp(App2);
    let head;
    if (useHead2) {
      app.use(head = createHead());
    }
    const appRenderCallbacks = [];
    const onSSRAppRendered = () => {
    };
    const triggerOnSSRAppRendered = () => {
      return Promise.all(appRenderCallbacks.map((cb) => cb()));
    };
    const context = {
      app,
      head,
      isClient: true,
      router: void 0,
      routes: void 0,
      initialState: {},
      onSSRAppRendered,
      triggerOnSSRAppRendered,
      transformState
    };
    if (registerComponents)
      app.component("ClientOnly", ClientOnly);
    {
      await documentReady();
      context.initialState = (transformState == null ? void 0 : transformState(window.__INITIAL_STATE__ || {})) || deserializeState(window.__INITIAL_STATE__);
    }
    await (fn == null ? void 0 : fn(context));
    const initialState = context.initialState;
    return {
      ...context,
      initialState
    };
  }
  {
    (async () => {
      const { app } = await createApp$1();
      app.mount(rootContainer, true);
    })();
  }
  return createApp$1;
}
const _imports_0 = "/assets/other/engine_error.gif";
let activeHead;
function getActiveHead() {
  return activeHead;
}
function resolveUnref(r) {
  return typeof r === "function" ? r() : unref(r);
}
function resolveUnrefHeadInput(ref2) {
  if (ref2 instanceof Promise || ref2 instanceof Date || ref2 instanceof RegExp)
    return ref2;
  const root = resolveUnref(ref2);
  if (!ref2 || !root)
    return root;
  if (Array.isArray(root))
    return root.map((r) => resolveUnrefHeadInput(r));
  if (typeof root === "object") {
    const resolved = {};
    for (const k in root) {
      if (!Object.prototype.hasOwnProperty.call(root, k)) {
        continue;
      }
      if (k === "titleTemplate" || k[0] === "o" && k[1] === "n") {
        resolved[k] = unref(root[k]);
        continue;
      }
      resolved[k] = resolveUnrefHeadInput(root[k]);
    }
    return resolved;
  }
  return root;
}
const headSymbol = "usehead";
const _global = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : {};
const globalKey = "__unhead_injection_handler__";
function injectHead() {
  if (globalKey in _global) {
    return _global[globalKey]();
  }
  const head = inject(headSymbol);
  return head || getActiveHead();
}
function useHead(input, options = {}) {
  const head = options.head || injectHead();
  if (head) {
    if (!head.ssr)
      return clientUseHead(head, input, options);
    return head.push(input, options);
  }
}
function clientUseHead(head, input, options = {}) {
  const deactivated = ref(false);
  const resolvedInput = ref({});
  watchEffect(() => {
    resolvedInput.value = deactivated.value ? {} : resolveUnrefHeadInput(input);
  });
  const entry = head.push(resolvedInput.value, options);
  watch(resolvedInput, (e) => {
    entry.patch(e);
  });
  const vm = getCurrentInstance();
  if (vm) {
    onBeforeUnmount(() => {
      entry.dispose();
    });
    onDeactivated(() => {
      deactivated.value = true;
    });
    onActivated(() => {
      deactivated.value = false;
    });
  }
  return entry;
}
class SMiscUtils {
  static getNumberEnumKeys(myEnum) {
    return Object.keys(myEnum).map((key) => myEnum[key]).filter((value) => typeof value === "number");
  }
  static getStringEnumKeys(myEnum) {
    return Object.keys(myEnum).filter((key) => isNaN(Number(key)));
  }
  static getStringEnumValues(myEnum) {
    return SMiscUtils.getStringEnumKeys(myEnum).map((key) => myEnum[key]);
  }
  static getSecondsTextFromFrames(timeInFrames) {
    return (timeInFrames / 60).toFixed(2) + "s";
  }
  static deepCopy(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  // static getNullBytesRemoved(input: any): any {
  //     if (typeof input === 'string') {
  //         return input.replace(/\0/g, '')
  //     }
  //     return input
  // }
  static getSmallDelay() {
    return new Promise((resolve2) => {
      setTimeout(() => {
        resolve2();
      }, 200);
    });
  }
  static getSecondsDelay(seconds) {
    return new Promise((resolve2) => {
      setTimeout(() => {
        resolve2();
      }, seconds * 1e3);
    });
  }
  static getPercent(progress) {
    return progress.completedMaps / progress.totalMaps;
  }
  static getPercentTextFromProgress(progress) {
    if (progress.totalMaps == 0) return "NA";
    const percent = progress.completedMaps / progress.totalMaps;
    return SMiscUtils.getTextWithSymbol(percent);
  }
  static getTextWithSymbol(percent) {
    return Math.floor(percent * 100) + "%";
  }
}
var BagIdEnum = /* @__PURE__ */ ((BagIdEnum2) => {
  BagIdEnum2["LeftVerticalWide"] = "onionfist-com_300x600_5";
  BagIdEnum2["RightVerticalWide"] = "onionfist-com_300x600_6";
  BagIdEnum2["LeftVerticalThin"] = "onionfist-com_160x600_1";
  BagIdEnum2["RightVerticalThin"] = "onionfist-com_160x600_2";
  BagIdEnum2["Horizontal"] = "onionfist-com_728x90";
  return BagIdEnum2;
})(BagIdEnum || {});
SMiscUtils.getStringEnumValues(BagIdEnum);
var FStorageKeyEnum = /* @__PURE__ */ ((FStorageKeyEnum2) => {
  FStorageKeyEnum2["IsSoundOn"] = "isSoundOn";
  FStorageKeyEnum2["IsAutoRestartOn"] = "isAutoRestartOn";
  FStorageKeyEnum2["LocalCompletedMaps"] = "completedMaps";
  FStorageKeyEnum2["Delete_in_2026_RemoteCompletedMaps"] = "remoteCompletedMaps";
  FStorageKeyEnum2["CloudCompletedMaps"] = "cloudCompletedMaps";
  FStorageKeyEnum2["FovLevel"] = "fovLevel";
  FStorageKeyEnum2["IsGalaxyOn"] = "isGalaxyOn";
  FStorageKeyEnum2["ScreenResolution"] = "screenResolution";
  FStorageKeyEnum2["LastOpenedCupId"] = "lastOpenedCupId";
  FStorageKeyEnum2["SelectedSkinId"] = "selectedSkinId";
  FStorageKeyEnum2["SelectedWingId"] = "selectedWingId";
  FStorageKeyEnum2["DoNotShowJumpEnabledPopupAgain"] = "doNotShowJumpEnabledPopupAgain";
  FStorageKeyEnum2["DoNotShowDriftEnabledPopupAgain"] = "doNotShowDriftEnabledPopupAgain";
  FStorageKeyEnum2["MultiplayerName"] = "multiplayerName";
  FStorageKeyEnum2["LastVersionText"] = "lastVersionText";
  FStorageKeyEnum2["LastMapIds"] = "lastMapIds";
  FStorageKeyEnum2["AddedMapIds"] = "addedMapIds";
  FStorageKeyEnum2["SelectedSoundtrack"] = "selectedSoundtrack";
  FStorageKeyEnum2["SaveReplay"] = "saveReplay";
  FStorageKeyEnum2["IsWideMenuOn"] = "isWideMenuOn";
  FStorageKeyEnum2["IsSwarmOn"] = "isSwarmOn";
  FStorageKeyEnum2["IsEndingStatsOn"] = "isEndingStatsOn";
  FStorageKeyEnum2["RenderLoop"] = "renderLoop";
  FStorageKeyEnum2["LastSyncTimeMs"] = "lastSyncTimeMs";
  FStorageKeyEnum2["DoesUserHaveEpilepsy"] = "doesUserHaveEpilepsy";
  FStorageKeyEnum2["UnlockedPuzzleSkinIds"] = "unlockedPuzzleSkinIds";
  FStorageKeyEnum2["StorageIntegrityHash"] = "StorageIntegrityHash";
  FStorageKeyEnum2["ClassicSyncPageContent"] = "ClassicSyncPageContent";
  FStorageKeyEnum2["UserUuid"] = "UserUuid";
  FStorageKeyEnum2["OfflineUntilUnixMs"] = "OfflineUntilUnixMs";
  FStorageKeyEnum2["SkippedMapIds"] = "skippedMapIds";
  FStorageKeyEnum2["FilterStatuses"] = "filterStatuses2";
  FStorageKeyEnum2["FilterCreatorUuid"] = "filterCreatorUuid";
  FStorageKeyEnum2["FilterSortMethod"] = "filterSortMethod";
  FStorageKeyEnum2["DidMigrateLocalstorageFromPreviousDomain"] = "didMigrateLocalstorageFromPreviousDomain";
  FStorageKeyEnum2["IsSortedByCompletion"] = "isSortedByCompletion2";
  FStorageKeyEnum2["IncludeBannedRunsInLeaderboard"] = "IncludeBannedRunsInLeaderboard2";
  FStorageKeyEnum2["IncludeBannedReviewsInLeaderboard"] = "IncludeBannedReviewsInLeaderboard2";
  FStorageKeyEnum2["LastPointPopupNumericHash"] = "nextPointPopupIndex";
  FStorageKeyEnum2["LastNewsPopupNumericHash"] = "lastReadNewsSimpleHash";
  FStorageKeyEnum2["LastClosedStickyNumericHash"] = "LastClosedStickyNumericHash";
  return FStorageKeyEnum2;
})(FStorageKeyEnum || {});
SMiscUtils.getStringEnumValues(FStorageKeyEnum);
var CrashedPresetEnum = /* @__PURE__ */ ((CrashedPresetEnum2) => {
  CrashedPresetEnum2[CrashedPresetEnum2["NeedLogin"] = 0] = "NeedLogin";
  CrashedPresetEnum2[CrashedPresetEnum2["NeedWebgl"] = 1] = "NeedWebgl";
  CrashedPresetEnum2[CrashedPresetEnum2["LowFps"] = 2] = "LowFps";
  CrashedPresetEnum2[CrashedPresetEnum2["BlenderCodeOutdated"] = 3] = "BlenderCodeOutdated";
  return CrashedPresetEnum2;
})(CrashedPresetEnum || {});
var FMaterialIdEnum = /* @__PURE__ */ ((FMaterialIdEnum2) => {
  FMaterialIdEnum2["IndexNegative1"] = "-1";
  FMaterialIdEnum2["Index0"] = "0";
  FMaterialIdEnum2["Index0a"] = "0a";
  FMaterialIdEnum2["Index0b"] = "0b";
  FMaterialIdEnum2["Index1"] = "1";
  FMaterialIdEnum2["Index2"] = "2";
  FMaterialIdEnum2["Index3"] = "3";
  FMaterialIdEnum2["Index4"] = "4";
  FMaterialIdEnum2["Index5"] = "5";
  FMaterialIdEnum2["Index6"] = "6";
  FMaterialIdEnum2["Index7"] = "7";
  FMaterialIdEnum2["Index8"] = "8";
  FMaterialIdEnum2["Index9"] = "9";
  FMaterialIdEnum2["CupFish"] = "cup_fish";
  FMaterialIdEnum2["CupDodo"] = "cup_dodo";
  FMaterialIdEnum2["CupDoom"] = "cup_doom";
  FMaterialIdEnum2["CupFurby"] = "cup_furby";
  FMaterialIdEnum2["CupGhoul"] = "cup_ghoul";
  FMaterialIdEnum2["CupInsolence"] = "cup_insolence";
  FMaterialIdEnum2["CupJay"] = "cup_jay";
  FMaterialIdEnum2["CupJune"] = "cup_june";
  FMaterialIdEnum2["CupKazil"] = "cup_kazil";
  FMaterialIdEnum2["CupMango"] = "cup_mango";
  FMaterialIdEnum2["CupAwehero"] = "cup_awehero";
  FMaterialIdEnum2["PaneCyan"] = "pane_cyan";
  FMaterialIdEnum2["PaneGreen"] = "pane_green";
  FMaterialIdEnum2["PaneDark"] = "pane_dark";
  FMaterialIdEnum2["PaneLight"] = "pane_light";
  FMaterialIdEnum2["PaneOrange"] = "pane_orange";
  FMaterialIdEnum2["PaneRose"] = "pane_rose";
  FMaterialIdEnum2["PaneYellow"] = "pane_yellow";
  FMaterialIdEnum2["PanePurple"] = "pane_purple";
  FMaterialIdEnum2["PaneMagenta"] = "pane_magenta";
  return FMaterialIdEnum2;
})(FMaterialIdEnum || {});
SMiscUtils.getStringEnumValues(FMaterialIdEnum);
var FBootPageIdEnum = /* @__PURE__ */ ((FBootPageIdEnum2) => {
  FBootPageIdEnum2[FBootPageIdEnum2["Uninitialized"] = 0] = "Uninitialized";
  FBootPageIdEnum2[FBootPageIdEnum2["Loading"] = 1] = "Loading";
  FBootPageIdEnum2[FBootPageIdEnum2["GetSessionUserUuidConnectionFailed"] = 2] = "GetSessionUserUuidConnectionFailed";
  FBootPageIdEnum2[FBootPageIdEnum2["EnterEmailPassword"] = 3] = "EnterEmailPassword";
  FBootPageIdEnum2[FBootPageIdEnum2["ConfirmEmailVerification"] = 4] = "ConfirmEmailVerification";
  return FBootPageIdEnum2;
})(FBootPageIdEnum || {});
SMiscUtils.getNumberEnumKeys(FBootPageIdEnum);
var FWorldKeyEnum = /* @__PURE__ */ ((FWorldKeyEnum2) => {
  FWorldKeyEnum2["Left"] = "KeyA";
  FWorldKeyEnum2["Right"] = "KeyD";
  FWorldKeyEnum2["Up"] = "KeyW";
  FWorldKeyEnum2["Down"] = "KeyS";
  FWorldKeyEnum2["ArrowLeft"] = "ArrowLeft";
  FWorldKeyEnum2["ArrowRight"] = "ArrowRight";
  FWorldKeyEnum2["ArrowUp"] = "ArrowUp";
  FWorldKeyEnum2["ArrowDown"] = "ArrowDown";
  FWorldKeyEnum2["Space"] = "Space";
  FWorldKeyEnum2["Shift"] = "ShiftLeft";
  FWorldKeyEnum2["KeyR"] = "KeyR";
  FWorldKeyEnum2["KeyP"] = "KeyP";
  FWorldKeyEnum2["KeyX"] = "KeyX";
  return FWorldKeyEnum2;
})(FWorldKeyEnum || {});
SMiscUtils.getStringEnumValues(FWorldKeyEnum);
const ALL_DIFFICULTIES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
var SPlatformEnum = /* @__PURE__ */ ((SPlatformEnum2) => {
  SPlatformEnum2["Ext"] = "ext";
  SPlatformEnum2["Web"] = "web";
  SPlatformEnum2["Ste"] = "ste";
  return SPlatformEnum2;
})(SPlatformEnum || {});
SMiscUtils.getStringEnumValues(SPlatformEnum);
var CupIdEnum = /* @__PURE__ */ ((CupIdEnum2) => {
  CupIdEnum2["Easy"] = "Easy";
  CupIdEnum2["Medium"] = "Medium";
  CupIdEnum2["Hard"] = "Hard";
  CupIdEnum2["Pilot"] = "Pilot";
  CupIdEnum2["Ye"] = "Ye";
  CupIdEnum2["Jay"] = "Jay";
  CupIdEnum2["Tim"] = "Tim";
  CupIdEnum2["Golden"] = "Golden";
  CupIdEnum2["Rocky"] = "Rocky";
  CupIdEnum2["June"] = "June";
  CupIdEnum2["Bean"] = "Bean";
  CupIdEnum2["Fish"] = "Fish";
  CupIdEnum2["Furby"] = "Furby";
  CupIdEnum2["Abc"] = "Abc";
  CupIdEnum2["Crazy"] = "Crazy";
  CupIdEnum2["Kazil"] = "Kazil";
  CupIdEnum2["Mango"] = "Mango";
  CupIdEnum2["Sleepy"] = "Sleepy";
  CupIdEnum2["Moosh"] = "Moosh";
  CupIdEnum2["Thero"] = "Thero";
  CupIdEnum2["Awehero"] = "Awehero";
  CupIdEnum2["Doom"] = "Doom";
  CupIdEnum2["Carrot"] = "Carrot";
  CupIdEnum2["Dark"] = "Dark";
  CupIdEnum2["Rytai"] = "Rytai";
  CupIdEnum2["Ghoul"] = "Ghoul";
  CupIdEnum2["Zhou"] = "Zhou";
  CupIdEnum2["Insolence"] = "Insolence";
  CupIdEnum2["Skilled"] = "Skilled";
  CupIdEnum2["Squirrel"] = "Squirrel";
  CupIdEnum2["PainBumpo"] = "PainBumpo";
  CupIdEnum2["Modded"] = "Modded";
  CupIdEnum2["Collab"] = "Collab";
  CupIdEnum2["Dodo"] = "Dodo";
  CupIdEnum2["Og"] = "Og";
  CupIdEnum2["Vault"] = "Vault";
  CupIdEnum2["Broken"] = "Broken";
  CupIdEnum2["Ultrahard"] = "Ultrahard";
  return CupIdEnum2;
})(CupIdEnum || {});
const ALL_CUP_IDS = SMiscUtils.getStringEnumKeys(CupIdEnum);
var SkinIdEnum = /* @__PURE__ */ ((SkinIdEnum2) => {
  SkinIdEnum2[SkinIdEnum2["Default"] = 0] = "Default";
  SkinIdEnum2[SkinIdEnum2["Pilot"] = 1] = "Pilot";
  SkinIdEnum2[SkinIdEnum2["Carrot"] = 2] = "Carrot";
  SkinIdEnum2[SkinIdEnum2["Rocky"] = 3] = "Rocky";
  SkinIdEnum2[SkinIdEnum2["Dodo"] = 4] = "Dodo";
  SkinIdEnum2[SkinIdEnum2["Skilled"] = 5] = "Skilled";
  SkinIdEnum2[SkinIdEnum2["Furby"] = 6] = "Furby";
  SkinIdEnum2[SkinIdEnum2["Doom"] = 7] = "Doom";
  SkinIdEnum2[SkinIdEnum2["Kazil"] = 8] = "Kazil";
  SkinIdEnum2[SkinIdEnum2["Zhou"] = 9] = "Zhou";
  SkinIdEnum2[SkinIdEnum2["Ye"] = 10] = "Ye";
  SkinIdEnum2[SkinIdEnum2["Tim"] = 11] = "Tim";
  SkinIdEnum2[SkinIdEnum2["Ghoul"] = 12] = "Ghoul";
  SkinIdEnum2[SkinIdEnum2["Abc"] = 13] = "Abc";
  SkinIdEnum2[SkinIdEnum2["Rytai"] = 14] = "Rytai";
  SkinIdEnum2[SkinIdEnum2["Moosh"] = 15] = "Moosh";
  SkinIdEnum2[SkinIdEnum2["Dark"] = 16] = "Dark";
  SkinIdEnum2[SkinIdEnum2["Awehero"] = 17] = "Awehero";
  SkinIdEnum2[SkinIdEnum2["Jay"] = 18] = "Jay";
  SkinIdEnum2[SkinIdEnum2["Golden"] = 19] = "Golden";
  SkinIdEnum2[SkinIdEnum2["Bean"] = 20] = "Bean";
  SkinIdEnum2[SkinIdEnum2["Fish"] = 21] = "Fish";
  SkinIdEnum2[SkinIdEnum2["Thero"] = 22] = "Thero";
  SkinIdEnum2[SkinIdEnum2["Crazy"] = 23] = "Crazy";
  SkinIdEnum2[SkinIdEnum2["June"] = 24] = "June";
  SkinIdEnum2[SkinIdEnum2["Sleepy"] = 25] = "Sleepy";
  SkinIdEnum2[SkinIdEnum2["Mango"] = 26] = "Mango";
  SkinIdEnum2[SkinIdEnum2["Insolence"] = 27] = "Insolence";
  SkinIdEnum2[SkinIdEnum2["Squirrel"] = 28] = "Squirrel";
  SkinIdEnum2[SkinIdEnum2["PainBumpo"] = 29] = "PainBumpo";
  SkinIdEnum2[SkinIdEnum2["Modded"] = 30] = "Modded";
  SkinIdEnum2[SkinIdEnum2["Collab"] = 31] = "Collab";
  SkinIdEnum2[SkinIdEnum2["Og"] = 32] = "Og";
  SkinIdEnum2[SkinIdEnum2["Ultrahard"] = 33] = "Ultrahard";
  SkinIdEnum2[SkinIdEnum2["Diff1"] = 34] = "Diff1";
  SkinIdEnum2[SkinIdEnum2["Diff2"] = 35] = "Diff2";
  SkinIdEnum2[SkinIdEnum2["Diff3"] = 36] = "Diff3";
  SkinIdEnum2[SkinIdEnum2["Diff4"] = 37] = "Diff4";
  SkinIdEnum2[SkinIdEnum2["Diff5"] = 38] = "Diff5";
  SkinIdEnum2[SkinIdEnum2["Diff6"] = 39] = "Diff6";
  SkinIdEnum2[SkinIdEnum2["Diff7"] = 40] = "Diff7";
  SkinIdEnum2[SkinIdEnum2["Diff8"] = 41] = "Diff8";
  SkinIdEnum2[SkinIdEnum2["Diff9"] = 42] = "Diff9";
  SkinIdEnum2[SkinIdEnum2["PointsA"] = 43] = "PointsA";
  SkinIdEnum2[SkinIdEnum2["PointsB"] = 44] = "PointsB";
  SkinIdEnum2[SkinIdEnum2["PointsC"] = 45] = "PointsC";
  SkinIdEnum2[SkinIdEnum2["PointsD"] = 46] = "PointsD";
  SkinIdEnum2[SkinIdEnum2["PointsE"] = 47] = "PointsE";
  SkinIdEnum2[SkinIdEnum2["PointsF"] = 48] = "PointsF";
  SkinIdEnum2[SkinIdEnum2["PointsG"] = 49] = "PointsG";
  SkinIdEnum2[SkinIdEnum2["PercentA"] = 50] = "PercentA";
  SkinIdEnum2[SkinIdEnum2["PercentB"] = 51] = "PercentB";
  SkinIdEnum2[SkinIdEnum2["PercentC"] = 52] = "PercentC";
  SkinIdEnum2[SkinIdEnum2["PercentD"] = 53] = "PercentD";
  SkinIdEnum2[SkinIdEnum2["PercentE"] = 54] = "PercentE";
  SkinIdEnum2[SkinIdEnum2["PuzzleA"] = 55] = "PuzzleA";
  SkinIdEnum2[SkinIdEnum2["PuzzleB"] = 56] = "PuzzleB";
  return SkinIdEnum2;
})(SkinIdEnum || {});
SMiscUtils.getNumberEnumKeys(SkinIdEnum);
var SoundSourceEnum = /* @__PURE__ */ ((SoundSourceEnum2) => {
  SoundSourceEnum2["Bloom"] = "music/bloom.mp3";
  SoundSourceEnum2["Brink"] = "music/brink.mp3";
  SoundSourceEnum2["Dodosynthesis"] = "music/dodosynthesis.mp3";
  SoundSourceEnum2["Microburst"] = "music/microburst.mp3";
  SoundSourceEnum2["Stairways"] = "music/stairways.mp3";
  SoundSourceEnum2["Tokyo"] = "music/tokyo.mp3";
  SoundSourceEnum2["Valkyrie"] = "music/valkyrie.mp3";
  SoundSourceEnum2["Uprise"] = "music/uprise.mp3";
  SoundSourceEnum2["Death"] = "sounds/death.wav";
  SoundSourceEnum2["LevelComplete"] = "sounds/level_complete.wav";
  SoundSourceEnum2["Click"] = "sounds/click.wav";
  return SoundSourceEnum2;
})(SoundSourceEnum || {});
SMiscUtils.getStringEnumValues(SoundSourceEnum);
var SoundPlayerIdEnum = /* @__PURE__ */ ((SoundPlayerIdEnum2) => {
  SoundPlayerIdEnum2[SoundPlayerIdEnum2["Menu"] = 0] = "Menu";
  SoundPlayerIdEnum2[SoundPlayerIdEnum2["InGame"] = 1] = "InGame";
  SoundPlayerIdEnum2[SoundPlayerIdEnum2["Click"] = 2] = "Click";
  SoundPlayerIdEnum2[SoundPlayerIdEnum2["Death"] = 3] = "Death";
  SoundPlayerIdEnum2[SoundPlayerIdEnum2["LevelComplete"] = 4] = "LevelComplete";
  return SoundPlayerIdEnum2;
})(SoundPlayerIdEnum || {});
SMiscUtils.getNumberEnumKeys(SoundPlayerIdEnum);
var SReplayOrderingEnum = /* @__PURE__ */ ((SReplayOrderingEnum2) => {
  SReplayOrderingEnum2[SReplayOrderingEnum2["ByWorldRecordAsc"] = 0] = "ByWorldRecordAsc";
  SReplayOrderingEnum2[SReplayOrderingEnum2["ByWorldRecordDesc"] = 1] = "ByWorldRecordDesc";
  SReplayOrderingEnum2[SReplayOrderingEnum2["ByNodeLengthAsc"] = 2] = "ByNodeLengthAsc";
  SReplayOrderingEnum2[SReplayOrderingEnum2["ByCreateDateAsc"] = 3] = "ByCreateDateAsc";
  SReplayOrderingEnum2[SReplayOrderingEnum2["ByUpdateDateDesc"] = 4] = "ByUpdateDateDesc";
  return SReplayOrderingEnum2;
})(SReplayOrderingEnum || {});
SMiscUtils.getNumberEnumKeys(SReplayOrderingEnum);
var SEditorProjectStatusEnum = /* @__PURE__ */ ((SEditorProjectStatusEnum2) => {
  SEditorProjectStatusEnum2[SEditorProjectStatusEnum2["WorkInProgress"] = 0] = "WorkInProgress";
  SEditorProjectStatusEnum2[SEditorProjectStatusEnum2["UnderReview"] = 1] = "UnderReview";
  SEditorProjectStatusEnum2[SEditorProjectStatusEnum2["Approved"] = 2] = "Approved";
  SEditorProjectStatusEnum2[SEditorProjectStatusEnum2["Rejected"] = 3] = "Rejected";
  SEditorProjectStatusEnum2[SEditorProjectStatusEnum2["CanceledReview"] = 4] = "CanceledReview";
  return SEditorProjectStatusEnum2;
})(SEditorProjectStatusEnum || {});
SMiscUtils.getNumberEnumKeys(SEditorProjectStatusEnum);
var SPathnameEnum = /* @__PURE__ */ ((SPathnameEnum2) => {
  SPathnameEnum2["Classic"] = "";
  SPathnameEnum2["Editor"] = "/editor";
  return SPathnameEnum2;
})(SPathnameEnum || {});
const ALL_PATHNAME_IDS = SMiscUtils.getStringEnumValues(SPathnameEnum);
var SCompilerVariableEnum = /* @__PURE__ */ ((SCompilerVariableEnum2) => {
  SCompilerVariableEnum2["PlayerPosX"] = "PlayerPosX";
  SCompilerVariableEnum2["PlayerPosY"] = "PlayerPosY";
  SCompilerVariableEnum2["PlayerPosZ"] = "PlayerPosZ";
  SCompilerVariableEnum2["PlayerRot"] = "PlayerRot";
  SCompilerVariableEnum2["Time"] = "Time";
  SCompilerVariableEnum2["SelfPosX"] = "SelfPosX";
  SCompilerVariableEnum2["SelfPosY"] = "SelfPosY";
  SCompilerVariableEnum2["SelfPosZ"] = "SelfPosZ";
  SCompilerVariableEnum2["SelfRotX"] = "SelfRotX";
  SCompilerVariableEnum2["SelfRotY"] = "SelfRotY";
  SCompilerVariableEnum2["SelfRotZ"] = "SelfRotZ";
  SCompilerVariableEnum2["SelfSizX"] = "SelfSizX";
  SCompilerVariableEnum2["SelfSizY"] = "SelfSizY";
  SCompilerVariableEnum2["SelfSizZ"] = "SelfSizZ";
  SCompilerVariableEnum2["InitPosX"] = "InitPosX";
  SCompilerVariableEnum2["InitPosY"] = "InitPosY";
  SCompilerVariableEnum2["InitPosZ"] = "InitPosZ";
  SCompilerVariableEnum2["InitRotX"] = "InitRotX";
  SCompilerVariableEnum2["InitRotY"] = "InitRotY";
  SCompilerVariableEnum2["InitRotZ"] = "InitRotZ";
  SCompilerVariableEnum2["InitSizeX"] = "InitSizeX";
  SCompilerVariableEnum2["InitSizeY"] = "InitSizeY";
  SCompilerVariableEnum2["InitSizeZ"] = "InitSizeZ";
  return SCompilerVariableEnum2;
})(SCompilerVariableEnum || {});
SMiscUtils.getStringEnumValues(SCompilerVariableEnum);
var SShapePrefixEnum = /* @__PURE__ */ ((SShapePrefixEnum2) => {
  SShapePrefixEnum2["Y"] = "Y";
  SShapePrefixEnum2["S"] = "S";
  SShapePrefixEnum2["C"] = "C";
  SShapePrefixEnum2["E"] = "E";
  SShapePrefixEnum2["P"] = "P";
  SShapePrefixEnum2["O"] = "O";
  return SShapePrefixEnum2;
})(SShapePrefixEnum || {});
SMiscUtils.getStringEnumValues(SShapePrefixEnum);
var STagEnum = /* @__PURE__ */ ((STagEnum2) => {
  STagEnum2["Jump"] = "#jump";
  STagEnum2["Drift"] = "#drift";
  STagEnum2["NoSections"] = "#no-sections";
  STagEnum2["ManyEndings"] = "#many-endings";
  STagEnum2["Blender"] = "#blender";
  STagEnum2["Friendly"] = "#friendly";
  return STagEnum2;
})(STagEnum || {});
SMiscUtils.getStringEnumValues(STagEnum);
var SAuthPageIdEnum = /* @__PURE__ */ ((SAuthPageIdEnum2) => {
  SAuthPageIdEnum2[SAuthPageIdEnum2["Loading"] = 0] = "Loading";
  SAuthPageIdEnum2[SAuthPageIdEnum2["CloseTab"] = 1] = "CloseTab";
  SAuthPageIdEnum2[SAuthPageIdEnum2["RequestPasswordReset"] = 2] = "RequestPasswordReset";
  SAuthPageIdEnum2[SAuthPageIdEnum2["ConfirmPasswordReset"] = 3] = "ConfirmPasswordReset";
  SAuthPageIdEnum2[SAuthPageIdEnum2["ConfirmEmailVerification"] = 4] = "ConfirmEmailVerification";
  SAuthPageIdEnum2[SAuthPageIdEnum2["SignUpTraditional"] = 5] = "SignUpTraditional";
  SAuthPageIdEnum2[SAuthPageIdEnum2["UploadMapThumbnail"] = 6] = "UploadMapThumbnail";
  SAuthPageIdEnum2[SAuthPageIdEnum2["ManageBans"] = 7] = "ManageBans";
  return SAuthPageIdEnum2;
})(SAuthPageIdEnum || {});
SMiscUtils.getNumberEnumKeys(SAuthPageIdEnum);
var QueryKeyEnum = /* @__PURE__ */ ((QueryKeyEnum2) => {
  QueryKeyEnum2[QueryKeyEnum2["MapId"] = 0] = "MapId";
  QueryKeyEnum2[QueryKeyEnum2["MapUrl"] = 1] = "MapUrl";
  QueryKeyEnum2[QueryKeyEnum2["MapCodeVersion"] = 2] = "MapCodeVersion";
  QueryKeyEnum2[QueryKeyEnum2["RoomCode"] = 3] = "RoomCode";
  QueryKeyEnum2[QueryKeyEnum2["CrashedText"] = 4] = "CrashedText";
  QueryKeyEnum2[QueryKeyEnum2["CrashedApiPath"] = 5] = "CrashedApiPath";
  QueryKeyEnum2[QueryKeyEnum2["CrashedPreset"] = 6] = "CrashedPreset";
  QueryKeyEnum2[QueryKeyEnum2["CompilerOutput"] = 7] = "CompilerOutput";
  QueryKeyEnum2[QueryKeyEnum2["CompilerVersion"] = 8] = "CompilerVersion";
  QueryKeyEnum2[QueryKeyEnum2["SyncSkinId"] = 9] = "SyncSkinId";
  QueryKeyEnum2[QueryKeyEnum2["DraftId"] = 10] = "DraftId";
  QueryKeyEnum2[QueryKeyEnum2["ExtensionId"] = 11] = "ExtensionId";
  QueryKeyEnum2[QueryKeyEnum2["FromPlatform"] = 12] = "FromPlatform";
  QueryKeyEnum2[QueryKeyEnum2["WantsToConnect"] = 13] = "WantsToConnect";
  QueryKeyEnum2[QueryKeyEnum2["AuthPageId"] = 14] = "AuthPageId";
  QueryKeyEnum2[QueryKeyEnum2["UserUuid"] = 15] = "UserUuid";
  QueryKeyEnum2[QueryKeyEnum2["OtpCode"] = 16] = "OtpCode";
  return QueryKeyEnum2;
})(QueryKeyEnum || {});
const ALL_QUERY_KEYS = SMiscUtils.getNumberEnumKeys(QueryKeyEnum);
var SUserRankEnum = /* @__PURE__ */ ((SUserRankEnum2) => {
  SUserRankEnum2[SUserRankEnum2["Basic"] = 0] = "Basic";
  SUserRankEnum2[SUserRankEnum2["Moderator"] = 1] = "Moderator";
  SUserRankEnum2[SUserRankEnum2["Admin"] = 2] = "Admin";
  return SUserRankEnum2;
})(SUserRankEnum || {});
SMiscUtils.getNumberEnumKeys(SUserRankEnum);
var SWingIdEnum = /* @__PURE__ */ ((SWingIdEnum2) => {
  SWingIdEnum2[SWingIdEnum2["Default"] = 0] = "Default";
  SWingIdEnum2[SWingIdEnum2["Cobweb"] = 1] = "Cobweb";
  SWingIdEnum2[SWingIdEnum2["Scaffold"] = 2] = "Scaffold";
  SWingIdEnum2[SWingIdEnum2["Invisible"] = 3] = "Invisible";
  return SWingIdEnum2;
})(SWingIdEnum || {});
SMiscUtils.getNumberEnumKeys(SWingIdEnum);
var SEditorSortMethodEnum = /* @__PURE__ */ ((SEditorSortMethodEnum2) => {
  SEditorSortMethodEnum2[SEditorSortMethodEnum2["ByTotalVotesDesc"] = 0] = "ByTotalVotesDesc";
  SEditorSortMethodEnum2[SEditorSortMethodEnum2["ByTotalVotesAsc"] = 1] = "ByTotalVotesAsc";
  SEditorSortMethodEnum2[SEditorSortMethodEnum2["ByUpdatedAtDesc"] = 2] = "ByUpdatedAtDesc";
  SEditorSortMethodEnum2[SEditorSortMethodEnum2["ByUpdatedAtAsc"] = 3] = "ByUpdatedAtAsc";
  return SEditorSortMethodEnum2;
})(SEditorSortMethodEnum || {});
SMiscUtils.getNumberEnumKeys(SEditorSortMethodEnum);
var fullPattern = " daum[ /]| deusu/| yadirectfetcher|(?:^|[^g])news(?!sapphire)|(?<! (?:channel/|google/))google(?!(app|/google| pixel))|(?<! cu)bots?(?:\\b|_)|(?<!(?:lib))http|(?<![hg]m)score|(?<!cam)scan|@[a-z][\\w-]+\\.|\\(\\)|\\.com\\b|\\btime/|\\||^<|^[\\w \\.\\-\\(?:\\):%]+(?:/v?\\d+(?:\\.\\d+)?(?:\\.\\d{1,10})*?)?(?:,|$)|^[^ ]{50,}$|^\\d+\\b|^\\w*search\\b|^\\w+/[\\w\\(\\)]*$|^active|^ad muncher|^amaya|^avsdevicesdk/|^biglotron|^bot|^bw/|^clamav[ /]|^client/|^cobweb/|^custom|^ddg[_-]android|^discourse|^dispatch/\\d|^downcast/|^duckduckgo|^email|^facebook|^getright/|^gozilla/|^hobbit|^hotzonu|^hwcdn/|^igetter/|^jeode/|^jetty/|^jigsaw|^microsoft bits|^movabletype|^mozilla/\\d\\.\\d\\s[\\w\\.-]+$|^mozilla/\\d\\.\\d\\s\\(compatible;?(?:\\s\\w+\\/\\d+\\.\\d+)?\\)$|^navermailapp|^netsurf|^offline|^openai/|^owler|^php|^postman|^python|^rank|^read|^reed|^rest|^rss|^snapchat|^space bison|^svn|^swcd |^taringa|^thumbor/|^track|^w3c|^webbandit/|^webcopier|^wget|^whatsapp|^wordpress|^xenu link sleuth|^yahoo|^yandex|^zdm/\\d|^zoom marketplace/|^{{.*}}$|analyzer|archive|ask jeeves/teoma|audit|bit\\.ly/|bluecoat drtr|browsex|burpcollaborator|capture|catch|check\\b|checker|chrome-lighthouse|chromeframe|classifier|cloudflare|convertify|crawl|cypress/|dareboost|datanyze|dejaclick|detect|dmbrowser|download|evc-batch/|exaleadcloudview|feed|firephp|functionize|gomezagent|grab|headless|httrack|hubspot marketing grader|hydra|ibisbrowser|infrawatch|insight|inspect|iplabel|ips-agent|java(?!;)|library|linkcheck|mail\\.ru/|manager|measure|neustar wpm|node|nutch|offbyone|onetrust|optimize|pageburst|pagespeed|parser|perl|phantomjs|pingdom|powermarks|preview|proxy|ptst[ /]\\d|retriever|rexx;|rigor|rss\\b|scrape|server|sogou|sparkler/|speedcurve|spider|splash|statuscake|supercleaner|synapse|synthetic|tools|torrent|transcoder|url|validator|virtuoso|wappalyzer|webglance|webkit2png|whatcms/|xtate/";
var naivePattern = /bot|crawl|http|lighthouse|scan|search|spider/i;
var pattern;
function getPattern() {
  if (pattern instanceof RegExp) {
    return pattern;
  }
  try {
    pattern = new RegExp(fullPattern, "i");
  } catch (error) {
    pattern = naivePattern;
  }
  return pattern;
}
function isbot(userAgent) {
  return Boolean(userAgent) && getPattern().test(userAgent);
}
class ArrayUtils {
  static getAverage(array) {
    if (array.length === 0) throw new Error("array is empty");
    let sum = 0;
    for (let i = 0; i < array.length; i++) {
      sum += array[i];
    }
    return sum / array.length;
  }
  static areEqual(array1, array2) {
    if (array1.length !== array2.length) return false;
    for (let i = 0; i < array1.length; i++) {
      if (array1[i] !== array2[i]) return false;
    }
    return true;
  }
  static getRandomElement(array) {
    if (array.length === 0) throw new Error("array is empty");
    const randomIndex = Math.floor(Math.random() * array.length);
    return array[randomIndex];
  }
  static getUniqueTexts(array) {
    const uniqueElements = [];
    for (let i = 0; i < array.length; i++) {
      const element = array[i];
      if (uniqueElements.includes(element)) continue;
      uniqueElements.push(element);
    }
    return uniqueElements;
  }
  static getArrayWithRemovedElement(oldArray, elementToRemove) {
    const newArray = [];
    for (const oldElement of oldArray) {
      if (oldElement == elementToRemove) continue;
      newArray.push(oldElement);
    }
    return newArray;
  }
}
class EpilepsyUtils {
  static doesMapNeedEpilepsyWarning(mapId) {
    switch (mapId) {
      case "lightning":
      case "into_fire":
      case "ghost_road":
      case "trippy":
      case "spin_dodge":
      case "color_ascent":
      case "downstream_at_66":
      case "frigus_factories_inc":
        return true;
      default:
        return false;
    }
  }
}
const _SVirtualCupUtils = class _SVirtualCupUtils {
  static isVirtualCupId(cupId) {
    switch (cupId) {
      case CupIdEnum.Easy:
      case CupIdEnum.Medium:
      case CupIdEnum.Hard:
        return true;
      default:
        return false;
    }
  }
  static getVirtualCupName(cupId) {
    switch (cupId) {
      case CupIdEnum.Easy:
        return "Easy Maps";
      case CupIdEnum.Medium:
        return "Medium Maps";
      case CupIdEnum.Hard:
        return "Hard Maps";
      default:
        return CupIdEnum[cupId];
    }
  }
  static getMapListings(mapInfoJson, cupId) {
    switch (cupId) {
      case CupIdEnum.Easy:
        return _SVirtualCupUtils.getFriendlyMapsOfDifficulties(mapInfoJson, [1, 2, 3]);
      case CupIdEnum.Medium:
        return _SVirtualCupUtils.getFriendlyMapsOfDifficulties(mapInfoJson, [4, 5, 6]);
      case CupIdEnum.Hard:
        return _SVirtualCupUtils.getFriendlyMapsOfDifficulties(mapInfoJson, [7, 8]);
      default:
        throw new Error("SVirtualCupUtils.getMapListings: default case");
    }
  }
  static getFriendlyMapsOfDifficulties(mapInfoJson, difficulties) {
    const resultByDiff = [];
    for (const diff of ALL_DIFFICULTIES) resultByDiff.push([]);
    let count = 0;
    for (const cupId in mapInfoJson) {
      if (cupId == CupIdEnum.Vault) continue;
      if (cupId == CupIdEnum.Broken) continue;
      const mapListings = mapInfoJson[cupId];
      for (const mapListing of mapListings) {
        if (count >= _SVirtualCupUtils.MAX_MAPS_PER_CUP) break;
        if (!difficulties.includes(mapListing.diff)) continue;
        if (!mapListing.f) continue;
        if (resultByDiff[mapListing.diff] == null) {
          console.error(`Warning (getFriendlyMapsOfDifficulties): ${mapListing.id} has diff ${mapListing.diff} which is not in ALL_DIFFICULTIES`);
          continue;
        }
        if (mapListing.id == "tut1") {
          resultByDiff[mapListing.diff].unshift(mapListing);
        } else {
          resultByDiff[mapListing.diff].push(mapListing);
        }
        count += 1;
      }
    }
    const result = [];
    for (const diff of ALL_DIFFICULTIES) {
      result.push(...resultByDiff[diff]);
    }
    return result;
  }
};
__publicField(_SVirtualCupUtils, "MAX_MAPS_PER_CUP", 100);
let SVirtualCupUtils = _SVirtualCupUtils;
const Pilot = [{ "diff": 1, "id": "bounce", "name": "Bounce", "f": false }, { "diff": 1, "id": "coaster", "name": "Coaster", "f": true }, { "diff": 1, "id": "nothing_is_easy", "name": "Nothing is Easy", "f": false }, { "diff": 2, "id": "bottom_to_top", "name": "Bottom To Top", "f": true }, { "diff": 2, "id": "going_through", "name": "Going Through", "f": false }, { "diff": 2, "id": "bumper", "name": "Bumper", "f": false }, { "diff": 2, "id": "steep_walls", "name": "Steep Walls", "f": false }, { "diff": 2, "id": "trust", "name": "Trust", "f": false }, { "id": "circles_of_color", "name": "Circles of Color", "diff": 2, "f": false }, { "diff": 3, "id": "gravity_bounce", "name": "Gravity Bounce", "f": false }, { "diff": 3, "id": "speed_desert", "name": "Speed Desert", "f": false }, { "diff": 3, "id": "launch", "name": "Launch", "f": false }, { "diff": 3, "id": "soaring", "name": "Soaring", "f": false }, { "diff": 3, "id": "first_person", "name": "First Person", "f": false }, { "diff": 3, "id": "holographic", "name": "Holographic", "f": false }, { "diff": 3, "id": "think_fast", "name": "Think Fast", "f": false }, { "diff": 3, "id": "jump_path", "name": "Jump Path", "f": false }, { "diff": 3, "id": "bridge_of_speed", "name": "Bridge of Speed", "f": false }, { "diff": 3, "id": "mixed_leaps", "name": "Mixed Leaps", "f": true }, { "diff": 3, "id": "moving_bridge", "name": "Moving Bridge", "f": true }];
const Carrot = [{ "diff": 1, "id": "lanterns", "name": "Lanterns", "f": true }, { "diff": 3, "id": "afterlife", "name": "AFTERLIFE", "f": true }, { "diff": 3, "id": "megafauna", "name": "Megafauna", "f": true }, { "diff": 3, "id": "dodo_type_beat", "name": "Dodo Type Beat", "f": true }, { "diff": 3, "id": "mirror", "name": "Mirror", "f": false }, { "diff": 3, "id": "remote_control", "name": "Remote Control", "f": false }, { "diff": 4, "id": "blink_street", "name": "Blink Street", "f": true }, { "diff": 4, "id": "asteroid_belt", "name": "Asteroid Belt", "f": true }, { "diff": 5, "id": "redlights", "name": "Red Lights Green Lights", "f": true }, { "diff": 5, "id": "conefield", "name": "Conefield", "f": true }, { "diff": 5, "id": "necropolis", "name": "Necropolis", "f": true }, { "diff": 5, "id": "solar_system", "name": "Solar System", "f": true }, { "diff": 5, "id": "celestial_magnetism", "name": "Celestial Magnetism", "f": true }, { "diff": 5, "id": "phantasmagoria", "name": "Phantasmagoria", "f": true }, { "diff": 6, "id": "snowmen_land", "name": "Snowmen Land", "f": false }, { "diff": 6, "id": "snowmenace", "name": "Snowmenace", "f": false }, { "diff": 6, "id": "stardust", "name": "Project Stardust", "f": false }, { "diff": 6, "id": "climbing_dodo_fortress", "name": "Climbing Dodo Fortress", "f": true }, { "diff": 6, "id": "utopia_is_up_there", "name": "Utopia is Up There", "f": false }, { "diff": 7, "id": "prison_is_2d", "name": "Prison is 2D", "f": true }, { "diff": 7, "id": "revolving_cube_floats", "name": "Revolving Cube Floats", "f": true }, { "diff": 7, "id": "verdant_cubism", "name": "Verdant Cubism", "f": true }, { "diff": 8, "id": "spacecanyon", "name": "Space Canyon", "f": true }];
const Awehero = [{ "diff": 1, "id": "dodo_circuit", "name": "Dodo Circuit", "f": false }, { "diff": 2, "id": "colors", "name": "Colors", "f": false }, { "diff": 2, "id": "fire_fighter", "name": "Fire Fighter", "f": false }, { "diff": 3, "id": "gymnasium", "name": "Gymnasium", "f": true }, { "diff": 3, "id": "moon_jumps", "name": "Moon Jumps", "f": true }, { "id": "dodo_castle_3", "name": "Dodo Castle 3", "diff": 3, "f": true }, { "id": "firestorm", "name": "Firestorm", "diff": 3, "f": true }, { "diff": 4, "id": "sherbet_land", "name": "Sherbet Land", "f": true }, { "diff": 4, "id": "play_fort", "name": "Play Fort", "f": true }, { "diff": 4, "id": "push_the_block", "name": "Push the Block", "f": true }, { "diff": 4, "id": "squid_dodo", "name": "Squid Dodo", "f": true }, { "diff": 5, "id": "soccer", "name": "Soccer", "f": true }, { "id": "ice_hockey", "name": "Ice Hockey", "diff": 5, "f": true }, { "diff": 5, "id": "escape_the_box", "name": "Escape the Box", "f": true }, { "diff": 5, "id": "dodo_says", "name": "Dodo Says", "f": true }, { "id": "sands_of_time", "name": "Sands of Time", "diff": 5, "f": true }, { "diff": 6, "id": "button_maze", "name": "Button Maze", "f": false }, { "diff": 6, "id": "rock_climbing", "name": "Rock Climbing", "f": false }, { "id": "glow_golf_galaxy", "name": "Glow Golf Galaxy", "diff": 6, "f": true }, { "diff": 7, "id": "dodos_among_us", "name": "Dodos Among Us", "f": true }, { "id": "nexus", "name": "Nexus", "diff": 7, "f": true }, { "id": "desert_temple", "name": "Desert Temple", "diff": 7, "f": true }];
const Rocky = [{ "diff": 0, "id": "ice_bot", "name": "Ice Bot", "f": true }, { "diff": 1, "id": "hello_world", "name": "Hello World", "f": true }, { "diff": 1, "id": "temple", "name": "Temple", "f": false }, { "diff": 1, "id": "neo", "name": "Neo", "f": true }, { "diff": 1, "id": "jump_pads", "name": "Jump Pads", "f": false }, { "diff": 2, "id": "gearbox", "name": "Gearbox", "f": true }, { "diff": 2, "id": "rooftops", "name": "Rooftops", "f": true }, { "diff": 2, "id": "pool", "name": "Pool", "f": true }, { "diff": 2, "id": "parke", "name": "Parke", "f": true }, { "diff": 2, "id": "hide_and_seek", "name": "Hide and Seek", "f": false }, { "diff": 2, "id": "tilted_tracks", "name": "Tilted Tracks", "f": true }, { "diff": 2, "id": "the_floor_is_lava", "name": "The Floor is Lava", "f": true }, { "diff": 2, "id": "stone_path", "name": "Stone Path", "f": true }, { "diff": 3, "id": "pyrovision", "name": "Pyrovision", "f": true }, { "diff": 3, "id": "the_backrooms", "name": "The Backrooms", "f": true }, { "diff": 3, "id": "asteroids", "name": "Asteroids", "f": true }, { "diff": 3, "id": "triskaidekaphobia", "name": "Triskaidekaphobia", "f": true }, { "diff": 3, "id": "automatic_and_manual", "name": "Automatic and Manual", "f": true }, { "diff": 3, "id": "barn", "name": "Barn", "f": true }, { "diff": 3, "id": "pathway", "name": "Pathway", "f": true }, { "diff": 3, "id": "blindness", "name": "Blindness", "f": true }, { "diff": 3, "id": "desserts", "name": "Desserts", "f": true }, { "diff": 3, "id": "spook", "name": "Spook", "f": true }, { "diff": 4, "id": "pac_dodo", "name": "Pac Dodo", "f": true }, { "diff": 4, "id": "cone_haven", "name": "Cone Haven", "f": true }, { "diff": 4, "id": "shrink_ray", "name": "Shrink Ray", "f": true }, { "diff": 4, "id": "memory_game", "name": "Memory Game", "f": true }, { "diff": 4, "id": "wipeout", "name": "Wipeout", "f": true }, { "diff": 4, "id": "icerace", "name": "Icerace", "f": true }, { "diff": 5, "id": "minecarts", "name": "Minecarts", "f": true }, { "diff": 5, "id": "rotating_spirals", "name": "Rotating Spirals", "f": true }, { "diff": 5, "id": "skating", "name": "Skating", "f": true }, { "diff": 5, "id": "troll_map", "name": "Troll Map", "f": true }, { "diff": 5, "id": "papercut", "name": "Papercut", "f": true }, { "diff": 5, "id": "thero", "name": "Thero", "f": true }, { "diff": 5, "id": "point_of_no_return", "name": "Point Of No Return", "f": true }, { "diff": 6, "id": "tight_path", "name": "Tight Path", "f": true }, { "diff": 6, "id": "chase", "name": "Chase", "f": false }, { "diff": 6, "id": "gravity_chamber", "name": "Gravity Chamber", "f": true }, { "diff": 6, "id": "wall_jumps", "name": "Wall Jumps", "f": false }, { "diff": 7, "id": "sinking_ship", "name": "Sinking Ship", "f": true }, { "diff": 8, "id": "weaving", "name": "Weaving", "f": true }, { "diff": 8, "id": "rhythm", "name": "Rhythm", "f": true }, { "diff": 8, "id": "dragon_dance", "name": "Dragon Dance", "f": true }];
const Dodo = [{ "diff": 1, "id": "tut1", "name": "Welcome Map", "f": true }, { "diff": 2, "id": "castle", "name": "Castle", "f": true }, { "diff": 2, "id": "ice2", "name": "Snowboarder", "f": true }, { "diff": 2, "id": "ravine", "name": "Ravine", "f": true }, { "diff": 3, "id": "ice1", "name": "Icy Path", "f": true }, { "diff": 3, "id": "magic_carpet", "name": "Magic Carpet", "f": true }, { "diff": 4, "id": "motor", "name": "Motor", "f": true }, { "diff": 4, "id": "floating_fortress", "name": "Floating Fortress", "f": true }, { "diff": 5, "id": "cone2", "name": "The Red Hats", "f": true }, { "diff": 5, "id": "cone3", "name": "Dangerous Zone", "f": true }, { "diff": 5, "id": "tenet", "name": "Tenet", "f": true }, { "diff": 6, "id": "cone1", "name": "4D Demon Cinema", "f": true }, { "diff": 8, "id": "inverted_playground", "name": "Inverted Playground", "f": true }];
const Skilled = [{ "diff": 1, "id": "alley", "name": "Alley", "f": false }, { "diff": 4, "id": "rotating_blades", "name": "Rotating Blades", "f": true }, { "diff": 5, "id": "flame", "name": "Flame", "f": true }, { "diff": 5, "id": "acceleration_and_brakes", "name": "Acceleration and Brakes", "f": true }, { "diff": 5, "id": "broken_bridge", "name": "Broken Bridge", "f": true }, { "diff": 5, "id": "sharp_turning", "name": "Sharp turning", "f": true }, { "diff": 5, "id": "flipside", "name": "Flipside", "f": true }, { "diff": 6, "id": "lightning", "name": "Lightning", "f": false }, { "diff": 6, "id": "teleport", "name": "Teleport", "f": true }, { "diff": 6, "id": "transcendence", "name": "Transcendence", "f": true }, { "diff": 6, "id": "blind_spot", "name": "Blind Spot", "f": true }, { "diff": 6, "id": "moving_blocks", "name": "Moving Blocks", "f": true }, { "diff": 6, "id": "parkour", "name": "Parkour", "f": true }, { "diff": 6, "id": "skiing", "name": "Skiing", "f": true }, { "diff": 7, "id": "bridge_of_peril", "name": "Bridge of Peril", "f": true }, { "diff": 7, "id": "racetrack", "name": "Racetrack", "f": true }, { "diff": 8, "id": "encirclement", "name": "Encirclement", "f": true }, { "diff": 8, "id": "phase_shift", "name": "Phase shift", "f": true }];
const Furby = [{ "diff": 2, "id": "the_sloth", "name": "The Sloth", "f": true }, { "diff": 2, "id": "ice_cold", "name": "Ice Cold", "f": true }, { "diff": 2, "id": "king_of_the_clouds", "name": "King of the Clouds", "f": true }, { "diff": 2, "id": "geometrical", "name": "Geometrical", "f": true }, { "diff": 3, "id": "invisible_maze", "name": "Invisible Maze", "f": true }, { "diff": 4, "id": "trapped_temple", "name": "Trapped Temple", "f": true }, { "diff": 4, "id": "micrododo", "name": "Micrododo", "f": true }, { "diff": 4, "id": "super_dodo_bros", "name": "Super Dodo Bros", "f": true }, { "diff": 5, "id": "the_cheetah", "name": "The Cheetah", "f": true }, { "diff": 5, "id": "haunted_ruins", "name": "Haunted Ruins", "f": true }, { "diff": 5, "id": "nascar", "name": "NASCAR", "f": true }, { "diff": 6, "id": "cutting_corners", "name": "Cutting Corners", "f": true }, { "diff": 6, "id": "ninja_warrior", "name": "Ninja Warrior", "f": true }, { "diff": 7, "id": "spitting_spikes", "name": "Spitting Spikes", "f": true }, { "diff": 7, "id": "chichen_itza", "name": "Chichen Itza", "f": true }, { "diff": 8, "id": "balance_beam", "name": "Balance Beam", "f": true }];
const Doom = [{ "diff": 1, "id": "slow_walk", "name": "Slow Walk", "f": true }, { "diff": 1, "id": "ez_map", "name": "EZ Map", "f": true }, { "diff": 2, "id": "gradual_climb", "name": "Gradual Climb", "f": true }, { "diff": 3, "id": "speed_jump", "name": "Speed Jump", "f": true }, { "diff": 3, "id": "wall_of_force", "name": "Wall of Force", "f": true }, { "diff": 4, "id": "invisible_road", "name": "Invisible Road", "f": true }, { "diff": 5, "id": "dragon_domain", "name": "Dragon Domain", "f": true }, { "diff": 5, "id": "volcano", "name": "Volcano", "f": true }, { "diff": 5, "id": "cone_elevator", "name": "Cone-Elevator", "f": true }, { "diff": 6, "id": "u_turn2", "name": "U Turn", "f": true }, { "diff": 7, "id": "sea_of_fire", "name": "Sea of Fire", "f": true }, { "diff": 7, "id": "into_the_sky", "name": "Into the Sky", "f": true }, { "diff": 7, "id": "1c3d0d0", "name": "1c3d0d0", "f": true }, { "diff": 8, "id": "tube_elevator", "name": "Tube Elevator", "f": true }, { "diff": 8, "id": "skilledorkilled", "name": "Skilledorkilled", "f": true }, { "diff": 9, "id": "absolute_zero", "name": "Absolute Zero", "f": true }];
const Kazil = [{ "diff": 0, "id": "no_hands", "name": "No Hands", "f": true }, { "diff": 1, "id": "trek", "name": "Trek", "f": true }, { "diff": 3, "id": "scorpion", "name": "Scorpion", "f": true }, { "diff": 3, "id": "trailblazer", "name": "Trailblazer", "f": true }, { "diff": 3, "id": "easydrifting", "name": "Easy Drifting", "f": true }, { "diff": 3, "id": "secrettunnel", "name": "Secret Tunnel", "f": true }, { "diff": 4, "id": "snake_climb", "name": "Snake Climb", "f": true }, { "diff": 5, "id": "race", "name": "Race", "f": true }, { "diff": 5, "id": "moving_road", "name": "Moving Road", "f": true }, { "diff": 5, "id": "sky_run", "name": "Sky Run", "f": true }, { "diff": 6, "id": "apartment", "name": "Apartment", "f": true }, { "diff": 6, "id": "crosspath", "name": "Cross Path", "f": true }, { "diff": 6, "id": "observatory", "name": "Observatory", "f": true }];
const Zhou = [{ "diff": 2, "id": "autumn", "name": "Autumn", "f": true }, { "diff": 2, "id": "beach", "name": "Beach", "f": true }, { "diff": 2, "id": "chemistry", "name": "Chemistry", "f": true }, { "diff": 2, "id": "memoirs", "name": "Memoirs", "f": true }, { "diff": 3, "id": "ruins", "name": "Ruins", "f": true }, { "diff": 4, "id": "dodo_eat_ice", "name": "Dodo Eat Ice", "f": true }, { "diff": 4, "id": "castle_in_the_sky", "name": "Castle in the Sky", "f": true }, { "id": "mini_golf", "name": "Mini Golf", "diff": 5, "f": true }, { "diff": 6, "id": "sector_8", "name": "Sector 8", "f": true }, { "diff": 6, "id": "spin_dodge", "name": "Spin Dodge", "f": true }, { "diff": 6, "id": "cone_maze", "name": "Cone Maze", "f": true }, { "diff": 7, "id": "piano", "name": "Piano", "f": true }, { "diff": 7, "id": "dodo_tower", "name": "Dodo Tower", "f": true }, { "diff": 7, "id": "portals", "name": "Portals", "f": true }, { "diff": 7, "id": "air_road", "name": "Air Road", "f": true }, { "diff": 8, "id": "skill_trail", "name": "Skill Trial", "f": true }, { "diff": 8, "id": "cyan_citadel", "name": "Cyan Citadel", "f": true }, { "diff": 8, "id": "upside_down_city", "name": "Upside Down City", "f": true }];
const Ye = [{ "diff": 1, "id": "flip_turn", "name": "Flip Turn", "f": true }, { "diff": 2, "id": "arithmetic", "name": "Arithmetic", "f": true }, { "diff": 2, "id": "through_the_block", "name": "Through the Block", "f": true }, { "diff": 2, "id": "holes_and_cracks", "name": "Holes and Cracks", "f": true }, { "diff": 2, "id": "jetty", "name": "Jetty", "f": true }, { "diff": 2, "id": "the_golden_brick", "name": "The Golden Brick", "f": true }, { "diff": 3, "id": "earthquake", "name": "Earthquake", "f": true }, { "diff": 3, "id": "shapes", "name": "Shapes", "f": true }, { "diff": 3, "id": "topsy_turvy", "name": "Topsy Turvy", "f": true }, { "diff": 4, "id": "messiness", "name": "Messiness", "f": true }, { "diff": 4, "id": "fade", "name": "Fade", "f": true }, { "diff": 4, "id": "plot_twist", "name": "Plot Twist", "f": true }, { "diff": 4, "id": "into_fire", "name": "Into Fire", "f": true }, { "diff": 5, "id": "ambiguity", "name": "Ambiguity", "f": true }, { "diff": 5, "id": "left_and_right", "name": "Left and Right", "f": true }, { "diff": 6, "id": "triple_troll", "name": "Triple Troll", "f": true }, { "diff": 7, "id": "finding_patterns", "name": "Finding Patterns", "f": true }];
const Tim = [{ "diff": 1, "id": "snek_level", "name": "Snek Level", "f": true }, { "diff": 2, "id": "ffffff", "name": "ffffff", "f": true }, { "diff": 2, "id": "pantheon", "name": "Pantheon", "f": true }, { "diff": 3, "id": "dreamscapes", "name": "Dreamscapes", "f": true }, { "diff": 3, "id": "badlands", "name": "Badlands", "f": true }, { "diff": 3, "id": "honeylands", "name": "Honeylands", "f": true }, { "diff": 3, "id": "silly_cube_level", "name": "Silly Cube Level", "f": true }, { "diff": 4, "id": "reaction", "name": "Reaction", "f": true }, { "diff": 4, "id": "block_flight", "name": "Block Flight", "f": true }, { "diff": 4, "id": "industrial", "name": "Industrial", "f": true }, { "diff": 4, "id": "firefrost", "name": "Firefrost", "f": true }, { "diff": 5, "id": "falling_game", "name": "Falling Game", "f": true }, { "diff": 5, "id": "sinking_incline", "name": "Sinking Incline", "f": true }, { "diff": 5, "id": "symmetrism", "name": "Symmetrism", "f": true }, { "diff": 6, "id": "moonrunner", "name": "Moonrunner", "f": true }, { "diff": 7, "id": "power_rooms", "name": "Power Rooms", "f": true }, { "diff": 8, "id": "ironriver_rapids", "name": "Ironriver Rapids", "f": true }, { "diff": 8, "id": "spinwhirl_street", "name": "Spinwhirl Street", "f": true }];
const Ghoul = [{ "diff": 2, "id": "high_and_low", "name": "High and Low", "f": true }, { "diff": 4, "id": "land_to_sky", "name": "Land To Sky", "f": true }, { "diff": 4, "id": "cave", "name": "Cave", "f": true }, { "diff": 4, "id": "desert", "name": "Desert", "f": true }, { "diff": 4, "id": "waterfall", "name": "Waterfall", "f": true }, { "diff": 5, "id": "river", "name": "River", "f": true }, { "diff": 5, "id": "space_junk", "name": "Space Junk", "f": true }, { "diff": 6, "id": "city", "name": "City", "f": true }, { "diff": 6, "id": "polymorph", "name": "Polymorph", "f": true }, { "diff": 7, "id": "serpents_tail", "name": "Serpents Tail", "f": true }, { "diff": 7, "id": "darkness", "name": "Darkness", "f": true }, { "id": "rabid", "name": "Rabid", "diff": 8, "f": true }];
const Abc = [{ "diff": 1, "id": "sidewalk", "name": "Sidewalk", "f": true }, { "diff": 2, "id": "trainway", "name": "Trainway", "f": true }, { "diff": 2, "id": "neighbourhood", "name": "Neighbourhood", "f": true }, { "diff": 3, "id": "drums", "name": "Drums", "f": true }, { "diff": 3, "id": "wilderness", "name": "Wilderness", "f": true }, { "diff": 4, "id": "opposite_day", "name": "Opposite Day", "f": true }, { "diff": 4, "id": "mushroom_peninsula", "name": "Mushroom peninsula", "f": true }, { "diff": 4, "id": "road_race", "name": "Road Race", "f": true }, { "diff": 5, "id": "operations", "name": "Operations", "f": true }, { "diff": 5, "id": "a_thundery_journey", "name": "A Thundery Journey", "f": true }, { "diff": 5, "id": "moonwalk", "name": "Moonwalk", "f": true }, { "diff": 6, "id": "wall_to_wall", "name": "Wall To Wall", "f": true }, { "diff": 6, "id": "fatal_leaps", "name": "Fatal Leaps", "f": true }, { "diff": 7, "id": "anguished", "name": "Anguished", "f": true }, { "id": "wall_paths", "name": "Wall Paths", "diff": 7, "f": true }, { "diff": 8, "id": "provoking", "name": "Provoking", "f": true }];
const Rytai = [{ "diff": 1, "id": "lucid_dreams", "name": "Lucid Dreams", "f": true }, { "diff": 3, "id": "tubes", "name": "Tubes", "f": true }, { "diff": 4, "id": "rebound", "name": "Rebound", "f": true }, { "diff": 4, "id": "chemical_breakout", "name": "Chemical breakout", "f": true }, { "diff": 4, "id": "eternal_atake", "name": "Eternal Atake", "f": true }, { "diff": 5, "id": "entity", "name": "Entity", "f": true }, { "diff": 5, "id": "blue_bird", "name": "Blue Bird", "f": true }, { "diff": 5, "id": "rocky_climb", "name": "Rocky Climb", "f": true }, { "diff": 5, "id": "dark_realm", "name": "Dark Realm", "f": true }, { "diff": 6, "id": "heartattack", "name": "Heart Attack", "f": true }, { "diff": 6, "id": "tremor", "name": "Tremor", "f": true }, { "diff": 7, "id": "pinpoint", "name": "PinPoint", "f": true }];
const Jay = [{ "diff": 3, "id": "equilibrium", "name": "Equilibrium", "f": true }, { "diff": 3, "id": "speedrunner", "name": "Speedrunner", "f": true }, { "diff": 3, "id": "geyser", "name": "Geyser", "f": true }, { "diff": 3, "id": "aurora", "name": "Aurora", "f": true }, { "diff": 4, "id": "odyssey", "name": "Odyssey", "f": true }, { "diff": 4, "id": "illusions", "name": "Illusions", "f": true }, { "diff": 4, "id": "sunset", "name": "Sunset", "f": true }, { "diff": 4, "id": "frost_factory", "name": "Frost Factory", "f": true }, { "diff": 5, "id": "caik", "name": "Caik", "f": true }, { "diff": 5, "id": "stratosphere", "name": "Stratosphere", "f": true }, { "diff": 5, "id": "vindicated", "name": "Vindicated", "f": true }, { "diff": 6, "id": "rust", "name": "Rust", "f": true }];
const Golden = [{ "diff": 1, "id": "dodo_cube", "name": "Dodo Cube", "f": true }, { "diff": 2, "id": "snow_hill", "name": "Snow hill", "f": true }, { "diff": 2, "id": "grass_hill", "name": "Grass Hill", "f": true }, { "diff": 2, "id": "skittletopia", "name": "Skittletopia", "f": true }, { "id": "sakura_season", "name": "Sakura Season", "diff": 2, "f": true }, { "id": "colors_in_the_sky", "name": "Colors in the Sky", "diff": 2, "f": true }, { "diff": 3, "id": "centred", "name": "Centred", "f": true }, { "diff": 3, "id": "walking_with_wienerdogs", "name": "Walking with Wienerdogs", "f": true }, { "diff": 3, "id": "trippy", "name": "Trippy", "f": true }, { "diff": 3, "id": "ominous_cave", "name": "Ominous cave", "f": true }, { "diff": 3, "id": "2_dollar_minecraft", "name": "2 Dollar Minecraft", "f": true }, { "id": "speed_spectrum", "name": "Speed Spectrum", "diff": 3, "f": true }, { "diff": 4, "id": "wrenched_water_pipes", "name": "Wrenched Water Pipes", "f": true }, { "diff": 4, "id": "keyboard", "name": "Keyboard", "f": true }, { "diff": 4, "id": "clocks", "name": "Clocks", "f": true }, { "diff": 4, "id": "computer_realm", "name": "Computer Realm", "f": true }, { "diff": 4, "id": "colour_wheel", "name": "Colour Wheel", "f": true }, { "diff": 4, "id": "stumble_dodo", "name": "Stumble Dodo", "f": true }, { "diff": 5, "id": "blind_maze", "name": "Blind Maze", "f": true }, { "diff": 5, "id": "side_to_side", "name": "Side to Side", "f": true }, { "diff": 5, "id": "the_milky_way", "name": "The Milky Way", "f": true }, { "id": "plague", "name": "Plague", "diff": 5, "f": true }, { "diff": 6, "id": "gelatinous", "name": "Gelatinous", "f": true }, { "diff": 6, "id": "albus", "name": "Albus", "f": true }, { "diff": 6, "id": "fever_dream", "name": "Fever Dream", "f": true }, { "diff": 6, "id": "slippery_path", "name": "Slippery Path", "f": true }, { "diff": 6, "id": "the_unseen", "name": "The Unseen", "f": true }, { "diff": 6, "id": "anomaly", "name": "Anomaly", "f": true }, { "diff": 7, "id": "dna", "name": "DNA", "f": true }, { "diff": 8, "id": "chaos_zone", "name": "Chaos Zone", "f": true }, { "diff": 8, "id": "havoc_zone", "name": "Havoc Zone", "f": true }];
const Bean = [{ "diff": 1, "id": "contrast", "name": "Contrast", "f": true }, { "diff": 1, "id": "basketball", "name": "Basketball", "f": true }, { "diff": 1, "id": "dash_of_the_canyon", "name": "Dash Of The Canyon", "f": true }, { "id": "pineapple_trail", "name": "Pineapple Trail", "diff": 1, "f": true }, { "diff": 2, "id": "beardedbaby", "name": "Mountain", "f": true }, { "diff": 3, "id": "touchdown", "name": "Touchdown", "f": true }, { "id": "purple_embers", "name": "Purple Embers", "diff": 3, "f": true }, { "id": "lucky_shamrock", "name": "Lucky Shamrock", "diff": 3, "f": true }, { "diff": 4, "id": "sungjoon", "name": "Turning Challenge", "f": true }, { "diff": 4, "id": "igloos", "name": "Igloos", "f": true }, { "diff": 4, "id": "treetops", "name": "Treetops", "f": true }, { "id": "pineapple_juice_monarchy", "name": "Pineapple Juice Monarchy", "diff": 4, "f": true }, { "id": "monsterofapineappletown", "name": "monsterofapineappletown", "diff": 4, "f": true }, { "diff": 5, "id": "dull_to_rainbow", "name": "Dull to Rainbow", "f": true }, { "diff": 5, "id": "totally_not_gd", "name": "Totally Not GD", "f": true }, { "diff": 5, "id": "tack_zone", "name": "Tack Zone", "f": true }, { "id": "pineapple_castle", "name": "Pineapple Castle", "diff": 5, "f": true }, { "diff": 6, "id": "flight", "name": "Flight", "f": true }, { "id": "emoji_madness", "name": "Emoji Madness", "diff": 6, "f": true }, { "diff": 7, "id": "leaps_of_faith", "name": "Leaps of Faith", "f": true }, { "diff": 7, "id": "everest", "name": "Everest", "f": true }, { "id": "highway_to_hell", "name": "Highway To Hell", "diff": 7, "f": true }, { "id": "stealthy_ninja", "name": "Sneaky Ninja", "diff": 7, "f": true }, { "id": "silver_eclipse", "name": "Silver Eclipse", "diff": 7, "f": true }, { "id": "glacial_glide", "name": "Glacial Glide", "diff": 7, "f": true }];
const Fish = [{ "diff": 2, "id": "boat_bounce", "name": "Boat Bounce", "f": true }, { "diff": 3, "id": "radioactive", "name": "Radioactive", "f": true }, { "diff": 3, "id": "dark_alley", "name": "Dark Alley", "f": true }, { "diff": 3, "id": "uphill_battle", "name": "Uphill Battle", "f": true }, { "diff": 3, "id": "into_the_night", "name": "Into the Night", "f": true }, { "diff": 4, "id": "space_invasion", "name": "Space Invasion", "f": true }, { "diff": 4, "id": "city_parkour", "name": "City Parkour", "f": true }, { "diff": 4, "id": "scale", "name": "Scale", "f": true }, { "diff": 4, "id": "factory_escape", "name": "Factory Escape", "f": true }, { "diff": 4, "id": "fish_parkour", "name": "Fish Parkour", "f": true }, { "diff": 5, "id": "underwater", "name": "Underwater", "f": true }, { "diff": 5, "id": "gravity_jump", "name": "Gravity Jump", "f": true }, { "diff": 5, "id": "spike_dash", "name": "Spike Dash", "f": true }, { "diff": 6, "id": "road_rage", "name": "Road Rage", "f": true }, { "diff": 6, "id": "ramp_rush", "name": "Ramp Rush", "f": true }, { "diff": 6, "id": "coral_ocean", "name": "Coral Ocean", "f": true }, { "diff": 6, "id": "dodo_launch", "name": "Dodo Launch", "f": true }, { "diff": 7, "id": "permafrost", "name": "Permafrost", "f": true }];
const Thero = [{ "diff": 1, "id": "colour_panel", "name": "Colour panel", "f": true }, { "diff": 2, "id": "ski_slope", "name": "Ski Slope", "f": true }, { "diff": 3, "id": "blizzard", "name": "Blizzard", "f": true }, { "diff": 3, "id": "smoke", "name": "Smoke", "f": true }, { "diff": 3, "id": "cone_city", "name": "Cone City", "f": true }, { "diff": 3, "id": "zestyverse", "name": "Zestyverse", "f": true }, { "id": "shockwave", "name": "Shockwave", "diff": 3, "f": true }, { "diff": 4, "id": "treacherous_overpass", "name": "Treacherous Overpass", "f": true }, { "diff": 4, "id": "behind_the_wall", "name": "Behind the Wall", "f": true }, { "id": "reid_yurhaus", "name": "Reid Yurhaus", "diff": 4, "f": true }, { "diff": 5, "id": "sunset_jump", "name": "Sunset Jump", "f": true }, { "diff": 5, "id": "verglas", "name": "Verglas", "f": true }, { "diff": 5, "id": "sawmill", "name": "Sawmill", "f": true }, { "diff": 5, "id": "dukki_lake", "name": "Dukki Lake", "f": true }, { "id": "creamy_edifice_compound", "name": "Creamy Edifice Compound", "diff": 5, "f": true }, { "id": "dodo_and_the_ink_machine", "name": "Dodo and the Ink Machine", "diff": 5, "f": true }, { "id": "revenge_of_the_carrots", "name": "Revenge of the Carrots", "diff": 5, "f": true }, { "diff": 6, "id": "magma_outbreak", "name": "Magma Outbreak", "f": true }, { "diff": 6, "id": "maple_leaf", "name": "Maple Leaf", "f": true }, { "diff": 6, "id": "green_greens", "name": "Green Greens", "f": true }, { "id": "black_oily_balls", "name": "Black Oily Balls", "diff": 7, "f": true }, { "diff": 7, "id": "tartarus", "name": "Tartarus", "f": true }, { "diff": 7, "id": "find_a_way", "name": "Find a Way", "f": true }, { "diff": 8, "id": "goofier_ahh", "name": "Goofier Ahh", "f": true }, { "diff": 8, "id": "skill_issue", "name": "Skill Issue", "f": true }, { "diff": 8, "id": "goofy_ahh", "name": "Goofy Ahh", "f": true }, { "id": "forbidden_swamp", "name": "Forbidden Swamp", "diff": 8, "f": true }];
const Crazy = [{ "diff": 2, "id": "shortcuts", "name": "Shortcuts", "f": true }, { "diff": 2, "id": "odd_one_out", "name": "Odd One Out", "f": true }, { "id": "funny_numbers", "name": "Funny Numbers", "diff": 2, "f": true }, { "diff": 3, "id": "glitchy_dodo", "name": "Glitchy Dodo", "f": true }, { "diff": 3, "id": "cone_cylinder", "name": "Cone Cylinder", "f": true }, { "diff": 3, "id": "playground", "name": "Playground", "f": true }, { "diff": 3, "id": "through_the_hole", "name": "Through the Hole", "f": true }, { "diff": 3, "id": "primary_jumps", "name": "Primary Jumps", "f": true }, { "diff": 3, "id": "dodo_crash", "name": "Dodo Crash", "f": true }, { "id": "spaceshot", "name": "Spaceshot", "diff": 3, "f": true }, { "diff": 4, "id": "rainbow", "name": "Rainbow", "f": true }, { "diff": 4, "id": "in_a_machine", "name": "In a Machine", "f": true }, { "diff": 4, "id": "a_dangerous_climb", "name": "A Dangerous Climb", "f": true }, { "diff": 4, "id": "restart", "name": "Restart", "f": true }, { "id": "daytime_on_bald_mountain", "name": "Daytime on Bald Mountain", "diff": 4, "f": true }, { "diff": 5, "id": "hyperdrive", "name": "Hyperdrive", "f": true }, { "diff": 5, "id": "there_is_no_map", "name": "There Is No Map", "f": true }, { "diff": 5, "id": "rainbow_cliffs", "name": "Rainbow Cliffs", "f": true }, { "id": "nebula_outpost", "name": "nebula outpost", "diff": 5, "f": true }, { "diff": 6, "id": "colour_land", "name": "Colour Land", "f": true }, { "diff": 6, "id": "there_is_a_map", "name": "There Is a Map", "f": true }, { "diff": 6, "id": "burning_bridge", "name": "Burning Bridge", "f": true }, { "diff": 6, "id": "skimountain", "name": "Skimountain", "f": true }, { "diff": 7, "id": "dodo_nullius", "name": "Dodo Nullius", "f": true }, { "diff": 7, "id": "waterpark", "name": "Waterpark", "f": true }, { "diff": 7, "id": "raging_blue", "name": "Raging Blue", "f": true }, { "id": "night_on_bald_mountainn", "name": "Night On Bald Mountain", "diff": 9, "f": true }];
const June = [{ "diff": 2, "id": "tracks", "name": "Tracks", "f": true }, { "diff": 2, "id": "colourful_doors", "name": "Colourful Doors", "f": true }, { "id": "a_tribute_to_carl_bot", "name": "A Tribute to Carl Bot", "diff": 2, "f": true }, { "diff": 3, "id": "hills", "name": "Hills", "f": true }, { "diff": 3, "id": "solar_land", "name": "Solar Land", "f": true }, { "id": "amber_and_azure", "name": "Amber and Azure", "diff": 3, "f": true }, { "diff": 4, "id": "ready_player_1", "name": "Ready Player 1", "f": true }, { "diff": 4, "id": "spiky_peaks", "name": "Spiky Peaks", "f": true }, { "diff": 4, "id": "drops_of_doom", "name": "Drops of Doom", "f": true }, { "diff": 4, "id": "hop_hop", "name": "Hop Hop", "f": true }, { "diff": 4, "id": "tilty_blocks", "name": "Tilty Blocks", "f": true }, { "diff": 4, "id": "dodge", "name": "Dodge", "f": true }, { "diff": 4, "id": "icy_street", "name": "Icy Street", "f": true }, { "diff": 5, "id": "speed_round", "name": "Speed Round", "f": true }, { "id": "2d_demon_cinema", "name": "2D Demon Cinema", "diff": 5, "f": true }, { "diff": 5, "id": "twistedroad", "name": "Twisted Road", "f": true }, { "id": "strawberry_sorbet", "name": "Strawberry Sorbet", "diff": 5, "f": true }, { "diff": 6, "id": "theringedbox", "name": "The Ringed Box", "f": true }, { "id": "secondary_jumps", "name": "Secondary Jumps", "diff": 6, "f": true }, { "diff": 6, "id": "speedway", "name": "Speedway", "f": true }, { "diff": 6, "id": "dual_path", "name": "Dual Path", "f": true }, { "diff": 6, "id": "summit", "name": "Summit", "f": true }, { "diff": 6, "id": "dodo_neo", "name": "Dodo Neo", "f": true }, { "id": "the_pink_dominion", "name": "The Pink Dominion", "diff": 9, "f": true }, { "id": "the_purple_dominion", "name": "Nucleosynthesis", "diff": 9, "f": true }];
const Sleepy = [{ "diff": 2, "id": "centipede", "name": "Centipede", "f": true }, { "diff": 2, "id": "relaxing_climb", "name": "Relaxing Climb", "f": true }, { "diff": 2, "id": "haunted_manor", "name": "Haunted Manor", "f": true }, { "diff": 3, "id": "atmosphere", "name": "Atmosphere", "f": true }, { "diff": 3, "id": "agency", "name": "Agency", "f": true }, { "diff": 3, "id": "unexpected", "name": "Unexpected", "f": true }, { "diff": 3, "id": "outside_the_box", "name": "Outside the Box", "f": true }, { "id": "midnight_blue", "name": "Midnight Blue", "diff": 3, "f": true }, { "diff": 4, "id": "transported", "name": "Transported", "f": true }, { "diff": 4, "id": "climbing_training", "name": "Climbing Training", "f": true }, { "diff": 4, "id": "slackline", "name": "Slackline", "f": true }, { "diff": 4, "id": "fall_dodo", "name": "Fall Dodo", "f": true }, { "id": "phyllopolis", "name": "Phyllopolis", "diff": 4, "f": true }, { "diff": 5, "id": "roundabout", "name": "Roundabout", "f": true }, { "diff": 5, "id": "fire_and_water", "name": "Fire and Water", "f": true }, { "diff": 5, "id": "peak", "name": "Peak", "f": true }, { "diff": 5, "id": "day_in_the_park", "name": "Day In The Park", "f": true }, { "diff": 5, "id": "twisty_loops", "name": "Twisty Loops", "f": true }, { "diff": 5, "id": "drifting_dodo", "name": "Drifting Dodo", "f": true }, { "diff": 6, "id": "heist", "name": "Heist", "f": true }, { "diff": 6, "id": "technique_track", "name": "Technique Track", "f": true }, { "diff": 7, "id": "forest", "name": "Forest", "f": true }, { "diff": 7, "id": "heaven_and_hell", "name": "Heaven and Hell", "f": true }, { "diff": 7, "id": "neon_bridge", "name": "Neon Bridge", "f": true }, { "id": "candenti_fungi", "name": "Candenti Fungi", "diff": 7, "f": true }, { "id": "wire", "name": "wire", "diff": 7, "f": true }, { "id": "lost_city", "name": "Lost City", "diff": 8, "f": true }, { "diff": 8, "id": "china_grove", "name": "China Grove", "f": true }, { "id": "iris", "name": "Iris", "diff": 9, "f": true }];
const Mango = [{ "diff": 1, "id": "open_world", "name": "Open World", "f": true }, { "diff": 1, "id": "dodo_shooter", "name": "Dodo Shooter", "f": true }, { "diff": 2, "id": "heights", "name": "Heights", "f": true }, { "diff": 2, "id": "ring_of_fire", "name": "Ring of Fire", "f": true }, { "diff": 2, "id": "entity_overload", "name": "Entity Overload", "f": true }, { "diff": 3, "id": "up_and_down", "name": "Up And Down", "f": true }, { "diff": 3, "id": "doors_of_doom", "name": "Doors of Doom", "f": true }, { "id": "cherry_red", "name": "Cherry Red", "diff": 3, "f": true }, { "diff": 4, "id": "viridescent", "name": "Viridescent", "f": true }, { "diff": 4, "id": "tumbles_and_turns", "name": "Tumbles and Turns", "f": true }, { "diff": 4, "id": "windingpath", "name": "Winding Path", "f": true }, { "diff": 5, "id": "archipelago", "name": "Archipelago", "f": true }, { "diff": 5, "id": "earth_exploration", "name": "Earth Exploration", "f": true }, { "diff": 5, "id": "leaps_in_the_limelight", "name": "Leaps in the Limelight", "f": true }, { "diff": 5, "id": "patterns", "name": "Patterns", "f": true }, { "diff": 5, "id": "road_chasing", "name": "Road Chasing", "f": true }, { "diff": 5, "id": "tile_jump", "name": "Tile Jump", "f": true }, { "id": "dodo_on_ice", "name": "Dodo on Ice", "diff": 5, "f": true }, { "diff": 6, "id": "spiral", "name": "Spiral", "f": true }, { "diff": 6, "id": "obstacle_lane", "name": "Obstacle Lane", "f": true }, { "id": "jungle_gym", "name": "Jungle Gym", "diff": 6, "f": true }, { "diff": 6, "id": "cones_and_chaos", "name": "Cones and Chaos", "f": true }, { "diff": 6, "id": "dodo_tiles", "name": "Dodo Tiles", "f": true }, { "id": "ultra_retro_blues", "name": "Nostalgia", "diff": 6, "f": true }, { "diff": 7, "id": "childs_play", "name": "Childs Play", "f": true }, { "diff": 7, "id": "spacewalk", "name": "Spacewalk", "f": true }, { "diff": 7, "id": "coral_reef", "name": "Coral Reef", "f": true }, { "id": "ombre", "name": "Ombre", "diff": 8, "f": true }, { "id": "rose_gold", "name": "Rose Gold", "diff": 9, "f": true }];
const Moosh = [{ "diff": 3, "id": "rng_fun", "name": "RNG Fun", "f": true }, { "diff": 3, "id": "house_of_doom", "name": "House of Doom", "f": true }, { "diff": 3, "id": "jumping_challenge", "name": "Jumping Challenge", "f": true }, { "diff": 3, "id": "mapmm", "name": "MapMM", "f": true }, { "diff": 3, "id": "trickster", "name": "Trickster", "f": true }, { "id": "melancholy_days", "name": "Melancholy Days", "diff": 4, "f": true }, { "diff": 4, "id": "the_log", "name": "The Log", "f": true }, { "diff": 4, "id": "across_lava", "name": "Across Lava", "f": true }, { "diff": 6, "id": "ice_age", "name": "Ice Age", "f": true }, { "diff": 6, "id": "dragonfly", "name": "Dragonfly", "f": true }, { "diff": 6, "id": "unsettled_blocks", "name": "Unsettled Blocks", "f": true }, { "diff": 6, "id": "around_saturn", "name": "Around Saturn", "f": true }, { "diff": 6, "id": "the_throwback", "name": "The Throwback", "f": true }, { "id": "collusion", "name": "Collusion", "diff": 6, "f": true }, { "diff": 7, "id": "spinnin", "name": "Spinnin", "f": true }, { "id": "runaway", "name": "Runaway", "diff": 7, "f": true }, { "diff": 8, "id": "pirate_lord", "name": "Pirate Lord", "f": true }, { "id": "across_lava_2025", "name": "Across Lava 2025", "diff": 8, "f": true }];
const Squirrel = [{ "diff": 2, "id": "bored", "name": "Bored", "f": true }, { "diff": 2, "id": "traintrouble", "name": "TrainTrouble", "f": true }, { "diff": 3, "id": "do_not_jump", "name": "Do Not Jump", "f": true }, { "diff": 3, "id": "trial_of_fire", "name": "Trial of Fire", "f": true }, { "diff": 3, "id": "ez_street", "name": "Ez Street", "f": true }, { "id": "fall_forest", "name": "Fall Forest", "diff": 3, "f": true }, { "diff": 4, "id": "dodo_rex", "name": "Dodo Rex", "f": true }, { "diff": 4, "id": "prototype", "name": "Prototype", "f": true }, { "diff": 4, "id": "relics", "name": "Relics", "f": true }, { "diff": 4, "id": "the_dodo_escape", "name": "The Dodo Escape", "f": true }, { "id": "candyland", "name": "Candyland", "diff": 4, "f": true }, { "id": "the_caniac_combo", "name": "The Caniac Combo", "diff": 4, "f": true }, { "diff": 5, "id": "cylinder_insanity", "name": "Cylinder Insanity", "f": true }, { "diff": 5, "id": "overflow", "name": "Overflow", "f": true }, { "diff": 5, "id": "coneycliffs", "name": "Coney Cliffs", "f": true }, { "diff": 5, "id": "spacetest", "name": "Space Test", "f": true }, { "diff": 5, "id": "crossgravity", "name": "Cross Gravity", "f": true }, { "diff": 5, "id": "ring_stacks", "name": "Ring Stacks", "f": true }, { "id": "neon_raceway", "name": "Neon Raceway", "diff": 5, "f": true }, { "id": "flarefrost", "name": "FlareFrost", "diff": 5, "f": true }, { "diff": 6, "id": "trial_of_ice", "name": "Trial of Ice", "f": true }, { "diff": 6, "id": "dodo_a", "name": "Dodo's Adventure", "f": true }, { "diff": 7, "id": "space_track", "name": "Space Track", "f": true }, { "id": "purple_radiance", "name": "Purplexity", "diff": 7, "f": true }, { "diff": 7, "id": "dodo_dash", "name": "Dodo Dash", "f": true }, { "id": "ascend", "name": "Ascend", "diff": 7, "f": true }];
const PainBumpo = [{ "diff": 1, "id": "dodo_cinema", "name": "Dodo Cinema", "f": true }, { "diff": 1, "id": "the_harvest", "name": "The Harvest", "f": true }, { "id": "pink_radiance", "name": "Pink Radiance", "diff": 1, "f": true }, { "diff": 2, "id": "on_big_island_live_only_one_cow", "name": "on big island live only one cow", "f": true }, { "diff": 3, "id": "red_lights", "name": "Red Lights", "f": true }, { "id": "the_sulphurous_sea", "name": "The Sulphurous Sea", "diff": 3, "f": true }, { "diff": 4, "id": "cool_purple_crystals", "name": "Cool Purple Crystals", "f": true }, { "diff": 4, "id": "frozen_cave", "name": "Frozen Cave", "f": true }, { "diff": 4, "id": "revolution", "name": "REVOLUTION", "f": true }, { "diff": 4, "id": "the_abyss", "name": "The Abyss", "f": true }, { "id": "frigus_factories_inc", "name": "Frigus Factories Inc", "diff": 4, "f": true }, { "diff": 5, "id": "chicanery", "name": "Chicanery", "f": true }, { "diff": 5, "id": "fire_down_the_toilet", "name": "Fire Down The Toilet", "f": true }, { "diff": 5, "id": "eyes_in_the_water", "name": "Eyes in the Water", "f": true }, { "diff": 5, "id": "no_jokes", "name": "no jokes", "f": true }, { "id": "north_hemisphere", "name": "Northern Hemisphere", "diff": 5, "f": true }, { "diff": 6, "id": "dead_serious", "name": "Dead Serious", "f": true }, { "diff": 6, "id": "motion_medley", "name": "Motion Medley", "f": true }, { "diff": 6, "id": "i_spy_in_the_jungle", "name": "i spy in the jungle", "f": true }, { "id": "japanese_ogre", "name": ":japanese_goblin\\:", "diff": 6, "f": true }, { "diff": 7, "id": "podgelodge", "name": "Podgelodge", "f": true }, { "id": "krakr", "name": "krakr", "diff": 7, "f": true }, { "id": "death_of_a_party_girl", "name": "Death of a Party Girl", "diff": 7, "f": true }, { "id": "riblo4n", "name": "riblo4n", "diff": 7, "f": true }, { "id": "weird_fishes", "name": "Weird Fishes", "diff": 7, "f": true }, { "id": "bathroom_window_fiasco", "name": "Bathroom Window Fiasco", "diff": 8, "f": true }, { "id": "fantasy_gateway", "name": "Fantasy Gateway", "diff": 8, "f": true }, { "diff": 8, "id": "detecting_multiple_leviathan_class_lifeforms_in_the_region", "name": "Detecting multiple leviathan class lifeforms in the region", "f": true }, { "diff": 8, "id": "diamond_blade", "name": "Diamond Blade", "f": true }, { "id": "ballad_of_pain_and_bumpo", "name": "The Ballad of Painkiller & Bumpo", "diff": 8, "f": true }, { "id": "sunburn", "name": "Sunburn", "diff": 8, "f": true }, { "id": "beef", "name": ":P", "diff": 8, "f": true }, { "id": "treetusks", "name": "Treetusks", "diff": 9, "f": true }, { "id": "radiance", "name": "Radiance", "diff": 9, "f": true }, { "id": "downstream_at_66", "name": "Downstream At 66", "diff": 9, "f": true }];
const Dark = [{ "diff": 5, "id": "oblivion", "name": "Oblivion", "f": true }, { "diff": 5, "id": "orangescapes", "name": "Orangescapes", "f": true }, { "diff": 5, "id": "subzero", "name": "Subzero", "f": true }, { "diff": 5, "id": "borubon", "name": "Bourbon, Scotch, and Beer!", "f": true }, { "diff": 5, "id": "neon_loops", "name": "Neon Loops", "f": true }, { "id": "caution", "name": "Caution:Slippery Floor", "diff": 5, "f": true }, { "diff": 6, "id": "a_cybers_world", "name": "A CYBER'S WORLD?", "f": true }, { "diff": 6, "id": "acid_lake", "name": "Acid Lake", "f": true }, { "diff": 6, "id": "functions", "name": "Functions", "f": true }, { "diff": 6, "id": "achromatopsia", "name": "Achromatopsia", "f": true }, { "diff": 6, "id": "decay", "name": "Decay", "f": true }, { "diff": 6, "id": "the_salt_complex", "name": "The Salt Complex", "f": true }, { "diff": 6, "id": "the_drift_complex", "name": "The Drift Complex", "f": true }, { "diff": 7, "id": "h", "name": "H", "f": true }, { "diff": 7, "id": "pipe_dreams", "name": "Pipe Dreams", "f": true }, { "diff": 7, "id": "hourglass", "name": "Hourglass", "f": true }, { "diff": 7, "id": "ominous_crypt", "name": "Ominous Crypt", "f": true }, { "diff": 7, "id": "fried_tennis_ball", "name": "Fried Tennis Ball", "f": true }, { "id": "lemonade_bureaucracy", "name": "Lemonade Bureaucracy", "diff": 7, "f": true }, { "id": "smart_not_nerd_fan_club", "name": "Wavelength", "diff": 7, "f": true }, { "diff": 8, "id": "false_tranquility", "name": "False Tranquility", "f": true }, { "diff": 8, "id": "kh", "name": "Խ", "f": true }, { "id": "pipe_dreams_ii", "name": "Pipe Dreams II: Electric Boogaloo", "diff": 8, "f": true }, { "id": "test_unity_plugin_place_1", "name": "test_unity_plugin_place_1", "diff": 8, "f": true }, { "id": "yerevan_firework_watchers", "name": "Yerevan Firework Watchers", "diff": 8, "f": true }, { "diff": 8, "id": "tritanopia", "name": "Tritanopia", "f": true }];
const Insolence = [{ "diff": 1, "id": "ski_championship", "name": "Ski Championship", "f": true }, { "diff": 2, "id": "freaking_out_random_unsuspecting_players", "name": "50 Shades of Gray", "f": true }, { "diff": 2, "id": "tropical_paradise", "name": "Tropical Paradise", "f": true }, { "diff": 3, "id": "sunset_forest", "name": "Sunset Forest", "f": true }, { "diff": 3, "id": "portal_illusion", "name": "Portal Illusion", "f": true }, { "diff": 3, "id": "rgb", "name": "RGB", "f": true }, { "diff": 3, "id": "abandoned_warehouse", "name": "Abandoned Warehouse", "f": true }, { "id": "gamma", "name": "GAMMA", "diff": 3, "f": true }, { "diff": 4, "id": "light_show", "name": "Light Show", "f": true }, { "diff": 4, "id": "halloween", "name": "Halloween", "f": true }, { "diff": 4, "id": "savanna", "name": "Savanna", "f": true }, { "diff": 4, "id": "forest_trail", "name": "Forest Trail", "f": true }, { "diff": 5, "id": "dementia", "name": "Dementia", "f": true }, { "diff": 5, "id": "bridge_building", "name": "Bridge Building", "f": true }, { "id": "b_map", "name": "B", "diff": 5, "f": true }, { "diff": 6, "id": "360", "name": "360", "f": true }, { "diff": 6, "id": "warehouse_maintenance", "name": "Warehouse Maintenance", "f": true }, { "diff": 6, "id": "city_trail", "name": "City Trail", "f": true }, { "id": "lattice", "name": "Lattice", "diff": 6, "f": true }, { "id": "the_cubicle", "name": "The Cubicle", "diff": 6, "f": true }, { "diff": 7, "id": "pull_force", "name": "pull force", "f": true }, { "diff": 7, "id": "sewer_survival", "name": "Sewer Survival", "f": true }, { "diff": 7, "id": "dune", "name": "Dune", "f": true }, { "diff": 7, "id": "deimos", "name": "Deimos", "f": true }, { "diff": 7, "id": "the_great_wall_of_dodo", "name": "The Great Wall of Dodo", "f": true }];
const Modded = [{ "diff": 0, "id": "bad_apple", "name": "Bad Apple", "f": true }, { "id": "color_ascent", "name": "Color Ascent", "diff": 4, "f": true }, { "diff": 6, "id": "ice_rhythm", "name": "Ice Rhythm", "f": true }, { "id": "the_vault", "name": "The Vault", "diff": 6, "f": true }, { "id": "exit_8", "name": "Exit 8", "diff": 6, "f": true }, { "diff": 7, "id": "space_gauntlet", "name": "Space Gauntlet", "f": true }];
const Collab = [{ "diff": 1, "id": "easter", "name": "Easter", "f": true }, { "id": "verglas_2", "name": "verglas 2", "diff": 2, "f": true }, { "diff": 3, "id": "ghost_road", "name": "Ghost road", "f": true }, { "diff": 3, "id": "darkest_depths", "name": "Darkest Depths", "f": true }, { "diff": 3, "id": "microcosm", "name": "Microcosm", "f": true }, { "id": "delta", "name": "DELTA", "diff": 3, "f": true }, { "diff": 4, "id": "library", "name": "Library", "f": true }, { "diff": 4, "id": "parkour_mountain", "name": "Parkour Mountain", "f": true }, { "diff": 4, "id": "tightrope", "name": "Tightrope", "f": true }, { "diff": 4, "id": "conveyor", "name": "Conveyor", "f": true }, { "diff": 4, "id": "bullseye", "name": "Bullseye", "f": true }, { "diff": 4, "id": "cosmos_cruise", "name": "Cosmos Cruise", "f": true }, { "diff": 4, "id": "lily_lotus_lake", "name": "Lily Lotus Lake", "f": true }, { "diff": 4, "id": "snake", "name": "Snake", "f": true }, { "diff": 4, "id": "track_together", "name": "Track Together", "f": true }, { "id": "inverted_pineapple", "name": "Inverted Pineapple", "diff": 4, "f": true }, { "diff": 5, "id": "booby_traps", "name": "Booby Traps", "f": true }, { "id": "orange_juice_federation", "name": "Orange Juice Federation", "diff": 5, "f": true }, { "diff": 5, "id": "cliffhanger", "name": "Cliffhanger", "f": true }, { "diff": 5, "id": "blue_blues", "name": "Blue Blues", "f": true }, { "diff": 5, "id": "romantic_turnaround", "name": "Romantic Turnaround", "f": true }, { "diff": 5, "id": "dual_colors", "name": "Dual Colors", "f": true }, { "diff": 5, "id": "plane_crash", "name": "Plane Crash", "f": true }, { "diff": 5, "id": "burst", "name": "Burst", "f": true }, { "id": "my_new_map_with_chapp_jack", "name": "Toilit Troublesz", "diff": 5, "f": true }, { "id": "fruit_trial", "name": "Fruit Trial", "diff": 5, "f": true }, { "id": "convolution", "name": "Convolution", "diff": 5, "f": true }, { "id": "beta_fan_club", "name": "Beta Fan Club", "diff": 5, "f": true }, { "diff": 6, "id": "rocky_road", "name": "Rocky Road", "f": true }, { "diff": 6, "id": "friendly_fire", "name": "Friendly Fire", "f": true }, { "diff": 6, "id": "milk_flood", "name": "Milk Flood", "f": true }, { "diff": 6, "id": "hotdog", "name": "Hotdog", "f": true }, { "id": "sliding_silvers", "name": "Sliding Silvers", "diff": 6, "f": true }, { "diff": 6, "id": "50_jumps", "name": "50 Jumps", "f": true }, { "diff": 7, "id": "ambush", "name": "Ambush", "f": true }, { "diff": 7, "id": "danger_dragon", "name": "Danger Dragon", "f": true }, { "diff": 7, "id": "path_to_paradise", "name": "Path To Paradise", "f": true }, { "id": "pineapple_chase", "name": "Pineapple Chase", "diff": 7, "f": true }, { "id": "zebra", "name": "Zebra", "diff": 7, "f": true }, { "id": "portaltropolis", "name": "Portaltropolis", "diff": 7, "f": true }, { "diff": 8, "id": "azul_lights", "name": "Azul Lights", "f": true }, { "diff": 8, "id": "the_poolrooms", "name": "The Poolrooms", "f": true }, { "diff": 8, "id": "megacollab", "name": "Megacollab", "f": true }, { "diff": 8, "id": "circuit", "name": "Circuit", "f": true }, { "diff": 8, "id": "shuriken", "name": "Shuriken", "f": true }, { "diff": 8, "id": "rage_fuel", "name": "Rage Fuel", "f": true }, { "id": "around_the_world", "name": "Around the World", "diff": 8, "f": true }, { "id": "the_wings_of_a_butterfly", "name": "The Wings of a Butterfly", "diff": 9, "f": true }, { "id": "phobos", "name": "Phobos", "diff": 9, "f": true }];
const Og = [{ "diff": 1, "id": "og1", "name": "Beginners Map", "f": true }, { "diff": 2, "id": "og16", "name": "EZ Map", "f": true }, { "diff": 3, "id": "og2", "name": "Challenge", "f": true }, { "diff": 3, "id": "og4", "name": "Special Map", "f": true }, { "diff": 3, "id": "og35", "name": "Graphics Test", "f": true }, { "diff": 4, "id": "og3", "name": "Cones", "f": true }, { "diff": 4, "id": "og19", "name": "Grandpa Hobo", "f": true }, { "diff": 4, "id": "og23", "name": "Hop 2 3 4", "f": true }, { "diff": 4, "id": "og26", "name": "Rip", "f": true }, { "diff": 4, "id": "og36", "name": "ISKL", "f": true }, { "diff": 4, "id": "og38", "name": "Horrible Map", "f": true }, { "diff": 4, "id": "og40", "name": "Snake", "f": true }, { "diff": 4, "id": "og31", "name": "2018 New Concept", "f": true }, { "diff": 5, "id": "og9", "name": "Hacks", "f": true }, { "diff": 5, "id": "og15", "name": "Doge", "f": true }, { "diff": 5, "id": "og24", "name": "hi", "f": true }, { "diff": 5, "id": "og27", "name": "OK", "f": true }, { "diff": 5, "id": "og37", "name": "CLIMB", "f": true }, { "diff": 5, "id": "og17", "name": "Boost", "f": true }, { "diff": 5, "id": "og39", "name": "Gravity", "f": true }, { "diff": 5, "id": "og5", "name": "Cake", "f": true }, { "diff": 6, "id": "og11", "name": "Volcano", "f": true }, { "diff": 6, "id": "og18", "name": "Slowness", "f": true }, { "diff": 6, "id": "og22", "name": "No Name", "f": true }, { "diff": 6, "id": "og25", "name": "123456789", "f": true }, { "diff": 7, "id": "og14", "name": "Bonus Level", "f": true }, { "diff": 7, "id": "og28", "name": "kk Unicorn", "f": true }, { "diff": 7, "id": "og34", "name": "Some Maze", "f": true }, { "diff": 7, "id": "og12", "name": "Cats can fly", "f": true }, { "diff": 7, "id": "og10", "name": "Liam", "f": true }, { "diff": 7, "id": "og20", "name": "Up Up and Away", "f": true }, { "diff": 7, "id": "og29", "name": "Derp", "f": true }, { "diff": 7, "id": "og32", "name": "Too Many Cones", "f": true }, { "diff": 7, "id": "og33", "name": "Bounce & Jumps", "f": true }, { "diff": 7, "id": "og8", "name": "999999", "f": true }, { "diff": 8, "id": "og13", "name": ":D", "f": true }, { "diff": 8, "id": "og21", "name": "Zigzag", "f": true }, { "diff": 8, "id": "og6", "name": "Impossible Christmas Map", "f": true }, { "diff": 8, "id": "og30", "name": "-___-", "f": true }];
const Ultrahard = [{ "diff": 9, "id": "0001", "name": ".0001", "f": true }, { "diff": 9, "id": "wall_riders", "name": "Wall Riders", "f": true }, { "diff": 9, "id": "evil_purple_crystals", "name": "Evil Purple Crystals", "f": true }, { "diff": 9, "id": "slider", "name": "Slider", "f": true }, { "id": "limbo", "name": "Limbo", "diff": 9, "f": true }, { "diff": 9, "id": "cosmic_canyon", "name": "Cosmic Canyon", "f": true }, { "diff": 9, "id": "5d_demon_cinema", "name": "5D Demon Cinema", "f": true }, { "diff": 9, "id": "mayhem", "name": "Mayhem", "f": true }, { "id": "heliopolis", "name": "Heliopolis", "diff": 11, "f": true }];
const Broken = [{ "diff": 4, "id": "colosseum", "name": "Colosseum", "f": true }, { "diff": 4, "id": "glass_staircase", "name": "Glass Staircase", "f": true }, { "diff": 5, "id": "trenches_and_ramps", "name": "Trenches and Ramps", "f": true }, { "diff": 5, "id": "trial_by_magic", "name": "Trial by Magic", "f": true }, { "diff": 6, "id": "black_holes", "name": "Black Holes", "f": true }, { "diff": 6, "id": "technocracy", "name": "Technocracy", "f": true }, { "id": "dodge_and_weave", "name": "Dodge And Weave", "diff": 6, "f": true }, { "diff": 6, "id": "og7", "name": "Cloud", "f": true }, { "id": "marble_mechanics", "name": "Marble Mechanics", "diff": 7, "f": true }, { "diff": 7, "id": "dodo_kong", "name": "Dodo Kong", "f": true }];
const Vault = [{ "diff": 1, "id": "glass_walkway", "name": "Glass Walkway", "f": true }, { "diff": 2, "id": "crazy_cones", "name": "Crazy Cones", "f": true }, { "diff": 2, "id": "basic_training", "name": "Basic Training", "f": true }, { "diff": 3, "id": "advanced_training", "name": "Advanced Training", "f": true }, { "diff": 3, "id": "palindrome", "name": "Palindrome", "f": true }, { "diff": 3, "id": "choice", "name": "Choice", "f": true }, { "diff": 3, "id": "split_paths", "name": "Split Paths", "f": true }, { "diff": 3, "id": "super_dodo_lane", "name": "Super Dodo Lane", "f": true }, { "diff": 3, "id": "slides", "name": "Slides", "f": true }, { "diff": 4, "id": "train", "name": "Train", "f": true }, { "diff": 4, "id": "speed_tunnel", "name": "Speed Tunnel", "f": true }, { "diff": 4, "id": "follow_the_path", "name": "Follow the Path", "f": true }, { "diff": 4, "id": "green_gravity", "name": "Green Gravity", "f": true }, { "diff": 4, "id": "reversed_jumping", "name": "Reversed Jumping", "f": true }, { "diff": 5, "id": "bad_advice", "name": "Bad Advice", "f": true }, { "diff": 5, "id": "route", "name": "Route", "f": true }, { "diff": 5, "id": "skinny_road", "name": "Skinny Road", "f": true }, { "diff": 5, "id": "ice_cocos", "name": "Ice Cocos", "f": true }, { "diff": 6, "id": "avalanche", "name": "Avalanche", "f": true }, { "diff": 6, "id": "anarchy", "name": "Anarchy", "f": true }, { "diff": 6, "id": "gravity_chaos", "name": "Gravity Chaos", "f": true }, { "diff": 6, "id": "ice_track", "name": "Ice Track", "f": true }, { "diff": 6, "id": "reversed_road", "name": "Reversed Road", "f": true }, { "diff": 6, "id": "spider", "name": "Spider", "f": true }, { "diff": 7, "id": "intense_training", "name": "Intense Training", "f": true }, { "diff": 7, "id": "maze", "name": "Maze", "f": true }, { "diff": 7, "id": "thinning", "name": "Thinning", "f": true }, { "diff": 7, "id": "spiral_staircase", "name": "Spiral Staircase", "f": true }, { "diff": 7, "id": "cone_dodging", "name": "Cone Dodging", "f": true }, { "diff": 7, "id": "deadly_precision", "name": "Deadly Precision", "f": true }, { "diff": 8, "id": "gravitational_pull", "name": "Gravitational Pull", "f": true }, { "diff": 8, "id": "troll_track", "name": "Troll Track", "f": true }, { "diff": 8, "id": "the_extra_virgin_olive_oil_complex", "name": "The Extra Virgin Olive Oil Complex", "f": true }, { "diff": 8, "id": "a_last_journey", "name": "A Last Journey", "f": true }, { "diff": 8, "id": "cyber_domain", "name": "Cyber Domain", "f": true }, { "diff": 8, "id": "finger_breaker", "name": "Finger breaker", "f": true }];
const mapInfoJsonUntyped = {
  Pilot,
  Carrot,
  Awehero,
  Rocky,
  Dodo,
  Skilled,
  Furby,
  Doom,
  Kazil,
  Zhou,
  Ye,
  Tim,
  Ghoul,
  Abc,
  Rytai,
  Jay,
  Golden,
  Bean,
  Fish,
  Thero,
  Crazy,
  June,
  Sleepy,
  Mango,
  Moosh,
  Squirrel,
  PainBumpo,
  Dark,
  Insolence,
  Modded,
  Collab,
  Og,
  Ultrahard,
  Broken,
  Vault
};
const _MapUtils = class _MapUtils {
  static getCompletionDictContainingAllMaps(completedMaps) {
    const mapCompletionDict = {};
    const allMapIds = _MapUtils.getAllMapIds();
    for (const mapId of allMapIds) {
      const completedMap = completedMaps.find((completedMap2) => completedMap2.mapId === mapId);
      mapCompletionDict[mapId] = {
        count: completedMap == null ? 0 : completedMap.count,
        time: completedMap == null ? Infinity : completedMap.time
      };
    }
    return mapCompletionDict;
  }
  static getAllMapIds() {
    const allMapIds = [];
    for (const cupId of ALL_CUP_IDS) {
      for (const condensedMapListing of _MapUtils.getCondensedMapListingsForCup(cupId)) {
        if (allMapIds.includes(condensedMapListing.id)) continue;
        allMapIds.push(condensedMapListing.id);
      }
    }
    return allMapIds;
  }
  static getAllMapListingsOfDifficulty(difficulty, isVaultIncluded) {
    const searchResults = [];
    for (const cupId of ALL_CUP_IDS) {
      const isVaultOrBroken = cupId === CupIdEnum.Vault || cupId === CupIdEnum.Broken;
      if (isVaultOrBroken && isVaultIncluded === false) continue;
      const mapListings = _MapUtils.getMapListingsForCup(cupId);
      for (const mapListing of mapListings) {
        if (_MapUtils.doesContain(searchResults, mapListing)) continue;
        if (mapListing.diff == difficulty) searchResults.push(mapListing);
      }
    }
    return searchResults;
  }
  static doesContain(mapListings, mapListing) {
    return mapListings.some((_mapListing) => _mapListing.mapId === mapListing.mapId);
  }
  static getMapListingFromMapId(mapId) {
    for (const cupId of ALL_CUP_IDS) {
      const mapListings = _MapUtils.getMapListingsForCup(cupId);
      for (const mapListing of mapListings) {
        if (mapListing.mapId === mapId) return mapListing;
      }
    }
    return null;
  }
  static areMapListingsEqual(mapListing1, mapListing2) {
    if (mapListing1 == null && mapListing2 == null) return true;
    if (mapListing1 == null || mapListing2 == null) return false;
    return mapListing1.mapId === mapListing2.mapId;
  }
  static getRandomMapListingInCup(cupId) {
    return ArrayUtils.getRandomElement(_MapUtils.getMapListingsWithoutEpilepsyWarning(cupId));
  }
  static getMapListingsForCup(cupId) {
    const mapListings = [];
    for (const condensedMapListing of _MapUtils.getCondensedMapListingsForCup(cupId)) {
      mapListings.push(_MapUtils.getMapListingFromCondensedMapListing(cupId, condensedMapListing));
    }
    return mapListings;
  }
  static getMapListingFromCondensedMapListing(cupId, condensedMapListing) {
    return {
      cupId,
      mapId: condensedMapListing.id,
      diff: condensedMapListing.diff,
      name: condensedMapListing.name,
      isFriendly: condensedMapListing.f
    };
  }
  static doesMapIdExist(mapId) {
    for (const cupName in _MapUtils.mapInfoJson) {
      if (_MapUtils.mapInfoJson[cupName].some((map) => map.id === mapId)) return true;
    }
    return false;
  }
  static getCondensedMapListingsForCup(cupId) {
    if (SVirtualCupUtils.isVirtualCupId(cupId)) return SVirtualCupUtils.getMapListings(_MapUtils.mapInfoJson, cupId);
    const condensedMapListings = _MapUtils.mapInfoJson[cupId];
    if (condensedMapListings == null) throw new Error("MapUtils.getCondensedMapListingsForCup: is null. Is it virtual? cupId: " + cupId);
    return condensedMapListings;
  }
  static getMapListingsWithoutEpilepsyWarning(cupId) {
    const mapListings = _MapUtils.getMapListingsForCup(cupId);
    return mapListings.filter((mapListing) => !EpilepsyUtils.doesMapNeedEpilepsyWarning(mapListing.mapId));
  }
  static isValidMapId(mapId) {
    if (typeof mapId !== "string") return false;
    if (mapId.length == 0) return false;
    if (mapId.length > 100) return false;
    const doesMapIdExist = _MapUtils.getAllMapIds().includes(mapId);
    if (!doesMapIdExist) return false;
    return true;
  }
  static getCompletedMapsMergedUnique(completedMaps) {
    const uniqueCompletedMaps = [];
    for (const completedMap of completedMaps) {
      const uniqueCompletedMap = uniqueCompletedMaps.find((_uniqueCompletedMap) => _uniqueCompletedMap.mapId === completedMap.mapId);
      if (uniqueCompletedMap == null) {
        uniqueCompletedMaps.push(completedMap);
        continue;
      }
      uniqueCompletedMap.count += completedMap.count;
      uniqueCompletedMap.time = Math.min(uniqueCompletedMap.time, completedMap.time);
    }
    return uniqueCompletedMaps;
  }
  static getMergedMapCompletionDicts(a, b) {
    const mapIds = Array.from(/* @__PURE__ */ new Set([
      ...Object.keys(a),
      ...Object.keys(b)
    ]));
    const defaultTimeAndCount = { time: Infinity, count: 0 };
    const combined = {};
    for (const mapId of mapIds) {
      const aOrDefault = a[mapId] ?? defaultTimeAndCount;
      const bOrDefault = b[mapId] ?? defaultTimeAndCount;
      combined[mapId] = {
        time: Math.min(aOrDefault.time, bOrDefault.time),
        count: aOrDefault.count + bOrDefault.count
      };
    }
    return combined;
  }
  static getCompletionCount(completedMaps) {
    let count = 0;
    for (const completedMap of completedMaps) count += completedMap.count;
    return count;
  }
  static getConvertedToCompletionDict(completedMaps) {
    const mapCompletionDict = {};
    for (const completedMap of completedMaps) {
      mapCompletionDict[completedMap.mapId] = {
        count: completedMap.count,
        time: completedMap.time
      };
    }
    return mapCompletionDict;
  }
  static getConvertedToMapCompletions(completionDict) {
    const mapCompletions = [];
    for (const mapId in completionDict) {
      const timeAndCount = completionDict[mapId];
      if (timeAndCount.count == 0) continue;
      if (timeAndCount.time == Infinity) continue;
      mapCompletions.push({
        mapId,
        time: timeAndCount.time,
        count: timeAndCount.count
      });
    }
    return mapCompletions;
  }
};
__publicField(_MapUtils, "mapInfoJson", mapInfoJsonUntyped);
let MapUtils = _MapUtils;
class FPathUtils {
  static getMainWindowPath() {
    return "";
  }
  static getNewTabOrigin() {
    return "https://icedodo.io";
  }
  static getSvg(name) {
    return FPathUtils.getAssetsPath() + "/svgs/" + name + ".svg";
  }
  static getIcon(name) {
    return FPathUtils.getAssetsPath() + "/icons/" + name;
  }
  static getGif(name) {
    return FPathUtils.getAssetsPath() + "/gifs/" + name + ".gif";
  }
  static getPixi(name) {
    if (FDocumentUtils.isExtension()) {
      return `chrome-extension://${chrome.runtime.id}/assets/pixi/${name}`;
    }
    return FPathUtils.getAssetsPath() + "/pixi/" + name;
  }
  static getDotIfSteam() {
    return "";
  }
  static getMapSrcFromMapId(mapId) {
    return FPathUtils.getMainWindowPath() + "/maps/" + mapId + ".js";
  }
  static getAssetsPath() {
    return FPathUtils.getDotIfSteam() + "/assets";
  }
  static getBabylonTexture(name) {
    return FPathUtils.getMainWindowPath() + "/assets/textures/" + name;
  }
  static getBabylonWing(wingId) {
    return FPathUtils.getMainWindowPath() + "/assets/wings/" + SWingIdEnum[wingId].toLowerCase() + ".png";
  }
  static getSkinBabylonTextureSrc(skinId) {
    if (skinId == null) return FPathUtils.getSkinBabylonTextureSrc(SkinIdEnum.Default);
    const skinName = SkinIdEnum[skinId].toLowerCase();
    return FPathUtils.getMainWindowPath() + "/assets/skins/" + skinName + ".png";
  }
  static getCrashedPath() {
    return "../crashed/index.html";
  }
  static getClassicPath() {
    return "../index.html";
  }
  static getEditorPath() {
    return "../editor/index.html";
  }
}
class FLocationUtils {
  static openExternal(relativePath) {
    const url = FPathUtils.getNewTabOrigin() + relativePath;
    {
      window.open(url, "_blank");
    }
  }
  static getQueryBuilt(dict) {
    const queryParams = Object.entries(dict).map(([key, value]) => {
      const queryKey = QueryKeyEnum[key];
      return `${queryKey}=${value}`;
    });
    return "?" + queryParams.join("&");
  }
  static goToEditor() {
    window.location.href = FPathUtils.getEditorPath();
  }
  static goToClassic() {
    window.location.href = FPathUtils.getClassicPath();
  }
}
class FDocumentUtils {
  static getPathname() {
    const pathname = window.location.pathname.replace(/\/$/, "");
    if (!ALL_PATHNAME_IDS.includes(pathname)) FDocumentUtils.crash("getPathname: invalid pathname: " + pathname);
    return pathname;
  }
  static reloadIfComingFromBackButton() {
    window.addEventListener("pageshow", (e) => {
      if (e.persisted || performance.getEntriesByType("navigation")[0].type === "back_forward") {
        location.reload();
      }
    });
  }
  static getIsLocalhost() {
    return window.location.hostname === "localhost";
  }
  static getPlatform() {
    return SPlatformEnum.Ext;
  }
  static getPlatformName() {
    return "Extension";
  }
  static getVersionPlatformDateText() {
    return 0.282 + " " + FDocumentUtils.getPlatformName() + " 2026-10-24";
  }
  static getExtensionId() {
    return chrome.runtime.id;
  }
  static isSteam() {
    return false;
  }
  static isExtension() {
    return true;
  }
  static isWebsite() {
    return false;
  }
  static getCurrentMapListing() {
    const mapId = window.currentMapId;
    const mapListing = MapUtils.getMapListingFromMapId(mapId);
    if (mapListing == null) FDocumentUtils.crash("getCurrentMapListing: mapListing find is null: " + window.currentMapId);
    return mapListing;
  }
  static scrollToTop() {
    const app = document.getElementById("app");
    if (app == null) FDocumentUtils.throw("app is null in scrollToTop");
    app.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }
  static getQueryValue(key) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(QueryKeyEnum[key]);
  }
  static getQueryDict() {
    const queryDict = {};
    for (const queryKey of ALL_QUERY_KEYS) {
      queryDict[queryKey] = FDocumentUtils.getQueryValue(queryKey);
    }
    return queryDict;
  }
  static throw(crashedTextOrNull) {
    const crashedText = crashedTextOrNull ?? "Unknown error";
    throw new Error(crashedText);
  }
  static crash(crashedTextOrNull, apiPath) {
    if (isbot(navigator.userAgent)) FDocumentUtils.throw(crashedTextOrNull);
    const crashedText = crashedTextOrNull ?? "Unknown error";
    console.log("crash", crashedTextOrNull);
    const queryText = FLocationUtils.getQueryBuilt({
      [QueryKeyEnum.CrashedText]: crashedText,
      [QueryKeyEnum.CrashedApiPath]: apiPath
    });
    window.location.href = FPathUtils.getCrashedPath() + queryText;
    throw new Error(crashedText);
  }
  static crashWithPreset(crashedPreset) {
    const queryText = `?${QueryKeyEnum[QueryKeyEnum.CrashedPreset]}=${crashedPreset}`;
    window.location.href = FPathUtils.getCrashedPath() + queryText;
    throw new Error(`CrashedPresetEnum: ${CrashedPresetEnum[crashedPreset]}`);
  }
  static openMapIdInWebsite(mapId) {
    FLocationUtils.openExternal(`/?${QueryKeyEnum[QueryKeyEnum.MapId]}=${mapId}`);
  }
}
const _sfc_main$4 = /* @__PURE__ */ defineComponent({
  props: {
    title: {
      type: String,
      required: true
    },
    isOpenByDefault: {
      type: Boolean,
      default: false
    }
  },
  data() {
    const data = {
      FPathUtils,
      isCollapsed: !this.isOpenByDefault
    };
    return data;
  },
  methods: {
    toggleCollapse() {
      this.isCollapsed = !this.isCollapsed;
    }
  }
});
const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};
const _hoisted_1$3 = { class: "collapsible" };
const _hoisted_2$2 = { class: "textSmall colorPink" };
const _hoisted_3$1 = ["src"];
function _sfc_render$3(_ctx, _cache, $props, $setup, $data, $options) {
  return openBlock(), createElementBlock("div", _hoisted_1$3, [
    createBaseVNode("div", {
      class: "header",
      onClick: _cache[0] || (_cache[0] = (...args) => _ctx.toggleCollapse && _ctx.toggleCollapse(...args))
    }, [
      createBaseVNode("span", _hoisted_2$2, toDisplayString(_ctx.title), 1),
      createBaseVNode("img", {
        class: "chevron invertImageColor noDrag hoverGrow noHighlight",
        src: _ctx.FPathUtils.getSvg(_ctx.isCollapsed ? "chevron-down" : "chevron-up")
      }, null, 8, _hoisted_3$1)
    ]),
    createBaseVNode("div", {
      class: normalizeClass(["content", { "collapsed": _ctx.isCollapsed }])
    }, [
      renderSlot(_ctx.$slots, "default", {}, void 0)
    ], 2)
  ]);
}
const VCollapsible = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["render", _sfc_render$3], ["__scopeId", "data-v-46bab7ee"]]);
const _sfc_main$3 = /* @__PURE__ */ defineComponent({
  data() {
    const data = {
      FDocumentUtils
    };
    return data;
  },
  methods: {},
  computed: {
    homeHref() {
      return FPathUtils.getClassicPath();
    },
    backHref() {
      return document.referrer;
    }
  },
  mounted() {
  },
  components: {
    VCollapsible
  }
});
const _hoisted_1$2 = ["href"];
const _hoisted_2$1 = ["href"];
function _sfc_render$2(_ctx, _cache, $props, $setup, $data, $options) {
  const _component_center = resolveComponent("center");
  const _component_VCollapsible = resolveComponent("VCollapsible");
  return openBlock(), createElementBlock(Fragment, null, [
    _cache[1] || (_cache[1] = createBaseVNode("br", null, null, -1)),
    createVNode(_component_center, null, {
      default: withCtx(() => [
        createBaseVNode("a", {
          href: _ctx.homeHref,
          class: "buttonSmall"
        }, "Back", 8, _hoisted_1$2),
        !_ctx.FDocumentUtils.isSteam() ? (openBlock(), createElementBlock("a", {
          key: 0,
          href: _ctx.backHref,
          class: "buttonSmall"
        }, "Retry", 8, _hoisted_2$1)) : createCommentVNode("", true)
      ]),
      _: 1
    }),
    _cache[2] || (_cache[2] = createBaseVNode("br", null, null, -1)),
    createVNode(_component_VCollapsible, { title: "Developer contact" }, {
      default: withCtx(() => _cache[0] || (_cache[0] = [
        createBaseVNode("ul", null, [
          createBaseVNode("li", null, "Screenshot and DM to @onionfist on Discord"),
          createBaseVNode("li", null, "Email to onionfist1500 [at] gmail [dot] com")
        ], -1)
      ])),
      _: 1,
      __: [0]
    })
  ], 64);
}
const VCrashedButtons = /* @__PURE__ */ _export_sfc(_sfc_main$3, [["render", _sfc_render$2], ["__scopeId", "data-v-4d54fde5"]]);
const _sfc_main$2 = /* @__PURE__ */ defineComponent({
  data() {
    return {
      FPathUtils
    };
  },
  methods: {}
});
const _hoisted_1$1 = ["src"];
function _sfc_render$1(_ctx, _cache, $props, $setup, $data, $options) {
  return openBlock(), createElementBlock("img", {
    src: _ctx.FPathUtils.getGif("loading"),
    class: "loadingSpinner"
  }, null, 8, _hoisted_1$1);
}
const VLoading = /* @__PURE__ */ _export_sfc(_sfc_main$2, [["render", _sfc_render$1], ["__scopeId", "data-v-20d3b8dd"]]);
var SApiEndpoints;
((SApiEndpoints2) => {
  ((SignUpWithPassword2) => {
    SignUpWithPassword2.Path = "/api/sign_up_with_password";
  })(SApiEndpoints2.SignUpWithPassword || (SApiEndpoints2.SignUpWithPassword = {}));
  ((CreateNewRelease2) => {
    CreateNewRelease2.Path = "/api/create_new_release";
  })(SApiEndpoints2.CreateNewRelease || (SApiEndpoints2.CreateNewRelease = {}));
  ((GetReleaseHistory2) => {
    GetReleaseHistory2.Path = "/api/get_release_history";
  })(SApiEndpoints2.GetReleaseHistory || (SApiEndpoints2.GetReleaseHistory = {}));
  ((SignInWithPassword2) => {
    SignInWithPassword2.Path = "/api/sign_in_with_password";
  })(SApiEndpoints2.SignInWithPassword || (SApiEndpoints2.SignInWithPassword = {}));
  ((RequestPasswordReset2) => {
    RequestPasswordReset2.Path = "/api/request_password_reset";
  })(SApiEndpoints2.RequestPasswordReset || (SApiEndpoints2.RequestPasswordReset = {}));
  ((ConfirmPasswordReset2) => {
    ConfirmPasswordReset2.Path = "/api/confirm_password_reset";
  })(SApiEndpoints2.ConfirmPasswordReset || (SApiEndpoints2.ConfirmPasswordReset = {}));
  ((ConfirmEmailVerification2) => {
    ConfirmEmailVerification2.Path = "/api/confirm_email_verification";
  })(SApiEndpoints2.ConfirmEmailVerification || (SApiEndpoints2.ConfirmEmailVerification = {}));
  ((GetNews2) => {
    GetNews2.Path = "/api/news";
  })(SApiEndpoints2.GetNews || (SApiEndpoints2.GetNews = {}));
  ((GetSticky2) => {
    GetSticky2.Path = "/api/sticky";
  })(SApiEndpoints2.GetSticky || (SApiEndpoints2.GetSticky = {}));
  ((GetCreatorReplayOpponent2) => {
    GetCreatorReplayOpponent2.Path = "/api/get_creator_replay_opponent";
  })(SApiEndpoints2.GetCreatorReplayOpponent || (SApiEndpoints2.GetCreatorReplayOpponent = {}));
  ((CreateReview2) => {
    CreateReview2.Path = "/api/create_review";
  })(SApiEndpoints2.CreateReview || (SApiEndpoints2.CreateReview = {}));
  ((DeleteReview2) => {
    DeleteReview2.Path = "/api/delete_review";
  })(SApiEndpoints2.DeleteReview || (SApiEndpoints2.DeleteReview = {}));
  ((GetReviews2) => {
    GetReviews2.Path = "/api/get_reviews";
  })(SApiEndpoints2.GetReviews || (SApiEndpoints2.GetReviews = {}));
  ((ChangeUsername2) => {
    ChangeUsername2.Path = "/api/change_username";
  })(SApiEndpoints2.ChangeUsername || (SApiEndpoints2.ChangeUsername = {}));
  ((CompileLongMapUrl2) => {
    CompileLongMapUrl2.Path = "/api/compile_long_map_url.js";
  })(SApiEndpoints2.CompileLongMapUrl || (SApiEndpoints2.CompileLongMapUrl = {}));
  ((GetDraftJavascript2) => {
    GetDraftJavascript2.Path = "/api/get_draft_javascript.js";
  })(SApiEndpoints2.GetDraftJavascript || (SApiEndpoints2.GetDraftJavascript = {}));
  ((GetMapLeaderboardRows2) => {
    GetMapLeaderboardRows2.Path = "/api/get_map_leaderboard_rows";
  })(SApiEndpoints2.GetMapLeaderboardRows || (SApiEndpoints2.GetMapLeaderboardRows = {}));
  ((GetMyLeaderboardRow2) => {
    GetMyLeaderboardRow2.Path = "/api/get_my_leaderboard_row";
  })(SApiEndpoints2.GetMyLeaderboardRow || (SApiEndpoints2.GetMyLeaderboardRow = {}));
  ((ShareMapAsDraft2) => {
    ShareMapAsDraft2.Path = "/api/share_map_as_draft";
  })(SApiEndpoints2.ShareMapAsDraft || (SApiEndpoints2.ShareMapAsDraft = {}));
  ((DisconnectSession2) => {
    DisconnectSession2.Path = "/api/disconnect_session";
  })(SApiEndpoints2.DisconnectSession || (SApiEndpoints2.DisconnectSession = {}));
  ((GetAccountInfo2) => {
    GetAccountInfo2.Path = "/api/get_account_info";
  })(SApiEndpoints2.GetAccountInfo || (SApiEndpoints2.GetAccountInfo = {}));
  ((SyncToCloud2) => {
    SyncToCloud2.Path = "/api/sync_to_cloud";
  })(SApiEndpoints2.SyncToCloud || (SApiEndpoints2.SyncToCloud = {}));
  ((SubmitReplay2) => {
    SubmitReplay2.Path = "/api/submit_replay";
  })(SApiEndpoints2.SubmitReplay || (SApiEndpoints2.SubmitReplay = {}));
  ((GetPreviousWorldRecordAndPersonalBest2) => {
    GetPreviousWorldRecordAndPersonalBest2.Path = "/api/get_previous_world_record_and_personal_best";
  })(SApiEndpoints2.GetPreviousWorldRecordAndPersonalBest || (SApiEndpoints2.GetPreviousWorldRecordAndPersonalBest = {}));
  ((SubmitProjectReplay2) => {
    SubmitProjectReplay2.Path = "/api/submit_project_replay";
  })(SApiEndpoints2.SubmitProjectReplay || (SApiEndpoints2.SubmitProjectReplay = {}));
  ((GetReplayListings2) => {
    GetReplayListings2.Path = "/api/get_replay_listings";
  })(SApiEndpoints2.GetReplayListings || (SApiEndpoints2.GetReplayListings = {}));
  ((GetRaceReplayOpponents2) => {
    GetRaceReplayOpponents2.Path = "/api/get_race_replay_opponents";
  })(SApiEndpoints2.GetRaceReplayOpponents || (SApiEndpoints2.GetRaceReplayOpponents = {}));
  ((GetEndingWorldRecordReplayListing2) => {
    GetEndingWorldRecordReplayListing2.Path = "/api/get_ending_world_record_replay_listing";
  })(SApiEndpoints2.GetEndingWorldRecordReplayListing || (SApiEndpoints2.GetEndingWorldRecordReplayListing = {}));
  ((GetReplayNodes2) => {
    GetReplayNodes2.Path = "/api/get_replay_nodes";
  })(SApiEndpoints2.GetReplayNodes || (SApiEndpoints2.GetReplayNodes = {}));
  ((GetDrafts2) => {
    GetDrafts2.Path = "/api/get_drafts";
  })(SApiEndpoints2.GetDrafts || (SApiEndpoints2.GetDrafts = {}));
  ((CompileEditorJson2) => {
    CompileEditorJson2.Path = "/api/compile_editor_json";
  })(SApiEndpoints2.CompileEditorJson || (SApiEndpoints2.CompileEditorJson = {}));
  ((GetProjectReleaseJavascript2) => {
    GetProjectReleaseJavascript2.Path = "/api/get_project_javascript.js";
  })(SApiEndpoints2.GetProjectReleaseJavascript || (SApiEndpoints2.GetProjectReleaseJavascript = {}));
  ((CreateEditorProject2) => {
    CreateEditorProject2.Path = "/api/create_editor_project";
  })(SApiEndpoints2.CreateEditorProject || (SApiEndpoints2.CreateEditorProject = {}));
  ((RenameEditorProject2) => {
    RenameEditorProject2.Path = "/api/rename_editor_project";
  })(SApiEndpoints2.RenameEditorProject || (SApiEndpoints2.RenameEditorProject = {}));
  ((GetProjectEditData2) => {
    GetProjectEditData2.Path = "/api/get_project_edit_data";
  })(SApiEndpoints2.GetProjectEditData || (SApiEndpoints2.GetProjectEditData = {}));
  ((MarkProjectAsWatched2) => {
    MarkProjectAsWatched2.Path = "/api/mark_project_as_watched";
  })(SApiEndpoints2.MarkProjectAsWatched || (SApiEndpoints2.MarkProjectAsWatched = {}));
  ((GetSessionUserUuid2) => {
    GetSessionUserUuid2.Path = "/api/get_session_user_uuid";
  })(SApiEndpoints2.GetSessionUserUuid || (SApiEndpoints2.GetSessionUserUuid = {}));
  ((SaveProjectEditData2) => {
    SaveProjectEditData2.Path = "/api/save_project_edit_data";
  })(SApiEndpoints2.SaveProjectEditData || (SApiEndpoints2.SaveProjectEditData = {}));
  ((DeleteEditorProject2) => {
    DeleteEditorProject2.Path = "/api/delete_editor_project";
  })(SApiEndpoints2.DeleteEditorProject || (SApiEndpoints2.DeleteEditorProject = {}));
  ((SubmitEditorProjectForReview2) => {
    SubmitEditorProjectForReview2.Path = "/api/submit_editor_project_for_review";
  })(SApiEndpoints2.SubmitEditorProjectForReview || (SApiEndpoints2.SubmitEditorProjectForReview = {}));
  ((GetProjectListingsAndRowCount2) => {
    GetProjectListingsAndRowCount2.Path = "/api/get_project_listings_and_row_count";
  })(SApiEndpoints2.GetProjectListingsAndRowCount || (SApiEndpoints2.GetProjectListingsAndRowCount = {}));
  ((GetSpecificProjectListing2) => {
    GetSpecificProjectListing2.Path = "/api/get_specific_project_listing";
  })(SApiEndpoints2.GetSpecificProjectListing || (SApiEndpoints2.GetSpecificProjectListing = {}));
  ((GetLatestProjectListing2) => {
    GetLatestProjectListing2.Path = "/api/get_latest_project_listing";
  })(SApiEndpoints2.GetLatestProjectListing || (SApiEndpoints2.GetLatestProjectListing = {}));
  ((CastVote2) => {
    CastVote2.Path = "/api/cast_vote";
  })(SApiEndpoints2.CastVote || (SApiEndpoints2.CastVote = {}));
  ((GetVotes2) => {
    GetVotes2.Path = "/api/get_votes";
  })(SApiEndpoints2.GetVotes || (SApiEndpoints2.GetVotes = {}));
  ((EngagementPoll2) => {
    EngagementPoll2.Path = "/api/engagement_poll";
  })(SApiEndpoints2.EngagementPoll || (SApiEndpoints2.EngagementPoll = {}));
  ((GetOverlayLineNodes2) => {
    GetOverlayLineNodes2.Path = "/api/get_overlay_line_nodes";
  })(SApiEndpoints2.GetOverlayLineNodes || (SApiEndpoints2.GetOverlayLineNodes = {}));
  ((GetOverviewMapStats2) => {
    GetOverviewMapStats2.Path = "/api/get_overview_map_stats";
  })(SApiEndpoints2.GetOverviewMapStats || (SApiEndpoints2.GetOverviewMapStats = {}));
  ((UploadMapThumbnail2) => {
    UploadMapThumbnail2.Path = "/api/upload_map_thumbnail";
  })(SApiEndpoints2.UploadMapThumbnail || (SApiEndpoints2.UploadMapThumbnail = {}));
  ((SendCrashReport2) => {
    SendCrashReport2.Path = "/api/send_crash_report";
  })(SApiEndpoints2.SendCrashReport || (SApiEndpoints2.SendCrashReport = {}));
  ((SetUserBannedInLeaderboard2) => {
    SetUserBannedInLeaderboard2.Path = "/api/set_user_banned_in_leaderboard";
  })(SApiEndpoints2.SetUserBannedInLeaderboard || (SApiEndpoints2.SetUserBannedInLeaderboard = {}));
  ((SetUserBannedInReview2) => {
    SetUserBannedInReview2.Path = "/api/set_user_banned_in_review";
  })(SApiEndpoints2.SetUserBannedInReview || (SApiEndpoints2.SetUserBannedInReview = {}));
  ((GetBannedPlayers2) => {
    GetBannedPlayers2.Path = "/api/get_banned_players";
  })(SApiEndpoints2.GetBannedPlayers || (SApiEndpoints2.GetBannedPlayers = {}));
  ((BanPlayer2) => {
    BanPlayer2.Path = "/api/ban_player";
  })(SApiEndpoints2.BanPlayer || (SApiEndpoints2.BanPlayer = {}));
  ((UnbanPlayer2) => {
    UnbanPlayer2.Path = "/api/unban_player";
  })(SApiEndpoints2.UnbanPlayer || (SApiEndpoints2.UnbanPlayer = {}));
})(SApiEndpoints || (SApiEndpoints = {}));
class FetchUtils {
  static async fetchOrCrash(path, payload, verboseOnError = false) {
    return await FetchUtils.fetchHelper(path, payload, false, verboseOnError);
  }
  // static async fetchOrGetFallback(path: AllApiPathsType, payload: any, fallback: any, verboseOnError: boolean = false): Promise<any> {
  //     const result = await FetchUtils.fetchHelper(path, payload, true, verboseOnError)
  //     if (result == null) return fallback
  //     return result
  // }
  static async fetchOrGetError(path, payload, verboseOnError = false) {
    return await FetchUtils.fetchHelper(path, payload, true, verboseOnError);
  }
  static async fetchOrGetErrorWithTimeout(path, payload, verboseOnError = false) {
    return new Promise((resolve2) => {
      let didResolve = false;
      const timeout = setTimeout(() => {
        didResolve = true;
        resolve2({ errorText: "Connection to server timed out." });
      }, 2e3);
      FetchUtils.fetchHelper(path, payload, true, verboseOnError).then((result) => {
        if (!didResolve) {
          didResolve = true;
          clearTimeout(timeout);
          resolve2(result);
        }
      }).catch((err) => {
        FDocumentUtils.crash("Impossible, fetchHelper should never reject.");
      });
    });
  }
  static getApiServerUrl() {
    const prod = "https://api.icedodo.io";
    const dev = "http://localhost:4000";
    if (!FDocumentUtils.getIsLocalhost()) return prod;
    if (window.location.href.includes("main_window")) return prod;
    const useRemoteServer = localStorage.getItem("useRemoteServer") == "true";
    if (!useRemoteServer) return dev;
    return prod;
  }
  static fetchHelper(path, payload, returnNullInsteadOfCrash, verboseOnError) {
    if (verboseOnError) console.log("fetchHelper start", path);
    return new Promise((resolve2) => {
      const fetchUrl = FetchUtils.getApiServerUrl() + path;
      const isFormData = payload instanceof FormData;
      const fetchOptions = {
        body: isFormData ? payload : JSON.stringify(payload),
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" }
      };
      if (isFormData) delete fetchOptions.headers;
      fetch(fetchUrl, fetchOptions).then(async function(res) {
        const jsonData = await res.json();
        if (res.status === 200) {
          if (verboseOnError) console.log("fetchHelper success", jsonData);
          resolve2(jsonData);
          return;
        }
        const errorMessage = jsonData.error ?? `Status ${res.status}`;
        if (returnNullInsteadOfCrash) {
          if (verboseOnError) console.error("FetchUtils error:", errorMessage);
          resolve2({ errorText: errorMessage });
        } else {
          FDocumentUtils.crash(errorMessage, path);
        }
      }).catch(function(err) {
        const errorMessage = err.message.includes("DOCTYPE") ? "Server is temporarily down. Please try again later." : err.message;
        if (returnNullInsteadOfCrash) {
          if (verboseOnError) console.error("FetchUtils error:", errorMessage);
          resolve2({ errorText: errorMessage });
        } else {
          FDocumentUtils.crash(errorMessage, path);
        }
      });
    });
  }
}
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  data() {
    return {
      text: "Loading",
      position: 0,
      intervalId: null,
      animatedText: "Loading"
    };
  },
  mounted() {
    this.intervalId = window.setInterval(() => {
      const chars = this.text.split("");
      chars[this.position] = "_";
      if (this.position > 0) {
        chars[this.position - 1] = this.text[this.position - 1];
      }
      this.position = (this.position + 1) % this.text.length;
      this.animatedText = chars.join("");
    }, 200);
  },
  beforeUnmount() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
    }
  }
});
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return openBlock(), createElementBlock("span", null, toDisplayString(_ctx.animatedText), 1);
}
const VInlineLoading = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["render", _sfc_render], ["__scopeId", "data-v-26a8b429"]]);
const _hoisted_1 = {
  key: 0,
  class: "crashedMain"
};
const _hoisted_2 = {
  key: 1,
  class: "crashedMain"
};
const _hoisted_3 = {
  key: 0,
  class: "crashedBody"
};
const _hoisted_4 = { key: 0 };
const _hoisted_5 = {
  key: 1,
  class: "crashedBody"
};
const _hoisted_6 = {
  key: 2,
  class: "crashedBody"
};
const _hoisted_7 = {
  key: 3,
  class: "crashedBody"
};
const _hoisted_8 = {
  key: 4,
  iv: "",
  class: "crashedBody"
};
const _hoisted_9 = { class: "textLeftRight" };
const _hoisted_10 = { class: "textRight colorGray5" };
const _hoisted_11 = { class: "textLeftRight" };
const _hoisted_12 = { class: "textRight colorGray5" };
const _hoisted_13 = { class: "textLeftRight" };
const _hoisted_14 = {
  class: "textRight colorGray5",
  id: "versionText"
};
const _hoisted_15 = { class: "textLeftRight" };
const _hoisted_16 = {
  key: 0,
  class: "textRight colorGray5"
};
const _hoisted_17 = {
  key: 1,
  class: "textRight colorGray5"
};
const _hoisted_18 = { class: "textLeftRight" };
const _hoisted_19 = { class: "textRight colorGray5" };
const _hoisted_20 = { key: 1 };
const __default__ = /* @__PURE__ */ defineComponent({
  data() {
    const data = {
      crashedText: "Loading crashed page...",
      crashedPreset: null,
      crashedApiPath: "",
      documentReferrer: "",
      isLoading: true,
      FDocumentUtils,
      isLoggedIn: null,
      didSendCrashReport: false
    };
    return data;
  },
  methods: {
    async getIsLoggedIn() {
      const fetchResult = await FetchUtils.fetchOrGetError(SApiEndpoints.GetSessionUserUuid.Path, {}, false);
      if ("errorText" in fetchResult) return false;
      return fetchResult.userUuid != null;
    },
    async sendCrashReport() {
      if (this.didSendCrashReport) return;
      const versionTextDiv = document.getElementById("versionText");
      if (versionTextDiv == null) return;
      const payload = {
        apiPath: this.crashedApiPath,
        referrer: this.documentReferrer,
        version: versionTextDiv.textContent ?? "",
        errorText: this.crashedText
      };
      const fetchResult = await FetchUtils.fetchOrGetError(SApiEndpoints.SendCrashReport.Path, payload, true);
      if ("errorText" in fetchResult) {
        console.error("Failed to send crash report");
      } else {
        this.didSendCrashReport = true;
      }
    }
  },
  async mounted() {
    const app = document.getElementById("app");
    if (FDocumentUtils.isExtension() && app != null) {
      app.style.width = "360px";
      app.style.height = "450px";
    }
    this.crashedPreset = FDocumentUtils.getQueryValue(QueryKeyEnum.CrashedPreset);
    this.crashedText = FDocumentUtils.getQueryValue(QueryKeyEnum.CrashedText) ?? "Crashed for unknown reason";
    this.crashedApiPath = FDocumentUtils.getQueryValue(QueryKeyEnum.CrashedApiPath) ?? "";
    this.documentReferrer = document.referrer;
    this.isLoading = false;
    this.isLoggedIn = await this.getIsLoggedIn();
    if (this.isLoggedIn) await this.sendCrashReport();
  },
  components: { VCrashedButtons, VLoading, VInlineLoading }
});
const _sfc_main = /* @__PURE__ */ defineComponent({
  ...__default__,
  __name: "index",
  setup(__props) {
    useHead({
      title: "Crashed - Ice dodo",
      meta: [
        {
          name: "robots",
          content: "noindex"
        },
        {
          name: "Error page.",
          content: "Error."
        }
      ]
    });
    return (_ctx, _cache) => {
      const _component_center = resolveComponent("center");
      return _ctx.isLoading ? (openBlock(), createElementBlock("main", _hoisted_1, [
        createVNode(_component_center, null, {
          default: withCtx(() => [
            createVNode(VLoading)
          ]),
          _: 1
        })
      ])) : (openBlock(), createElementBlock("main", _hoisted_2, [
        _ctx.crashedPreset == unref(CrashedPresetEnum).LowFps ? (openBlock(), createElementBlock("div", _hoisted_3, [
          _cache[1] || (_cache[1] = createBaseVNode("h1", { class: "crashedTitle" }, "Low FPS", -1)),
          _cache[2] || (_cache[2] = createBaseVNode("p", null, "Your FPS is too low. We have some tips to increase FPS.", -1)),
          _cache[3] || (_cache[3] = createBaseVNode("p", null, "If you are using Chrome:", -1)),
          _cache[4] || (_cache[4] = createBaseVNode("ul", null, [
            createBaseVNode("li", null, "Turn OFF : Energy Saver"),
            createBaseVNode("li", null, "Turn ON : Use Graphics Acceleration When Available Setting")
          ], -1)),
          _cache[5] || (_cache[5] = createBaseVNode("p", null, "General advice:", -1)),
          createBaseVNode("ul", null, [
            _cache[0] || (_cache[0] = createBaseVNode("li", null, "Close other tabs", -1)),
            !unref(FDocumentUtils).isExtension() ? (openBlock(), createElementBlock("li", _hoisted_4, "Use 400P resolution, in game settings.")) : createCommentVNode("", true)
          ]),
          createVNode(VCrashedButtons)
        ])) : _ctx.crashedPreset == unref(CrashedPresetEnum).NeedWebgl ? (openBlock(), createElementBlock("div", _hoisted_5, [
          _cache[6] || (_cache[6] = createBaseVNode("h1", { class: "crashedTitle" }, "WebGL Error", -1)),
          _cache[7] || (_cache[7] = createBaseVNode("p", null, "WebGL is required for this game. Please enable WebGL. For Chrome:", -1)),
          _cache[8] || (_cache[8] = createBaseVNode("ul", null, [
            createBaseVNode("li", null, [
              createTextVNode("Copy this into your URL bar: "),
              createBaseVNode("span", { style: { "color": "orange" } }, "chrome://settings/?search=hardware")
            ]),
            createBaseVNode("li", null, 'Turn on "Use hardware acceleration when available"'),
            createBaseVNode("li", null, 'Click the "Relaunch" button')
          ], -1)),
          _cache[9] || (_cache[9] = createBaseVNode("img", { src: _imports_0 }, null, -1)),
          createVNode(VCrashedButtons)
        ])) : _ctx.crashedPreset == unref(CrashedPresetEnum).NeedLogin ? (openBlock(), createElementBlock("div", _hoisted_6, _cache[10] || (_cache[10] = [
          createBaseVNode("h1", { class: "crashedTitle" }, "Please log in", -1),
          createBaseVNode("a", {
            href: "/account",
            class: "buttonLarge"
          }, "Go to log-in", -1)
        ]))) : _ctx.crashedPreset == unref(CrashedPresetEnum).BlenderCodeOutdated ? (openBlock(), createElementBlock("div", _hoisted_7, _cache[11] || (_cache[11] = [
          createBaseVNode("h1", { class: "crashedTitle" }, "Blender Code Outdated", -1),
          createBaseVNode("p", null, "You are using Ice Dodo Blender Code which is out of date. How to fix it?", -1),
          createBaseVNode("p", null, "Simply copy the new code into the Scripting tab.", -1),
          createBaseVNode("a", {
            href: "/assets/blender_code.txt",
            class: "buttonLarge",
            target: "_blank"
          }, "Copy latest blender code", -1)
        ]))) : (openBlock(), createElementBlock("div", _hoisted_8, [
          _cache[17] || (_cache[17] = createBaseVNode("h1", { class: "crashedTitle" }, "Ice dodo crashed", -1)),
          createBaseVNode("p", _hoisted_9, [
            _cache[12] || (_cache[12] = createBaseVNode("span", { class: "textLeft colorGray3" }, "API path:", -1)),
            createBaseVNode("span", _hoisted_10, toDisplayString(_ctx.crashedApiPath), 1)
          ]),
          createBaseVNode("p", _hoisted_11, [
            _cache[13] || (_cache[13] = createBaseVNode("span", { class: "textLeft colorGray3" }, "Referrer:", -1)),
            createBaseVNode("span", _hoisted_12, toDisplayString(_ctx.documentReferrer), 1)
          ]),
          createBaseVNode("p", _hoisted_13, [
            _cache[14] || (_cache[14] = createBaseVNode("span", { class: "textLeft colorGray3" }, "Version:", -1)),
            createBaseVNode("span", _hoisted_14, toDisplayString(unref(FDocumentUtils).getVersionPlatformDateText()), 1)
          ]),
          createBaseVNode("p", _hoisted_15, [
            _cache[15] || (_cache[15] = createBaseVNode("span", { class: "textLeft colorGray3" }, "Crash report:", -1)),
            _ctx.isLoading ? (openBlock(), createElementBlock("span", _hoisted_16, [
              createVNode(VInlineLoading)
            ])) : (openBlock(), createElementBlock("span", _hoisted_17, toDisplayString(_ctx.didSendCrashReport ? "Sent" : "Not sent (not logged in)"), 1))
          ]),
          createBaseVNode("p", _hoisted_18, [
            _cache[16] || (_cache[16] = createBaseVNode("span", { class: "textLeft colorGray3" }, "Login status:", -1)),
            createBaseVNode("span", _hoisted_19, [
              _ctx.isLoggedIn == null ? (openBlock(), createBlock(VInlineLoading, { key: 0 })) : (openBlock(), createElementBlock("span", _hoisted_20, toDisplayString(_ctx.isLoggedIn ? "Logged in" : "Not logged in"), 1))
            ])
          ]),
          _cache[18] || (_cache[18] = createBaseVNode("hr", null, null, -1)),
          createVNode(_component_center, { class: "textArial colorRed" }, {
            default: withCtx(() => [
              createTextVNode(toDisplayString(_ctx.crashedText), 1)
            ]),
            _: 1
          }),
          createVNode(VCrashedButtons)
        ]))
      ]));
    };
  }
});
const App = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-c4a98596"]]);
ViteSSG(App);
