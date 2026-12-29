// 전구 줄이 걸린 '지도리 Bar' 간판 (전구 그림은 tools/render로 제작)
import { useId } from "react";

// 전구 줄 세 가닥: 시작점, 늘어지는 조절점, 끝점, 전구 수
const STRANDS = [
  { a: [-40, -10], b: [190, 178], c: [410, 8], bulbs: 5 },
  { a: [410, 8], b: [600, 56], c: [790, 8], bulbs: 4 },
  { a: [790, 8], b: [1010, 178], c: [1240, -10], bulbs: 5 },
];

const bulbs = STRANDS.flatMap(({ a, b, c, bulbs: count }) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const at = (k: number) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t ** 2 * c[k];
    return { x: at(0), y: at(1), lean: [-3, 2, 4, -2, 1][i % 5] };
  }),
);

function StringLights() {
  const id = useId();
  return (
    <svg viewBox="0 0 1200 230" preserveAspectRatio="xMidYMin slice" className="string-lights" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}halo`}>
          <stop offset="0" stopColor="#FFC65C" stopOpacity=".7" />
          <stop offset=".22" stopColor="#FFC963" stopOpacity=".42" />
          <stop offset=".55" stopColor="#FFD68A" stopOpacity=".15" />
          <stop offset="1" stopColor="#FFE2A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bulbs.map(({ x, y }, i) => (
        <circle key={i} className="halo" style={{ animationDelay: `${-((i * 1.7) % 5)}s` }} cx={x} cy={y + 38} r="72" fill={`url(#${id}halo)`} />
      ))}
      {STRANDS.map(({ a, b, c }) => {
        const d = `M${a} Q${b} ${c}`;
        return (
          <g key={a[0]} fill="none">
            {/* 벽에 진 그림자, 전선, 전선 윗면의 빛, 꼬임 */}
            <path d={d} stroke="#5A3D28" strokeOpacity=".08" strokeWidth="6" transform="translate(4 9)" />
            <path d={d} stroke="#5A3D28" strokeOpacity=".12" strokeWidth="3" transform="translate(4 9)" />
            <path d={d} stroke="#3A281D" strokeWidth="3.4" />
            <path d={d} stroke="#8A6A50" strokeWidth="1.1" transform="translate(0 -.8)" />
            <path d={d} stroke="#21150E" strokeOpacity=".55" strokeWidth="3.4" strokeDasharray="1.2 4.2" />
          </g>
        );
      })}
      {bulbs.map(({ x, y, lean }, i) => (
        <image key={i} href="/bulb.webp" x={x - 17.5} y={y - 2} width="35" height="60" transform={`rotate(${lean} ${x} ${y})`} />
      ))}
    </svg>
  );
}

export default function BarTitle() {
  return (
    <div className="relative pt-21">
      <StringLights />
      <h1 className="relative text-center font-title text-5xl leading-tight">지도리 Bar</h1>
    </div>
  );
}
