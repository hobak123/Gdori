// 사다리타기 그림: 나무 사다리와 그 위를 타고 내려가는 금색 길을 3D로 만드는 함수
import * as THREE from "three/webgpu";

const mat = (options) => new THREE.MeshPhysicalMaterial(options);

export function buildLadder() {
  const scene = new THREE.Scene(), ladder = new THREE.Group();
  const wood = mat({ color: "#6b381b", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const gold = mat({ color: "#e3a32c", metalness: 0.35, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const red = mat({ color: "#b93a26", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  // 두 점을 잇는 둥근 막대
  const rod = ([x0, y0], [x1, y1], r, material, z = 0) => {
    const length = Math.hypot(x1 - x0, y1 - y0), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, length, 12, 24), material);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
    ladder.add(m);
  };
  const ball = (x, y, r, material) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 30), material); m.position.set(x, y, 0.25); ladder.add(m); };

  for (const x of [-2.1, 0, 2.1]) rod([x, 2], [x, -2], 0.2, wood);
  for (const [x, y] of [[-2.1, 1.1], [0, 0.2], [-2.1, -0.9], [0, -1.35]]) rod([x, y], [x + 2.1, y], 0.16, wood);
  const way = [[-2.1, 2], [-2.1, 1.1], [0, 1.1], [0, 0.2], [2.1, 0.2], [2.1, -1.35], [0, -1.35], [0, -2]];
  way.slice(1).forEach((to, i) => rod(way[i], to, 0.2, gold, 0.25));
  ball(-2.1, 2.1, 0.5, red);
  ball(0, -2.1, 0.5, gold);
  ladder.rotation.set(0.12, -0.2, 0);
  scene.add(ladder);
  return scene;
}
