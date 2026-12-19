// Starts the built VS Code's own web server with a throwaway profile and opens a file in headless Chrome. The file
// has trailing spaces on line 1 and spaces inside line 2. The check counts the whitespace marks the editor draws on
// each line, before and after selecting line 2 with the keyboard.
//
//   node whitespace.mjs stock  "editor.renderWhitespace": "trailing": line 1 shows its 3 trailing spaces, line 2 none,
//                              also when selected  (guard)
//   node whitespace.mjs svg    "selectionAndTrailing" (whitespace drawn by the default SVG overlay): line 1 shows its
//                              3 trailing spaces; once line 2 is selected, its 6 inner spaces too  (proof)
//   node whitespace.mjs dom    the same with "editor.experimentalWhitespaceRendering": "off" (whitespace drawn in the
//                              text)  (proof)
//   node whitespace.mjs live   "selection", then "selectionAndTrailing" set while the file is open: the trailing
//                              spaces of line 1 appear at once  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "svg", "dom", "live"].includes(mode)) {
  console.error("usage: node whitespace.mjs stock|svg|dom|live");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "sw-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "sw-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "sw-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
  "security.workspace.trust.enabled": false, "window.title": "ws ${activeEditorShort}", "files.trimTrailingWhitespace": false,
};
const MODE_SETTINGS = {
  stock: { "editor.renderWhitespace": "trailing" },
  svg: { "editor.renderWhitespace": "selectionAndTrailing" },
  dom: { "editor.renderWhitespace": "selectionAndTrailing", "editor.experimentalWhitespaceRendering": "off" },
  live: { "editor.renderWhitespace": "selection" },
};
json(settings, { ...base, ...MODE_SETTINGS[mode] });
fs.writeFileSync(path.join(work, "spaces.txt"), "const a = 1;   \nlet  b  =  2;\ndone\n");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms", "--disable-workspace-trust",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "spaces.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const key = async (k, code, kc, modifiers = 0) => { await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: kc, modifiers }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc, modifiers }); await sleep(120); };
// whitespace marks on each line: in the text (mtkw spans, one character per space) or in the overlay (one "M" in the SVG path,
// or one mwh element, per space), matched to its line by its top
const marks = () => js(`(() => {
  const ed = document.querySelector(".monaco-editor");
  const out = {};
  for (const line of ed.querySelectorAll(".view-lines .view-line")) {
    const text = line.textContent.replace(/[\\u00a0\\u00b7\\u2e31\\u2192\\uffeb]/g, " ").replace(/\\u200c/g, "").trimEnd() || "(empty)";
    let n = [...line.querySelectorAll(".mtkw")].reduce((s, e) => s + e.textContent.replace(/\\u200c/g, "").length, 0);
    for (const o of ed.querySelectorAll(".view-overlays > div")) {
      if (o.style.top !== line.style.top) continue;
      // the SVG overlay draws all marks of a line as one path, one "M" (move to) per mark
      for (const p of o.querySelectorAll("svg path")) n += (p.getAttribute("d").match(/M/g) || []).length;
      n += o.querySelectorAll(".mwh").length;
    }
    out[text] = n;
  }
  return out;
})()`);
const L1 = "const a = 1;", L2 = "let  b  =  2;";
const count = async () => { const m = await marks(); if (process.env.WS_DEBUG) console.log("marks", JSON.stringify(m)); return [m[L1] ?? null, m[L2] ?? null]; };

await until("the file did not open", 90, async () => (await title())?.includes("spaces.txt"));
await sleep(2000);
// put the cursor on line 1 by clicking its text
await click(await box(`[...document.querySelectorAll(".monaco-editor .view-lines .view-line")].find(l => l.textContent.startsWith("const"))?.querySelector("span span")`));
await sleep(600);
const before = await count();
// select line 2: down, to its end, then Shift+Home
const selectLine2 = async () => { await key("ArrowDown", "ArrowDown", 40); await key("End", "End", 35); await key("Home", "Home", 36, 8); await sleep(700); return count(); };

if (mode === "live") {
  if (before[0] !== 0) await fail("with \"selection\" line 1's trailing spaces are already drawn: " + JSON.stringify(before));
  json(settings, { ...base, "editor.renderWhitespace": "selectionAndTrailing" });
  const after = await until("set while the file is open, the trailing spaces of line 1 did not appear", 15, async () => { const c = await count(); return c[0] === 3 ? c : null; });
  console.log(`OK live: with "selection" line 1 showed ${before[0]} marks; "selectionAndTrailing" set while open, it shows ${after[0]}`);
  await end(0);
}

const selected = await selectLine2();
if (mode === "stock") {
  if (before[0] !== 3 || before[1] !== 0 || selected[0] !== 3 || selected[1] !== 0) await fail(`"trailing" should draw only line 1's 3 trailing spaces, also with line 2 selected: before ${JSON.stringify(before)}, selected ${JSON.stringify(selected)}`);
  console.log(`OK stock: "trailing" draws line 1's 3 trailing spaces and none on line 2, also with line 2 selected`);
  await end(0);
}
if (before[0] !== 3 || before[1] !== 0) await fail(`before selecting, expected 3 marks on line 1 and 0 on line 2: ${JSON.stringify(before)}`);
if (selected[0] !== 3 || selected[1] !== 6) await fail(`with line 2 selected, expected 3 marks on line 1 and 6 on line 2: ${JSON.stringify(selected)}`);
console.log(`OK ${mode}: "selectionAndTrailing" draws line 1's 3 trailing spaces and, once line 2 is selected, its 6 inner spaces (${mode === "svg" ? "SVG overlay" : "in the text"})`);
await end(0);
