// 잔, 술, 얼음, 가니시를 3D 모형으로 만드는 함수 모음 (단위: cm)
import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const v2 = (p) => new THREE.Vector2(p[0], p[1]);
const curve = (points, n = 60) =>
  new THREE.SplineCurve(points.map(v2)).getPoints(n).map((p) => [Math.max(0, p.x), p.y]);

// 줄기와 받침이 있는 잔의 아랫부분 (바깥쪽 선)
const foot = (r, neck) => [
  [0, 0], [r - 0.1, 0], [r, 0.08], [r - 0.05, 0.2],
  ...curve([[r - 0.3, 0.26], [r * 0.45, 0.5], [0.6, 0.95], [0.36, 1.9], [0.32, neck * 0.65], [0.42, neck - 0.2]], 40),
];

// outer: 바깥 선(아래→위), inner: 안쪽 선(아래→위), level: 술 높이, rim: 테두리 반지름과 높이
const GLASSES = {
  highball: {
    outer: [[0, 0], [2.95, 0], [3.1, 0.15], [3.45, 14]],
    inner: [[0, 1.0], [2.7, 1.0], [2.9, 1.25], [3.24, 14]],
    level: 11.9, rim: [3.35, 14],
    ice: { size: 2.5, spots: [[-1.0, 2.7, 0.9], [1.1, 4.6, 0.6], [-0.9, 6.7, 0.9], [1.05, 8.7, 0.7], [-0.9, 10.6, 0.8], [1.0, 11.7, 0.2]] },
  },
  rocks: {
    outer: [[0, 0], [3.75, 0], [3.95, 0.2], [4.5, 9]],
    inner: [[0, 1.3], [3.45, 1.3], [3.72, 1.6], [4.25, 9]],
    level: 6.9, rim: [4.38, 9],
    ice: { size: 3.0, spots: [[-1.7, 3.2, 1.3], [1.6, 3.4, 1.5], [-1.3, 6.2, -1.6], [1.7, 6.6, 0.7]] },
  },
  hurricane: {
    outer: [...foot(3.1, 2.4), ...curve([[0.7, 2.5], [2.3, 3.3], [3.0, 5.2], [2.5, 8.0], [2.5, 10.4], [3.45, 14.6]], 70)],
    inner: curve([[0, 2.95], [1.2, 3.1], [2.15, 3.7], [2.78, 5.3], [2.3, 8.0], [2.3, 10.4], [3.24, 14.6]], 80),
    level: 12.6, rim: [3.35, 14.6],
    ice: { size: 1.35, spots: "crushed" },
  },
  coupe: {
    outer: [...foot(3.5, 7.2), ...curve([[0.55, 7.2], [2.6, 7.8], [4.6, 9.4], [5.15, 11.6]], 50)],
    inner: curve([[0, 7.65], [2.4, 8.0], [4.4, 9.5], [4.97, 11.6]], 50),
    level: 11.15, rim: [5.06, 11.6],
  },
  martini: {
    outer: [...foot(3.6, 7.0), ...curve([[0.5, 7.0], [1.0, 7.5], [3.2, 9.9], [5.6, 12.7]], 40)],
    inner: curve([[0, 7.35], [0.7, 7.55], [3.0, 10.0], [5.42, 12.7]], 40),
    level: 12.3, rim: [5.5, 12.7],
  },
  nosing: {
    outer: [[0, 0], [2.7, 0], [2.85, 0.15], [2.7, 0.5], ...curve([[1.5, 1.2], [1.35, 1.9], [2.6, 2.9], [3.5, 4.7], [3.2, 7.0], [2.55, 9.4], [2.45, 11.2]], 70)],
    inner: curve([[0, 2.5], [1.4, 2.65], [2.6, 3.3], [3.28, 4.8], [2.98, 7.0], [2.34, 9.4], [2.26, 11.2]], 70),
    level: 5.0, rim: [2.36, 11.2],
  },
};

// 위스키 단품에 쓰는 잔 그림. 술 색만 다르다
export const WHISKY_POURS = Object.entries({ gold: ["#F3CF72", "#DDA035"], amber: ["#E9A94A", "#BF6A1E"], mahogany: ["#C9702F", "#7E3214"] })
  .map(([name, colors]) => ({ id: `whisky-${name}`, garnish: [], visual: { glass: "nosing", colors, ice: "none", topping: "none", clarity: 0.95 } }));

