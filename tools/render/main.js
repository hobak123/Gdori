// 레시피 하나를 3D로 계산하고 그림으로 마무리해 돌려주는 제작 페이지
import * as THREE from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { TRANSMISSIVE_BACKGROUND_ENVIRONMENT } from "three-gpu-pathtracer/src/webgpu/constants.js";
import recipes from "../../seed/recipes.json";
import { buildBulb, buildDrink, WHISKY_POURS } from "./models.js";
import { makePaper } from "./paper.js";
import { addInk, brush, noiseField, paint } from "./painter.js";
import { buildBox } from "./box.js";
import { makeCollage } from "./collage.js";
import { buildLadder } from "./ladder.js";
import { buildDrift, buildTitle } from "./title.js";
import { buildTrophy } from "./trophy.js";

const W = 720, H = 864;
const BACKDROP = 0.69; // 잔 뒤 배경의 밝기(선형값). 1보다 낮아야 흰 반사광이 구분된다

// 스튜디오 조명: 잔 뒤는 흰 배경, 옆은 어둡게(유리 윤곽이 생긴다), 앞쪽에 창문 모양 조명
function studio() {
  const w = 512, h = 256, data = new Float32Array(w * h * 4);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const phi = ((i + 0.5) / w - 0.5) * Math.PI * 2, theta = ((j + 0.5) / h - 0.5) * Math.PI;
      const x = Math.cos(theta) * Math.cos(phi), y = Math.sin(theta), z = Math.cos(theta) * Math.sin(phi);
      const back = 1 - ss(0.5, 0.95, Math.acos(Math.min(1, -z * 0.975 - y * 0.22)));
      let c = [0.3, 0.33, 0.36].map((v) => v * (1 - back) + BACKDROP * back);
      const lift = 0.55 * ss(0.2, 1, y);
      c = c.map((v) => v + lift);
      const az = Math.atan2(x, z), el = theta;
      const box = (a0, a1, e0, e1) => ss(a0 - 0.04, a0, az) * (1 - ss(a1, a1 + 0.04, az)) * ss(e0 - 0.04, e0, el) * (1 - ss(e1, e1 + 0.04, el));
      const mullion = Math.abs(az + 0.85) < 0.03 || Math.abs(el - 0.62) < 0.025 ? 0.15 : 1;
      const light = 9 * box(-1.2, -0.5, 0.25, 1.0) * mullion + 3 * box(0.95, 1.25, -0.1, 0.8);
      data.set([c[0] + light, c[1] + light * 0.98, c[2] + light * 0.94, 1], (j * w + i) * 4);
    }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const renderer = new THREE.WebGPURenderer({ canvas: document.querySelector("canvas"), antialias: false, alpha: true });
await renderer.init();
renderer.toneMapping = THREE.NoToneMapping;
const environment = studio();
const camera = new THREE.PerspectiveCamera(21.6, W / H, 1, 200);
camera.position.set(0, 8.7 + 54 * Math.sin(0.27), 54 * Math.cos(0.27));
camera.lookAt(0, 8.7, 0);
camera.updateMatrixWorld();
const frame = () => new Promise((r) => requestAnimationFrame(r));

function grab(w, h) {
  const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  c.drawImage(renderer.domElement, 0, 0);
  return c.getImageData(0, 0, w, h);
}

