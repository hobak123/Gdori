// 나무문이 열리며 입장하는 첫 화면 (별명과 음주 가능 여부 입력)
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import CocktailArt from "../components/CocktailArt";
import { loadGuest, saveGuest } from "../lib/guest";

// 색과 선만으로 그린 문 한 짝. 위쪽은 아치 창, 아래쪽은 네모 판
function Door({ side }: { side: "left" | "right" }) {
  return (
    <div className={`door door-${side}`} aria-hidden="true">
      <span className="door-panel top-[5%] bottom-[46%] rounded-t-full" />
      <span className="door-panel top-[58%] bottom-[5%]" />
      <span className={`absolute top-[54%] size-5 rounded-full bg-cream shadow-md ${side === "left" ? "right-3" : "left-3"}`} />
    </div>
  );
}

export default function EntrancePage() {
  const navigate = useNavigate();
  const [saved] = useState(loadGuest);
  const [nickname, setNickname] = useState(saved?.nickname ?? "");
  const [adult, setAdult] = useState<boolean | null>(saved?.adult ?? null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => navigate("/menu"), 1500);
    return () => clearTimeout(timer);
  }, [opening, navigate]);

  function enter(event: FormEvent) {
    event.preventDefault();
    const name = nickname.trim();
    if (!name || adult === null) return;
    saveGuest({ nickname: name, adult });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) navigate("/menu");
    else setOpening(true);
  }

  return (
    <main className={`relative grid min-h-dvh place-items-center overflow-hidden bg-cream px-5 py-8 perspective-distant ${opening ? "opening" : ""}`}>
      <p className="absolute px-6 text-center font-cute text-3xl" aria-live="polite">
        {opening && `어서 오세요, ${nickname.trim()}님!`}
      </p>
      <Door side="left" />
      <Door side="right" />

      <form onSubmit={enter} inert={opening} className={`poster z-10 w-full max-w-sm px-6 pt-6 pb-6 transition-opacity duration-300 ${opening ? "opacity-0" : ""}`}>
        <h1 className="text-center font-cute text-5xl leading-tight">지도리 Bar</h1>
        <div className="mt-4 flex items-end justify-center bg-[#F5CFC0] px-2 pt-2" aria-hidden="true">
          {["blue-lagoon", "daiquiri", "june-bug"].map((id) => (
            <CocktailArt key={id} id={id} name="" eager className="w-1/3" />
          ))}
        </div>

        <label htmlFor="nickname" className="mt-5 block font-semibold">별명</label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={10}
          required
          autoComplete="off"
          placeholder="뭐라고 불러 드릴까요?"
          className="mt-2 h-12 w-full rounded-xl border-2 border-cocoa bg-white px-4 placeholder:text-cocoa"
        />

        <fieldset className="mt-5">
          <legend className="font-semibold">술을 마실 수 있는 나이인가요?</legend>
          {[
            { value: true, text: "네, 마실 수 있어요" },
            { value: false, text: "아니요, 무알코올만 볼게요" },
          ].map(({ value, text }) => (
            <label key={text} className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 border-cocoa/50 px-4 has-checked:border-ink has-checked:bg-[#F5CFC0]/50">
              <input type="radio" name="adult" required checked={adult === value} onChange={() => setAdult(value)} className="size-5 accent-order" />
              {text}
            </label>
          ))}
        </fieldset>

        <button className="mt-5 h-14 w-full rounded-full bg-order font-cute text-xl text-white">문 열고 들어가기</button>
      </form>
    </main>
  );
}
