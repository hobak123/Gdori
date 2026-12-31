// 명예의 전당 버튼에 쓰는 트로피 그림: 금색 컵과 손잡이, 별, 브라운 받침을 3D로 만드는 함수
import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const mat = (options) => new THREE.MeshPhysicalMaterial(options);

export function buildTrophy() {
  const scene = new THREE.Scene(), cup = new THREE.Group();
  const gold = mat({ color: "#e3a32c", metalness: 0.45, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  const wood = mat({ color: "#6b381b", roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const put = (geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); cup.add(m); return m; };

  // 컵과 기둥을 돌려 깎은 모양
  const side = new THREE.CatmullRomCurve3([[0.95, 0], [0.85, 0.18], [0.32, 0.42], [0.24, 0.8], [0.4, 1.1], [1.05, 1.5], [1.5, 2.3], [1.62, 3.3], [1.68, 3.75]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const outer = side.getPoints(120).map((p) => new THREE.Vector2(p.x, p.y));
  put(new THREE.LatheGeometry([...outer, new THREE.Vector2(1.52, 3.75), new THREE.Vector2(1.42, 2.4), new THREE.Vector2(0, 1.5)], 96), gold);
  put(new THREE.TorusGeometry(1.65, 0.12, 20, 96).rotateX(Math.PI / 2), gold, 0, 3.75);
  put(new THREE.TorusGeometry(0.33, 0.13, 16, 48).rotateX(Math.PI / 2), gold, 0, 0.85);
  for (const s of [1, -1]) {
    const handle = new THREE.CatmullRomCurve3([[1.5, 3.3], [2.2, 3.5], [2.6, 2.95], [2.3, 2.2], [1.35, 1.75]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
    put(new THREE.TubeGeometry(handle, 60, 0.17, 16), gold);
  }
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5, r = i % 2 ? 0.3 : 0.7;
    star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  const mark = put(new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4 }), mat({ color: "#fff1c4", roughness: 0.3, clearcoat: 0.6 }), 0, 2.72, 1.5);
  mark.rotation.x = 0.1;
  put(new RoundedBoxGeometry(2.3, 0.75, 2.3, 5, 0.1), wood, 0, -0.4);
  put(new RoundedBoxGeometry(2.8, 0.35, 2.8, 5, 0.1), wood, 0, -0.9);
  cup.rotation.x = 0.2;
  scene.add(cup);
  return scene;
}