window.renderDrink = async (id, samples) => {
  const recipe = [...recipes, ...WHISKY_POURS].find((r) => r.id === id);
  const scene = buildDrink(recipe);
  const meshes = [];
  scene.traverse((o) => o.isMesh && meshes.push(o));

  // 1) 펜선과 가림판: 펜선 농도가 같은 물체끼리 묶어 방향 그림을 뽑는다
  const inkSize = [W * 2, H * 2];
  renderer.setSize(...inkSize, false);
  const ink = new Float32Array(inkSize[0] * inkSize[1]);
  const normals = new THREE.MeshNormalMaterial();
  renderer.setClearColor(0, 0);
  scene.overrideMaterial = normals;
  for (const weight of new Set(meshes.map((m) => m.userData.ink))) {
    if (!weight) continue;
    meshes.forEach((m) => (m.visible = m.userData.ink === weight));
    renderer.render(scene, camera);
    addInk(ink, grab(...inkSize), weight);
  }
  meshes.forEach((m) => (m.visible = true));
  renderer.setSize(W, H, false);
  renderer.render(scene, camera);
  const mask = grab(W, H);
  scene.overrideMaterial = null;

  // 2) 빛 계산
  scene.background = new THREE.Color(BACKDROP, BACKDROP, BACKDROP);
  scene.environment = environment;
  const pt = new WebGPUPathTracer(renderer);
  Object.assign(pt, { dynamicLowRes: false, fadeDuration: 0, targetFrameTime: 250, maxSamples: samples, maxBounces: 12, clampIndirect: 4, transmissiveBackground: TRANSMISSIVE_BACKGROUND_ENVIRONMENT });
  await pt.setScene(scene, camera);
  while (!pt.complete) { pt.renderSample(); await frame(); }
  pt.renderSample();
  const render = grab(W, H);
  pt.dispose?.();

  // 3) 그림으로 마무리
  const p = new THREE.Vector3(0, 0, 0).project(camera);
  const edge = new THREE.Vector3({ rocks: 4, highball: 3.1 }[recipe.visual.glass] ?? 3.4, 0, 0).project(camera);
  const base = { x: (p.x * 0.5 + 0.5) * W, y: (0.5 - p.y * 0.5) * H, r: (edge.x - p.x) * 0.5 * W };
  const canvas = paint({ render, mask, backdrop: new THREE.Color().setRGB(BACKDROP, 0, 0).convertLinearToSRGB().r, ink, inkSize, base, tint: recipe.visual.colors.at(-1), size: [W, H] });
  const small = document.createElement("canvas");
  small.width = 600; small.height = 720;
  const sc = small.getContext("2d");
  sc.imageSmoothingQuality = "high";
  sc.drawImage(canvas, 0, 0, 600, 720);
  return trim(small).toDataURL("image/webp", 0.8);
};

