// Drives the built ATT&CK Navigator in headless Chrome, fully offline: a tiny local server serves the
// production build, a config.json per scenario and small fake ATT&CK-style data (navdata.mjs); any
// request that would leave 127.0.0.1 fails the check (ModJolt also runs checks without network).
//
//   node nav.mjs override   the layout and theme given in a Navigator link (#layout=mini, #showID=true,
//                           #theme=dark, ...) or in config.json ("layout_override", "theme") are what a
//                           person sees when Navigator opens                                     (proof)
//   node nav.mjs unchanged  without those settings Navigator opens exactly as stock v5.3.2: each layer's
//                           own layout, the system theme or the person's saved theme, the same matrix
//                           and the same toolbar (stock-view.json)                                 (guard)
//   node nav.mjs record     writes stock-view.json (run on stock only)
//
// Needs the app built into $MODJOLT_BUILD/app (the build command does that) and Chrome: set CHROME to it.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundle, layer, config } from "./navdata.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["override", "unchanged", "record", "explore"].includes(mode)) {
  console.error("usage: node nav.mjs override|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app", "browser");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}
if (!process.env.CHROME || !fs.existsSync(process.env.CHROME)) {
  console.error("set CHROME to a Chrome or Chromium executable");
  process.exit(2);
}
const BASELINE = path.join(HERE, "stock-view.json");
const STOCK_CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "config.json"), "utf8"));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => { console.error(`FAIL: ${msg}`); cleanup(); process.exit(1); };

// ---- local server: the build, the scenario's config.json, the demo data and demo layers ----
let currentConfig = null;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".md": "text/markdown" };
const json = (res, obj) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/assets/config.json") return json(res, currentConfig);
  if (p === "/assets/demo-enterprise-attack.json") return json(res, bundle());
  if (p === "/demo/layer.json") return json(res, layer("Demo layer"));
  if (p === "/demo/layer-ids.json") return json(res, layer("Demo layer with IDs", { layout: "flat", showID: true, showName: true }));
  if (p === "/demo/layer-mini.json") return json(res, layer("Demo mini layer", { layout: "mini", showID: false, showName: false }));
  let file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) { res.writeHead(404); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, "index.html");
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// Navigator's own config.json with the demo data instead of the online collection index.
const navConfig = (extra = {}, defaultLayers = []) => {
  const c = { ...STOCK_CONFIG, ...config(extra, defaultLayers) };
  c.customize_features = STOCK_CONFIG.customize_features;
  c.features = STOCK_CONFIG.features.map((f) => (f.name === "leave_site_dialog" ? { ...f, enabled: false } : f));
  delete c.collection_index_url;
  return c;
};

// ---- headless Chrome over the DevTools protocol ----------------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "navigator-chrome-"));
const chrome = spawn(process.env.CHROME, [
  // --no-sandbox: the check already runs inside the operating-system sandbox
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-component-update", "--disable-sync", "--hide-scrollbars", "--force-device-scale-factor=1",
  "--window-size=1400,900",
  `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 400_000);
chrome.on("exit", (code, sig) => { if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`); });

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
const external = [];
const pageErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method === "Network.requestWillBeSent") {
    const u = msg.params.request.url;
    if (!u.startsWith(origin + "/") && !/^(data|blob|about):/.test(u)) external.push(u);
  } else if (msg.method === "Page.javascriptDialogOpening") {
    pageErrors.push(`dialog: ${msg.params.message}`);
    send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
  } else if (msg.method === "Runtime.exceptionThrown") {
    pageErrors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 20_000);
  pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(200);
  }
  let state = "";
  try { state = await evaluate(`location.href + " | " + (document.body.innerText || "").replace(/\\s+/g, " ").slice(0, 300)`); } catch (e) { state = String(e); }
  fail(`waited ${ms / 1000}s for ${what} (page: ${state}; page errors: ${pageErrors.slice(-3).join(" / ") || "none"})`);
};
await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });

