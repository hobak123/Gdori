// 나무문이 열리며 입장하는 첫 화면 (별명과 음주 가능 여부 입력)
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { loadGuest, saveGuest } from "../lib/guest";

function Door({ side }: { side: "left" | "right" }) {
  return (
    <div className={`door door-${side}`}>
      {["top-[7%]", "bottom-[7%]"].map((pos) => (
        <img key={pos} src="/textures/hinge.webp" alt="" className={`brass ${pos} w-[78%] max-w-56 ${side === "left" ? "left-0" : "right-0 -scale-x-100"}`} />
      ))}
      <img src="/textures/handle.webp" alt="" className={`brass bottom-[1.5%] h-36 ${side === "left" ? "right-1" : "left-1"}`} />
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
    <main className={`relative grid min-h-dvh place-items-center overflow-hidden bg-[radial-gradient(circle_at_center,#ffdf9e,#c9833c_45%,#3b2417)] px-5 py-10 perspective-distant ${opening ? "opening" : ""}`}>
      <p className="absolute px-6 text-center font-menu text-2xl font-bold" aria-live="polite">
        {opening && `어서 오세요, ${nickname.trim()}님!`}
      </p>
      <Door side="left" />
      <Door side="right" />

      <form onSubmit={enter} inert={opening} className={`paper z-10 w-full max-w-sm px-6 pt-9 pb-7 transition-opacity duration-300 [--tilt:-0.8deg] ${opening ? "opacity-0" : ""}`}>
        <span className="tape" aria-hidden="true" />
        <h1 className="text-center text-5xl leading-tight">
          <span className="font-menu font-bold">지도리</span> <span className="font-script">Bar</span>
        </h1>

        <label htmlFor="nickname" className="mt-6 block font-semibold">별명</label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={10}
          required
          autoComplete="off"
          placeholder="뭐라고 불러 드릴까요?"
          className="mt-2 h-12 w-full rounded-sm border-2 border-oak-dark bg-white/60 px-3 placeholder:text-ink/75"
        />

        <fieldset className="mt-5">
          <legend className="font-semibold">술을 마실 수 있는 나이인가요?</legend>
          {[
            { value: true, text: "네, 마실 수 있어요" },
            { value: false, text: "아니요, 무알코올만 볼게요" },
          ].map(({ value, text }) => (
            <label key={text} className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border-2 border-oak-dark/60 px-3 has-checked:border-ink has-checked:bg-oak/30">
              <input type="radio" name="adult" required checked={adult === value} onChange={() => setAdult(value)} className="size-5 accent-order" />
              {text}
            </label>
          ))}
        </fieldset>

        <button className="mt-6 h-13 w-full rounded-sm order-button text-lg font-bold text-white">문 열고 들어가기</button>
      </form>
    </main>
  );
}
