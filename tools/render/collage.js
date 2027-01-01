// GAME 간판과 GAME 창에 쓰는, 색종이를 오려 붙인 그림을 만드는 함수
import { seeded } from "./models.js";
import { noiseField } from "./painter.js";

const make = (w, h) => {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return [canvas, canvas.getContext("2d")];
};

// 가위질이나 찢긴 자국처럼 변을 잘게 나눠 조금씩 어긋나게 한 도형
function outline(points, step, amp, random) {
  const path = new Path2D();
  points.forEach(([x0, y0], i) => {
    const [x1, y1] = points[(i + 1) % points.length], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) path[i || k ? "lineTo" : "moveTo"](x0 + ((x1 - x0) * k) / n + (random() - 0.5) * amp, y0 + ((y1 - y0) * k) / n + (random() - 0.5) * amp);
  });
  path.closePath();
  return path;
}

// 색종이 한 장: 그림자, 흰 단면, 종이 결. at은 놓을 자리와 기울기
function stick(c, { shapes, color, edge = 0, seed = 1, shadow = 9, alpha = 1, at = [0, 0, 0, 1] }) {
  const { width: w, height: h } = c.canvas, random = seeded(seed), [layer, l] = make(w, h);
  l.translate(at[0], at[1]); l.rotate(at[2]); l.scale(at[3], at[3]);
  const path = new Path2D();
  shapes.forEach((s) => path.addPath(outline(s.points, s.step ?? 400, s.amp ?? 0, random)));
  if (edge) { l.strokeStyle = l.fillStyle = "#fffaf0"; l.lineWidth = edge; l.lineJoin = "round"; l.stroke(path); }
  l.fillStyle = color; l.fill(path, "evenodd");
  l.setTransform(1, 0, 0, 1, 0, 0);
  const image = l.getImageData(0, 0, w, h), fine = noiseField(w, h, 2.2, seed + 7), rough = noiseField(w, h, 9, seed + 8), wash = noiseField(w, h, 70, seed + 9);
  for (let i = 0; i < w * h; i++) {
    const j = Math.min(w * h - 1, i + w + 1), v = (fine[i] - fine[j]) * 20 + (rough[i] - rough[j]) * 46 + (wash[i] - 0.5) * 12;
    for (let n = 0; n < 3; n++) image.data[i * 4 + n] += v;
  }
  l.putImageData(image, 0, 0);
  c.save();
  c.globalAlpha = alpha; c.shadowColor = "rgba(51,35,26,.45)"; c.shadowBlur = shadow; c.shadowOffsetX = shadow * 0.25; c.shadowOffsetY = shadow * 0.45;
  c.drawImage(layer, 0, 0);
  c.restore();
}

// 오린 글자(points, hole)와 그 위에 얹는 네온관(tube). 글자 하나는 100x120 안에 그린다
const LETTERS = [
  { points: [[96, 30], [72, 2], [30, 0], [2, 32], [0, 88], [28, 120], [76, 118], [100, 92], [98, 54], [52, 54], [54, 78], [70, 80], [68, 92], [40, 92], [30, 78], [30, 42], [42, 28], [62, 28], [72, 42]], tube: [[80, 29], [64, 14], [35, 14], [15, 38], [15, 84], [34, 106], [70, 105], [84, 88], [84, 67], [62, 67]], color: "#c4432e", at: [78, 78, -0.08, 1.12] },
  { points: [[34, 0], [68, 2], [102, 120], [70, 118], [65, 98], [36, 97], [30, 120], [-2, 117]], hole: [[43, 72], [59, 73], [51, 38]], tube: [[14, 108], [51, 13], [87, 108]], bar: [[27, 84], [76, 84]], color: "#dc9a26", at: [208, 72, 0.06, 1.12] },
  { points: [[0, 2], [28, 0], [56, 46], [84, 2], [112, 0], [114, 120], [84, 118], [84, 62], [56, 98], [28, 60], [30, 120], [-2, 118]], tube: [[14, 108], [14, 16], [56, 72], [99, 16], [99, 108]], color: "#3b8159", at: [338, 74, -0.04, 1.12] },
  { points: [[2, 0], [88, 3], [86, 31], [33, 29], [33, 46], [76, 47], [74, 73], [33, 73], [33, 91], [90, 90], [88, 119], [0, 120]], tube: [[76, 16], [16, 15], [16, 105], [76, 105]], bar: [[16, 60], [64, 60]], color: "#35718f", at: [487, 70, 0.07, 1.12] },
];
const SIGN = [660, 290];

