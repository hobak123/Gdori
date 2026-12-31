// 카지노 룰렛 그림. 간판 옆의 작은 버튼과 룰렛 창에서 함께 쓴다. spin을 주면 판과 구슬이 돌다가 멈춘다
import { useId, useState } from "react";

const POCKETS = 19; // 초록 1칸과 빨강, 검정 18칸
const STEP = 360 / POCKETS;
const NUMBERS = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10];

const at = (radius: number, angle: number) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return `${(100 + radius * Math.cos(a)).toFixed(2)} ${(100 + radius * Math.sin(a)).toFixed(2)}`;
};
const pocket = (i: number) => {
  const from = (i - 0.5) * STEP, to = (i + 0.5) * STEP;
  return `M${at(70, from)}A70 70 0 0 1 ${at(70, to)}L${at(40, to)}A40 40 0 0 0 ${at(40, from)}Z`;
};
const colorOf = (i: number) => (i === 0 ? "#1f7a4d" : i % 2 ? "#b8232c" : "#241c1a");
const some = () => Math.floor(Math.random() * POCKETS) * STEP;

const layer = "absolute top-0 left-0 h-full w-full";

export default function RouletteWheel({ spin = false, className = "" }: { spin?: boolean; className?: string }) {
  const id = useId();
  // 멈출 자리. 판과 구슬이 모두 칸 단위로 멈춰 구슬이 늘 칸 한가운데에 놓인다
  const [stop] = useState(() => (spin ? { rotor: 1080 + some(), ball: -1440 - some() } : { rotor: 0, ball: STEP * 3 }));
  const moving = spin ? "" : "[animation:none]";
  return (
    <span aria-hidden="true" className={`relative block aspect-square ${className}`}>
      <svg viewBox="0 0 200 200" className={`${layer} overflow-visible`}>
        <defs>
          <linearGradient id={`${id}wood`} x1=".15" y1="0" x2=".85" y2="1">
            <stop offset="0" stopColor="#D9A062" />
            <stop offset=".45" stopColor="#8E4E22" />
            <stop offset="1" stopColor="#4A220E" />
          </linearGradient>
          <linearGradient id={`${id}gold`} x1=".1" y1="0" x2=".9" y2="1">
            <stop offset="0" stopColor="#FFF0B8" />
            <stop offset=".5" stopColor="#D9A43A" />
            <stop offset="1" stopColor="#8A5A14" />
          </linearGradient>
          <radialGradient id={`${id}shade`}>
            <stop offset=".6" stopColor="#3A2415" stopOpacity=".45" />
            <stop offset="1" stopColor="#3A2415" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="104" cy="112" rx="106" ry="102" fill={`url(#${id}shade)`} />
        <circle cx="100" cy="100" r="97" fill={`url(#${id}wood)`} stroke="#3B1B0B" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="85" fill="#5E2F14" stroke={`url(#${id}gold)`} strokeWidth="3.5" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M100 18.5l2.6 5.5-2.6 5.5-2.6-5.5z" transform={`rotate(${i * 45 + 22.5} 100 100)`} fill={`url(#${id}gold)`} />
        ))}
      </svg>

      <svg viewBox="0 0 200 200" className={`${layer} wheel-rotor ${moving}`} style={{ transform: `rotate(${stop.rotor}deg)` }}>
        {NUMBERS.map((n, i) => (
          <g key={n}>
            <path d={pocket(i)} fill={colorOf(i)} stroke="#E2B650" strokeWidth="1.1" />
            <text x="100" y="40.5" transform={`rotate(${i * STEP} 100 100)`} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFF6E0">{n}</text>
          </g>
        ))}
        <circle cx="100" cy="100" r="54" fill="none" stroke="#E2B650" strokeWidth=".8" />
        <circle cx="100" cy="100" r="40" fill="#8E4E22" stroke="#E2B650" strokeWidth="2.5" />
        <circle cx="100" cy="100" r="30" fill="#A9642F" />
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a} 100 100)`} fill="#E9BC54" stroke="#8A5A14" strokeWidth=".8">
            <path d="M97.6 100l.9-27h3l.9 27z" />
            <circle cx="100" cy="71" r="4" />
          </g>
        ))}
        <circle cx="100" cy="100" r="11" fill="#F3CF6E" stroke="#8A5A14" strokeWidth="1" />
        <circle cx="97" cy="96.5" r="4" fill="#FFF7D6" />
      </svg>

      <span className={`${layer} wheel-ball ${moving}`} style={{ transform: `rotate(${stop.ball}deg)` }}>
        <svg viewBox="0 0 200 200" className={`${layer} wheel-drop ${moving}`}>
          <circle cx="101" cy="24.5" r="6" fill="#2A150A" opacity=".4" />
          <circle cx="100" cy="23" r="6" fill="#FFFDF6" stroke="#B9AE9C" strokeWidth=".8" />
        </svg>
      </span>

      {/* 판이 돌아도 빛은 왼쪽 위에 그대로 머문다 */}
      <svg viewBox="0 0 200 200" className={layer}>
        <path d="M22 78A82 82 0 0 1 92 15" fill="none" stroke="#FFF" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="72" cy="66" rx="38" ry="24" transform="rotate(-42 72 66)" fill="#FFF" opacity=".1" />
      </svg>
    </span>
  );
}
