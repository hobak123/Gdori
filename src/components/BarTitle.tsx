// 작은 줄조명 한 줄이 걸린 '지도리 Bar' 겨울 간판 (제목 그림은 tools/render로 제작)
import { useId } from "react";

// 화면 위쪽에 걸린 전선. PEGS: 걸린 곳의 x, SAGS: 그 사이가 늘어진 깊이
const PEGS = [-70, 185, 440, 760, 1015, 1270];
const SAGS = [56, 56, 12, 56, 56];
const TOP = -4, GAP = 42;

// 줄이 제 무게로 늘어진 곡선 (현수선). u는 -1~1
const hang = (sag: number, u: number) => TOP + (sag * (Math.cosh(1.5) - Math.cosh(1.5 * u))) / (Math.cosh(1.5) - 1);

const spans = SAGS.map((sag, i) => {
  const from = PEGS[i], width = PEGS[i + 1] - from, count = Math.round(width / GAP);
  const at = (t: number) => ({ x: from + width * t, y: hang(sag, t * 2 - 1) });
  return {
    path: "M" + Array.from({ length: 25 }, (_, k) => at(k / 24)).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L"),
    bulbs: Array.from({ length: count }, (_, k) => ({ ...at((k + 0.5) / count), delay: -((k * 1.37 + i * 0.9) % 4) })),
  };
});
const wire = spans.map((s) => s.path).join("");
const bulbs = spans.flatMap((s) => s.bulbs);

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
      <path d={wire} fill="none" stroke="#6B5F48" strokeWidth="1.2" strokeLinejoin="round" />
      {bulbs.map(({ x, y, delay }, i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          <circle className="twinkle" style={{ animationDelay: `${delay}s` }} cy="9" r="22" fill={`url(#${id})`} />
          <rect x="-1.8" y="0" width="3.6" height="4.6" rx="0.8" fill="#5A4F38" />
          <path d="M-1.8 4.4C-4 7 -3.9 10.8 0 14.4C3.9 10.8 4 7 1.8 4.4Z" fill="#FFD063" stroke="#E79A2C" strokeWidth=".6" />
          <ellipse cx="-0.5" cy="8.2" rx="1.3" ry="2.2" fill="#FFFBEA" />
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
