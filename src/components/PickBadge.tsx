// 누가 추천한 메뉴인지 사람마다 다른 색의 작은 하트로 보여 주는 표시
import { PICK_COLORS } from "../lib/guestMenu";

export default function PickBadge({ names }: { names: string[] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-sm leading-normal">
      {names.map((name) => (
        <span key={name} style={{ color: PICK_COLORS[name], borderColor: PICK_COLORS[name] }} className="inline-block rounded-full border bg-white/60 px-2 font-bold">
          <span aria-hidden="true">♥</span> {name}{names.length === 1 && " 추천"}
        </span>
      ))}
      {names.length > 1 && "추천"}
    </span>
  );
}
