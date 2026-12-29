// 3D 결과에 수채화 붓결, 펜선, 바닥 그림자를 입히는 2D 후처리
import { seeded } from "./models.js";

export function noiseField(w, h, cell, seed) {
  const random = seeded(seed);
  const gw = Math.ceil(w / cell) + 2;
  const grid = Float32Array.from({ length: gw * (Math.ceil(h / cell) + 2) }, random);
  const out = new Float32Array(w * h);
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) {
    const gy = Math.floor(y / cell), fy = smooth(y / cell - gy);
    for (let x = 0; x < w; x++) {
      const gx = Math.floor(x / cell), fx = smooth(x / cell - gx);
      const i = gy * gw + gx;
      out[y * w + x] =
        (grid[i] * (1 - fx) + grid[i + 1] * fx) * (1 - fy) + (grid[i + gw] * (1 - fx) + grid[i + gw + 1] * fx) * fy;
    }
  }
  return out;
}

// 네 방향 구역 중 색이 가장 고른 쪽의 평균을 택해 붓으로 칠한 면처럼 만든다 (Kuwahara)
export function brush({ data, width: w, height: h }, radius) {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = Infinity, br = 0, bg = 0, bb = 0;
      for (let q = 0; q < 4; q++) {
        const x0 = q & 1 ? x : x - radius, y0 = q & 2 ? y : y - radius;
        let n = 0, r = 0, g = 0, b = 0, sq = 0;
        for (let yy = Math.max(0, y0); yy <= Math.min(h - 1, y0 + radius); yy++)
          for (let xx = Math.max(0, x0); xx <= Math.min(w - 1, x0 + radius); xx++) {
            const i = (yy * w + xx) * 4;
            const R = data[i], G = data[i + 1], B = data[i + 2];
            r += R; g += G; b += B; sq += R * R + G * G + B * B; n++;
          }
        const variance = sq / n - (r * r + g * g + b * b) / (n * n);
        if (variance < best) { best = variance; br = r / n; bg = g / n; bb = b / n; }
      }
      const i = (y * w + x) * 4;
      out[i] = br; out[i + 1] = bg; out[i + 2] = bb; out[i + 3] = 255;
    }
  return new ImageData(out, w, h);
}

// 물체 하나의 방향(노멀) 그림에서 윤곽과 꺾인 모서리를 찾아 펜선 농도에 더한다
export function addInk(ink, normal, weight) {
  const { data, width: w, height: h } = normal;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      let edge = 0;
      for (const j of [i + 4, i + w * 4]) {
        if (data[i + 3] !== data[j + 3]) edge = 1;
        else if (data[i + 3]) {
          const d = Math.hypot(data[i] - data[j], data[i + 1] - data[j + 1], data[i + 2] - data[j + 2]);
          edge = Math.max(edge, Math.min(1, Math.max(0, (d - 34) / 70)) * 0.8);
        }
      }
      if (edge) {
        // 선 굵기 2~3px
        for (const o of [0, 1, w, w + 1, -1]) ink[y * w + x + o] = Math.max(ink[y * w + x + o], edge * weight);
      }
    }
}

export function paint({ render, mask, backdrop, ink, inkSize, base, tint, size }) {
  const [w, h] = size;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d");

  const grain = noiseField(w, h, 2.3, 11), wash = noiseField(w, h, 46, 5), wash2 = noiseField(w, h, 17, 6);
  const painted = brush(render, 3);
  for (let i = 0; i < w * h; i++) {
    // 배경색을 걷어 낸다. 배경보다 어두우면 물감, 밝으면 흰 반사광으로 남는다
    const k = i * 4, px = painted.data, raw = render.data;
    const shade = 1 + (grain[i] - 0.5) * 0.07 + (wash[i] - 0.5) * 0.1 + (wash2[i] - 0.5) * 0.05;
    const rgb = [0, 1, 2].map((n) => (px[k + n] * 0.72 + raw[k + n] * 0.28) / 255);
    const a = mask.data[k + 3] ? Math.max(0.08, ...rgb.map((v) => (v < backdrop ? 1 - v / backdrop : (v - backdrop) / (1 - backdrop)))) : 0;
    for (let n = 0; n < 3; n++) px[k + n] = a ? ((rgb[n] - (1 - a) * backdrop) / a) * 255 * shade : 0;
    px[k + 3] = a * 255;
  }
  const drink = new OffscreenCanvas(w, h);
  drink.getContext("2d").putImageData(painted, 0, 0);

  // 바닥 그림자: 왼쪽으로 번진 청회색 물감과 술 색이 비친 자국
  c.save();
  c.translate(base.x, base.y);
  c.scale(1, 0.24);
  for (const [dx, r, color, alpha] of [[-0.42, 1.55, "#7f8f9c", 0.5], [-0.12, 1.1, "#5f6e7c", 0.55], [-0.5, 0.9, tint, 0.28]]) {
    const g = c.createRadialGradient(dx * base.r, 0, 0, dx * base.r, 0, r * base.r);
    g.addColorStop(0, color); g.addColorStop(0.55, color); g.addColorStop(1, `${color}00`);
    c.globalAlpha = alpha; c.fillStyle = g;
    c.fillRect(-3 * base.r, -3 * base.r, 6 * base.r, 6 * base.r);
  }
  c.restore();
  c.drawImage(drink, 0, 0);

  // 펜선: 살짝 흔들리고 군데군데 옅어진다
  const [iw, ih] = inkSize;
  const jx = noiseField(iw, ih, 60, 21), jy = noiseField(iw, ih, 60, 22), press = noiseField(iw, ih, 38, 23);
  const lines = new ImageData(iw, ih);
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++) {
      const i = y * iw + x;
      const sx = Math.min(iw - 1, Math.max(0, Math.round(x + (jx[i] - 0.5) * 5)));
      const sy = Math.min(ih - 1, Math.max(0, Math.round(y + (jy[i] - 0.5) * 5)));
      lines.data.set([48, 32, 28, ink[sy * iw + sx] * (0.4 + press[i] * 0.75) * 215], i * 4);
    }
  const inkCanvas = new OffscreenCanvas(iw, ih);
  inkCanvas.getContext("2d").putImageData(lines, 0, 0);
  c.imageSmoothingQuality = "high";
  c.drawImage(inkCanvas, 0, 0, w, h);
  return canvas;
}
