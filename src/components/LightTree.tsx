// 벽에 줄조명을 지그재그로 걸어 만든 작은 트리. 10초에 한 번 네온처럼 지지직거린다
import { useId } from "react";

// 전선이 꺾이는 곳. 오른쪽으로 비스듬히 내려갔다가 왼쪽으로 거의 수평으로 돌아온다
const TURNS = [[100, 44], [134, 72], [66, 77], [152, 113], [48, 118], [170, 155], [30, 160], [188, 200], [14, 205]];
const BAUBLES = [[84, 75], [122, 100], [70, 117], [136, 156], [58, 166], [104, 203], [160, 201]];

const legs = TURNS.slice(1).map(([x1, y1], i) => {
  const [x0, y0] = TURNS[i];
  const length = Math.hypot(x1 - x0, y1 - y0), sag = length * 0.03, count = Math.round(length / 17);
  return {
    path: `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`,
    bulbs: Array.from({ length: count }, (_, k) => {
      const t = (k + 0.5) / count;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t)];
    }),
  };
});
const bulbs = legs.flatMap((leg) => leg.bulbs);

const star = (outer: number, inner: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer, a = (i * Math.PI) / 5 - Math.PI / 2 + 0.06;
    return `${(100 + Math.cos(a) * r).toFixed(1)},${(25 + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
const starBulbs = [[100, 13], [89.5, 21.5], [110.5, 21.5], [94, 34], [107, 34], [100, 24]];

export default function LightTree() {
  const id = useId();
  return (
    <svg viewBox="0 0 200 222" className="light-tree" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#FFB02E" stopOpacity=".85" />
          <stop offset=".35" stopColor="#FFC357" stopOpacity=".4" />
          <stop offset="1" stopColor="#FFDC94" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}ball`} cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#FF8B80" />
          <stop offset=".35" stopColor="#CC1B24" />
          <stop offset="1" stopColor="#6E0910" />
        </radialGradient>
      </defs>

      {/* 꺼져 있어도 보이는 것: 전선, 전구 유리, 별 상자, 방울 */}
      {legs.map(({ path }) => (
        <path key={path} d={path} fill="none" stroke="#B59A6B" strokeOpacity=".7" strokeWidth=".9" />
      ))}
      {bulbs.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.7" fill="#E9DCC0" stroke="#C4AC7E" strokeWidth=".6" />
      ))}
      <polygon points={star(24, 11)} transform="translate(-1.6 2)" fill="#B98A3E" stroke="#B98A3E" strokeWidth="2" strokeLinejoin="round" />
      <polygon points={star(24, 11)} fill="#F6E8C8" stroke="#D9B467" strokeWidth="1.6" strokeLinejoin="round" />

      <g className="neon">
        <circle cx="100" cy="25" r="40" fill={`url(#${id}glow)`} opacity=".6" />
        <polygon points={star(21, 9.5)} fill="#FFE7A6" />
        {bulbs.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={[13, 10.5, 14.5][i % 3]} fill={`url(#${id}glow)`} />
        ))}
        {bulbs.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.9" fill="#FFF7DC" stroke="#FFB937" strokeWidth="1.1" />
        ))}
        {starBulbs.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.3" fill="#FFFDF2" stroke="#FFC04A" strokeWidth=".9" />
        ))}
      </g>

      {BAUBLES.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y}v5`} stroke="#B59A6B" strokeWidth=".8" />
          <rect x={x - 1.3} y={y + 4} width="2.6" height="2" fill="#D9B467" />
          <circle cx={x} cy={y + 10} r="4.6" fill={`url(#${id}ball)`} />
        </g>
      ))}
    </svg>
  );
}
