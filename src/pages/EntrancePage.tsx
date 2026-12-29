// 별명과 음주 가능 여부를 입력하고 입장하는 첫 화면
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { loadGuest, saveGuest } from "../lib/guest";

export default function EntrancePage() {
  const navigate = useNavigate();
  const [saved] = useState(loadGuest);
  const [nickname, setNickname] = useState(saved?.nickname ?? "");
  const [adult, setAdult] = useState<boolean | null>(saved?.adult ?? null);

  function enter(event: FormEvent) {
    event.preventDefault();
    const name = nickname.trim();
    if (!name || adult === null) return;
    saveGuest({ nickname: name, adult });
    navigate("/menu");
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center px-5 py-8">
      <h1 className="text-center font-cute text-6xl leading-tight">지도리 Bar</h1>
      <div className="mt-3 flex justify-center" aria-hidden="true">
        {["blue-lagoon", "daiquiri", "june-bug"].map((id) => (
          <img key={id} src={`/drinks/${id}.webp`} alt="" width={600} height={720} className="w-1/3" />
        ))}
      </div>

      <form onSubmit={enter} className="mt-6">
        <label htmlFor="nickname" className="block font-semibold">별명</label>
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

        <button className="mt-6 h-14 w-full rounded-full bg-order font-cute text-xl text-white">입장하기</button>
      </form>
    </main>
  );
}
