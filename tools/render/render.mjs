// 칵테일 그림을 뽑아 public/drinks에 저장하는 명령: node tools/render/render.mjs [레시피id ...|paper|bulb|title|glow|drift|box|trophy|ladder|game|game-glow|sheet|scrap-red|scrap-green|scrap-yellow] [--samples=300] [--out=폴더]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const here = fileURLToPath(new URL(".", import.meta.url));
const option = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const all = JSON.parse(readFileSync(join(here, "../../seed/recipes.json"), "utf8")).map((r) => r.id);
const wanted = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ids = wanted.length ? wanted : all;
const collage = ["game", "game-glow", "sheet", "scrap-red", "scrap-green", "scrap-yellow"];
const out = option("out", join(here, "../../public/drinks"));
mkdirSync(out, { recursive: true });

const server = await createServer({ configFile: join(here, "vite.config.mjs") });
await server.listen();
const port = 9400 + Math.floor(Math.random() * 500);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--enable-unsafe-webgpu", `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "jidori-render-"))}`, "--no-first-run", server.resolvedUrls.local[0],
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(250);
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {}
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const waiting = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m.result); };
  const run = async (expression) => {
    const id = ++n;
    const reply = new Promise((r) => waiting.set(id, r));
    ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
    const r = await reply;
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  for (let i = 0; i < 80 && !(await run("window.ready === true")); i++) await sleep(250);
  for (const id of ids) {
    const start = Date.now();
    const url = await run(collage.includes(id) ? `makeCollage("${id}")` : id === "ladder" ? `renderLadder(${Number(option("samples", 300))})` : id === "paper" ? "makePaper()" : id === "bulb" ? `renderBulb(${Number(option("samples", 300))})` : id === "title" ? `renderTitle(${Number(option("samples", 300))})` : id === "glow" ? `makeGlow("data:image/webp;base64,${readFileSync(join(here, "../../public/title.webp")).toString("base64")}")` : id === "drift" ? `renderDrift(${Number(option("samples", 300))})` : id === "trophy" ? `renderTrophy(${Number(option("samples", 300))})` : id === "box" ? `renderBox(${Number(option("samples", 300))})` : `renderDrink(${JSON.stringify(id)}, ${Number(option("samples", 300))})`);
    const bytes = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(join(["paper", "bulb", "title", "glow", "drift", "box", "trophy", "ladder", ...collage].includes(id) && out.endsWith("drinks") ? join(out, "..") : out, `${id}.webp`), bytes);
    console.log(id, `${Math.round(bytes.length / 1024)}KB`, `${((Date.now() - start) / 1000).toFixed(1)}초`);
  }
} catch (error) {
  failed = true;
  console.error(error);
}
chrome.kill();
await server.close();
process.exit(failed ? 1 : 0);
