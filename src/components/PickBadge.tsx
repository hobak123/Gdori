// 누가 추천한 메뉴인지 작은 하트와 함께 보여 주는 표시
export default function PickBadge({ names }: { names: string[] }) {
  return (
    <span className="inline-block rounded-full border border-order/60 bg-white/60 px-2 text-sm leading-normal">
      <span aria-hidden="true" className="text-order">♥</span> {names.join(" · ")} 추천
    </span>
  );
}