function innerRadius(glass, y) {
  const { inner } = glass;
  for (let i = 1; i < inner.length; i++) {
    const [r0, y0] = inner[i - 1];
    const [r1, y1] = inner[i];
    if (y <= y1 && y1 > y0) return r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0);
  }
  return inner.at(-1)[0];
}

function lathe(points, material) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(v2), 160), material);
}

const physical = (options) => new THREE.MeshPhysicalMaterial(options);

function canvasTexture(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const CITRUS = {
  lemon: { rind: "#f0b90f", pith: "#fff6d2", pulp: ["#f9d94a", "#fdeb8f", "#efc021"] },
  lime: { rind: "#4f8f22", pith: "#f1f8d3", pulp: ["#a9cf4c", "#d3e78c", "#86b52f"] },
  orange: { rind: "#ec7a12", pith: "#fff0cf", pulp: ["#fb9f2c", "#ffc56a", "#ee7f13"] },
};

function citrus(kind, random) {
  const { rind, pith, pulp } = CITRUS[kind];
  const face = canvasTexture(1024, (c, n) => {
    c.translate(n / 2, n / 2);
    const R = n / 2;
    c.fillStyle = rind; c.fillRect(-R, -R, n, n);
    c.fillStyle = pith; c.beginPath(); c.arc(0, 0, R * 0.91, 0, 7); c.fill();
    const count = 9;
    for (let i = 0; i < count; i++) {
      c.save();
      c.rotate((i / count) * Math.PI * 2);
      const half = Math.PI / count - 0.045;
      c.beginPath();
      c.moveTo(0, -R * 0.08);
      c.lineTo(Math.sin(-half) * R * 0.76, -Math.cos(half) * R * 0.76);
      c.quadraticCurveTo(Math.sin(-half) * R * 0.86, -Math.cos(half) * R * 0.85, 0, -R * 0.855);
      c.quadraticCurveTo(Math.sin(half) * R * 0.86, -Math.cos(half) * R * 0.85, Math.sin(half) * R * 0.76, -Math.cos(half) * R * 0.76);
      c.closePath();
      c.fillStyle = pulp[0]; c.fill(); c.clip();
      // 과육 알갱이
      for (let k = 0; k < 150; k++) {
        const a = (random() - 0.5) * 2 * half;
        const r0 = R * (0.1 + random() * 0.65);
        const len = R * (0.07 + random() * 0.13);
        c.strokeStyle = pulp[1 + (random() > 0.55)];
        c.globalAlpha = 0.25 + random() * 0.45;
        c.lineWidth = 3 + random() * 9; c.lineCap = "round";
        c.beginPath(); c.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
        c.lineTo(Math.sin(a) * (r0 + len), -Math.cos(a) * (r0 + len)); c.stroke();
      }
      c.restore();
    }
  });
  const flesh = physical({ map: face, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const skin = physical({ color: rind, roughness: 0.42, clearcoat: 0.4 });
  return new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.5, 96), [skin, flesh, flesh]);
}

function cherry() {
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(1.0, 64, 48);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    if (p.getY(i) > 0) p.setY(i, p.getY(i) * 0.93 - 0.26 * Math.exp(-r * r * 9));
  }
  geometry.computeVertexNormals();
  const body = new THREE.Mesh(geometry, physical({ color: "#a50f1c", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }));
  const path = new THREE.CatmullRomCurve3([[0, 0.55, 0], [0.12, 1.5, 0], [0.55, 2.7, 0.1], [1.35, 3.7, 0.1]].map((a) => new THREE.Vector3(...a)));
  const stem = new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.075, 10), physical({ color: "#5d4a1c", roughness: 0.6 }));
  group.add(body, stem);
  return group;
}

