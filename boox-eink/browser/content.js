// Runs on every page. Works out what each element looks like, then swaps
// shadows, gradients, grays and see-through layers for clean solid equivalents.
"use strict";
const api = globalThis.browser ?? globalThis.chrome;
const root = document.documentElement;
const EINK_SCREEN = matchMedia("(min-device-aspect-ratio: 17/10) and (max-device-aspect-ratio: 18/10)"); // the BOOX is 16:9 (scaling can round it), the laptop 16:10
const MARKS = ["bg", "fg", "flat", "line", "edge", "solid", "cliptext", "light", "ondark", "fade"].map((m) => `data-eink-${m}`);
const SKIP = new Set(["SCRIPT", "STYLE", "LINK", "META", "HEAD", "TITLE", "NOSCRIPT", "BR", "VIDEO", "CANVAS", "PICTURE", "SOURCE", "IFRAME"]);
let host = location.hostname;
try { host = top.location.hostname; } catch { try { host = new URL(document.referrer).hostname || host; } catch { /* keep own */ } }

const parse = (c) => {
  const m = c.match(/^rgba?\(([\d.]+),?\s*([\d.]+),?\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\)/);
  return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
};
const light = (c) => (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
const spread = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
const css = (c) => `rgb(${Math.round(c.r)} ${Math.round(c.g)} ${Math.round(c.b)})`;
const WHITE = { r: 255, g: 255, b: 255, a: 1 }, BLACK = { r: 0, g: 0, b: 0, a: 1 };
const isGray = (c) => spread(c) < 42;

function cleanBackground(c) {
  if (!isGray(c)) return c;
  const l = light(c);
  return l >= 0.68 ? WHITE : l <= 0.4 ? BLACK : c;
}

function cleanText(c, back) {
  const onLight = light(back) > 0.5;
  if (isGray(c)) return onLight ? BLACK : WHITE;
  // Keep the hue but push it far enough from the background to read.
  const out = { ...c };
  for (let i = 0; i < 12 && Math.abs(light(out) - light(back)) < 0.45; i++) {
    for (const k of ["r", "g", "b"]) out[k] = onLight ? out[k] * 0.85 : out[k] + (255 - out[k]) * 0.2;
  }
  return out;
}

function gradientColor(image) {
  const stops = [...image.matchAll(/rgba?\([^)]*\)/g)].map((m) => parse(m[0])).filter((c) => c && c.a > 0.5);
  if (!stops.length) return null;
  const sum = stops.reduce((t, c) => ({ r: t.r + c.r, g: t.g + c.g, b: t.b + c.b }), { r: 0, g: 0, b: 0 });
  return { r: sum.r / stops.length, g: sum.g / stops.length, b: sum.b / stops.length, a: 1 };
}

let mode = "off";
const backs = new WeakMap(); // cleaned background behind each element's content; null means a picture
const owns = new WeakMap(); // how light the page itself made that background; null means a picture
const isPicture = (el) => el.tagName === "IMG" || el instanceof SVGElement;
const over = (c, back) => ({ r: c.r * c.a + back.r * (1 - c.a), g: c.g * c.a + back.g * (1 - c.a), b: c.b * c.a + back.b * (1 - c.a), a: 1 });

function look(el) {
  const marks = {}, vars = {}, parent = el.parentElement, bw = mode === "bw";
  const behind = parent && backs.has(parent) ? backs.get(parent) : WHITE;
  let back = behind, own = parent && owns.has(parent) ? owns.get(parent) : 1;
  if (isPicture(el)) { // a logo made for a dark bar needs its dark bar
    if (own !== null && own < 0.4) marks.ondark = "";
    return { el, marks, vars };
  }

  const s = getComputedStyle(el), image = s.backgroundImage, picture = image.includes("url(");
  const small = () => el.offsetWidth * el.offsetHeight < innerWidth * innerHeight * 0.25;
  if (s.backgroundClip === "text" || s.webkitBackgroundClip === "text") {
    marks.cliptext = "";
  } else {
    const bg = parse(s.backgroundColor);
    let paint = bg && bg.a > 0.02 ? bg : null;
    if (image.includes("gradient(") && !picture) {
      marks.flat = "";
      paint = gradientColor(image) ?? paint;
    }
    if (paint && [s.maskImage, s.webkitMaskImage].some((m) => m && m !== "none")) {
      vars.bg = bw ? "#000" : css(cleanText({ ...paint, a: 1 }, behind ?? WHITE)); // an icon drawn with its background
    } else if (paint && paint.a < 0.6 && isGray(paint)) {
      if (paint.a >= 0.2 && light(paint) < 0.4 && small()) {
        own = null; // the shade under a photo caption: leave it
      } else {
        vars.bg = "transparent"; // faint tints and page dimmers
        // A small tinted box is usually "selected" or a button: outline it instead.
        if (paint.a > 0.04 && small()) marks.edge = "";
      }
    } else if (paint) {
      const solid = over(paint, behind ?? WHITE);
      own = light(solid);
      back = bw ? WHITE : cleanBackground(solid);
      vars.bg = css(back);
      // A tinted or dark box that turned white needs an outline to stay visible.
      if (behind && back === WHITE && light(behind) === 1 && 1 - own > 0.025 && el !== document.body && parent !== root) marks.edge = "";
    } else if (picture && el.offsetWidth > 200 && el.offsetHeight > 80) {
      back = own = null;
    }
    if (vars.bg) marks.bg = "";
  }
  backs.set(el, back);
  owns.set(el, own);

  const fg = parse(s.color);
  // White text on what looks like white can only be sitting on a photo: keep it white.
  if (fg && light(fg) > 0.85 && (own === null || own > 0.85)) marks.light = "";
  else if (!bw && back && fg && fg.a > 0.05) { vars.fg = css(cleanText(fg, back)); marks.fg = ""; }

  const outline = s.boxShadow !== "none" && !s.boxShadow.includes("inset") && !/^rgba?\([^)]*[,/]\s*0\)/.test(s.boxShadow);
  if (s.boxShadow !== "none") marks.line = outline ? "outline" : "none";
  if (outline || marks.edge !== undefined) vars.edge = !bw && behind && light(behind) < 0.5 ? "#fff" : "#000";

  const sides = ["Top", "Right", "Bottom", "Left"].filter((k) => parseFloat(s[`border${k}Width`]) > 0).map((k) => parse(s[`border${k}Color`]) ?? BLACK);
  // See-through sides mean a spacer or an arrow drawn with borders: leave those.
  if (sides.length && back && sides.every((c) => c.a > 0.02 && (bw || isGray(c)))) { vars.line = light(back) > 0.5 ? "#000" : "#fff"; marks.solid = ""; }
  return { el, marks, vars };
}

