// 오크 원목, 종이, 테이프, 선반, 나무문 질감을 만드는 함수 모음
import { seeded } from "./models.js";

const make = (w, h) => {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })];
};
async function pixels(url, size) {
  const image = await createImageBitmap(await (await fetch(url)).blob());
  const [, c] = make(size, size);
  c.drawImage(image, 0, 0, size, size);
  return c.getImageData(0, 0, size, size);
}

// 실제 오크 사진에 비스듬한 빛을 주어 나뭇결 요철을 살린다
let oakCache;
async function oak() {
  if (oakCache) return oakCache;
  const n = 1024;
  const [color, normal] = [await pixels("/assets/oak_diff.jpg", n), await pixels("/assets/oak_nor.jpg", n)];
  const [canvas, c] = make(n, n);
  for (let i = 0; i < n * n * 4; i += 4) {
    const nx = normal.data[i] / 127.5 - 1, ny = normal.data[i + 1] / 127.5 - 1;
    const light = 1.04 + nx * -0.5 + ny * 0.9;
    [1.06, 1.0, 0.9].forEach((tone, k) => { color.data[i + k] = 255 * (color.data[i + k] / 255) ** 0.94 * light * tone; });
  }
  c.putImageData(color, 0, 0);
  return (oakCache = canvas);
}

// 이어 붙여도 경계가 없는 노이즈
function tileNoise(n, cell, seed) {
  const g = Math.round(n / cell), random = seeded(seed);
  const grid = Float32Array.from({ length: g * g }, random), out = new Float32Array(n * n);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const px = (x / n) * g, py = (y / n) * g, ix = Math.floor(px), iy = Math.floor(py), fx = s(px - ix), fy = s(py - iy);
      const at = (a, b) => grid[((b + g) % g) * g + ((a + g) % g)];
      out[y * n + x] = (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
    }
  return out;
}

function paper() {
  const n = 768, [canvas, c] = make(n, n), random = seeded(42);
  const layers = [[128, 0.35], [48, 0.3], [12, 0.45], [4, 0.6], [2, 0.5]].map(([cell, k], i) => [tileNoise(n, cell, 30 + i), k]);
  const height = new Float32Array(n * n);
  for (const [f, k] of layers) for (let i = 0; i < height.length; i++) height[i] += f[i] * k;
  const image = c.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const slope = height[i] - height[((y + 1) % n) * n + ((x + 1) % n)];
      const v = slope * 34 + (layers[0][0][i] - 0.5) * 7 + (layers[1][0][i] - 0.5) * 5;
      image.data.set([244 + v, 233 + v, 217 + v * 1.05, 255], i * 4);
    }
  c.putImageData(image, 0, 0);
  // 재생지의 섬유와 티끌. 가장자리를 넘는 것은 반대편에도 그린다
  c.lineCap = "round";
  for (let k = 0; k < 520; k++) {
    const x = random() * n, y = random() * n, a = random() * 7, len = 6 + random() * 26, bend = (random() - 0.5) * 14;
    const color = ["#fffaf0", "#c9b296", "#a98f72", "#d8c6ae", "#fffaf0"][Math.floor(random() * 5)];
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      c.globalAlpha = 0.3; c.strokeStyle = color; c.lineWidth = 0.7 + (k % 3) * 0.35;
      c.beginPath(); c.moveTo(x + ox, y + oy);
      c.quadraticCurveTo(x + ox + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, y + oy + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
      c.stroke();
    }
  }
  for (let k = 0; k < 150; k++) {
    c.globalAlpha = 0.2 + random() * 0.35;
    c.fillStyle = random() > 0.4 ? "#8b7055" : "#5f4a38";
    c.beginPath(); c.ellipse(4 + random() * (n - 8), 4 + random() * (n - 8), 0.6 + random() * 1.3, 0.5 + random() * 0.8, random() * 3, 0, 7); c.fill();
  }
  return canvas;
}