function pineapple(random) {
  const group = new THREE.Group();
  const angle = 0.62;
  const R = 4.1;
  const flesh = new THREE.Shape();
  flesh.moveTo(-0.32, 0.7);
  flesh.lineTo(-Math.sin(angle) * R, Math.cos(angle) * R);
  flesh.absarc(0, 0, R, Math.PI / 2 + angle, Math.PI / 2 - angle, true);
  flesh.lineTo(0.32, 0.7);
  const map = canvasTexture(1024, (c, n) => {
    const g = c.createLinearGradient(0, n, 0, 0);
    g.addColorStop(0, "#fdeb9c"); g.addColorStop(0.35, "#fbd548"); g.addColorStop(1, "#f3b41f");
    c.fillStyle = g; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 420; i++) {
      const a = (random() - 0.5) * 1.5;
      const r = n * (0.15 + random() * 0.85);
      c.strokeStyle = ["#fff0a8", "#e39c12", "#ffdc62"][Math.floor(random() * 3)];
      c.globalAlpha = 0.3; c.lineWidth = 2 + random() * 8; c.lineCap = "round";
      c.beginPath(); c.moveTo(n / 2 + Math.sin(a) * r, n - Math.cos(a) * r);
      c.lineTo(n / 2 + Math.sin(a) * (r + 60), n - Math.cos(a) * (r + 60)); c.stroke();
    }
  });
  const body = new THREE.ExtrudeGeometry(flesh, { depth: 0.55, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 40 });
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) body.attributes.uv.setXY(i, pos.getX(i) / 5 + 0.5, pos.getY(i) / 4.4);
  group.add(new THREE.Mesh(body, physical({ map, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 })));
  // 껍질의 울퉁불퉁한 눈
  for (let i = 0; i < 7; i++) {
    const a = -angle + ((i + 0.5) / 7) * 2 * angle;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), physical({ color: i % 2 ? "#8a6420" : "#a37a2a", roughness: 0.65 }));
    eye.scale.set(1, 0.55, 1.05);
    eye.position.set(Math.sin(a) * (R + 0.06), Math.cos(a) * (R + 0.06), 0.27);
    eye.rotation.z = -a;
    group.add(eye);
  }
  // 잎
  [[-0.5, 2.9], [0.45, 3.2], [-0.05, 3.9], [0.95, 2.3], [-1.0, 2.2]].forEach(([lean, len], i) => {
    const leaf = new THREE.Shape();
    leaf.moveTo(-0.32, 0);
    leaf.quadraticCurveTo(-0.42, len * 0.45, 0, len);
    leaf.quadraticCurveTo(0.42, len * 0.45, 0.32, 0);
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(leaf, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 20 }),
      physical({ color: ["#4d7f2c", "#659a37", "#3f7027", "#7aab48", "#588c33"][i], roughness: 0.45 }),
    );
    mesh.position.set(lean * 0.45, R - 0.1, 0.05 + i * 0.09);
    mesh.rotation.z = -lean * 0.75;
    group.add(mesh);
  });
  return group;
}

function coffeeBeans() {
  const group = new THREE.Group();
  [[-0.95, 0.1, 0.5], [0.05, -0.75, 1.6], [0.85, 0.35, 2.7]].forEach(([x, z, turn]) => {
    const bean = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), physical({ color: "#3a1c0e", roughness: 0.32, clearcoat: 0.5 }));
    body.scale.set(0.78, 0.36, 0.52);
    const crease = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 12), physical({ color: "#120703", roughness: 0.8 }));
    crease.scale.set(0.7, 0.05, 0.05);
    crease.position.y = 0.345;
    bean.add(body, crease);
    bean.position.set(x, 0.16, z);
    bean.rotation.y = turn;
    group.add(bean);
  });
  return group;
}

function mint() {
  const group = new THREE.Group();
  // [기울기, 옆 방향, 높이, 길이]
  [[-1.0, 0, 0.5, 2.1], [1.0, 0.1, 0.6, 2.1], [-0.55, 0.25, 1.2, 2.0], [0.6, 0.3, 1.3, 1.9], [0.05, 0.5, 1.7, 1.7]].forEach(([lean, z, y, len], i) => {
    // 가장자리가 톱니 모양이고 가운데 잎맥이 접힌 잎
    const rows = 24, cols = 10, points = [], faces = [];
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= cols; c++) {
        const t = r / rows, u = (c / cols) * 2 - 1;
        const half = len * 0.36 * Math.sin(Math.PI * t ** 0.8) * (1 + 0.09 * Math.abs(u) * (r % 3 - 1));
        points.push(u * half, t * len, Math.abs(u) * 0.22 + 0.05 * Math.sin(t * 34 - Math.abs(u) * 5) - 0.35 * t * t);
        if (r < rows && c < cols) { const a = r * (cols + 1) + c; faces.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); }
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const leaf = new THREE.Mesh(geometry, physical({ color: ["#3f8a2f", "#4c9a38", "#5aa842", "#489336", "#74bd55"][i], roughness: 0.5, side: THREE.DoubleSide }));
    leaf.position.set(lean * 0.15, y, z);
    leaf.rotation.set(0.15, 0, -lean * 1.05);
    group.add(leaf);
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.4, 12), physical({ color: "#5c8f3a", roughness: 0.6 }));
  group.add(stem);
  return group;
}

