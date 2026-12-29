// 요철과 섬유가 보이는 두꺼운 종이 질감을 만드는 함수
import { seeded } from "./models.js";

const make = (w, h) => {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })];
};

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

export function makePaper() {
  const n = 768, [canvas, c] = make(n, n), random = seeded(42);
  const layers = [[128, 0.35], [48, 0.3], [14, 0.9], [7, 0.9], [3, 0.55]].map(([cell, k], i) => [tileNoise(n, cell, 30 + i), k]);
  const height = new Float32Array(n * n);
  for (const [f, k] of layers) for (let i = 0; i < height.length; i++) height[i] += f[i] * k;
  const image = c.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const slope = height[i] - height[((y + 1) % n) * n + ((x + 1) % n)];
      const v = slope * 42 + (layers[0][0][i] - 0.5) * 7 + (layers[1][0][i] - 0.5) * 5;
      image.data.set([250 + v, 250 + v, 250 + v, 255], i * 4);
    }
  c.putImageData(image, 0, 0);
  // 재생지의 섬유와 티끌. 가장자리를 넘는 것은 반대편에도 그린다
  c.lineCap = "round";
  for (let k = 0; k < 300; k++) {
    const x = random() * n, y = random() * n, a = random() * 7, len = 6 + random() * 26, bend = (random() - 0.5) * 14;
    const color = ["#ffffff", "#b8b8b8", "#969696", "#cacaca", "#ffffff"][Math.floor(random() * 5)];
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      c.globalAlpha = 0.3; c.strokeStyle = color; c.lineWidth = 0.7 + (k % 3) * 0.35;
      c.beginPath(); c.moveTo(x + ox, y + oy);
      c.quadraticCurveTo(x + ox + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, y + oy + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
      c.stroke();
    }
  }
  for (let k = 0; k < 60; k++) {
    c.globalAlpha = 0.2 + random() * 0.35;
    c.fillStyle = random() > 0.4 ? "#767676" : "#4e4e4e";
    c.beginPath(); c.ellipse(4 + random() * (n - 8), 4 + random() * (n - 8), 0.6 + random() * 1.3, 0.5 + random() * 0.8, random() * 3, 0, 7); c.fill();
  }
  // 종이 결은 그대로 두고 색만 입힌다. 흰 종이로 돌아가려면 이 세 줄을 지운다
  c.globalAlpha = 1;
  c.globalCompositeOperation = "multiply";
  c.fillStyle = "#ead9c2"; c.fillRect(0, 0, n, n);
  return canvas.toDataURL("image/webp", 0.85);
}
