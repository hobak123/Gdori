// 지난 모임까지 누가 무엇을 몇 잔 주문했는지 손님별, 모임별로 보는 호스트 화면
import { useEffect, useState } from "react";
import HostLayout from "../components/HostLayout";
import { byGuest, byParty, type Drink } from "../lib/history";
import type { Order } from "../lib/orders";
import { HISTORY_LIMIT, loadHistory } from "../lib/room";

const day = (time: number) => new Date(time).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
const drinksText = (drinks: Drink[]) => drinks.map((d) => `${d.name} ${d.count}잔`).join(", ");
const card = "rounded-2xl border border-cocoa/60 bg-white/70 p-4";

export default function HistoryPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<"guest" | "party">("guest");
  useEffect(() => {
    loadHistory().then(setOrders, () => setFailed(true));
  }, []);

  const guests = byGuest(orders ?? []);
  return (
    <HostLayout title="기록">
      <div role="group" aria-label="보는 방법" className="mt-3 flex gap-2">
        {([["guest", "손님별"], ["party", "모임별"]] as const).map(([key, label]) => (
          <button key={key} aria-pressed={view === key} onClick={() => setView(key)} className="min-h-11 rounded-full border border-cocoa px-4 aria-pressed:bg-ink aria-pressed:text-white">{label}</button>
        ))}
      </div>
      {failed && <p role="alert" className="mt-4 font-bold text-order">기록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</p>}
      {!failed && !orders && <p role="status" className="mt-4">불러오는 중이에요.</p>}
      {orders && !guests.length && <p className="mt-4">아직 주문 기록이 없어요.</p>}

      <ul className="mt-4 space-y-3">
        {view === "guest"
          ? guests.map((g) => (
              <li key={g.name} className={card}>
                <p className="flex items-baseline justify-between gap-3"><strong className="text-xl">{g.name}</strong><span>모두 {g.glasses}잔 · 모임 {g.parties}번</span></p>
                <p className="mt-1">{drinksText(g.drinks)}</p>
                <p className="mt-1 text-cocoa">마지막 주문 {day(g.last)}</p>
              </li>
            ))
          : byParty(orders ?? []).map((p) => (
              <li key={p.session} className={card}>
                <p className="flex items-baseline justify-between gap-3"><strong className="text-lg">{day(p.date)}</strong><span>모두 {p.glasses}잔</span></p>
                <ul className="mt-2 divide-y divide-ink/15">
                  {p.guests.map((g) => <li key={g.name} className="py-2"><strong>{g.name}</strong> · {drinksText(g.drinks)}</li>)}
                </ul>
              </li>
            ))}
      </ul>
      {guests.length > 0 && <p className="mt-4 text-cocoa">별명이 같으면 같은 손님으로 모아요. 취소한 주문과 물은 빼고, 최근 주문 {HISTORY_LIMIT}건까지 보여요.</p>}
    </HostLayout>
  );
}
