// 랜덤박스 그림: 리본을 묶은 브라운 상자와 둘레에 뜬 물음표를 3D로 만드는 함수
import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const mat = (options) => new THREE.MeshPhysicalMaterial(options);
const curve = (points) => new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)));

// 곡선을 따라가는 천 띠. width(t)는 그 자리의 폭
function band(path, width) {
  const N = 90, M = 10, p = [], f = [];
  for (let i = 0; i <= N; i++) {
    const c = path.getPointAt(i / N), w = width(i / N);
    for (let j = 0; j <= M; j++) p.push(c.x, c.y, c.z + (j / M - 0.5) * w);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; f.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(f); g.computeVertexNormals();
  return g;
}

export function buildBox() {
  const scene = new THREE.Scene(), box = new THREE.Group();
  const paper = mat({ color: "#7d4320", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const ribbon = mat({ color: "#e0a75c", roughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color("#ffe2ae"), side: THREE.DoubleSide });
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m; };
  const block = (w, h, d, material, y, r = 0.12) => put(box, new RoundedBoxGeometry(w, h, d, 5, r), material, 0, y);

  block(4, 3.1, 4, paper, 0);
  block(4.36, 1.15, 4.36, paper, 1.75);
  for (const [w, d] of [[0.95, 0], [0, 0.95]]) {
    block(w || 4.07, 3.1, d || 4.07, ribbon, 0, 0.05);
    block(w || 4.44, 1.2, d || 4.44, ribbon, 1.76, 0.09);
  }

  const bow = new THREE.Group();
  for (const side of [1, -1]) {
    const loop = curve([[0, 0], [0.75, 0.85], [1.65, 1.4], [2.25, 1.05], [2.05, 0.4], [1.1, 0.08], [0, 0]].map(([x, y]) => [x * side, y]));
    put(bow, band(loop, (t) => 0.45 + 0.75 * Math.sin(Math.PI * t) ** 0.8), ribbon);
    put(bow, band(curve([[0, 0, 0.1], [0.6 * side, 0.12, 0.5], [1.25 * side, 0.02, 1.0], [1.7 * side, 0.1, 1.35]]), () => 0.62), ribbon);
  }
  put(bow, new RoundedBoxGeometry(0.62, 0.55, 0.72, 5, 0.2), ribbon, 0, 0.18);
  bow.position.y = 2.4;
  bow.rotation.y = 0.5;
  box.add(bow);
  box.rotation.set(0.42, -0.6, 0, "XYZ");
  scene.add(box);

  // 물음표: 굵은 관을 구부리고 끝은 둥글게, 아래에 점
  const hook = curve([[-0.55, 0.62], [-0.42, 1.08], [0.05, 1.27], [0.52, 1.02], [0.55, 0.52], [0.18, 0.14], [0, -0.3]]);
  const caramel = mat({ color: "#b5651d", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cocoa = mat({ color: "#5a2f17", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  for (const [x, y, size, tilt, material] of [
    [-3.95, 0.9, 1.1, 0.22, caramel], [3.95, 2.2, 1.05, -0.22, caramel], [3.95, -1.6, 0.85, -0.3, caramel],
    [-3.2, 3.75, 0.72, 0.28, cocoa], [2.75, 4.35, 0.62, -0.12, cocoa], [-3.7, -1.95, 0.72, 0.12, cocoa],
  ]) {
    const mark = new THREE.Group();
    put(mark, new THREE.TubeGeometry(hook, 80, 0.23, 20), material);
    for (const t of [0, 1]) put(mark, new THREE.SphereGeometry(0.23, 24, 16), material, ...hook.getPointAt(t));
    put(mark, new THREE.SphereGeometry(0.27, 32, 24), material, 0, -0.88);
    mark.position.set(x, y, 2);
    mark.rotation.set(0, -0.25, tilt);
    mark.scale.setScalar(size);
    scene.add(mark);
  }
  return scene;
}
