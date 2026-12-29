// 눈 쌓인 '지도리 Bar' 글자, 산타 모자, 솔가지와 호랑가시를 3D로 만드는 함수 (단위: 글자 그림 100px = 1)
import * as THREE from "three/webgpu";
import { seeded } from "./models.js";
import { noiseField } from "./painter.js";

const TEXT = "지도리 Bar";
const GW = 1700, GH = 620, FONT = 330, BASELINE = 500;

const mat = (options) => new THREE.MeshPhysicalMaterial(options);

// 안쪽 점마다 가장 가까운 바깥까지의 거리 (Felzenszwalb)
function distance(inside) {
  const INF = 1e9, out = Float64Array.from(inside, (v) => (v ? INF : 0));
  const pass = (n, at, set) => {
    const f = Array.from({ length: n }, (_, i) => at(i)), v = [0], z = [-Infinity];
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const p = v.at(-1);
        s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p));
      } while (s <= z.at(-1) && v.length > 1 && (v.pop(), z.pop(), true));
      v.push(q); z.push(s);
    }
    for (let q = 0, k = 0; q < n; q++) {
      while (k + 1 < v.length && z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + f[v[k]]);
    }
  };
  for (let x = 0; x < GW; x++) pass(GH, (y) => out[y * GW + x], (y, d) => (out[y * GW + x] = d));
  for (let y = 0; y < GH; y++) pass(GW, (x) => out[y * GW + x], (x, d) => (out[y * GW + x] = d));
  return out.map(Math.sqrt);
}

function blur(field, radius, times = 2) {
  let a = Float32Array.from(field);
  for (let t = 0; t < times; t++)
    for (const [step, len, lines, jump] of [[1, GW, GH, GW], [GW, GH, GW, 1]]) {
      const b = new Float32Array(a.length);
      for (let l = 0; l < lines; l++) {
        let sum = 0;
        const at = (i) => a[l * jump + Math.min(len - 1, Math.max(0, i)) * step];
        for (let i = -radius; i <= radius; i++) sum += at(i);
        for (let i = 0; i < len; i++) { b[l * jump + i * step] = sum / (2 * radius + 1); sum += at(i + radius + 1) - at(i - radius); }
      }
      a = b;
    }
  return a;
}

