// 별명, 잔 수, 요청사항을 확인하고 주문을 보내는 창
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { MAX_QUANTITY } from "../lib/orders";
import { newOrderId, room, sendOrder } from "../lib/room";

const round = "grid size-12 place-items-center rounded-full border border-cocoa text-2xl disabled:opacity-30";

export default function OrderSheet({ item, onClose }: { item: { id: string; nameKo: string }; onClose: () => void }) {
  const { open, orders } = room.use();
  const [id] = useState(newOrderId); // 창을 열 때 정해 두어 여러 번 눌러도 한 건만 생긴다
  const [nickname, setNickname] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"edit" | "sending" | "slow" | "sent" | "failed">("edit");
  const names = [...new Set(orders.map((o) => o.nickname))].slice(-6);

  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nickname.trim() || state === "sending" || state === "slow") return;
    setState("sending");
    const timer = setTimeout(() => setState("slow"), 6000);
    try {
      await sendOrder(id, { nickname: nickname.trim(), menuId: item.id, menuName: item.nameKo, quantity, note: note.trim() });
      setState("sent");
    } catch {
      setState("failed");
    } finally {
      clearTimeout(timer);
    }
  }

  const busy = state === "sending" || state === "slow";
  return (
    <div className="fixed top-0 left-0 z-30 flex h-full w-full items-center justify-center overflow-y-auto bg-ink/50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="order-title" className="m-auto w-full max-w-md rounded-3xl bg-[#FBF3E6] p-6">
        <h2 id="order-title" className="text-center text-2xl">{item.nameKo}</h2>
        {state === "sent" ? (
          <div className="mt-4 space-y-4 text-center">
            <p role="status" className="text-lg">주문을 보냈어요!</p>
            <Link to="/my" onClick={onClose} className="flex min-h-12 items-center justify-center rounded-full bg-order text-lg text-white">주문 현황 보기</Link>
            <button onClick={onClose} className="min-h-11 px-4 underline underline-offset-4">닫기</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="order-name" className="font-bold">누가 마시나요?</label>
              <input id="order-name" autoFocus value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={10} required autoComplete="off" placeholder="별명" className="mt-1 h-12 w-full rounded-xl border border-cocoa bg-white px-4 placeholder:text-cocoa" />
              {names.length > 0 && (
                <div role="group" aria-label="주문했던 별명" className="mt-2 flex flex-wrap gap-2">
                  {names.map((name) => (
                    <button key={name} type="button" aria-pressed={nickname === name} onClick={() => setNickname(name)} className="min-h-11 rounded-full border border-cocoa px-4 aria-pressed:bg-ink aria-pressed:text-white">{name}</button>
                  ))}
                </div>
              )}
            </div>
            <div role="group" aria-label="잔 수" className="flex items-center justify-between">
              <span className="font-bold">몇 잔 드릴까요?</span>
              <span className="flex items-center gap-3">
                <button type="button" aria-label="한 잔 빼기" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)} className={round}>−</button>
                <span aria-live="polite" className="w-12 text-center text-xl">{quantity}잔</span>
                <button type="button" aria-label="한 잔 더하기" disabled={quantity === MAX_QUANTITY} onClick={() => setQuantity(quantity + 1)} className={round}>+</button>
              </span>
            </div>
            <label className="block font-bold">
              요청사항 (없으면 비워 두세요)
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={50} autoComplete="off" placeholder="예: 덜 달게 부탁해요" className="mt-1 h-12 w-full rounded-xl border border-cocoa bg-white px-4 font-normal placeholder:text-cocoa" />
            </label>
            <p role="status" className="text-center text-order">
              {!open && "지금은 주문을 받지 않아요."}
              {open && state === "slow" && "인터넷이 느리거나 끊겼어요. 이 화면을 켜 두면 이어질 때 자동으로 보내요."}
              {open && state === "failed" && "주문하지 못했어요. 방금 품절됐을 수 있어요. 메뉴를 확인하고 다시 눌러 주세요."}
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg">닫기</button>
              <button disabled={!open || busy} className="min-h-14 flex-[2] rounded-full bg-order text-xl text-white disabled:bg-cocoa">{busy ? "보내는 중" : "주문 보내기"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
