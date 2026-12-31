// 이 기기에서 보낸 주문의 상태를 보고, 취소하고, 물을 부탁하는 화면
import { useState } from "react";
import { Link } from "react-router";
import OrderSheet from "../components/OrderSheet";
import { STATUS_TEXT, WATER, type Order } from "../lib/orders";
import { cancelMine, room } from "../lib/room";

const STEPS = ["received", "making", "ready"] as const;

function Progress({ order }: { order: Order }) {
  if (order.status === "canceled" || order.status === "served") return <p className="text-cocoa">{STATUS_TEXT[order.status]}</p>;
  const now = STEPS.indexOf(order.status);
  return (
    <ol className="mt-2 grid grid-cols-3 gap-1 text-center">
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === now ? "step" : undefined} className={i === now ? "font-bold" : "text-cocoa"}>
          <span aria-hidden="true" className={`mb-1 block h-2 rounded-full border border-cocoa ${i <= now ? "bg-order" : ""}`} />
          {STATUS_TEXT[step]}
        </li>
      ))}
    </ol>
  );
}

export default function MyOrdersPage() {
  const { open, orders, failed } = room.use();
  const [water, setWater] = useState(false);
  const [notice, setNotice] = useState("");

  async function cancel(order: Order) {
    if (!confirm(`${order.nickname}님의 ${order.menuName} 주문을 취소할까요?`)) return;
    setNotice("");
    try {
      await cancelMine(order.id);
    } catch {
      setNotice("이미 만들기 시작해서 취소하지 못했어요. 주인장에게 말씀해 주세요.");
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pb-28">
      <Link to="/menu" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-cocoa/60 px-4 font-semibold">← 메뉴판으로</Link>
      <h1 className="mt-4 border-b border-ink/30 pb-3 text-center text-3xl">주문 현황</h1>
      <p role="status" className="mt-2 min-h-6 text-center text-order">{failed ? "주문을 불러오지 못했어요. 새로고침해 주세요." : notice}</p>
      {orders.length === 0 && <p className="py-8 text-center">아직 주문이 없어요.</p>}
      <ul className="divide-y divide-ink/25">
        {[...orders].reverse().map((order) => (
          <li key={order.id} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold">{order.menuName} × {order.quantity}</h2>
                <p>{order.nickname}{order.note && ` · “${order.note}”`}</p>
              </div>
              {order.status === "received" && <button onClick={() => cancel(order)} className="min-h-11 shrink-0 rounded-full border border-cocoa px-4">주문 취소</button>}
            </div>
            <Progress order={order} />
          </li>
        ))}
      </ul>
      <button disabled={!open} onClick={() => setWater(true)} className="mt-6 min-h-14 w-full rounded-full border border-cocoa bg-white/60 text-lg disabled:opacity-50">
        {open ? "물 부탁하기" : "지금은 주문을 받지 않아요"}
      </button>
      <p className="mt-4 text-center font-bold text-order">술을 마셨다면 절대 운전하지 마세요.</p>
      {water && <OrderSheet item={WATER} onClose={() => setWater(false)} />}
    </main>
  );
}
