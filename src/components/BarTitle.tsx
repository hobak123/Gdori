// 전구 줄이 걸린 '지도리 Bar' 간판
import { useId } from "react";

// 전구 줄 세 가닥: 시작점, 늘어지는 조절점, 끝점, 전구 수
const STRANDS = [
  { a: [-30, -6], b: [185, 236], c: [410, 12], bulbs: 6 },
  { a: [410, 12], b: [600, 112], c: [790, 12], bulbs: 5 },
  { a: [790, 12], b: [1015, 236], c: [1230, -6], bulbs: 6 },
];

const bulbs = STRANDS.flatMap(({ a, b, c, bulbs: count }) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const at = (k: number) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t ** 2 * c[k];
    return { x: at(0), y: at(1) };
  }),
);

function StringLights() {
  const id = useId();
  return (
    <svg viewBox="0 0 1200 230" preserveAspectRatio="xMidYMin slice" className="string-lights" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}halo`}>
          <stop offset="0" stopColor="#FFC24A" stopOpacity=".75" />
          <stop offset=".35" stopColor="#FFCF6B" stopOpacity=".34" />
          <stop offset="1" stopColor="#FFDD94" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}glass`} cx=".5" cy=".55" r=".6">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".35" stopColor="#FFF3C0" />
          <stop offset=".75" stopColor="#FFCB55" />
          <stop offset="1" stopColor="#EE9F2E" />
        </radialGradient>
      </defs>
      {bulbs.map(({ x, y }, i) => (
        <circle key={i} className="halo" style={{ animationDelay: `${-((i * 1.7) % 4)}s` }} cx={x} cy={y + 27} r="52" fill={`url(#${id}halo)`} />
      ))}
      {STRANDS.map(({ a, b, c }) => (
        <path key={a[0]} d={`M${a} Q${b} ${c}`} fill="none" stroke="#4A3427" strokeWidth="2.6" />
      ))}
      {[410, 790].map((x) => (
        <circle key={x} cx={x} cy="12" r="4.5" fill="#4A3427" />
      ))}
      {bulbs.map(({ x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-4.5 0 H4.5 V12 Q4.5 14 2.5 14 H-2.5 Q-4.5 14 -4.5 12 Z" fill="#4A3427" />
          <path d="M-3.8 13 C-5 18 -11.5 22 -11.5 30 A11.5 11.5 0 0 0 11.5 30 C11.5 22 5 18 3.8 13 Z" fill={`url(#${id}glass)`} stroke="#D98E27" strokeWidth=".8" />
          <path d="M-3 17 L-4 28 L-1.4 24.5 L0 29 L1.4 24.5 L4 28 L3 17" fill="none" stroke="#E58A1F" strokeWidth="1" strokeLinejoin="round" />
          <path d="M-7.6 28 Q-7.4 23.5 -4.8 21" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
        </g>
      ))}
    </svg>
  );
}

export default function BarTitle() {
  return (
    <div className="relative pt-28">
      <StringLights />
      <h1 className="relative text-center font-cute text-6xl leading-tight">지도리 Bar</h1>
    </div>
  );
}