// 평면 모양을 가장자리가 둥근 볼록한 덩어리로 부풀린다
function puff(inside, radius, height, bump) {
  const d = distance(inside);
  const z = blur(d.map((v) => { const t = Math.min(1, v / radius); return height * Math.sqrt(1 - (1 - t) ** 2); }), 2, 2);
  const ids = new Int32Array(GW * GH).fill(-1), points = [], faces = [];
  const id = (x, y) => {
    const i = y * GW + x;
    if (ids[i] < 0) { ids[i] = points.length / 3; points.push((x - GW / 2) / 100, (BASELINE - y) / 100, (z[i] + (bump ? bump[i] * Math.min(1, d[i] / 5) : 0)) / 100); }
    return ids[i];
  };
  for (let y = 0; y < GH - 1; y++)
    for (let x = 0; x < GW - 1; x++) {
      if (!inside[y * GW + x]) continue;
      const a = id(x, y), b = id(x + 1, y), c = id(x, y + 1), e = id(x + 1, y + 1);
      faces.push(a, c, b, b, c, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// 털과 솔잎: 끝이 뾰족한 가는 가시 묶음
function spikes(list) {
  const p = [], up = new THREE.Vector3(), side = new THREE.Vector3(), other = new THREE.Vector3();
  for (const { at, dir, length, width } of list) {
    up.copy(dir).normalize();
    side.set(up.y, -up.x, 0.31).cross(up).normalize();
    other.crossVectors(up, side);
    const ring = [0, 1, 2, 3].map((k) => at.clone().addScaledVector(side, Math.cos(k * 1.5708) * width).addScaledVector(other, Math.sin(k * 1.5708) * width));
    const tip = at.clone().addScaledVector(up, length);
    for (let k = 0; k < 4; k++) for (const v of [ring[k], ring[(k + 1) % 4], tip]) p.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

function hat(add) {
  const random = seeded(8), group = new THREE.Group();
  const put = (g, m) => { const mesh = new THREE.Mesh(g, m); group.add(mesh); return mesh; };
  // 위로 솟았다가 왼쪽으로 꺾여 늘어지는 천
  const spine = new THREE.CatmullRomCurve3([[0, 0], [0.03, 0.5], [-0.12, 1.02], [-0.55, 1.4], [-1.06, 1.36], [-1.42, 0.98], [-1.55, 0.5]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const N = 180, M = 120, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = spine.getPointAt(t), tan = spine.getTangentAt(t);
    const r = 0.92 * (1 - t) ** 0.8 + 0.1;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      // 꺾이는 곳의 주름
      const fold = 0.05 * Math.sin(t * 34 + Math.cos(a) * 2.2) * Math.exp(-(((t - 0.42) / 0.2) ** 2)) * (0.6 - 0.4 * Math.cos(a)) + 0.018 * Math.sin(a * 5 + t * 9);
      const R = r * (1 + fold);
      pos.push(c.x + tan.y * Math.cos(a) * R, c.y - tan.x * Math.cos(a) * R, Math.sin(a) * R * 0.72);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  cloth.setIndex(idx); cloth.computeVertexNormals();
  put(cloth, mat({ color: "#a80d17", roughness: 0.75, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ff6a5c"), side: THREE.DoubleSide }), 0.75);

  const fur = mat({ color: "#ffffff", roughness: 0.95, emissive: "#fff6ea", emissiveIntensity: 0.16, side: THREE.DoubleSide });
  const hairs = [];
  const hair = (at, out, length) => hairs.push({ at, dir: out.clone().add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.1)), length: length * (0.6 + random() * 0.7), width: 0.011 });
  // 털 테두리
  const ringX = 1.06, ringZ = 0.76, tube = 0.225;
  const band = new THREE.TorusGeometry(1, 1, 20, 100), bp = band.attributes.position;
  let k = 0;
  for (let j = 0; j <= 20; j++) for (let i = 0; i <= 100; i++, k++) {
    const u = (i / 100) * Math.PI * 2, v = (j / 20) * Math.PI * 2;
    const T = tube * (1 + 0.07 * Math.sin(u * 13) + 0.05 * Math.sin(u * 29 + v * 2));
    bp.setXYZ(k, Math.cos(u) * (ringX + T * Math.cos(v)), T * Math.sin(v) * 1.12 - 0.02, Math.sin(u) * (ringZ + T * Math.cos(v)));
  }
  band.computeVertexNormals();
  put(band, fur, 0);
  for (let n = 0; n < 9000; n++) {
    const u = random() * Math.PI, v = random() * Math.PI * 2;
    const out = new THREE.Vector3(Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v));
    hair(new THREE.Vector3(Math.cos(u) * (ringX + tube * Math.cos(v)), tube * 1.12 * Math.sin(v) - 0.02, Math.sin(u) * (ringZ + tube * Math.cos(v))), out, 0.12);
  }
  // 방울
  const ball = new THREE.Vector3(-1.56, 0.3, 0.05);
  put(new THREE.SphereGeometry(0.3, 48, 32).translate(...ball), fur, 0);
  for (let n = 0; n < 5500; n++) {
    const out = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.35).normalize();
    hair(ball.clone().addScaledVector(out, 0.28), out, 0.13);
  }
  put(spikes(hairs), fur, 0);
  add(group);
  return group;
}

function sprig(add) {
  const random = seeded(21), group = new THREE.Group();
  const put = (g, m) => { const mesh = new THREE.Mesh(g, m); group.add(mesh); return mesh; };
  const needles = [[], []];
  // 솔가지: 중심에서 부채꼴로 뻗는다
  for (const [angle, length, bend, z] of [[2.75, 2.0, 0.35, -0.25], [3.35, 1.55, -0.2, -0.1], [0.5, 1.35, -0.45, -0.25], [1.25, 1.25, -0.3, -0.35], [-0.12, 1.15, -0.4, -0.1]]) {
    const at = (t) => new THREE.Vector3(Math.cos(angle + bend * t) * length * t, Math.sin(angle + bend * t) * length * t, z + 0.15 * Math.sin(t * 3));
    const path = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(at));
    put(new THREE.TubeGeometry(path, 40, 0.026, 8), mat({ color: "#6d4a30", roughness: 0.8 }), 0.3);
    for (let n = 0; n < 300; n++) {
      const t = 0.08 + 0.92 * random(), dir = path.getTangentAt(t), a = random() * Math.PI * 2;
      const side = new THREE.Vector3(-dir.y, dir.x, 0).multiplyScalar(Math.cos(a)).add(new THREE.Vector3(0, 0, Math.sin(a)));
      needles[n % 3 ? 0 : 1].push({ at: path.getPointAt(t), dir: dir.clone().multiplyScalar(0.95).add(side), length: (0.4 - 0.17 * t) * (0.8 + random() * 0.4), width: 0.015 });
    }
  }
  put(spikes(needles[0]), mat({ color: "#2c6045", roughness: 0.55, side: THREE.DoubleSide }), 0);
  put(spikes(needles[1]), mat({ color: "#6b9a6a", roughness: 0.55, side: THREE.DoubleSide }), 0);
  // 호랑가시 잎: 가장자리에 뾰족한 톱니, 가운데 잎맥이 접힌다
  const half = (t) => { const s = (t * 4) % 1; return 0.26 * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.02)) ** 0.7 * (0.62 + 0.55 * Math.abs(s - 0.5) * 2 * (t > 0.06 && t < 0.97 ? 1 : 0.5)); };
  for (const [angle, scale, tilt] of [[2.5, 1.05, 0.25], [0.55, 1.0, -0.2], [4.0, 0.85, 0.15]]) {
    const n = 96, m = 12, p = [], f = [];
    for (let i = 0; i <= n; i++) for (let j = -m; j <= m; j++) {
      const t = i / n, s = j / m, w = half(t);
      p.push(t * 1.15, s * w, 0.16 * Math.sin(t * Math.PI) + 0.1 * Math.abs(s) ** 0.8 * (w / 0.26) + 0.05 * Math.sin(t * 25) * s * s);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m * 2; j++) { const a = i * (2 * m + 1) + j, b = a + 2 * m + 1; f.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); g.computeVertexNormals();
    const leaf = put(g, mat({ color: "#17583a", roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), 0.7);
    leaf.scale.setScalar(scale); leaf.rotation.set(tilt, 0, angle, "ZXY"); leaf.position.z = 0.1;
    const vein = put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 0.97].map((t) => new THREE.Vector3(t * 1.15, 0, 0.165 * Math.sin(t * Math.PI) + 0.01))), 30, 0.012, 6), mat({ color: "#8fbf86", roughness: 0.5 }), 0);
    vein.scale.copy(leaf.scale); vein.rotation.copy(leaf.rotation); vein.position.copy(leaf.position);
  }
  for (const [x, y, z, r] of [[-0.02, 0.17, 0.42, 0.185], [0.2, -0.1, 0.46, 0.175], [-0.17, -0.13, 0.5, 0.19]]) {
    put(new THREE.SphereGeometry(r, 48, 32).translate(x, y, z), mat({ color: "#c0101c", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }), 0.7);
    put(new THREE.SphereGeometry(r * 0.17, 16, 12).translate(x + r * 0.35, y - r * 0.45, z + r * 0.82), mat({ color: "#2b1710", roughness: 0.8 }), 0);
  }
  add(group);
  return group;
}

