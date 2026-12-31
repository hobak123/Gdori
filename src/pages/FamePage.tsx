// 가장 많이 시킨 손님 세 명과 지난 모임의 기록을 손님이 보는 명예의 전당 화면
import { Link } from "react-router";
import Records from "../components/Records";

export default function FamePage() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-28">
      <Link to="/menu" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-cocoa/60 px-4 font-semibold">← 메뉴판으로</Link>
      <h1 className="mt-4 border-b border-ink/30 pb-3 text-center text-3xl">명예의 전당</h1>
      <Records />
    </main>
  );
}