// 간판에 거는 전구 한 개
window.renderBulb = async (samples) => {
  const w = 560, h = 960;
  const scene = buildBulb();
  const cam = new THREE.OrthographicCamera(-3, 3, 0.15, -10.136, 0.1, 60);
  cam.position.set(0, 0, 30);
  cam.updateMatrixWorld();
  renderer.setSize(w, h, false);
  renderer.setClearColor(0, 0);
  scene.overrideMaterial = new THREE.MeshNormalMaterial();
  const masks = [null, "glass", "filament"].map((part) => {
    scene.children.forEach((m) => (m.visible = !part || m.userData.part === part));
    renderer.render(scene, cam);
    return grab(w, h);
  });
  const [mask, glass, filament] = masks;
  scene.children.forEach((m) => (m.visible = true));
  scene.overrideMaterial = null;
  scene.background = new THREE.Color(BACKDROP, BACKDROP, BACKDROP);
  scene.environment = environment;
  const pt = new WebGPUPathTracer(renderer);
  Object.assign(pt, { dynamicLowRes: false, fadeDuration: 0, targetFrameTime: 250, maxSamples: samples, maxBounces: 12, clampIndirect: 6, transmissiveBackground: TRANSMISSIVE_BACKGROUND_ENVIRONMENT });
  await pt.setScene(scene, cam);
  while (!pt.complete) { pt.renderSample(); await frame(); }
  pt.renderSample();
  const image = grab(w, h);

  // 배경을 걷어 내 유리는 투명하게 남긴다
  const back = new THREE.Color().setRGB(BACKDROP, 0, 0).convertLinearToSRGB().r;
  for (let i = 0; i < image.data.length; i += 4) {
    const rgb = [0, 1, 2].map((n) => image.data[i + n] / 255);
    const a = !mask.data[i + 3] ? 0 : glass.data[i + 3]
      ? Math.max(0.05, ...rgb.map((v) => (v < back ? 1 - v / back : (v - back) / (1 - back)))) : 1;
    for (let n = 0; n < 3; n++) image.data[i + n] = a ? ((rgb[n] - (1 - a) * back) / a) * 255 : 0;
    image.data[i + 3] = a * 255;
  }
  const layer = (data) => { const c = new OffscreenCanvas(w, h); c.getContext("2d").putImageData(data, 0, 0); return c; };
  const canvas = document.createElement("canvas");
  canvas.width = w / 2; canvas.height = h / 2;
  const c = canvas.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.scale(0.5, 0.5);

  // 유리 안을 채우는 따뜻한 빛
  const warm = new OffscreenCanvas(w, h), wc = warm.getContext("2d");
  wc.drawImage(layer(glass), 0, 0);
  wc.globalCompositeOperation = "source-in";
  const cy = (h * 6.3) / 10.286;
  const g = wc.createRadialGradient(w / 2, cy, 0, w / 2, cy, h * 0.36);
  g.addColorStop(0, "rgba(255,240,190,.98)"); g.addColorStop(0.28, "rgba(255,212,104,.95)"); g.addColorStop(0.62, "rgba(247,166,52,.8)"); g.addColorStop(1, "rgba(205,104,26,.62)");
  wc.fillStyle = g; wc.fillRect(0, 0, w, h);
  c.drawImage(warm, 0, 0);
  c.drawImage(layer(image), 0, 0);

  // 필라멘트 번짐
  const hot = new OffscreenCanvas(w, h), hc = hot.getContext("2d");
  hc.drawImage(layer(filament), 0, 0);
  hc.globalCompositeOperation = "source-in";
  hc.fillStyle = "#fff6d8"; hc.fillRect(0, 0, w, h);
  for (const [blur, alpha] of [[26, 0.9], [9, 0.9], [2.5, 0.8]]) {
    c.filter = `blur(${blur / 2}px)`; c.globalAlpha = alpha; c.drawImage(hot, 0, 0);
  }
  return canvas.toDataURL("image/webp", 0.92);
};

// 겨울 간판과 바닥에 쌓인 눈, GAME 창의 그림들
window.renderTitle = async (samples) => renderWinter(await buildTitle(), [-9, 9, 5, -1.4], 1200, samples);
window.renderDrift = async (samples) => renderWinter(buildDrift(), [-12, 12, 2.3, 0], 2400, samples);
window.renderBox = async (samples) => renderWinter(buildBox(), [-4.95, 4.95, 5.4, -4.2], 640, samples);
window.renderTrophy = async (samples) => renderWinter(buildTrophy(), [-3, 3, 4.6, -1.9], 320, samples);
window.renderLadder = async (samples) => renderWinter(buildLadder(), [-3.1, 3.1, 2.9, -2.9], 320, samples);