function tubes(c, width, color) {
  c.lineCap = c.lineJoin = "round"; c.lineWidth = width; c.strokeStyle = color;
  for (const { tube, bar, at } of LETTERS) {
    c.save();
    c.translate(at[0], at[1]); c.rotate(at[2]); c.scale(at[3], at[3]);
    for (const line of [tube, bar]) if (line) { c.beginPath(); line.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.stroke(); }
    c.restore();
  }
}

function sign() {
  const [canvas, c] = make(...SIGN);
  stick(c, { shapes: [{ points: [[34, 44], [628, 24], [636, 246], [26, 258]], step: 9, amp: 7 }], color: "#e9d3ae", edge: 5, seed: 3, shadow: 14 });
  stick(c, { shapes: [{ points: [[50, 54], [614, 40], [618, 232], [44, 244]] }], color: "#3a261c", seed: 5, shadow: 6 });
  LETTERS.forEach(({ points, hole, color, at }, i) => stick(c, { shapes: [{ points }, ...(hole ? [{ points: hole }] : [])], color, edge: 7, seed: 20 + i, at }));
  c.save(); c.shadowColor = "rgba(30,15,8,.6)"; c.shadowBlur = 4; c.shadowOffsetY = 3; tubes(c, 10, "#f0dfc4"); c.restore();
  tape(c, [56, 42, -0.5], 92, 11); tape(c, [602, 38, 0.55], 92, 12);
  return canvas;
}

// 켜진 네온관과 번지는 빛. 간판 위에 겹쳐 놓고 깜빡인다
function glow() {
  const [canvas, c] = make(...SIGN);
  for (const [blur, width, color] of [[22, 20, "rgba(255,150,40,.55)"], [9, 12, "rgba(255,196,70,.6)"], [3, 11, "#ffe07a"]]) { c.filter = `blur(${blur}px)`; tubes(c, width, color); }
  c.filter = "none"; tubes(c, 8, "#fffdf0");
  return canvas;
}

function tape(c, [x, y, turn], length, seed) {
  stick(c, { shapes: [{ points: [[-length / 2, -13], [length / 2, -13], [length / 2, 13], [-length / 2, 13]], step: 6, amp: 3 }], color: "#f6e6b8", alpha: 0.82, shadow: 4, seed, at: [x, y, turn, 1] });
}

// 창의 바탕. 아홉 조각으로 늘여 쓰므로 가장자리 60px 안에 찢긴 자국을 모은다
function sheet() {
  const [canvas, c] = make(640, 640);
  stick(c, { shapes: [{ points: [[26, 24], [614, 24], [614, 612], [26, 612]], step: 9, amp: 11 }], color: "#e0c69d", edge: 5, seed: 41, shadow: 16 });
  stick(c, { shapes: [{ points: [[40, 38], [600, 38], [600, 598], [40, 598]], step: 11, amp: 7 }], color: "#fbf3e6", edge: 3, seed: 42, shadow: 6 });
  return canvas;
}

// 메뉴 하나가 놓이는 색종이 조각
function scrap(color, points, turn, seed) {
  const [canvas, c] = make(320, 340);
  stick(c, { shapes: [{ points, step: 10, amp: 7 }], color, edge: 6, seed, shadow: 12 });
  tape(c, [160, 30, turn], 104, seed + 1);
  return canvas;
}

const PICTURES = {
  game: sign,
  "game-glow": glow,
  sheet,
  "scrap-red": () => scrap("#e6a48f", [[24, 40], [298, 28], [292, 314], [30, 306]], -0.07, 51),
  "scrap-green": () => scrap("#a9c5a4", [[28, 28], [290, 38], [300, 306], [20, 314]], 0.06, 61),
  "scrap-yellow": () => scrap("#efc878", [[20, 34], [294, 30], [298, 300], [26, 316]], -0.04, 71),
};
export const makeCollage = (id) => PICTURES[id]().toDataURL("image/webp", 0.88);