export async function buildTitle() {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=block" });
  await new Promise((ok, fail) => { link.onload = ok; link.onerror = fail; document.head.append(link); });
  if (!(await document.fonts.load(`${FONT}px "Gowun Dodum"`, TEXT)).length) throw new Error("고운돋움 글꼴을 불러오지 못했습니다");
  const c = new OffscreenCanvas(GW, GH).getContext("2d", { willReadFrequently: true });
  c.font = `${FONT}px "Gowun Dodum"`; c.textAlign = "center"; c.lineJoin = c.lineCap = "round"; c.lineWidth = 19;
  c.fillText(TEXT, GW / 2, BASELINE); c.strokeText(TEXT, GW / 2, BASELINE);
  const pixels = c.getImageData(0, 0, GW, GH).data;
  const letter = new Uint8Array(GW * GH).map((_, i) => (pixels[i * 4 + 3] > 127 ? 1 : 0));

  // 획의 윗면에만 눈을 얹고, 군데군데 두께를 달리해 흘러내린 모양을 만든다
  const drip = noiseField(GW, GH, 34, 3), rough = noiseField(GW, GH, 13, 4), snow = new Float32Array(GW * GH);
  for (let x = 0; x < GW; x++) {
    const depth = 7 + 20 * drip[x] ** 1.6;
    for (let y = 40; y < GH; y++) {
      if (!letter[y * GW + x] || letter[(y - 1) * GW + x]) continue;
      for (let v = -9; v < depth; v++) snow[(y + v) * GW + x] = 1;
    }
  }
  const soft = blur(snow, 4, 2);
  const cap = Uint8Array.from(soft, (v) => (v > 0.45 ? 1 : 0));

  const scene = new THREE.Scene();
  const add = (o) => scene.add(o);
  const letters = new THREE.Mesh(puff(letter, 20, 22), mat({ color: "#174a37", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }));

  const drift = new THREE.Mesh(puff(cap, 15, 17, rough.map((v) => v * 5)), mat({ color: "#eaf3fb", roughness: 0.8 }));
  drift.position.z = 0.15;
  add(letters); add(drift);

  // 모자는 첫 글자 'ㅈ' 위에, 솔가지는 마지막 글자 옆 아래에 둔다
  const columns = [];
  for (let x = 0; x < GW; x++) { let on = false; for (let y = 0; y < GH && !on; y++) on = !!letter[y * GW + x]; columns.push(on); }
  const left = columns.indexOf(true), right = columns.lastIndexOf(true);
  let top = 0;
  while (!letter.subarray(top * GW + left, top * GW + left + 200).some(Boolean)) top++;
  const cap3d = hat(add);
  cap3d.position.set((left + 62 - GW / 2) / 100, (BASELINE - top) / 100 + 0.36, 0.35);
  cap3d.rotation.set(0.22, 0, 0.2);
  cap3d.scale.setScalar(0.88);
  const green = sprig(add);
  green.position.set((right - GW / 2) / 100 + 0.32, 0.02, 0.35);
  green.scale.setScalar(0.92);
  return scene;
}

