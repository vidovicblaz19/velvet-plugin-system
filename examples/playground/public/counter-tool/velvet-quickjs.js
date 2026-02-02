(function() {
  "use strict";
  var hasTextEncoder = typeof TextEncoder !== "undefined";
  var hasTextDecoder = typeof TextDecoder !== "undefined";
  var encoder = hasTextEncoder ? new TextEncoder() : null;
  var decoder = hasTextDecoder ? new TextDecoder() : null;
  function encodeString(value) {
    if (encoder) {
      return encoder.encode(value);
    }
    const utf8 = unescape(encodeURIComponent(value));
    const len = utf8.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = utf8.charCodeAt(i);
    }
    return bytes;
  }
  function decodeString(buffer) {
    if (decoder) {
      return decoder.decode(buffer);
    }
    let binary = "";
    const len = buffer.length;
    const chunk = 8192;
    for (let i = 0; i < len; i += chunk) {
      binary += String.fromCharCode.apply(
        null,
        Array.from(buffer.subarray(i, Math.min(i + chunk, len)))
      );
    }
    try {
      return decodeURIComponent(escape(binary));
    } catch (e) {
      return binary;
    }
  }
  var BinaryCommandWriter = class {
    constructor(capacity = 4096) {
      this.cursor = 0;
      this.buffer = new Uint8Array(capacity);
      this.view = new DataView(this.buffer.buffer);
    }
    writeU8(value) {
      if (this.cursor + 1 > this.buffer.length) this.expand();
      this.view.setUint8(this.cursor, value);
      this.cursor += 1;
    }
    writeU32(value) {
      if (this.cursor + 4 > this.buffer.length) this.expand();
      this.view.setUint32(this.cursor, value, true);
      this.cursor += 4;
    }
    writeString(value) {
      const encoded = encodeString(value);
      const len = encoded.length;
      if (this.cursor + 4 > this.buffer.length) this.expand();
      this.view.setUint32(this.cursor, len, true);
      this.cursor += 4;
      if (this.cursor + len > this.buffer.length) this.expand();
      this.buffer.set(encoded, this.cursor);
      this.cursor += len;
    }
    flush() {
      return this.buffer.slice(0, this.cursor);
    }
    reset() {
      this.cursor = 0;
    }
    expand() {
      const newCapacity = this.buffer.length * 2;
      const newBuffer = new Uint8Array(newCapacity);
      newBuffer.set(this.buffer);
      this.buffer = newBuffer;
      this.view = new DataView(this.buffer.buffer);
    }
  };
  function writeCreateNode(writer, nodeId, tag) {
    writer.writeU8(
      1
      /* CREATE_NODE */
    );
    writer.writeU32(nodeId);
    writer.writeString(tag);
  }
  function writeSetText(writer, nodeId, text) {
    writer.writeU8(
      2
      /* SET_TEXT */
    );
    writer.writeU32(nodeId);
    writer.writeString(text);
  }
  function writeSetStyle(writer, nodeId, key, value) {
    writer.writeU8(
      4
      /* SET_STYLE */
    );
    writer.writeU32(nodeId);
    writer.writeString(key);
    writer.writeString(value);
  }
  function writeAppendChild(writer, parentId, childId) {
    writer.writeU8(
      5
      /* APPEND_CHILD */
    );
    writer.writeU32(parentId);
    writer.writeU32(childId);
  }
  function writeSetRoot(writer, nodeId) {
    writer.writeU8(
      6
      /* SET_ROOT */
    );
    writer.writeU32(nodeId);
  }
  function writeAddListener(writer, nodeId, event) {
    writer.writeU8(
      7
      /* ADD_LISTENER */
    );
    writer.writeU32(nodeId);
    writer.writeString(event);
  }
  var EventType = /* @__PURE__ */ ((EventType2) => {
    EventType2[EventType2["MOUSE_MOVE"] = 1] = "MOUSE_MOVE";
    EventType2[EventType2["MOUSE_DOWN"] = 2] = "MOUSE_DOWN";
    EventType2[EventType2["MOUSE_UP"] = 3] = "MOUSE_UP";
    EventType2[EventType2["CLICK"] = 4] = "CLICK";
    EventType2[EventType2["KEY_DOWN"] = 5] = "KEY_DOWN";
    EventType2[EventType2["KEY_UP"] = 6] = "KEY_UP";
    EventType2[EventType2["WINDOW_RESIZE"] = 7] = "WINDOW_RESIZE";
    return EventType2;
  })(EventType || {});
  var BinaryEventReader = class {
    constructor(buffer) {
      this.cursor = 0;
      this.view = new DataView(buffer);
    }
    readU8() {
      const value = this.view.getUint8(this.cursor);
      this.cursor += 1;
      return value;
    }
    readU32() {
      const value = this.view.getUint32(this.cursor, true);
      this.cursor += 4;
      return value;
    }
    readString() {
      const len = this.readU32();
      const bytes = new Uint8Array(this.view.buffer, this.cursor, len);
      this.cursor += len;
      return decodeString(bytes);
    }
    readEvent() {
      if (this.cursor >= this.view.byteLength) return null;
      const type = this.readU8();
      const targetId = this.readU32();
      const event = { type, targetId, data: {} };
      switch (type) {
        case 1:
          event.data.x = this.readU32();
          event.data.y = this.readU32();
          break;
        case 4:
          event.data.x = this.readU32();
          event.data.y = this.readU32();
          break;
        case 5:
        case 6:
          event.data.key = this.readString();
          break;
        case 7:
          event.data.width = this.readU32();
          event.data.height = this.readU32();
          break;
      }
      return event;
    }
    readAll() {
      const events = [];
      let event;
      while ((event = this.readEvent()) !== null) {
        events.push(event);
      }
      return events;
    }
  };
  var BINDING_FLUSH = "__bridge_flush_commands";
  var BINDING_DISPATCH_EVENTS = "__bridge_dispatch_events";
  const IS_DEV = false;
  const equalFn = (a, b) => a === b;
  const $PROXY = Symbol("solid-proxy");
  const SUPPORTS_PROXY = typeof Proxy === "function";
  const signalOptions = {
    equals: equalFn
  };
  let runEffects = runQueue;
  const STALE = 1;
  const PENDING = 2;
  const UNOWNED = {
    owned: null,
    cleanups: null,
    context: null,
    owner: null
  };
  var Owner = null;
  let Transition = null;
  let ExternalSourceConfig = null;
  let Listener = null;
  let Updates = null;
  let Effects = null;
  let ExecCount = 0;
  function createRoot(fn, detachedOwner) {
    const listener = Listener, owner = Owner, unowned = fn.length === 0, current = owner, root = unowned ? UNOWNED : {
      owned: null,
      cleanups: null,
      context: current ? current.context : null,
      owner: current
    }, updateFn = unowned ? fn : () => fn(() => untrack(() => cleanNode(root)));
    Owner = root;
    Listener = null;
    try {
      return runUpdates(updateFn, true);
    } finally {
      Listener = listener;
      Owner = owner;
    }
  }
  function createSignal(value, options) {
    options = options ? Object.assign({}, signalOptions, options) : signalOptions;
    const s = {
      value,
      observers: null,
      observerSlots: null,
      comparator: options.equals || void 0
    };
    const setter = (value2) => {
      if (typeof value2 === "function") {
        value2 = value2(s.value);
      }
      return writeSignal(s, value2);
    };
    return [readSignal.bind(s), setter];
  }
  function createRenderEffect(fn, value, options) {
    const c = createComputation(fn, value, false, STALE);
    updateComputation(c);
  }
  function createMemo(fn, value, options) {
    options = options ? Object.assign({}, signalOptions, options) : signalOptions;
    const c = createComputation(fn, value, true, 0);
    c.observers = null;
    c.observerSlots = null;
    c.comparator = options.equals || void 0;
    updateComputation(c);
    return readSignal.bind(c);
  }
  function batch(fn) {
    return runUpdates(fn, false);
  }
  function untrack(fn) {
    if (Listener === null) return fn();
    const listener = Listener;
    Listener = null;
    try {
      if (ExternalSourceConfig) ;
      return fn();
    } finally {
      Listener = listener;
    }
  }
  function readSignal() {
    if (this.sources && this.state) {
      if (this.state === STALE) updateComputation(this);
      else {
        const updates = Updates;
        Updates = null;
        runUpdates(() => lookUpstream(this), false);
        Updates = updates;
      }
    }
    if (Listener) {
      const sSlot = this.observers ? this.observers.length : 0;
      if (!Listener.sources) {
        Listener.sources = [this];
        Listener.sourceSlots = [sSlot];
      } else {
        Listener.sources.push(this);
        Listener.sourceSlots.push(sSlot);
      }
      if (!this.observers) {
        this.observers = [Listener];
        this.observerSlots = [Listener.sources.length - 1];
      } else {
        this.observers.push(Listener);
        this.observerSlots.push(Listener.sources.length - 1);
      }
    }
    return this.value;
  }
  function writeSignal(node, value, isComp) {
    let current = node.value;
    if (!node.comparator || !node.comparator(current, value)) {
      node.value = value;
      if (node.observers && node.observers.length) {
        runUpdates(() => {
          for (let i = 0; i < node.observers.length; i += 1) {
            const o = node.observers[i];
            const TransitionRunning = Transition && Transition.running;
            if (TransitionRunning && Transition.disposed.has(o)) ;
            if (TransitionRunning ? !o.tState : !o.state) {
              if (o.pure) Updates.push(o);
              else Effects.push(o);
              if (o.observers) markDownstream(o);
            }
            if (!TransitionRunning) o.state = STALE;
          }
          if (Updates.length > 1e6) {
            Updates = [];
            if (IS_DEV) ;
            throw new Error();
          }
        }, false);
      }
    }
    return value;
  }
  function updateComputation(node) {
    if (!node.fn) return;
    cleanNode(node);
    const time = ExecCount;
    runComputation(node, node.value, time);
  }
  function runComputation(node, value, time) {
    let nextValue;
    const owner = Owner, listener = Listener;
    Listener = Owner = node;
    try {
      nextValue = node.fn(value);
    } catch (err) {
      if (node.pure) {
        {
          node.state = STALE;
          node.owned && node.owned.forEach(cleanNode);
          node.owned = null;
        }
      }
      node.updatedAt = time + 1;
      return handleError(err);
    } finally {
      Listener = listener;
      Owner = owner;
    }
    if (!node.updatedAt || node.updatedAt <= time) {
      if (node.updatedAt != null && "observers" in node) {
        writeSignal(node, nextValue);
      } else node.value = nextValue;
      node.updatedAt = time;
    }
  }
  function createComputation(fn, init, pure, state = STALE, options) {
    const c = {
      fn,
      state,
      updatedAt: null,
      owned: null,
      sources: null,
      sourceSlots: null,
      cleanups: null,
      value: init,
      owner: Owner,
      context: Owner ? Owner.context : null,
      pure
    };
    if (Owner === null) ;
    else if (Owner !== UNOWNED) {
      {
        if (!Owner.owned) Owner.owned = [c];
        else Owner.owned.push(c);
      }
    }
    return c;
  }
  function runTop(node) {
    if (node.state === 0) return;
    if (node.state === PENDING) return lookUpstream(node);
    if (node.suspense && untrack(node.suspense.inFallback)) return node.suspense.effects.push(node);
    const ancestors = [node];
    while ((node = node.owner) && (!node.updatedAt || node.updatedAt < ExecCount)) {
      if (node.state) ancestors.push(node);
    }
    for (let i = ancestors.length - 1; i >= 0; i--) {
      node = ancestors[i];
      if (node.state === STALE) {
        updateComputation(node);
      } else if (node.state === PENDING) {
        const updates = Updates;
        Updates = null;
        runUpdates(() => lookUpstream(node, ancestors[0]), false);
        Updates = updates;
      }
    }
  }
  function runUpdates(fn, init) {
    if (Updates) return fn();
    let wait = false;
    if (!init) Updates = [];
    if (Effects) wait = true;
    else Effects = [];
    ExecCount++;
    try {
      const res = fn();
      completeUpdates(wait);
      return res;
    } catch (err) {
      if (!wait) Effects = null;
      Updates = null;
      handleError(err);
    }
  }
  function completeUpdates(wait) {
    if (Updates) {
      runQueue(Updates);
      Updates = null;
    }
    if (wait) return;
    const e = Effects;
    Effects = null;
    if (e.length) runUpdates(() => runEffects(e), false);
  }
  function runQueue(queue) {
    for (let i = 0; i < queue.length; i++) runTop(queue[i]);
  }
  function lookUpstream(node, ignore) {
    node.state = 0;
    for (let i = 0; i < node.sources.length; i += 1) {
      const source = node.sources[i];
      if (source.sources) {
        const state = source.state;
        if (state === STALE) {
          if (source !== ignore && (!source.updatedAt || source.updatedAt < ExecCount)) runTop(source);
        } else if (state === PENDING) lookUpstream(source, ignore);
      }
    }
  }
  function markDownstream(node) {
    for (let i = 0; i < node.observers.length; i += 1) {
      const o = node.observers[i];
      if (!o.state) {
        o.state = PENDING;
        if (o.pure) Updates.push(o);
        else Effects.push(o);
        o.observers && markDownstream(o);
      }
    }
  }
  function cleanNode(node) {
    let i;
    if (node.sources) {
      while (node.sources.length) {
        const source = node.sources.pop(), index = node.sourceSlots.pop(), obs = source.observers;
        if (obs && obs.length) {
          const n = obs.pop(), s = source.observerSlots.pop();
          if (index < obs.length) {
            n.sourceSlots[s] = index;
            obs[index] = n;
            source.observerSlots[index] = s;
          }
        }
      }
    }
    if (node.tOwned) {
      for (i = node.tOwned.length - 1; i >= 0; i--) cleanNode(node.tOwned[i]);
      delete node.tOwned;
    }
    if (node.owned) {
      for (i = node.owned.length - 1; i >= 0; i--) cleanNode(node.owned[i]);
      node.owned = null;
    }
    if (node.cleanups) {
      for (i = node.cleanups.length - 1; i >= 0; i--) node.cleanups[i]();
      node.cleanups = null;
    }
    node.state = 0;
  }
  function castError(err) {
    if (err instanceof Error) return err;
    return new Error(typeof err === "string" ? err : "Unknown error", {
      cause: err
    });
  }
  function handleError(err, owner = Owner) {
    const error = castError(err);
    throw error;
  }
  function createComponent$1(Comp, props) {
    return untrack(() => Comp(props || {}));
  }
  function trueFn() {
    return true;
  }
  const propTraps = {
    get(_, property, receiver) {
      if (property === $PROXY) return receiver;
      return _.get(property);
    },
    has(_, property) {
      if (property === $PROXY) return true;
      return _.has(property);
    },
    set: trueFn,
    deleteProperty: trueFn,
    getOwnPropertyDescriptor(_, property) {
      return {
        configurable: true,
        enumerable: true,
        get() {
          return _.get(property);
        },
        set: trueFn,
        deleteProperty: trueFn
      };
    },
    ownKeys(_) {
      return _.keys();
    }
  };
  function resolveSource(s) {
    return !(s = typeof s === "function" ? s() : s) ? {} : s;
  }
  function resolveSources() {
    for (let i = 0, length = this.length; i < length; ++i) {
      const v = this[i]();
      if (v !== void 0) return v;
    }
  }
  function mergeProps(...sources) {
    let proxy = false;
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      proxy = proxy || !!s && $PROXY in s;
      sources[i] = typeof s === "function" ? (proxy = true, createMemo(s)) : s;
    }
    if (SUPPORTS_PROXY && proxy) {
      return new Proxy({
        get(property) {
          for (let i = sources.length - 1; i >= 0; i--) {
            const v = resolveSource(sources[i])[property];
            if (v !== void 0) return v;
          }
        },
        has(property) {
          for (let i = sources.length - 1; i >= 0; i--) {
            if (property in resolveSource(sources[i])) return true;
          }
          return false;
        },
        keys() {
          const keys = [];
          for (let i = 0; i < sources.length; i++) keys.push(...Object.keys(resolveSource(sources[i])));
          return [...new Set(keys)];
        }
      }, propTraps);
    }
    const sourcesMap = {};
    const defined = /* @__PURE__ */ Object.create(null);
    for (let i = sources.length - 1; i >= 0; i--) {
      const source = sources[i];
      if (!source) continue;
      const sourceKeys = Object.getOwnPropertyNames(source);
      for (let i2 = sourceKeys.length - 1; i2 >= 0; i2--) {
        const key = sourceKeys[i2];
        if (key === "__proto__" || key === "constructor") continue;
        const desc = Object.getOwnPropertyDescriptor(source, key);
        if (!defined[key]) {
          defined[key] = desc.get ? {
            enumerable: true,
            configurable: true,
            get: resolveSources.bind(sourcesMap[key] = [desc.get.bind(source)])
          } : desc.value !== void 0 ? desc : void 0;
        } else {
          const sources2 = sourcesMap[key];
          if (sources2) {
            if (desc.get) sources2.push(desc.get.bind(source));
            else if (desc.value !== void 0) sources2.push(() => desc.value);
          }
        }
      }
    }
    const target = {};
    const definedKeys = Object.keys(defined);
    for (let i = definedKeys.length - 1; i >= 0; i--) {
      const key = definedKeys[i], desc = defined[key];
      if (desc && desc.get) Object.defineProperty(target, key, desc);
      else target[key] = desc ? desc.value : void 0;
    }
    return target;
  }
  const memo = (fn) => createMemo(() => fn());
  function createRenderer$1({
    createElement: createElement2,
    createTextNode: createTextNode2,
    isTextNode,
    replaceText,
    insertNode: insertNode2,
    removeNode,
    setProperty,
    getParentNode,
    getFirstChild,
    getNextSibling
  }) {
    function insert2(parent, accessor, marker, initial) {
      if (marker !== void 0 && !initial) initial = [];
      if (typeof accessor !== "function") return insertExpression(parent, accessor, initial, marker);
      createRenderEffect((current) => insertExpression(parent, accessor(), current, marker), initial);
    }
    function insertExpression(parent, value, current, marker, unwrapArray) {
      while (typeof current === "function") current = current();
      if (value === current) return current;
      const t = typeof value, multi = marker !== void 0;
      if (t === "string" || t === "number") {
        if (t === "number") value = value.toString();
        if (multi) {
          let node = current[0];
          if (node && isTextNode(node)) {
            replaceText(node, value);
          } else node = createTextNode2(value);
          current = cleanChildren(parent, current, marker, node);
        } else {
          if (current !== "" && typeof current === "string") {
            replaceText(getFirstChild(parent), current = value);
          } else {
            cleanChildren(parent, current, marker, createTextNode2(value));
            current = value;
          }
        }
      } else if (value == null || t === "boolean") {
        current = cleanChildren(parent, current, marker);
      } else if (t === "function") {
        createRenderEffect(() => {
          let v = value();
          while (typeof v === "function") v = v();
          current = insertExpression(parent, v, current, marker);
        });
        return () => current;
      } else if (Array.isArray(value)) {
        const array = [];
        if (normalizeIncomingArray(array, value, unwrapArray)) {
          createRenderEffect(() => current = insertExpression(parent, array, current, marker, true));
          return () => current;
        }
        if (array.length === 0) {
          const replacement = cleanChildren(parent, current, marker);
          if (multi) return current = replacement;
        } else {
          if (Array.isArray(current)) {
            if (current.length === 0) {
              appendNodes(parent, array, marker);
            } else reconcileArrays(parent, current, array);
          } else if (current == null || current === "") {
            appendNodes(parent, array);
          } else {
            reconcileArrays(parent, multi && current || [getFirstChild(parent)], array);
          }
        }
        current = array;
      } else {
        if (Array.isArray(current)) {
          if (multi) return current = cleanChildren(parent, current, marker, value);
          cleanChildren(parent, current, null, value);
        } else if (current == null || current === "" || !getFirstChild(parent)) {
          insertNode2(parent, value);
        } else replaceNode(parent, value, getFirstChild(parent));
        current = value;
      }
      return current;
    }
    function normalizeIncomingArray(normalized, array, unwrap) {
      let dynamic = false;
      for (let i = 0, len = array.length; i < len; i++) {
        let item = array[i], t;
        if (item == null || item === true || item === false) ;
        else if (Array.isArray(item)) {
          dynamic = normalizeIncomingArray(normalized, item) || dynamic;
        } else if ((t = typeof item) === "string" || t === "number") {
          normalized.push(createTextNode2(item));
        } else if (t === "function") {
          if (unwrap) {
            while (typeof item === "function") item = item();
            dynamic = normalizeIncomingArray(normalized, Array.isArray(item) ? item : [item]) || dynamic;
          } else {
            normalized.push(item);
            dynamic = true;
          }
        } else normalized.push(item);
      }
      return dynamic;
    }
    function reconcileArrays(parentNode, a, b) {
      let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, after = getNextSibling(a[aEnd - 1]), map = null;
      while (aStart < aEnd || bStart < bEnd) {
        if (a[aStart] === b[bStart]) {
          aStart++;
          bStart++;
          continue;
        }
        while (a[aEnd - 1] === b[bEnd - 1]) {
          aEnd--;
          bEnd--;
        }
        if (aEnd === aStart) {
          const node = bEnd < bLength ? bStart ? getNextSibling(b[bStart - 1]) : b[bEnd - bStart] : after;
          while (bStart < bEnd) insertNode2(parentNode, b[bStart++], node);
        } else if (bEnd === bStart) {
          while (aStart < aEnd) {
            if (!map || !map.has(a[aStart])) removeNode(parentNode, a[aStart]);
            aStart++;
          }
        } else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
          const node = getNextSibling(a[--aEnd]);
          insertNode2(parentNode, b[bStart++], getNextSibling(a[aStart++]));
          insertNode2(parentNode, b[--bEnd], node);
          a[aEnd] = b[bEnd];
        } else {
          if (!map) {
            map = /* @__PURE__ */ new Map();
            let i = bStart;
            while (i < bEnd) map.set(b[i], i++);
          }
          const index = map.get(a[aStart]);
          if (index != null) {
            if (bStart < index && index < bEnd) {
              let i = aStart, sequence = 1, t;
              while (++i < aEnd && i < bEnd) {
                if ((t = map.get(a[i])) == null || t !== index + sequence) break;
                sequence++;
              }
              if (sequence > index - bStart) {
                const node = a[aStart];
                while (bStart < index) insertNode2(parentNode, b[bStart++], node);
              } else replaceNode(parentNode, b[bStart++], a[aStart++]);
            } else aStart++;
          } else removeNode(parentNode, a[aStart++]);
        }
      }
    }
    function cleanChildren(parent, current, marker, replacement) {
      if (marker === void 0) {
        let removed;
        while (removed = getFirstChild(parent)) removeNode(parent, removed);
        replacement && insertNode2(parent, replacement);
        return "";
      }
      const node = replacement || createTextNode2("");
      if (current.length) {
        let inserted = false;
        for (let i = current.length - 1; i >= 0; i--) {
          const el = current[i];
          if (node !== el) {
            const isParent = getParentNode(el) === parent;
            if (!inserted && !i) isParent ? replaceNode(parent, node, el) : insertNode2(parent, node, marker);
            else isParent && removeNode(parent, el);
          } else inserted = true;
        }
      } else insertNode2(parent, node, marker);
      return [node];
    }
    function appendNodes(parent, array, marker) {
      for (let i = 0, len = array.length; i < len; i++) insertNode2(parent, array[i], marker);
    }
    function replaceNode(parent, newNode, oldNode) {
      insertNode2(parent, newNode, oldNode);
      removeNode(parent, oldNode);
    }
    function spreadExpression(node, props, prevProps = {}, skipChildren) {
      props || (props = {});
      if (!skipChildren) {
        createRenderEffect(() => prevProps.children = insertExpression(node, props.children, prevProps.children));
      }
      createRenderEffect(() => props.ref && props.ref(node));
      createRenderEffect(() => {
        for (const prop in props) {
          if (prop === "children" || prop === "ref") continue;
          const value = props[prop];
          if (value === prevProps[prop]) continue;
          setProperty(node, prop, value, prevProps[prop]);
          prevProps[prop] = value;
        }
      });
      return prevProps;
    }
    return {
      render(code, element) {
        let disposer;
        createRoot((dispose) => {
          disposer = dispose;
          insert2(element, code());
        });
        return disposer;
      },
      insert: insert2,
      spread(node, accessor, skipChildren) {
        if (typeof accessor === "function") {
          createRenderEffect((current) => spreadExpression(node, accessor(), current, skipChildren));
        } else spreadExpression(node, accessor, void 0, skipChildren);
      },
      createElement: createElement2,
      createTextNode: createTextNode2,
      insertNode: insertNode2,
      setProp(node, name, value, prev) {
        setProperty(node, name, value, prev);
        return value;
      },
      mergeProps,
      effect: createRenderEffect,
      memo,
      createComponent: createComponent$1,
      use(fn, element, arg) {
        return untrack(() => fn(element, arg));
      }
    };
  }
  function createRenderer(options) {
    const renderer = createRenderer$1(options);
    renderer.mergeProps = mergeProps;
    return renderer;
  }
  let nodeCounter = 0;
  let commandWriter;
  let eventListeners = /* @__PURE__ */ new Map();
  let eventRegistry = /* @__PURE__ */ new Map();
  class VDOMNode {
    constructor(tag) {
      this.children = [];
      this.parent = null;
      this._text = "";
      this.styles = {};
      this.attributes = {};
      this.id = nodeCounter++;
      this.tag = tag;
      writeCreateNode(commandWriter, this.id, this.tag);
    }
    appendChild(child) {
      if (typeof child === "string") {
        this._text = child;
        writeSetText(commandWriter, this.id, child);
      } else {
        this.children.push(child);
        child.parent = this;
        writeAppendChild(commandWriter, this.id, child.id);
      }
    }
    insertBefore(newChild, refChild) {
      if (typeof newChild === "string") {
        this._text = newChild;
        writeSetText(commandWriter, this.id, newChild);
      } else {
        if (refChild === null || refChild === void 0) {
          this.appendChild(newChild);
        } else {
          const index = this.children.indexOf(refChild);
          if (index >= 0) {
            this.children.splice(index, 0, newChild);
            newChild.parent = this;
            writeAppendChild(commandWriter, this.id, newChild.id);
          }
        }
      }
    }
    removeChild(child) {
      const index = this.children.indexOf(child);
      if (index >= 0) {
        this.children.splice(index, 1);
        child.parent = null;
      }
    }
    /// Register event listener and send to Rust
    addEventListener(event, handler) {
      if (!eventListeners.has(this)) {
        eventListeners.set(this, /* @__PURE__ */ new Map());
      }
      const handlers = eventListeners.get(this);
      handlers.set(event, handler);
      if (!eventRegistry.has(this.id)) {
        eventRegistry.set(this.id, /* @__PURE__ */ new Map());
      }
      eventRegistry.get(this.id).set(event, handler);
      writeAddListener(commandWriter, this.id, event);
    }
    removeEventListener(event) {
      const handlers = eventListeners.get(this);
      if (handlers) {
        handlers.delete(event);
      }
    }
    get textContent() {
      return this._text;
    }
    set textContent(value) {
      this._text = value;
      writeSetText(commandWriter, this.id, value);
    }
  }
  const {
    render,
    createComponent,
    createElement,
    createTextNode,
    insertNode,
    insert,
    setProp
  } = createRenderer({
    createElement(tag) {
      const node = new VDOMNode(tag);
      return node;
    },
    createTextNode(text) {
      const node = new VDOMNode("text");
      node.textContent = text;
      return node;
    },
    replaceText(node, text) {
      node.textContent = text;
    },
    /// Set properties on nodes (attributes, styles, event listeners)
    setProperty(node, name, value) {
      if (name === "textContent" || name === "innerText") {
        node.textContent = String(value != null ? value : "");
      } else if (name === "innerHTML") {
        if (typeof globalThis.print === "function") {
          globalThis.print("[WARN] innerHTML is not supported in Alloy");
        }
      } else if (name === "style") {
        if (typeof value === "string") {
          const declarations = value.split(";");
          declarations.forEach((decl) => {
            const [key, val] = decl.split(":").map((s) => s.trim());
            if (key && val) {
              writeSetStyle(commandWriter, node.id, key, val);
              node.styles[key] = val;
            }
          });
        } else if (typeof value === "object" && value !== null) {
          Object.entries(value).forEach(([k, v]) => {
            if (v !== null && v !== void 0) {
              const strVal = String(v);
              writeSetStyle(commandWriter, node.id, k, strVal);
              node.styles[k] = strVal;
            }
          });
        }
      } else if (name === "class" || name === "className") {
        node.attributes["class"] = String(value != null ? value : "");
      } else if (name.startsWith("on")) {
        const eventName = name.slice(2).toLowerCase();
        if (typeof value === "function") {
          node.addEventListener(eventName, value);
        }
      } else {
        node.attributes[name] = String(value != null ? value : "");
        writeSetStyle(commandWriter, node.id, name, String(value != null ? value : ""));
      }
    },
    insertNode(parent, node, anchor) {
      if (typeof node === "string") {
        parent.appendChild(node);
      } else {
        parent.insertBefore(node, anchor);
      }
    },
    isTextNode(node) {
      return node instanceof VDOMNode && node.tag === "text";
    },
    removeNode(parent, node) {
      parent.removeChild(node);
    },
    getParentNode(node) {
      return node.parent;
    },
    getFirstChild(node) {
      var _a;
      return (_a = node.children[0]) != null ? _a : null;
    },
    getNextSibling(node) {
      var _a;
      const parent = node.parent;
      if (!parent) return null;
      const index = parent.children.indexOf(node);
      return (_a = parent.children[index + 1]) != null ? _a : null;
    }
  });
  function initRenderer(writer) {
    commandWriter = writer;
    nodeCounter = 0;
    eventListeners.clear();
    eventRegistry.clear();
  }
  async function flushCommands() {
    const buffer = commandWriter.flush();
    if (buffer.length > 0) {
      if (typeof globalThis[BINDING_FLUSH] === "function") {
        globalThis[BINDING_FLUSH](buffer);
      } else if (typeof globalThis.__alloy_flush === "function") {
        await globalThis.__alloy_flush(buffer);
      }
      commandWriter.reset();
    }
  }
  function setRoot(node) {
    writeSetRoot(commandWriter, node.id);
  }
  function dispatchEvents(buffer) {
    const reader = new BinaryEventReader(buffer);
    const events = reader.readAll();
    batch(() => {
      for (const event of events) {
        let eventName = "";
        switch (event.type) {
          case EventType.CLICK:
            eventName = "click";
            break;
          case EventType.MOUSE_MOVE:
            eventName = "mousemove";
            break;
          case EventType.MOUSE_DOWN:
            eventName = "mousedown";
            break;
          case EventType.MOUSE_UP:
            eventName = "mouseup";
            break;
          case EventType.KEY_DOWN:
            eventName = "keydown";
            break;
          case EventType.KEY_UP:
            eventName = "keyup";
            break;
          case EventType.WINDOW_RESIZE:
            eventName = "resize";
            break;
        }
        if (eventName) {
          const handlers = eventRegistry.get(event.targetId);
          if (handlers) {
            const handler = handlers.get(eventName);
            if (handler) {
              try {
                handler({
                  type: eventName,
                  target: { id: event.targetId },
                  ...event.data
                });
              } catch (err) {
                if (typeof globalThis.log === "function") {
                  globalThis.log(`[ERROR] Event handler failed: ${(err == null ? void 0 : err.message) || String(err)}`);
                }
              }
            }
          }
        }
      }
    });
    flushCommands();
  }
  if (typeof globalThis !== "undefined") {
    globalThis[BINDING_DISPATCH_EVENTS] = dispatchEvents;
  }
  function Counter() {
    const [count, setCount] = createSignal(0);
    const containerStyle = {
      padding: "24px",
      "font-family": 'var(--font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)',
      "max-width": "320px",
      margin: "0 auto",
      "background-color": "var(--background, #ffffff)",
      "border-radius": "var(--border-radius, 12px)",
      "box-shadow": "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)"
    };
    const headerStyle = {
      "font-size": "20px",
      "font-weight": "600",
      "margin-bottom": "16px",
      "text-align": "center",
      color: "var(--text-color, #1f2937)"
    };
    const countStyle = {
      "font-size": "48px",
      "font-weight": "700",
      "text-align": "center",
      "margin-bottom": "24px",
      color: "var(--primary-color, #3b82f6)"
    };
    const buttonGroupStyle = {
      display: "flex",
      gap: "8px",
      "justify-content": "center"
    };
    const buttonStyle = {
      padding: "8px 16px",
      "font-size": "14px",
      "font-weight": "500",
      "border-radius": "var(--border-radius, 6px)",
      border: "1px solid #e5e7eb",
      background: "#f9fafb",
      cursor: "pointer",
      transition: "all 0.2s",
      color: "var(--text-color, #374151)"
    };
    const primaryButtonStyle = {
      ...buttonStyle,
      background: "var(--primary-color, #3b82f6)",
      color: "white",
      border: "none"
    };
    return (() => {
      var _el$ = createElement("div"), _el$2 = createElement("div"), _el$4 = createElement("div"), _el$5 = createElement("div"), _el$6 = createElement("button"), _el$8 = createElement("button"), _el$0 = createElement("button");
      insertNode(_el$, _el$2);
      insertNode(_el$, _el$4);
      insertNode(_el$, _el$5);
      setProp(_el$, "style", containerStyle);
      insertNode(_el$2, createTextNode(`Activity Counter`));
      setProp(_el$2, "style", headerStyle);
      setProp(_el$4, "style", countStyle);
      insert(_el$4, count);
      insertNode(_el$5, _el$6);
      insertNode(_el$5, _el$8);
      insertNode(_el$5, _el$0);
      setProp(_el$5, "style", buttonGroupStyle);
      insertNode(_el$6, createTextNode(`-1`));
      setProp(_el$6, "style", buttonStyle);
      setProp(_el$6, "onClick", () => setCount((c) => c - 1));
      insertNode(_el$8, createTextNode(`Reset`));
      setProp(_el$8, "style", buttonStyle);
      setProp(_el$8, "onClick", () => setCount(0));
      insertNode(_el$0, createTextNode(`+1`));
      setProp(_el$0, "style", primaryButtonStyle);
      setProp(_el$0, "onClick", () => setCount((c) => c + 1));
      return _el$;
    })();
  }
  async function main() {
    try {
      const writer = new BinaryCommandWriter();
      initRenderer(writer);
      const rootNode = new VDOMNode("div");
      render(() => createComponent(Counter, {}), rootNode);
      setRoot(rootNode);
      await flushCommands();
      log("Counter app initialized!");
    } catch (err) {
      const errorMsg = (err == null ? void 0 : err.message) || String(err);
      log("ERROR:", errorMsg);
    }
  }
  if (typeof globalThis !== "undefined") {
    globalThis.__alloy_init_app = main;
  }
  main();
})();