async function renderWinter(scene, view, outWidth, samples) {
  const w = Math.round((view[1] - view[0]) * 100), h = Math.round((view[2] - view[3]) * 100);
  const cam = new THREE.OrthographicCamera(...view, 0.1, 60);
  cam.position.set(0, 0, 30);
  cam.updateMatrixWorld();
  const meshes = [];
  scene.traverse((o) => o.isMesh && meshes.push(o));
  renderer.setSize(w, h, false);
  renderer.setClearColor(0, 0);
  scene.overrideMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  renderer.render(scene, cam);
  const mask = grab(w, h);
  scene.overrideMaterial = null;

  scene.background = new THREE.Color(BACKDROP, BACKDROP, BACKDROP);
  scene.environment = environment;
  const pt = new WebGPUPathTracer(renderer);
  Object.assign(pt, { dynamicLowRes: false, fadeDuration: 0, targetFrameTime: 250, maxSamples: samples, maxBounces: 4, clampIndirect: 4 });
  await pt.setScene(scene, cam);
  while (!pt.complete) { pt.renderSample(); await frame(); }
  pt.renderSample();
  const raw = grab(w, h);

  // 칵테일 그림과 같은 붓결과 종이 결을 입힌다
  const painted = brush(raw, 2), px = painted.data;
  const grain = noiseField(w, h, 2.3, 11), wash = noiseField(w, h, 46, 5);
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, shade = 1.06 + (grain[i] - 0.5) * 0.06 + (wash[i] - 0.5) * 0.09;
    for (let n = 0; n < 3; n++) px[k + n] = (px[k + n] * 0.6 + raw.data[k + n] * 0.4) * shade;
    px[k + 3] = mask.data[k + 3];
  }
  const art = new OffscreenCanvas(w, h);
  art.getContext("2d").putImageData(painted, 0, 0);
  const shadow = new OffscreenCanvas(w, h), s = shadow.getContext("2d");
  s.drawImage(art, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = "#53687a"; s.fillRect(0, 0, w, h);

  const canvas = document.createElement("canvas");
  canvas.width = outWidth; canvas.height = Math.round((h * outWidth) / w);
  const c = canvas.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.scale(outWidth / w, outWidth / w);
  for (const [dx, dy, b, a] of [[-7, 12, 9, 0.28], [-2, 4, 3, 0.3]]) {
    c.filter = `blur(${b}px)`; c.globalAlpha = a; c.drawImage(shadow, dx, dy);
  }
  c.filter = "none"; c.globalAlpha = 1;
  c.drawImage(art, 0, 0);
  return trim(canvas).toDataURL("image/webp", 0.9);
}

// 위아래 빈 곳을 잘라 카드 가운데에 놓이게 한다. 폭은 그대로 두어 잔끼리의 크기 비율을 지킨다
function trim(source) {
  const { width: w, height: h } = source;
  const { data } = source.getContext("2d").getImageData(0, 0, w, h);
  const filled = (y) => { for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) return true; return false; };
  let top = 0, bottom = h - 1;
  while (!filled(top)) top++;
  while (!filled(bottom)) bottom--;
  const out = document.createElement("canvas");
  out.width = w; out.height = bottom - top + 1;
  out.getContext("2d").drawImage(source, 0, -top);
  return out;
}

// 이미 만든 그림의 여백만 다시 자른다
window.trimImage = async (dataUrl) => {
  const image = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const c = document.createElement("canvas");
  c.width = image.width; c.height = image.height;
  c.getContext("2d").drawImage(image, 0, 0);
  return trim(c).toDataURL("image/webp", 0.9);
};

// 간판 글자 뒤로 새어 나오는 빛. 완성된 간판 그림에서 초록 글자만 골라 번지게 한다 (둘레에 90px 여유)
window.makeGlow = async (dataUrl) => {
  const image = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const { width: w, height: h } = image, pad = 90;
  const letters = new OffscreenCanvas(w, h), lc = letters.getContext("2d");
  lc.drawImage(image, 0, 0);
  const pixels = lc.getImageData(0, 0, w, h), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w, green = d[i + 3] > 200 && d[i] < 100 && d[i + 1] > d[i] + 12 && d[i + 1] < 140 && x < w * 0.9;
    d.set([255, 176, 46, green ? 255 : 0], i);
  }
  lc.putImageData(pixels, 0, 0);
  const canvas = document.createElement("canvas");
  canvas.width = w + pad * 2; canvas.height = h + pad * 2;
  const c = canvas.getContext("2d");
  // 바깥은 주황, 글자에 가까울수록 밝은 노랑이라 브라운 바탕에서도 빛으로 보인다
  lc.globalCompositeOperation = "source-in";
  for (const [blur, alpha, color] of [[30, 1, "#ff9500"], [17, 1, "#ffb700"], [10, 1, "#ffd91f"], [5, 1, "#fff2a0"]]) {
    lc.fillStyle = color; lc.fillRect(0, 0, w, h);
    c.filter = `blur(${blur}px)`; c.globalAlpha = alpha;
    c.drawImage(letters, pad, pad); c.drawImage(letters, pad, pad); // 두 번 겹쳐 빛을 진하게 한다
  }
  return canvas.toDataURL("image/webp", 0.85);
};

window.makePaper = makePaper;
window.makeCollage = makeCollage;
window.ready = true;