// 화면 아래에 얕게 쌓인 눈. 가운데는 낮고 양 끝은 조금 높으며 솔가지가 묻혀 있다
export function buildDrift() {
  const scene = new THREE.Scene(), nx = 900, nz = 90, p = [], f = [];
  const lump = noiseField(nx + 1, nz + 1, 38, 12), small = noiseField(nx + 1, nz + 1, 9, 13);
  const crest = (x) => 0.62 + 0.38 * (Math.abs(x) / 12) ** 2 + 0.13 * Math.sin(x * 0.75 + 0.6) + 0.08 * Math.sin(x * 1.7 + 2) + 0.03 * Math.sin(x * 4.1);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * 25, s = j / nz, k = j * (nx + 1) + i;
    p.push(x, -0.3 + (crest(x) + 0.3) * Math.sin((s * Math.PI) / 2) ** 0.75 + ((lump[k] - 0.5) * 0.5 + (small[k] - 0.5) * 0.05) * Math.sin(s * Math.PI), 2.4 * (1 - s) ** 1.2);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; f.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(f); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, mat({ color: "#b3bcc4", roughness: 0.9, side: THREE.DoubleSide })));
  for (const [x, angle, size] of [[-11.1, 0.5, 0.68], [11.0, -0.35, 0.62]]) {
    const green = sprig((o) => scene.add(o));
    green.position.set(x, crest(x) + 0.02, 0.35);
    green.rotation.z = angle;
    green.scale.setScalar(size);
  }
  return scene;
}