// recipe.visual과 garnish만 보고 한 잔을 조립한다. userData.ink는 펜선 농도다.
export function buildDrink(recipe) {
  const { visual, garnish } = recipe;
  const glass = GLASSES[visual.glass];
  const random = seeded([...recipe.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7));
  const scene = new THREE.Scene();
  const add = (object, ink) => {
    object.traverse((o) => { if (o.isMesh) o.userData.ink = ink; });
    scene.add(object);
    return object;
  };

  add(lathe([...glass.outer, [glass.rim[0], glass.rim[1] + 0.09], ...[...glass.inner].reverse()],
    physical({ transmission: 1, roughness: 0, ior: 1.5, attenuationColor: "#dce9ec", attenuationDistance: 11 })), 1);

  // 술: 유리 안쪽 벽과 살짝 겹치게 해서 틈이 보이지 않게 한다
  const { level } = glass;
  const bottom = glass.inner[0][1];
  const foam = visual.topping === "foam" ? 1.0 : 0;
  const side = [];
  for (let i = 0; i <= 60; i++) {
    const y = bottom + ((level - foam - bottom) * i) / 60;
    side.push([i === 0 ? 0 : innerRadius(glass, y) + 0.03, y - (i === 0 ? 0.03 : 0)]);
  }
  const top = level - foam;
  const liquid = lathe([...side, [innerRadius(glass, top) - 0.15, top - 0.06], [0, top - 0.06]],
    physical({ vertexColors: true, transmission: visual.clarity, roughness: 0.04, ior: 1.34 }));
  // 맑은 술은 앞뒤로 두 번 색이 겹쳐 어두워지므로 그만큼 옅게 시작한다
  const stops = visual.colors.map((c) => {
    const color = new THREE.Color(c);
    return color.setRGB(...color.toArray().map((v) => v ** (1 - 0.5 * visual.clarity)));
  });
  const pos = liquid.geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(0.9999, Math.max(0, (top - pos.getY(i)) / (top - bottom))) * (stops.length - 1);
    new THREE.Color().lerpColors(stops[Math.floor(t)], stops[Math.min(stops.length - 1, Math.floor(t) + 1)], t % 1).toArray(colors, i * 3);
  }
  liquid.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  add(liquid, foam ? 0 : 0.4);

  if (foam) {
    const map = canvasTexture(1024, (c, n) => {
      c.fillStyle = "#cda06a"; c.fillRect(0, 0, n, n);
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = ["#e4c08f", "#b98850", "#f0d6ac", "#a87440"][Math.floor(random() * 4)];
        c.globalAlpha = 0.35;
        c.beginPath(); c.arc(random() * n, random() * n, 1 + random() * 5, 0, 7); c.fill();
      }
    });
    add(lathe([[0, top - 0.04], [innerRadius(glass, top) + 0.03, top - 0.04], [innerRadius(glass, level) + 0.03, level], [innerRadius(glass, level) - 0.2, level - 0.05], [0, level - 0.05]],
      physical({ map, roughness: 0.7 })), 0);
  }

  if (visual.ice !== "none" && glass.ice) {
    const { size, spots } = visual.ice === "crushed" ? { size: 1.35, spots: "crushed" } : glass.ice;
    const places = spots === "crushed"
      ? Array.from({ length: 46 }, () => {
          const y = bottom + 1.2 + random() * (level - bottom - 0.6);
          const r = (innerRadius(glass, y) - size * 0.42) * (0.7 + 0.3 * random());
          const a = random() * Math.PI * 2;
          return [Math.cos(a) * r, y, Math.sin(a) * r];
        })
      : spots;
    const ice = physical({ color: "#fbfeff", transmission: 0.6, roughness: 0.12, ior: 1.31, clearcoat: 0.6 });
    for (const [x, y, z] of places) {
      const s = size * (0.88 + random() * 0.2);
      const cube = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 4, s * 0.12), ice);
      cube.position.set(x, y, z);
      cube.rotation.set((random() - 0.5) * 0.9, random() * 3, (random() - 0.5) * 0.9);
      add(cube, spots === "crushed" ? 0.25 : 0.42);
    }
  }

  if (visual.topping === "fizz") {
    const bubble = physical({ color: "#ffffff", roughness: 0.1, clearcoat: 1 });
    for (let i = 0; i < 70; i++) {
      const y = bottom + 0.4 + random() * (level - bottom - 0.6);
      const a = Math.PI * (0.05 + random() * 0.9);
      const r = innerRadius(glass, y) - 0.02;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05 + random() * 0.07, 14, 10), bubble);
      ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      add(ball, 0);
    }
  }

  const [rimR, rimY] = glass.rim;
  for (const id of garnish) {
    if (id in CITRUS) {
      const slice = citrus(id, random);
      slice.rotation.set(Math.PI / 2 - 0.12, 0, 0.0);
      const holder = new THREE.Group();
      holder.add(slice);
      holder.position.set(rimR + 0.05, rimY + 0.75, 0.15);
      holder.rotation.set(0, -0.42, -0.12);
      add(holder, 0.95);
    } else if (id === "cherry") {
      const c = cherry();
      const r = innerRadius(glass, level);
      c.position.set(-r * 0.45, level + 0.6, r * 0.5);
      c.rotation.set(0.1, 0.2, 0.22);
      add(c, 0.95);
    } else if (id === "pineapple") {
      const w = pineapple(random);
      w.scale.setScalar(0.78);
      w.position.set(rimR - 0.5, rimY - 1.5, 0.1);
      w.rotation.set(0, -0.35, -0.38);
      add(w, 0.9);
    } else if (id === "mint") {
      const sprig = mint();
      sprig.position.set(-innerRadius(glass, level) * 0.45, level + 0.9, 0.6);
      sprig.rotation.z = 0.12;
      sprig.scale.setScalar(1.15);
      add(sprig, 0.85);
    } else if (id === "coffee-beans") {
      const beans = coffeeBeans();
      beans.position.y = level;
      beans.scale.setScalar(1.15);
      add(beans, 0.7);
    }
  }
  return scene;
}

