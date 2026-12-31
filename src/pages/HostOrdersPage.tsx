// 호스트가 영업을 열고 닫고, 입장을 승인하고, 주문을 레시피와 함께 보며 처리하는 화면
import { useEffect, useState } from "react";
import HostLayout from "../components/HostLayout";
import PushSwitch from "../components/PushSwitch";
import { soundOn, useKeepAwake } from "../lib/alarm";
import { fullMenu, type GuestItem } from "../lib/guestMenu";
import { ago, GARNISHES, GLASSES, isActive, METHODS, NEXT, pours, STATUS_TEXT, WATER, type Order } from "../lib/orders";
import { answerVisitor, moveOrder, removeVisitor, room, setOpen } from "../lib/room";
import { useBar } from "../lib/useBar";

const red = "min-h-14 rounded-full bg-order px-6 text-xl text-white";
const plain = "min-h-14 rounded-full border border-cocoa px-6 text-lg";
const card = "rounded-2xl border border-cocoa/60 bg-white/70 p-4";

function RecipeView({ item, quantity }: { item: GuestItem; quantity: number }) {
  return (
    <div className="mt-3 border-t border-ink/25 pt-3">
      {"verdict" in item && <p>잔: <strong>{GLASSES[item.visual.glass]}</strong> · 만들기: <strong>{METHODS[item.method]}</strong></p>}
      <ul className="mt-2 divide-y divide-ink/15 text-lg">
        {pours(item, quantity).map((p) => (
          <li key={p.name}>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-6 shrink-0 accent-order" />
              <span className="flex-1">
                {p.name}
                {p.insteadOf && <strong className="ml-2 text-order">{p.insteadOf} 대신</strong>}
              </span>
              <strong>{p.amount}</strong>
            </label>
          </li>
        ))}
      </ul>
      {"verdict" in item ? (
        <>
          {item.garnish.length > 0 && <p className="mt-2">장식: {item.garnish.map((g) => GARNISHES[g]).join(", ")}</p>}
          <ol className="mt-2 list-decimal space-y-1 pl-6">{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </>
      ) : (
        <p className="mt-2">그대로(니트) 또는 얼음을 넣어(온더록스) 드려요.</p>
      )}
      {!item.available && <p className="mt-2 font-bold text-order">지금은 재료가 부족해요. 손님에게 알려 주세요.</p>}
    </div>
  );
}

export default function HostOrdersPage() {
  const [bar] = useBar();
  const { open, orders, visitors, failed } = room.use();
  const sound = soundOn.use();
  const [now, setNow] = useState(Date.now);
  const [online, setOnline] = useState(navigator.onLine);
  const [notice, setNotice] = useState("");
  useKeepAwake();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20000);
    const check = () => setOnline(navigator.onLine);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, []);

  function save(job: Promise<unknown>) {
    setNotice("");
    job.catch(() => setNotice("저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."));
  }

  const { cocktails, whiskies } = fullMenu(bar);
  const items = new Map<string, GuestItem>([...cocktails, ...whiskies].map((i) => [i.id, i]));
  const active = orders.filter(isActive);
  const done = orders.filter((o) => !isActive(o)).reverse();
  const waiting = visitors.filter((v) => v.status === "waiting");
  const known = visitors.filter((v) => v.status !== "waiting");

  const cardOf = (order: Order) => {
    const next = NEXT[order.status]!;
    const item = items.get(order.menuId);
    return (
      <li key={order.id} className={card}>
        <p className="flex justify-between gap-3"><strong className={order.status === "received" ? "text-order" : ""}>{order.status === "received" ? "새 주문" : STATUS_TEXT[order.status]}</strong><span>{ago(order.createdAt, now)}</span></p>
        <h3 className="mt-1 text-2xl font-bold">{order.menuName} × {order.quantity}</h3>
        <p className="text-lg">{order.nickname}</p>
        {order.note && <p className="mt-1 text-lg font-bold">“{order.note}”</p>}
        {item && <RecipeView item={item} quantity={order.quantity} />}
        {!item && order.menuId !== WATER.id && <p className="mt-2 text-order">레시피를 찾지 못했어요.</p>}
        <div className="mt-4 flex gap-3">
          <button onClick={() => save(moveOrder(order, next.to))} className={`${red} flex-[2]`}>{next.label}</button>
          {order.status !== "ready" && (
            <button onClick={() => confirm(`${order.nickname}님의 ${order.menuName} 주문을 취소할까요?`) && save(moveOrder(order, "canceled"))} className={`${plain} flex-1`}>취소</button>
          )}
        </div>
      </li>
    );
  };

  return (
    <HostLayout title="주문">
      {!online && <p role="alert" className="mt-3 rounded-xl bg-order p-3 text-center font-bold text-white">연결 끊김. 인터넷이 이어지면 밀린 주문이 나와요.</p>}
      {(failed || notice) && <p role="alert" className="mt-3 text-center font-bold text-order">{notice || "주문을 불러오지 못했어요. 새로고침해 주세요."}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xl">{open === null ? "불러오는 중이에요." : open ? <strong>주문을 받고 있어요</strong> : "지금은 주문을 받지 않아요"}</p>
        {open !== null && <button onClick={() => (!open || confirm("영업을 끝내고 새 주문을 막을까요?")) && save(setOpen(!open))} className={open ? plain : red}>{open ? "영업 종료" : "영업 시작"}</button>}
      </div>
      <p className="mt-2">{sound ? "알림음이 켜져 있어요. 이 화면을 켜 두세요." : <button className="min-h-11 font-bold text-order underline underline-offset-4">알림음 켜기</button>}</p>
      <PushSwitch />

      {waiting.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xl font-bold">입장 요청 {waiting.length}</h2>
          <ul className="mt-2 space-y-3">
            {waiting.map((v) => (
              <li key={v.id} className={card}>
                <p className="flex justify-between gap-3 text-lg"><span><strong>{v.name}</strong>님이 입장하려고 해요</span><span>{ago(v.createdAt, now)}</span></p>
                <div className="mt-3 flex gap-3">
                  <button aria-label={`${v.name} 승인`} onClick={() => save(answerVisitor(v.id, "approved"))} className={`${red} flex-[2]`}>승인</button>
                  <button aria-label={`${v.name} 거절`} onClick={() => save(answerVisitor(v.id, "denied"))} className={`${plain} flex-1`}>거절</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-xl font-bold">받은 주문 {active.length}</h2>
        {active.length ? <ul className="mt-2 space-y-4">{active.map(cardOf)}</ul> : <p className="mt-2">기다리는 주문이 없어요.</p>}
      </section>

      {done.length > 0 && (
        <details className="mt-8">
          <summary className="min-h-11 cursor-pointer text-lg">끝난 주문 {done.length}</summary>
          <ul className="divide-y divide-ink/25">{done.map((o) => <li key={o.id} className="py-2">{o.nickname} · {o.menuName} × {o.quantity} · {STATUS_TEXT[o.status]}</li>)}</ul>
        </details>
      )}
      {known.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer text-lg">입장한 기기 {known.length}</summary>
          <ul className="divide-y divide-ink/25">
            {known.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 py-2">
                <span>{v.name} · {v.status === "approved" ? "승인" : "거절"}</span>
                <button aria-label={`${v.name} 기록 지우기`} onClick={() => confirm(`${v.name} 기기를 지울까요? 다시 들어오려면 승인을 새로 받아야 해요.`) && save(removeVisitor(v.id))} className="min-h-11 rounded-full border border-cocoa px-4">지우기</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </HostLayout>
  );
}
