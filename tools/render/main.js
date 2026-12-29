// 레시피 하나를 3D로 계산하고 그림으로 마무리해 돌려주는 제작 페이지
import * as THREE from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { TRANSMISSIVE_BACKGROUND_ENVIRONMENT } from "three-gpu-pathtracer/src/webgpu/constants.js";
import recipes from "../../seed/recipes.json";
import { buildBrass, buildDrink } from "./models.js";
import { renderTexture } from "./textures.js";
import { addInk, paint } from "./painter.js";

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
  const recipe = recipes.find((r) => r.id === id);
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
  return small.toDataURL("image/webp", 0.8);
};

// 문에 다는 황동 경첩과 손잡이
window.renderBrass = async (name, samples) => {
  const [w, h] = name === "hinge" ? [480, 150] : [120, 600];
  const scene = new THREE.Scene();
  scene.add(buildBrass(name));
  const cam = new THREE.OrthographicCamera(-w / 100, w / 100, h / 100, -h / 100, 0.1, 50);
  cam.position.set(0, 0, 20);
  cam.updateMatrixWorld();
  renderer.setSize(w, h, false);
  renderer.setClearColor(0, 0);
  scene.overrideMaterial = new THREE.MeshNormalMaterial();
  renderer.render(scene, cam);
  const mask = grab(w, h);
  scene.overrideMaterial = null;
  scene.background = new THREE.Color("#6d5530");
  scene.environment = environment;
  const pt = new WebGPUPathTracer(renderer);
  Object.assign(pt, { dynamicLowRes: false, fadeDuration: 0, targetFrameTime: 60, maxSamples: samples, clampIndirect: 4 });
  await pt.setScene(scene, cam);
  while (!pt.complete) { pt.renderSample(); await frame(); }
  pt.renderSample();
  const image = grab(w, h);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = mask.data[i];
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d").putImageData(image, 0, 0);
  const half = document.createElement("canvas");
  half.width = w / 2; half.height = h / 2;
  const c = half.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(canvas, 0, 0, w / 2, h / 2);
  return half.toDataURL("image/webp", 0.9);
};
window.renderTexture = renderTexture;
window.ready = true;