// 전선에 거꾸로 매달린 에디슨 전구. 소켓 윗면이 y=0이다
export function buildBulb() {
  const scene = new THREE.Scene();
  const put = (geometry, material, part) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.part = part;
    scene.add(mesh);
    return mesh;
  };
  const outer = curve([[0, -9.6], [1.25, -9.32], [2.2, -8.3], [2.5, -6.95], [2.15, -5.3], [1.45, -3.9], [1.12, -3.0], [1.08, -2.3]], 90);
  const inner = outer.map(([r, y]) => [Math.max(0, r - 0.09), y + 0.1 * (1 - r / 2.5)]);
  put(new THREE.LatheGeometry([...outer, ...inner.reverse()].map(v2), 120),
    physical({ transmission: 1, roughness: 0, ior: 1.45, attenuationColor: "#ffd9a0", attenuationDistance: 3 }), "glass");

  // 소켓: 짙은 청동색 몸통, 나사 홈, 황동 테
  const bronze = physical({ color: "#7a5740", metalness: 0.6, roughness: 0.38 });
  const brass = physical({ color: "#c8953f", metalness: 1, roughness: 0.25 });
  put(new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.5, -0.1], [0.52, -0.42], [0.95, -0.62], [1.18, -0.85], [1.2, -2.0], [1.12, -2.1], [0, -2.1]].reverse().map(v2), 80), bronze, "socket");
  [-1.1, -1.4, -1.7].forEach((y) => put(new THREE.TorusGeometry(1.2, 0.07, 12, 80).rotateX(Math.PI / 2).translate(0, y, 0), bronze, "socket"));
  put(new THREE.LatheGeometry([[1.0, -2.05], [1.26, -2.08], [1.3, -2.28], [1.26, -2.5], [1.05, -2.54]].reverse().map(v2), 80), brass, "socket");

  // 유리 심지와 빛나는 필라멘트
  put(new THREE.LatheGeometry(curve([[0, -5.0], [0.16, -4.9], [0.17, -3.6], [0.42, -2.6], [0.6, -2.2]], 30).map(v2), 40),
    physical({ transmission: 1, roughness: 0.02, ior: 1.45 }), "stem");
  const glow = new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffb347", emissiveIntensity: 5 });
  const loops = 6;
  const points = [];
  for (let i = 0; i <= loops * 2; i++) {
    const a = (i / (loops * 2)) * Math.PI * 1.9 + 0.25;
    const low = i % 2 === 0;
    points.push(new THREE.Vector3(Math.cos(a) * (low ? 0.85 : 0.62), low ? -7.7 : -4.5, Math.sin(a) * (low ? 0.85 : 0.62)));
  }
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35), 400, 0.06, 10), glow, "filament");
  return scene;
}
