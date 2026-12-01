/**
 * Checks the card's Stop-button and Assist-row styling.
 *
 * The card is a plain browser script (no module exports), so this test reads the
 * source, asserts the new CSS rules/variables are present, then renders the card
 * with a minimal DOM harness and checks the Stop button actually gets the
 * `vb-btn stop` class.
 *
 * Run with: node tests/test_card_styles.mjs
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cardPath = join(
  here,
  "..",
  "custom_components",
  "voice_broadcast",
  "www",
  "voice-broadcast-card.js"
);
const source = readFileSync(cardPath, "utf8");

// --- 1. The style string carries the new rules and custom properties ------

const start = source.indexOf("const CARD_STYLES =");
const tick = String.fromCharCode(96);
const open = source.indexOf(tick, start);
const close = source.indexOf(tick, open + 1);
assert.ok(start >= 0 && open > start && close > open, "CARD_STYLES template literal not found");
const css = source.slice(open + 1, close);

for (const needle of [
  ".vb-btn.stop",
  "--vb-stop-background",
  "#ff9800",
  "--vb-stop-color",
  "#1f1f1f",
  "font-weight: 500",
  ".vb-btn.stop:not(:disabled):hover",
  "--vb-assist-background",
  "#c8e6c9",
  "--vb-assist-border",
  "#81c784",
  "--vb-assist-color",
  "#1b5e20",
  "--vb-assist-icon-color",
  "#2e7d32",
  ".vb-assist:active",
]) {
  assert.ok(css.includes(needle), `CARD_STYLES must contain ${needle}`);
}

// --- 2. The Assist overlay stays invisible and full-bleed -----------------

assert.ok(
  css.includes(
    ".vb-assist > .vb-assist-hit { position: absolute; inset: 0; opacity: 0; display: block; }"
  ),
  "the invisible official button overlay must stay unchanged"
);
assert.ok(css.includes("overflow: hidden"), "Assist row must keep overflow: hidden");

// --- 3. The DOM code uses the modifier class only on Stop -----------------

assert.ok(
  source.includes('el("button", "vb-btn stop")'),
  "the Stop button must be created with the vb-btn stop class"
);
assert.ok(
  source.includes('el("button", "vb-btn primary grow")'),
  "the Send button must stay unchanged"
);

// --- 4. Rendering puts the class on the actual element --------------------

class FakeStyle {
  constructor() {
    this.properties = {};
  }

  setProperty(name, value) {
    this.properties[name] = value;
  }
}

class FakeElement {
  constructor(tag = "div") {
    this.tagName = tag;
    this.style = new FakeStyle();
    this.className = "";
    this.textContent = "";
    this.children = [];
    this.disabled = false;
    this.type = "";
    this.value = "";
    this.checked = false;
    this.attributes = {};
    this._innerHTML = "";
  }

  attachShadow() {
    this.shadowRoot = new FakeElement("#shadow-root");
    return this.shadowRoot;
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  addEventListener() {}

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  removeAttribute(name) {
    delete this.attributes[name];
  }

  get classList() {
    const host = this;
    const tokens = () => host.className.split(/\s+/).filter(Boolean);
    return {
      add(...names) {
        const set = new Set(tokens());
        names.forEach((name) => set.add(name));
        host.className = [...set].join(" ");
      },
      remove(...names) {
        const set = new Set(tokens());
        names.forEach((name) => set.delete(name));
        host.className = [...set].join(" ");
      },
      toggle(name, force) {
        const set = new Set(tokens());
        const has = set.has(name);
        const want = force === undefined ? !has : Boolean(force);
        if (want) {
          set.add(name);
        } else {
          set.delete(name);
        }
        host.className = [...set].join(" ");
        return want;
      },
      contains(name) {
        return tokens().includes(name);
      },
    };
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(value) {
    this._innerHTML = value;
    if (value === "") this.children = [];
  }

  querySelector(selector) {
    const matches = (element) => {
      if (selector.startsWith(".")) {
        return element.className.split(/\s+/).includes(selector.slice(1));
      }
      return element.tagName === selector;
    };
    const walk = (element) => {
      for (const child of element.children || []) {
        if (matches(child)) return child;
        const found = walk(child);
        if (found) return found;
      }
      return null;
    };
    return walk(this);
  }
}

const defined = new Map();
globalThis.HTMLElement = FakeElement;
globalThis.customElements = {
  define: (name, klass) => defined.set(name, klass),
};
globalThis.window = {
  loadCardHelpers: async () => ({
    createCardElement: async () => ({ hass: null, classList: { add() {} } }),
  }),
};
globalThis.document = {
  createElement: (tag) => new FakeElement(tag),
  createTextNode: (text) => {
    const node = new FakeElement("#text");
    node.textContent = text;
    return node;
  },
};

// The card logs its version on load; keep test output clean.
const realInfo = console.info;
console.info = () => {};

// eslint-disable-next-line no-new-func
new Function(source)();

const Card = defined.get("voice-broadcast-card");
assert.ok(Card, "voice-broadcast-card must be registered");

const hass = {
  language: "en",
  devices: { dev: { name: "Voice Broadcast" } },
  entities: {
    "switch.voice_broadcast_loa": {
      entity_id: "switch.voice_broadcast_loa",
      platform: "voice_broadcast",
      translation_key: "speaker",
      device_id: "dev",
    },
    "number.voice_broadcast_volume": {
      entity_id: "number.voice_broadcast_volume",
      platform: "voice_broadcast",
      translation_key: "volume",
      device_id: "dev",
    },
    "text.voice_broadcast_message": {
      entity_id: "text.voice_broadcast_message",
      platform: "voice_broadcast",
      translation_key: "message",
      device_id: "dev",
    },
    "button.voice_broadcast_speak": {
      entity_id: "button.voice_broadcast_speak",
      platform: "voice_broadcast",
      translation_key: "speak",
      device_id: "dev",
    },
    "button.voice_broadcast_stop": {
      entity_id: "button.voice_broadcast_stop",
      platform: "voice_broadcast",
      translation_key: "stop",
      device_id: "dev",
    },
    "button.voice_broadcast_select_all": {
      entity_id: "button.voice_broadcast_select_all",
      platform: "voice_broadcast",
      translation_key: "select_all",
      device_id: "dev",
    },
    "button.voice_broadcast_select_none": {
      entity_id: "button.voice_broadcast_select_none",
      platform: "voice_broadcast",
      translation_key: "select_none",
      device_id: "dev",
    },
  },
  states: {
    "switch.voice_broadcast_loa": {
      state: "on",
      attributes: { friendly_name: "Voice Broadcast Loa" },
    },
    "number.voice_broadcast_volume": {
      state: "40",
      attributes: { min: 0, max: 100, step: 1 },
    },
    "text.voice_broadcast_message": { state: "", attributes: { max: 255 } },
  },
  fetchWithAuth: async () => ({ ok: false, json: async () => ({}) }),
  callService: async () => {},
};

const card = new Card();
card._hass = hass;
card._config = {
  show_volume: true,
  show_message: true,
  show_assist: false,
  show_select_buttons: true,
};
await card._rebuild();

function collect(element, out = []) {
  for (const child of element.children || []) {
    out.push(child);
    collect(child, out);
  }
  return out;
}

const nodes = collect(card.shadowRoot);
const classes = (node) => node.className.split(/\s+/).filter(Boolean);
const stop = nodes.find(
  (node) => node.tagName === "button" && classes(node).includes("stop")
);

assert.ok(stop, "a Stop button element must be rendered");
assert.ok(classes(stop).includes("vb-btn"), "Stop button must keep the vb-btn class");
assert.ok(classes(stop).includes("stop"), "Stop button must get the stop class");

console.info = realInfo;
console.log("card style checks passed");
