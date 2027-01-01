// 시상대와 지난 모임까지의 손님별, 모임별 주문 기록. 손님의 명예의 전당과 호스트의 기록 화면에서 함께 쓰고, 지우기는 호스트에게만 보인다
import { useEffect, useState } from "react";
import { byGuest, byParty, topGuests, type Drink } from "../lib/history";
import { isActive, type Order } from "../lib/orders";
import { HISTORY_LIMIT, loadHistory, removeOrders } from "../lib/room";
import Podium from "./Podium";

const day = (time: number) => new Date(time).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
const drinksText = (drinks: Drink[]) => drinks.map((d) => `${d.name} ${d.count}잔`).join(", ");
const card = "rounded-2xl border border-cocoa/60 bg-white/70 p-4";

export default function Records({ canDelete = false }: { canDelete?: boolean }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<"guest" | "party">("guest");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function remove(label: string, list: Order[]) {
    const active = list.some(isActive) ? " 아직 전달하지 않은 주문도 들어 있어요." : "";
    if (!confirm(`${label} 주문 ${list.length}건을 지울까요?${active} 명예의 전당에서도 빠지고 되돌릴 수 없어요.`)) return;
    setBusy(true);
    setNotice("");
    try {
      await removeOrders(list);
      setOrders((old) => old!.filter((o) => !list.includes(o)));
      setNotice(`${label} 주문 ${list.length}건을 지웠어요.`);
    } catch {
      setNotice("지우지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  }
  const removeButton = (label: string, match: (o: Order) => boolean) => canDelete && (
    <button disabled={busy} aria-label={`${label} 기록 지우기`} onClick={() => remove(label, orders!.filter(match))} className="mt-2 min-h-11 rounded-full border border-order px-4 text-order disabled:opacity-40">기록 지우기</button>
  );

  useEffect(() => {
    loadHistory().then(setOrders, () => setFailed(true));
  }, []);

  if (failed) return <p role="alert" className="mt-4 font-bold text-order">기록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</p>;
  if (!orders) return <p role="status" className="mt-4">불러오는 중이에요.</p>;
  const guests = byGuest(orders);
  const status = canDelete && <p role="status" className="mt-4 min-h-6 font-bold text-order">{notice}</p>;
  if (!guests.length) return <>{status}<p className="mt-4">아직 주문 기록이 없어요. 첫 주인공이 되어 보세요!</p></>;
  return (
    <>
      <Podium guests={topGuests(guests)} />
      <div role="group" aria-label="보는 방법" className="mt-8 flex gap-2">
        {([["guest", "손님별"], ["party", "모임별"]] as const).map(([key, label]) => (
          <button key={key} aria-pressed={view === key} onClick={() => setView(key)} className="min-h-11 rounded-full border border-cocoa px-4 aria-pressed:bg-ink aria-pressed:text-white">{label}</button>
        ))}
      </div>
      {status}
      <ul className="mt-4 space-y-3">
        {view === "guest"
          ? guests.map((g) => (
              <li key={g.name} className={card}>
                <p className="flex items-baseline justify-between gap-3"><strong className="text-xl">{g.name}</strong><span>모두 {g.glasses}잔 · 모임 {g.parties}번</span></p>
                <p className="mt-1">{drinksText(g.drinks)}</p>
                <p className="mt-1 text-cocoa">마지막 주문 {day(g.last)}</p>
                {removeButton(`${g.name}님의`, (o) => o.nickname === g.name)}
              </li>
            ))
          : byParty(orders).map((p) => (
              <li key={p.session} className={card}>
                <p className="flex items-baseline justify-between gap-3"><strong className="text-lg">{day(p.date)}</strong><span>모두 {p.glasses}잔</span></p>
                <ul className="mt-2 divide-y divide-ink/15">
                  {p.guests.map((g) => <li key={g.name} className="py-2"><strong>{g.name}</strong> · {drinksText(g.drinks)}</li>)}
                </ul>
                {removeButton(`${day(p.date)} 모임의`, (o) => o.session === p.session)}
              </li>
            ))}
      </ul>
      <p className="mt-4 text-cocoa">별명이 같으면 같은 손님으로 모아요. 취소한 주문과 물은 빼고, 최근 주문 {HISTORY_LIMIT}건까지 세요.</p>
    </>
  );
}
