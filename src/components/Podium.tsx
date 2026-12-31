// 가장 많이 시킨 손님 세 명을 1, 2, 3등 시상대에 올려 보여 주는 그림
import type { GuestHistory } from "../lib/history";

// 등수별 단 높이, 메달 색, 화면에서의 자리(2등, 1등, 3등 순). 3등부터 차례로 나타난다
const PLACES = [
  { step: "h-36", medal: "#E9B93C", order: 2, delay: "1.4s" },
  { step: "h-24", medal: "#C9CBD0", order: 1, delay: "0.8s" },
  { step: "h-16", medal: "#CD8B52", order: 3, delay: "0.2s" },
];

function Medal({ rank, color }: { rank: number; color: string }) {
  return (
    <svg viewBox="0 0 60 78" aria-hidden="true" className={rank === 1 ? "h-24" : "h-18"}>
      <path d="M14 0h14l8 34H24z" fill="#B23A2E" />
      <path d="M46 0H32l-8 34h12z" fill="#8E2A21" />
      <circle cx="30" cy="51" r="25" fill={color} stroke="#5A3A1C" strokeWidth="2" />
      <circle cx="30" cy="51" r="19" fill="none" stroke="#FFF" strokeOpacity=".7" strokeWidth="2" />
      <text x="30" y="60" textAnchor="middle" fontSize="26" fontWeight="700" fill="#33241B">{rank}</text>
    </svg>
  );
}

export default function Podium({ guests }: { guests: GuestHistory[] }) {
  return (
    <ol aria-label="가장 많이 시킨 손님" className="mx-auto mt-6 flex max-w-xl items-end justify-center">
      {guests.map((g, i) => {
        const { step, medal, order, delay } = PLACES[i];
        return (
          <li key={g.name} className="podium flex w-1/3 min-w-0 flex-col items-center text-center" style={{ order, animationDelay: delay }}>
            <Medal rank={i + 1} color={medal} />
            <strong className={`mt-1 w-full px-1 leading-tight break-words ${i ? "text-xl" : "text-2xl"}`}><span className="sr-only">{i + 1}등 </span>{g.name}</strong>
            <span className={`mt-2 flex w-full items-center justify-center rounded-t-xl border border-cocoa bg-cocoa text-white ${step} ${i ? "text-xl" : "text-3xl"} font-bold`}>{g.glasses}잔</span>
          </li>
        );
      })}
    </ol>
  );
}