// 손으로 뜬 종이의 불규칙한 가장자리 (CSS 9분할 마스크, 60px 조각)
function deckle() {
  const n = 300, [canvas, c] = make(n, n), random = seeded(9);
  const waves = Array.from({ length: 4 }, () => [2, 3, 5, 9, 14, 23].map((f) => [f, random() * 7, (random() * 0.5 + 0.5) * (2.6 / Math.sqrt(f))]));
  const inset = (side, t) => 4.5 + waves[side].reduce((sum, [f, p, a]) => sum + Math.sin((t / 180) * Math.PI * 2 * f + p) * a, 0) * 0.75;
  const pts = [];
  for (let t = 5; t < n - 5; t++) pts.push([t, inset(0, t)]);
  for (let t = 5; t < n - 5; t++) pts.push([n - inset(1, t), t]);
  for (let t = n - 5; t > 5; t--) pts.push([t, n - inset(2, t)]);
  for (let t = n - 5; t > 5; t--) pts.push([inset(3, t), t]);
  c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...p)); c.closePath(); c.fill();
  return canvas;
}

// 반투명한 화지 마스킹 테이프
function tape(kind) {
  const w = 420, h = 120, [canvas, c] = make(w, h), random = seeded(70 + kind);
  const [base, pattern] = [["#e8d3a4", null], ["#dfe2cd", "#8fa07e"], ["#f0d5c6", "#bf7a63"]][kind - 1];
  c.beginPath();
  c.moveTo(16, 8);
  for (let x = 16; x <= w - 16; x += 6) c.lineTo(x, 8 + random() * 0.8);
  for (let y = 8; y <= h - 8; y += 2.5) c.lineTo(w - 12 - random() * 9 - Math.sin(y / 9) * 3, y);
  for (let x = w - 16; x >= 16; x -= 6) c.lineTo(x, h - 8 - random() * 0.8);
  for (let y = h - 8; y >= 8; y -= 2.5) c.lineTo(12 + random() * 9 + Math.sin(y / 7) * 3, y);
  c.closePath();
  c.save(); c.clip();
  c.globalAlpha = 0.86; c.fillStyle = base; c.fillRect(0, 0, w, h);
  if (kind === 2) { c.globalAlpha = 0.55; c.fillStyle = pattern; for (let x = -h; x < w + h; x += 34) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 13, h); c.lineTo(x + 13 + 60, 0); c.lineTo(x + 60, 0); c.fill(); } }
  if (kind === 3) { c.globalAlpha = 0.32; c.fillStyle = pattern; for (let x = 6; x < w; x += 34) c.fillRect(x, 0, 17, h); for (let y = 12; y < h; y += 34) c.fillRect(0, y, w, 17); }
  // 섬유
  for (let k = 0; k < 260; k++) {
    c.globalAlpha = 0.12 + random() * 0.16; c.strokeStyle = random() > 0.4 ? "#ffffff" : "#7d6647"; c.lineWidth = 0.6 + random();
    const x = random() * w, y = random() * h, a = random() * 7, l = 10 + random() * 36;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + random() * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // 붙일 때 생긴 잔주름
  for (let k = 0; k < 9; k++) {
    const x = 20 + random() * (w - 40), lean = (random() - 0.5) * 26, wide = 3 + random() * 9;
    const g = c.createLinearGradient(x - wide, 0, x + wide, 0);
    g.addColorStop(0, "#fff0"); g.addColorStop(0.45, "#ffffff90"); g.addColorStop(0.55, "#5b432050"); g.addColorStop(1, "#5b432000");
    c.globalAlpha = 0.35 + random() * 0.35; c.fillStyle = g;
    c.setTransform(1, 0, lean / h, 1, -lean / 2, 0); c.fillRect(x - wide, 0, wide * 2, h); c.resetTransform();
  }
  c.globalAlpha = 1;
  const v = c.createLinearGradient(0, 8, 0, h - 8);
  v.addColorStop(0, "#ffffff80"); v.addColorStop(0.06, "#ffffff00"); v.addColorStop(0.9, "#5b432000"); v.addColorStop(1, "#5b432048");
  c.fillStyle = v; c.fillRect(0, 0, w, h);
  c.restore();
  return canvas;
}

