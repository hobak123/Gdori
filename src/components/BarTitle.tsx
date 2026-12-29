// 작은 줄조명이 걸린 '지도리 Bar' 겨울 간판 (제목 그림은 tools/render로 제작)
import { useId } from "react";

// 가는 전선 두 줄이 엇갈려 늘어진다: 지나는 점들의 [x, y]
const WIRES = [
  [[-20, 14], [150, 78], [330, 40], [480, 12], [700, 8], [860, 34], [1040, 88], [1220, 20]],
  [[-20, 62], [120, 28], [290, 92], [430, 48], [600, 4], [770, 48], [930, 96], [1090, 30], [1220, 66]],
];

// 점들을 부드럽게 잇는 곡선 위의 위치 (Catmull-Rom)
function pointAt(points: number[][], at: number): [number, number] {
  const i = Math.min(points.length - 2, Math.floor(at)), t = at - i;
  const p = [i - 1, i, i + 1, i + 2].map((k) => points[Math.min(points.length - 1, Math.max(0, k))]);
  const mix = (k: number) =>
    0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t ** 2 + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
  return [mix(0), mix(1)];
}

const wirePath = (points: number[][]) =>
  "M" + Array.from({ length: (points.length - 1) * 12 + 1 }, (_, i) => pointAt(points, i / 12).map((v) => v.toFixed(1)).join(" ")).join("L");

const lights = WIRES.flatMap((points, w) =>
  Array.from({ length: (points.length - 1) * 4 }, (_, i) => {
    const [x, y] = pointAt(points, (i + 0.5) / 4);
    return { x, y: y + (i % 2 ? 3.5 : -3.5), wireY: y, size: [1, 0.78, 1.15, 0.88][(i + w) % 4], delay: -((i * 1.37 + w * 0.9) % 4) };
  }),
);

function FairyLights() {
  const id = useId();
  return (
    <svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMin slice" className="fairy-lights" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#FFB63D" stopOpacity=".75" />
          <stop offset=".3" stopColor="#FFC45C" stopOpacity=".34" />
          <stop offset="1" stopColor="#FFD98F" stopOpacity="0" />
        </radialGradient>
      </defs>
      {WIRES.map((points, i) => (
        <path key={i} d={wirePath(points)} fill="none" stroke="#A9855A" strokeWidth="1.1" />
      ))}
      {lights.map(({ x, y, wireY, size, delay }, i) => (
        <g key={i}>
          <path d={`M${x} ${wireY}V${y}`} stroke="#A9855A" strokeWidth="1.1" />
          <circle className="twinkle" style={{ animationDelay: `${delay}s` }} cx={x} cy={y} r={19 * size} fill={`url(#${id})`} />
          <ellipse cx={x} cy={y} rx={2.7 * size} ry={3.5 * size} fill="#FFD36B" stroke="#E79A2C" strokeWidth=".7" />
          <circle cx={x - 0.5} cy={y - 0.8} r={1.3 * size} fill="#FFFBEA" />
        </g>
      ))}
    </svg>
  );
}

export default function BarTitle() {
  return (
    <div className="relative pt-3">
      <FairyLights />
      <h1 className="relative">
        <img src="/title.webp" width={1200} height={354} alt="지도리 Bar" className="mx-auto h-auto w-full max-w-[26rem]" />
      </h1>
    </div>
  );
}