function clean(els) {
  // Read every element as the page made it, without our changes, then write.
  for (const el of els) for (const m of MARKS) el.removeAttribute(m);
  const fades = els.map((el) => !isPicture(el) && /[1-9]/.test(getComputedStyle(el).transitionDuration));
  for (const el of els) el.setAttribute("data-eink-probe", "");
  if (mode === "bw") root.setAttribute("data-eink", "measure");
  let looks = [];
  try { looks = els.map(look); } finally { root.setAttribute("data-eink", mode); }
  looks.forEach(({ marks }, i) => { if (fades[i]) marks.fade = ""; });
  for (const { el, marks, vars } of looks) {
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(`--eink-${k}`, v);
    for (const [k, v] of Object.entries(marks)) el.setAttribute(`data-eink-${k}`, v);
  }
  for (const el of els) el.removeAttribute("data-eink-probe");
}

// Takes our marks off again, so they can't end up in something you write.
function strip(el) {
  for (const n of [el, ...el.querySelectorAll("*")]) {
    queue.delete(n);
    for (const m of MARKS) n.removeAttribute(m);
    for (const k of ["bg", "fg", "line", "edge"]) n.style?.removeProperty(`--eink-${k}`);
    if (n.getAttribute("style") === "") n.removeAttribute("style");
  }
}

const queue = new Set();
let timer = 0;
function add(node) {
  if (node.nodeType !== 1 || SKIP.has(node.tagName) || node.isContentEditable || document.designMode === "on") return;
  if (isPicture(node)) { if (mode === "bw") queue.add(node); return; }
  queue.add(node);
  for (const el of node.children) add(el);
}
function drain() {
  timer = 0;
  if (mode === "off") return queue.clear();
  const start = performance.now();
  while (queue.size && performance.now() - start < 12) {
    const batch = [];
    for (const el of queue) { queue.delete(el); if (el.isConnected) batch.push(el); if (batch.length >= (mode === "bw" ? 3000 : 150)) break; }
    clean(batch);
  }
  if (queue.size) schedule();
}
function schedule() { timer ||= setTimeout(drain, 16); }

const observer = new MutationObserver((changes) => {
  for (const c of changes) {
    if (c.type === "childList") c.addedNodes.forEach(add);
    else if (c.attributeName === "contenteditable") c.target.isContentEditable ? strip(c.target) : add(c.target);
    else if (c.attributeName !== "style") add(c.target);
    // The page replaced the whole style attribute and wiped our colors: redo it.
    else if (c.target.hasAttribute("data-eink-bg") && !c.target.style.getPropertyValue("--eink-bg")) add(c.target);
    else if (c.target.hasAttribute("data-eink-fg") && !c.target.style.getPropertyValue("--eink-fg")) add(c.target);
  }
  if (queue.size) schedule();
});

function setMode(next) {
  if (next === mode) return;
  mode = next;
  observer.disconnect();
  queue.clear();
  if (mode === "off") root.removeAttribute("data-eink"); else root.setAttribute("data-eink", mode);
  if (mode !== "off") {
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "aria-selected", "aria-expanded", "contenteditable"] });
    add(root);
    schedule();
  }
}

let settings = { sites: {}, everyScreen: false };
const apply = () => setMode(settings.everyScreen || EINK_SCREEN.matches ? settings.sites[host] ?? "clean" : "off");
apply();
api.storage.local.get(settings).then((s) => { settings = s; apply(); });
api.storage.onChanged.addListener((changes) => {
  for (const k of Object.keys(changes)) settings[k] = changes[k].newValue ?? (k === "sites" ? {} : false);
  apply();
});
EINK_SCREEN.addEventListener("change", apply); // follows the window between screens
addEventListener("load", () => { if (mode !== "off") { add(root); schedule(); } });
