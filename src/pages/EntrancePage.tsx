// 이름과 음주 가능 여부를 입력하고 주인장의 승인을 받아 입장하는 첫 화면
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import BarTitle from "../components/BarTitle";
import { entry, requestEntry } from "../lib/entry";
import { loadGuest, saveGuest } from "../lib/guest";

export default function EntrancePage() {
  const navigate = useNavigate();
  const [saved] = useState(loadGuest);
  const [nickname, setNickname] = useState(saved?.nickname ?? "");
  const [adult, setAdult] = useState<boolean | null>(saved?.adult ?? null);
  const { status } = entry.use();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // 기다리던 중에 승인되면 바로 들어간다
  const waited = useRef(false);
  useEffect(() => {
    if (status === "waiting") waited.current = true;
    if (status === "approved" && waited.current) navigate("/menu");
  }, [status, navigate]);

  async function enter(event: FormEvent) {
    event.preventDefault();
    const name = nickname.trim();
    if (!name || adult === null || busy) return;
    saveGuest({ nickname: name, adult });
    if (status === "approved") return navigate("/menu");
    setBusy(true);
    setFailed(false);
    try {
      await requestEntry(name);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-sm px-5 pb-8">
      <BarTitle />
      <div className="mt-3 flex items-end justify-center" aria-hidden="true">
        {["blue-lagoon", "daiquiri", "june-bug"].map((id) => (
          <img key={id} src={`/drinks/${id}.webp`} alt="" className="w-1/3" />
        ))}
      </div>

      {status === "waiting" && (
        <div role="status" className="mt-8 text-center">
          <p className="text-2xl">주인장의 승인을 기다리고 있어요</p>
          <p className="mt-3">승인되면 메뉴판이 바로 열려요. 이 화면을 켜 두세요.</p>
        </div>
      )}
      {status === "denied" && <p role="status" className="mt-8 text-center text-xl">입장이 승인되지 않았어요. 주인장에게 말씀해 주세요.</p>}
      {status === "error" && <p role="alert" className="mt-8 text-center">입장 상태를 확인하지 못했어요. 새로고침해 주세요.</p>}
      {status === "loading" && <p role="status" className="mt-8 text-center">입장 확인 중이에요.</p>}

      {(status === "none" || status === "approved") && <form onSubmit={enter} className="mt-5">
        <label htmlFor="nickname" className="block font-semibold">이름</label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={10}
          required
          autoComplete="off"
          placeholder="뭐라고 불러 드릴까요?"
          className="mt-2 h-12 w-full rounded-xl border border-cocoa bg-white px-4 placeholder:text-cocoa"
        />

        <fieldset className="mt-5">
          <legend className="font-semibold">술을 마실 수 있는 나이인가요?</legend>
          {[
            { value: true, text: "네, 마실 수 있어요" },
            { value: false, text: "아니요, 무알코올만 볼게요" },
          ].map(({ value, text }) => (
            <label key={text} className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-cocoa/50 bg-white px-4 has-checked:border-ink has-checked:bg-[#FBEDE4]">
              <input type="radio" name="adult" required checked={adult === value} onChange={() => setAdult(value)} className="size-5 accent-order" />
              {text}
            </label>
          ))}
        </fieldset>

        <button disabled={busy} className="mt-6 h-14 w-full rounded-full bg-order font-title text-xl text-white disabled:bg-cocoa">{busy ? "요청하는 중" : "입장하기"}</button>
        {failed && <p role="alert" className="mt-3 text-center text-order">입장을 요청하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p>}
      </form>}
    </main>
  );
}
