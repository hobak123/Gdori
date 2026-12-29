// 잔, 액체, 얼음, 가니시를 겹쳐 콜라주 느낌의 칵테일 그림을 조립하는 컴포넌트
import { useId } from "react";
import type { GarnishId, GlassId, Visual } from "../lib/types";

type Glass = {
  bowl: string;
  stem?: string;
  top: number; // 액체 표면 높이
  half: number; // 액체 표면의 반지름
  rim: { y: number; half: number };
  ice: [number, number][];
};

const STEM = (y: number) => `M97 ${y} L97 206 Q92 212 66 215 Q100 225 134 215 Q108 212 103 206 L103 ${y} Z`;

const GLASSES: Record<GlassId, Glass> = {
  highball: {
    bowl: "M62 44 L68 212 Q69 219 77 219 L123 219 Q131 219 132 212 L138 44 Z",
    top: 72,
    half: 36,
    rim: { y: 44, half: 38 },
    ice: [[84, 84], [113, 102], [87, 128], [114, 150], [90, 176]],
  },
  rocks: {
    bowl: "M46 104 L54 209 Q55 219 65 219 L135 219 Q145 219 146 209 L154 104 Z",
    top: 128,
    half: 51,
    rim: { y: 104, half: 54 },
    ice: [[78, 140], [118, 148], [86, 180], [124, 188]],
  },
  hurricane: {
    bowl: "M64 40 C58 84 84 100 77 132 C72 162 80 186 93 194 L107 194 C120 186 128 162 123 132 C116 100 142 84 136 40 Z",
    stem: "M93 193 L96 206 Q90 212 68 215 Q100 225 132 215 Q110 212 104 206 L107 193 Z",
    top: 64,
    half: 35.5,
    rim: { y: 40, half: 36 },
    ice: [[82, 74], [104, 70], [121, 80], [92, 92], [111, 98], [96, 116], [106, 134], [90, 146], [110, 158], [96, 172]],
  },
  coupe: {
    bowl: "M42 88 Q46 146 100 148 Q154 146 158 88 Z",
    stem: STEM(146),
    top: 100,
    half: 56,
    rim: { y: 88, half: 58 },
    ice: [],
  },
  martini: {
    bowl: "M34 72 L97 150 L103 150 L166 72 Z",
    stem: STEM(148),
    top: 86,
    half: 54,
    rim: { y: 72, half: 66 },
    ice: [],
  },
};

const INK = "#3B2417";

function Citrus({ x, y, rind, flesh }: { x: number; y: number; rind: string; flesh: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="23" fill={rind} stroke={INK} strokeWidth="1.6" />
      <circle r="19" fill="#FFF8E4" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <path key={deg} d="M0 -2 L-7.5 -13 Q0 -20 7.5 -13 Z" fill={flesh} transform={`rotate(${deg + 12})`} />
      ))}
    </g>
  );
}

function Garnish({ id, glass }: { id: GarnishId; glass: Glass }) {
  const right = 100 + glass.rim.half - 4;
  const left = 100 - glass.rim.half + 14;
  const { y } = glass.rim;
  switch (id) {
    case "lemon":
      return <Citrus x={right} y={y} rind="#F2C230" flesh="#FBE27A" />;
    case "lime":
      return <Citrus x={right} y={y} rind="#5F9A3A" flesh="#BBD97A" />;
    case "orange":
      return <Citrus x={right} y={y} rind="#EE8A2B" flesh="#FFBE5C" />;
    case "cherry":
      return (
        <g transform={`translate(${left} ${y - 6})`}>
          <path d="M0 -8 Q4 -26 18 -32" fill="none" stroke="#5B3A1E" strokeWidth="2.2" strokeLinecap="round" />
          <circle r="10" fill="#C0282D" stroke={INK} strokeWidth="1.6" />
          <ellipse cx="-3.5" cy="-3.5" rx="2.6" ry="1.8" fill="#fff" opacity=".7" />
        </g>
      );
    case "pineapple":
      return (
        <g transform={`translate(${right - 2} ${y - 4}) rotate(18)`}>
          <path d="M-6 -20 L-14 -42 L-3 -30 L1 -48 L6 -30 L17 -40 L8 -20 Z" fill="#5E9143" stroke={INK} strokeWidth="1.4" />
          <path d="M-20 -20 Q0 -28 20 -20 L3 24 L-3 24 Z" fill="#F7CE4B" stroke={INK} strokeWidth="1.6" />
          <path d="M-14 -10 L8 10 M-4 -21 L12 -4 M14 -10 L-8 10 M4 -21 L-12 -4" stroke="#C98E23" strokeWidth="1.4" />
        </g>
      );
    case "coffee-beans":
      return (
        <g>
          {[[-13, 1, -25], [1, -3, 15], [13, 3, 60]].map(([x, dy, deg]) => (
            <g key={x} transform={`translate(${100 + x} ${glass.top + dy}) rotate(${deg})`}>
              <ellipse rx="6.5" ry="4.5" fill="#3A2013" stroke="#1E0F08" />
              <path d="M-5 0 Q0 -2.5 5 0" fill="none" stroke="#A97B55" strokeWidth="1.2" />
            </g>
          ))}
        </g>
      );
  }
}