async function shelf() {
  const w = 1200, h = 84, [canvas, c] = make(w, h), wood = await oak();
  c.save();
  c.beginPath(); c.roundRect(0, 0, w, 72, 5); c.clip();
  // 윗면(원근으로 눌림)과 앞면
  c.drawImage(wood, 0, 100, 1024, 220, 0, 0, w, 26);
  c.drawImage(wood, 0, 560, 1024, 60, 0, 24, w, 48);
  c.globalCompositeOperation = "multiply";
  let g = c.createLinearGradient(0, 0, 0, 72);
  [[0, "#9a7a5c"], [0.3, "#e8cfae"], [0.335, "#fff0d6"], [0.38, "#b58d68"], [0.55, "#8f6848"], [0.93, "#5d3f29"], [1, "#352114"]].forEach(([o, k]) => g.addColorStop(o, k));
  c.fillStyle = g; c.fillRect(0, 0, w, 72);
  c.restore();
  g = c.createLinearGradient(0, 72, 0, h);
  g.addColorStop(0, "#1e0f0688"); g.addColorStop(1, "#1e0f0600");
  c.fillStyle = g; c.fillRect(6, 72, w - 12, h - 72);
  return canvas;
}

// 액자식 판이 들어간 나무문 한 짝
async function door() {
  const w = 600, h = 1300, [canvas, c] = make(w, h), wood = await oak();
  const slab = (x, y, bw, bh, vertical, sx, sy, dark) => {
    c.save(); c.beginPath(); c.rect(x, y, bw, bh); c.clip();
    if (vertical) { c.translate(x + bw, y); c.rotate(Math.PI / 2); c.drawImage(wood, sx, sy, 1024 - sx, (bw * 1024) / 1300, 0, 0, Math.max(bh, 1), bw); }
    else c.drawImage(wood, sx, sy, bw * 0.79, bh * 0.79, x, y, bw, bh);
    c.restore();
    c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = dark; c.fillRect(x, y, bw, bh); c.restore();
  };
  const stile = 84, rails = [[0, 96], [500, 84], [1190, 110]];
  const panels = [[96, 404], [584, 606]];
  slab(0, 0, w, h, true, 0, 60, "#a07a5c");
  slab(0, 0, stile, h, true, 0, 640, "#b48d6c");
  slab(w - stile, 0, stile, h, true, 0, 880, "#b48d6c");
  rails.forEach(([y, rh], i) => slab(stile, y, w - stile * 2, rh, false, 60 + i * 90, 180 + i * 260, "#b48d6c"));
  const bevel = (x, y, bw, bh, d, colors) => {
    const q = [[[x, y], [x + bw, y], [x + bw - d, y + d], [x + d, y + d]], [[x + bw, y], [x + bw, y + bh], [x + bw - d, y + bh - d], [x + bw - d, y + d]], [[x, y + bh], [x + bw, y + bh], [x + bw - d, y + bh - d], [x + d, y + bh - d]], [[x, y], [x, y + bh], [x + d, y + bh - d], [x + d, y + d]]];
    q.forEach((p, i) => { c.fillStyle = colors[i]; c.beginPath(); p.forEach((a, k) => c[k ? "lineTo" : "moveTo"](...a)); c.fill(); });
  };
  for (const [y, bh] of panels) {
    bevel(stile, y, w - stile * 2, bh, 16, ["#150a04a8", "#ffe3b830", "#ffe3b84a", "#150a0480"]);
    bevel(stile + 34, y + 34, w - stile * 2 - 68, bh - 68, 22, ["#ffe3b840", "#150a0450", "#150a0478", "#ffe3b828"]);
  }
  c.strokeStyle = "#1a0c05aa"; c.lineWidth = 2;
  for (const x of [stile, w - stile]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  const edge = c.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, "#120803a0"); edge.addColorStop(0.03, "#12080300"); edge.addColorStop(0.97, "#12080300"); edge.addColorStop(1, "#120803a0");
  c.fillStyle = edge; c.fillRect(0, 0, w, h);
  return canvas;
}

export async function renderTexture(name) {
  const canvas = name === "oak" ? await oak() : name === "paper" ? paper() : name === "deckle" ? deckle()
    : name === "shelf" ? await shelf() : name === "door" ? await door() : tape(Number(name.at(-1)));
  return canvas.toDataURL("image/webp", { oak: 0.78, paper: 0.82, door: 0.78 }[name] ?? 0.88);
}
