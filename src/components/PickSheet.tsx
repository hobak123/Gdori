// 손님이 이름을 적어 메뉴를 추천하고, 추천을 지우는 창
import { useEffect, useState, type FormEvent } from "react";
import { entry } from "../lib/entry";
import { MAX_PICKS, pickProblem } from "../lib/picks";
import { addPick, removePick, room } from "../lib/room";
import NameField from "./NameField";

export default function PickSheet({ item, onClose }: { item: { id: string; nameKo: string }; onClose: () => void }) {
  const { picks } = room.use();
  const { uid, host } = entry.use();
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const here = picks.filter((p) => p.menuId === item.id && (host || p.uid === uid));

  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const who = name.trim();
    if (!who || busy) return;
    const problem = pickProblem(who, item.id, picks);
    if (problem) return setNotice(problem);
    setBusy(true);
    try {
      await addPick(who, item.id);
      onClose();
    } catch {
      setNotice("추천하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed top-0 left-0 z-30 flex h-full w-full items-center justify-center overflow-y-auto bg-ink/50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pick-title" className="m-auto w-full max-w-md rounded-3xl bg-[#FBF3E6] p-6">
        <h2 id="pick-title" className="text-center text-2xl">{item.nameKo} 추천하기</h2>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <NameField label="누구의 추천인가요?" value={name} onChange={(value) => { setName(value); setNotice(""); }} />
          <p>한 사람이 {MAX_PICKS}개까지 추천할 수 있어요.</p>
          <p role="status" className="min-h-6 text-center text-order">{notice}</p>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg">닫기</button>
            <button disabled={busy} className="min-h-14 flex-[2] rounded-full bg-order text-xl text-white disabled:bg-cocoa">{busy ? "보내는 중" : "♥ 추천하기"}</button>
          </div>
        </form>
        {here.length > 0 && (
          <div className="mt-5 border-t border-ink/25 pt-3">
            <h3 className="font-bold">{host ? "손님 추천" : "이 기기에서 한 추천"}</h3>
            <ul>
              {here.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-1">
                  {p.name}
                  <button aria-label={`${p.name} 추천 지우기`} onClick={() => removePick(p.id).catch(() => setNotice("지우지 못했어요. 다시 눌러 주세요."))} className="min-h-11 rounded-full border border-cocoa px-4">지우기</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