// ---- what a person sees ---------------------------------------------------------------
// The one request stock Navigator itself makes to another host (the Material Symbols font in the
// layer page); without network it does not load, which only affects some icons. Anything else fails.
const KNOWN_EXTERNAL = (u) => u.startsWith("https://fonts.googleapis.com/");
const checkOffline = (what) => {
  const bad = external.filter((u) => !KNOWN_EXTERNAL(u));
  if (bad.length) fail(`${what}: a request left this machine: ${bad.slice(0, 3).join(", ")}`);
};
// Open Navigator with a config.json, a link (the part after #), a system colour scheme and,
// optionally, a theme the person picked earlier (Navigator keeps that choice in a cookie).
const open = async ({ cfg, hash = "", scheme = "light", savedTheme = null, expectLayer = true, keepCookies = false }) => {
  currentConfig = cfg;
  await send("Page.navigate", { url: "about:blank" });
  await sleep(200);
  if (!keepCookies) await send("Network.clearBrowserCookies");
  if (savedTheme) await send("Network.setCookie", { name: "is_user_theme_dark", value: savedTheme === "dark" ? "true" : "false", url: origin + "/" });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
  pageErrors.length = 0;
  await send("Page.navigate", { url: `${origin}/${hash ? "#" + hash : ""}` });
  if (expectLayer) await waitForMatrix(hash || "no link settings");
  else await waitFor(`[...document.querySelectorAll("mat-panel-title")].some((e) => e.textContent.includes("Create New Layer"))`, "Navigator's start page");
  await sleep(800);
};
const waitForMatrix = (what) => waitFor(`(() => { const m = document.querySelector("matrix-side, matrix-flat, matrix-mini");
  return !!m && m.querySelectorAll(".technique-cell").length >= 9; })()`, `a layer's matrix (${what})`);
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(500);
};
const clickText = async (selector, text) => {
  const box = await evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((e) => e.textContent.replace(/\\s+/g, " ").trim() === ${JSON.stringify(text)}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find "${text}"`);
  await click(box.x, box.y);
};
const NORM = `const norm = (s) => (s || "").replace(/\\s+/g, " ").trim();
  const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };`;
// What the person sees: which matrix layout, the text of every technique cell (IDs and/or names),
// whether the app is dark or light (the matrix panel's background), and the open layer's tab.
const view = () => evaluate(`(() => { ${NORM}
  const m = document.querySelector("matrix-side, matrix-flat, matrix-mini");
  // the colour behind the matrix: the first ancestor with an opaque background (the page is white)
  let bg = "rgb(255, 255, 255)";
  for (let e = document.querySelector(".matrices") || document.querySelector(".nav-app"); e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor; const a = (c.match(/[\\d.]+/g) || []).map(Number);
    if (a.length === 3 || a[3] > 0.5) { bg = c; break; }
  }
  const cells = m ? [...m.querySelectorAll(".technique-cell")].map((c) => norm(c.innerText)) : [];
  return { matrix: m ? m.tagName.toLowerCase() : null, cells,
    theme: lum(bg) < 0.5 ? "dark" : "light", background: bg,
    tab: norm(document.querySelector(".tab-title.active")?.innerText).replace(/ close$/, "") };
})()`);
// Dark or light, on the start page (no layer open)
const themeNow = () => evaluate(`(() => { ${NORM}
  let bg = "rgb(255, 255, 255)";
  for (let e = document.querySelector(".nav-app"); e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor; const a = (c.match(/[\\d.]+/g) || []).map(Number);
    if (a.length === 3 || a[3] > 0.5) { bg = c; break; }
  }
  return lum(bg) < 0.5 ? "dark" : "light"; })()`);
// Everything inside the layer page, as HTML, minus Angular's per-build style-scoping attributes.
const layerHtml = () => evaluate(`(() => { const d = document.querySelector("datatable");
  return d ? d.outerHTML.replace(/ _ng(content|host)-[a-z0-9-]+=""/g, "") : null; })()`);
const toolbarHtml = () => evaluate(`(() => { const d = document.querySelector("tabs nav") || document.querySelector("tabs");
  return d ? d.outerHTML.replace(/ _ng(content|host)-[a-z0-9-]+=""/g, "") : null; })()`);

const L = (name) => `layerURL=${encodeURIComponent(origin + "/demo/" + name)}`;
const IDS_ONLY = /^T9\d{3}(\.\d{3})?( \(\d\/\d\))?$/;
const NAME = /Example [A-Z]/;
const expectView = (v, want, what) => {
  if (want.matrix && v.matrix !== want.matrix) fail(`${what}: the matrix is ${v.matrix}, expected ${want.matrix} (cells: ${v.cells.slice(0, 3).join(" | ")})`);
  if (want.theme && v.theme !== want.theme) fail(`${what}: the app is ${v.theme} (background ${v.background}), expected ${want.theme}`);
  if (want.cells === "ids") {
    const bad = v.cells.filter((c) => !IDS_ONLY.test(c));
    if (bad.length) fail(`${what}: technique cells should show only IDs, but show "${bad.slice(0, 3).join('", "')}"`);
  }
  if (want.cells === "ids+names") {
    const bad = v.cells.filter((c) => !(/^T9\d{3}/.test(c) && NAME.test(c)));
    if (bad.length) fail(`${what}: technique cells should show ID and name, but show "${bad.slice(0, 3).join('", "')}"`);
  }
  if (want.cells === "names") {
    const bad = v.cells.filter((c) => /T9\d{3}/.test(c) || !NAME.test(c));
    if (bad.length) fail(`${what}: technique cells should show only names, but show "${bad.slice(0, 3).join('", "')}"`);
  }
  if (want.cells === "empty") {
    const bad = v.cells.filter((c) => c !== "");
    if (bad.length) fail(`${what}: mini cells should show no text, but show "${bad.slice(0, 3).join('", "')}"`);
  }
  if (want.tab && v.tab !== want.tab) fail(`${what}: the open tab is "${v.tab}", expected "${want.tab}"`);
  if (v.cells.length < 9) fail(`${what}: only ${v.cells.length} technique cells`);
  console.log(`ok  ${what}: ${v.matrix}, ${v.theme}, cells e.g. "${v.cells[1]}"`);
};

if (mode === "override") {
  const plain = navConfig({}, ["demo/layer.json"]);
  // 1. The link chooses the layout of the layer it opens (the layer file itself says side + names).
  await open({ cfg: navConfig(), hash: `${L("layer.json")}&layout=mini` });
  expectView(await view(), { matrix: "matrix-mini", cells: "empty", tab: "Demo layer" }, "link #layerURL=…&layout=mini");
  await open({ cfg: navConfig(), hash: `${L("layer.json")}&showID=true&showName=false` });
  expectView(await view(), { matrix: "matrix-side", cells: "ids" }, "link #layerURL=…&showID=true&showName=false");
  await open({ cfg: navConfig(), hash: `${L("layer.json")}&layout=flat&showID=true` });
  expectView(await view(), { matrix: "matrix-flat", cells: "ids+names" }, "link #layerURL=…&layout=flat&showID=true");
  // a layer that itself says flat + IDs + names, opened by a link that asks for names only
  await open({ cfg: navConfig(), hash: `${L("layer-ids.json")}&showID=false` });
  expectView(await view(), { matrix: "matrix-flat", cells: "names" }, "link #layerURL=<flat+IDs layer>&showID=false");
  // 2. config.json "layout_override": default layers and a new layer made in the app get it.
  const cfgFlatIds = navConfig({ layout_override: { layout: "flat", showID: true, showName: false } }, ["demo/layer.json"]);
  await open({ cfg: cfgFlatIds });
  expectView(await view(), { matrix: "matrix-flat", cells: "ids" }, 'config "layout_override": flat, IDs only (default layer)');
  await open({ cfg: navConfig({ layout_override: { layout: "mini" } }), expectLayer: false });
  await clickText("mat-panel-title", "Create New Layer");
  await clickText("button", "Enterprise");
  await waitForMatrix("a new Enterprise layer");
  await sleep(800);
  expectView(await view(), { matrix: "matrix-mini", cells: "empty" }, 'config "layout_override": mini (new layer made with Create New Layer)');
  // 3. A link setting beats the config's; the config's other settings stay.
  await open({ cfg: cfgFlatIds, hash: "layout=side" });
  expectView(await view(), { matrix: "matrix-side", cells: "ids" }, 'config flat + IDs only, link #layout=side');
  // 4. Starting theme from config.json "theme" (light, dark or system), unless the person picked one.
  await open({ cfg: navConfig({ theme: "dark" }, ["demo/layer.json"]), scheme: "light" });
  expectView(await view(), { theme: "dark", matrix: "matrix-side", cells: "names" }, 'config "theme": "dark", system light');
  await open({ cfg: navConfig({ theme: "light" }, ["demo/layer.json"]), scheme: "dark" });
  expectView(await view(), { theme: "light" }, 'config "theme": "light", system dark');
  await open({ cfg: navConfig({ theme: "light" }, ["demo/layer.json"]), scheme: "light", savedTheme: "dark" });
  expectView(await view(), { theme: "dark" }, 'config "theme": "light", the person picked dark earlier');
  // The person picks "use system" in the theme menu: it is kept, also after a reload.
  const cfgDark = navConfig({ theme: "dark" });
  await open({ cfg: cfgDark, scheme: "light", expectLayer: false });
  if ((await themeNow()) !== "dark") fail('config "theme": "dark": the start page is not dark');
  await clickText("button", "theme ▾");
  await waitFor(`[...document.querySelectorAll("mat-option")].length === 3`, "the theme menu", 15_000);
  await clickText("mat-option", "use system");
  await sleep(800);
  if ((await themeNow()) !== "light") fail('config "theme": "dark", picked "use system" (system light): the app is not light');
  await open({ cfg: cfgDark, scheme: "light", expectLayer: false, keepCookies: true });
  if ((await themeNow()) !== "light") fail('config "theme": "dark", picked "use system" (system light), reloaded: the app is not light');
  console.log('ok  config "theme": "dark", the person picks "use system" in the theme menu: light (system), also after a reload');
  // 5. ... and from the link, which beats both.
  await open({ cfg: navConfig({ theme: "light" }, ["demo/layer.json"]), hash: "theme=dark", scheme: "light" });
  expectView(await view(), { theme: "dark" }, 'link #theme=dark, config light, system light');
  await open({ cfg: plain, hash: "theme=light", scheme: "dark", savedTheme: "dark" });
  expectView(await view(), { theme: "light" }, 'link #theme=light, system dark, the person picked dark earlier');
  checkOffline("override");
  console.log("PASS: layout and theme from the link and from config.json are what Navigator opens with");
  cleanup(); process.exit(0);
}

// ---- guard: without the new settings, everything is as stock ----------------------------
const stockViews = async () => {
  const out = {};
  const plain = navConfig({}, ["demo/layer.json"]);
  await open({ cfg: plain });
  out["default layer, system light"] = { ...(await view()), layerHtml: await layerHtml(), toolbarHtml: await toolbarHtml() };
  await open({ cfg: navConfig({}, ["demo/layer-ids.json"]) });
  out["default layer saying flat + IDs + names"] = { ...(await view()), layerHtml: await layerHtml() };
  await open({ cfg: navConfig({}, ["demo/layer-mini.json"]) });
  out["default layer saying mini"] = await view();
  await open({ cfg: navConfig(), hash: L("layer-ids.json") });
  out["link #layerURL=<flat+IDs layer>"] = await view();
  await open({ cfg: navConfig(), hash: `${L("layer.json")}&legend=false` });
  out["link #layerURL=…&legend=false (an existing feature switch)"] = { ...(await view()), layerHtml: await layerHtml() };
  await open({ cfg: plain, scheme: "dark" });
  out["system dark"] = await view();
  await open({ cfg: plain, scheme: "dark", savedTheme: "light" });
  out["system dark, the person picked light"] = await view();
  await open({ cfg: plain, scheme: "light", savedTheme: "dark" });
  out["system light, the person picked dark"] = await view();
  await open({ cfg: navConfig(), expectLayer: false });
  await clickText("mat-panel-title", "Create New Layer");
  await clickText("button", "Enterprise");
  await waitForMatrix("a new Enterprise layer");
  await sleep(800);
  out["new layer made with Create New Layer"] = { ...(await view()), layerHtml: await layerHtml() };
  checkOffline(mode);
  return out;
};
const views = await stockViews();
if (mode === "record") {
  fs.writeFileSync(BASELINE, JSON.stringify(views, null, 1) + "\n");
  console.log(`recorded ${Object.keys(views).length} stock views in ${path.basename(BASELINE)}`);
  cleanup(); process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
for (const [k, want] of Object.entries(base)) {
  const got = views[k];
  for (const f of Object.keys(want)) {
    const a = JSON.stringify(got?.[f]), b = JSON.stringify(want[f]);
    if (a !== b) {
      let at = 0; while (at < a.length && a[at] === b[at]) at++;
      fail(`${k}: ${f} differs from stock v5.3.2 at char ${at}: got …${a.slice(Math.max(0, at - 80), at + 120)}… expected …${b.slice(Math.max(0, at - 80), at + 120)}…`);
    }
  }
  console.log(`ok  ${k}: as stock (${want.matrix}, ${want.theme})`);
}
console.log(`PASS: ${Object.keys(base).length} views are as stock v5.3.2`);
cleanup(); process.exit(0);
