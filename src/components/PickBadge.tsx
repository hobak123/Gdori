// 누가 추천한 메뉴인지 사람마다 다른 색의 작은 하트로 보여 주는 표시
import type { Pick } from "../lib/picks";

export default function PickBadge({ picks, max = Infinity }: { picks: Pick[]; max?: number }) {
  const rest = picks.length - max;
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-1 text-sm leading-normal">
      {picks.slice(0, max).map(({ name, color }) => (
        <span key={name} style={{ color, borderColor: color }} className="inline-block rounded-full border bg-white/60 px-2 font-bold">
          <span aria-hidden="true">♥</span> {name}{picks.length === 1 && " 추천"}
        </span>
      ))}
      {picks.length > 1 && (rest > 0 ? `외 ${rest}명 추천` : "추천")}
    </span>
  );
}