export default function CocktailArt({ visual, garnish, label, className }: {
  visual: Visual;
  garnish: GarnishId[];
  label: string;
  className?: string;
}) {
  const id = useId();
  const glass = GLASSES[visual.glass];
  const size = visual.ice === "crushed" ? 14 : 27;
  const onRim = garnish.filter((g) => g !== "coffee-beans");
  const surfaceColor = visual.topping === "foam" ? "#D9B48A" : visual.colors[0];

  return (
    <svg viewBox="0 0 200 240" role="img" aria-label={label} className={`overflow-visible ${className ?? ""}`}>
      <defs>
        <linearGradient id={`${id}liquid`} x1="0" y1="0" x2="0" y2="1">
          {visual.colors.map((color, i) => (
            <stop key={i} offset={i / Math.max(1, visual.colors.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
        <clipPath id={`${id}bowl`}>
          <path d={glass.bowl} />
        </clipPath>
        {/* 붓 자국처럼 농도를 불규칙하게 만든다 */}
        <filter id={`${id}wash`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".025 .012" numOctaves="3" seed="5" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.4 0 0 0 -1" />
        </filter>
        {/* 손으로 그린 선 → 오려 낸 흰 테두리 → 그림자 */}
        <filter id={`${id}cut`} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" result="drawing" />
          <feMorphology in="drawing" operator="dilate" radius="4.5" result="fat" />
          <feColorMatrix in="fat" values="0 0 0 0 1  0 0 0 0 .985  0 0 0 0 .95  0 0 0 40 0" result="border" />
          <feDropShadow in="border" dx="1.5" dy="3" stdDeviation="2.2" floodColor={INK} floodOpacity=".45" result="shadowed" />
          <feMerge>
            <feMergeNode in="shadowed" />
            <feMergeNode in="drawing" />
          </feMerge>
        </filter>
      </defs>

      {/* 뒤에 붙인 색종이 */}
      <path d="M22 62 L58 30 L172 40 L184 120 L170 206 L92 214 L26 196 L14 128 Z" fill={visual.backdrop} opacity=".85" />
      <path d="M22 62 L58 30 L172 40" fill="none" stroke="#fff" strokeWidth="2" opacity=".5" />

      <g filter={`url(#${id}cut)`}>
        {onRim.map((g) => (
          <Garnish key={g} id={g} glass={glass} />
        ))}
        {glass.stem && <path d={glass.stem} fill="#E4EDEA" stroke={INK} strokeWidth="1.8" />}
        <path d={glass.bowl} fill="#EEF4F0" fillOpacity=".82" />
        <g clipPath={`url(#${id}bowl)`}>
          <rect x="20" y={glass.top} width="160" height={222 - glass.top} fill={`url(#${id}liquid)`} />
          <rect x="20" y={glass.top} width="160" height={222 - glass.top} filter={`url(#${id}wash)`} opacity=".3" />
          {visual.ice !== "none" &&
            glass.ice.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 37) % 50 - 20})`}>
                <rect x={-size / 2} y={-size / 2} width={size} height={size} rx="4" fill="#fff" fillOpacity=".42" stroke="#fff" strokeOpacity=".85" strokeWidth="1.5" />
              </g>
            ))}
          {visual.topping === "fizz" &&
            Array.from({ length: 16 }, (_, i) => (
              <circle key={i} cx={64 + ((i * 29) % 74)} cy={glass.top + 12 + ((i * 47) % (200 - glass.top))} r={1.4 + (i % 3) * 0.7} fill="#fff" opacity=".85" />
            ))}
          {visual.topping === "foam" && <rect x="20" y={glass.top} width="160" height="11" fill="#D9B48A" />}
          <ellipse cx="100" cy={glass.top} rx={glass.half} ry="5" fill={surfaceColor} stroke="#fff" strokeOpacity=".6" />
        </g>
        <path d={glass.bowl} fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="100" cy={glass.rim.y} rx={glass.rim.half} ry="5" fill="#fff" fillOpacity=".35" stroke={INK} strokeWidth="1.6" />
        {garnish.includes("coffee-beans") && <Garnish id="coffee-beans" glass={glass} />}
      </g>
    </svg>
  );
}
