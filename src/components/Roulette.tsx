// 지금 주문할 수 있는 메뉴 중 하나를 무작위로 골라 주는 룰렛 창
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { abvText, artId } from "../lib/menu";
import type { PublicItem } from "../lib/publicMenu";
import { delay, spin } from "../lib/roulette";
import CocktailArt from "./CocktailArt";
import RouletteWheel from "./RouletteWheel";

const STEPS = 20;
const steps = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : STEPS);

export default function Roulette({ items, onClose }: { items: PublicItem[]; onClose: () => void }) {
  const [reel, setReel] = useState(() => spin(items, steps()));
  const [at, setAt] = useState(0);
  const done = at === reel.length - 1;
  const won = reel[reel.length - 1];

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setAt(at + 1), delay(at + 1, reel.length));
    return () => clearTimeout(timer);
  }, [at, done, reel]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  function again() {
    setReel(spin(items, steps(), won));
    setAt(0);
  }

  return (
    <div className="fixed top-0 left-0 z-30 flex h-full w-full items-center justify-center overflow-y-auto bg-ink/50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="roulette-title" className="m-auto w-full max-w-md rounded-3xl bg-[#FBF3E6] p-6 text-center">
        <h2 id="roulette-title" className="text-xl">{done ? "오늘은 이 한 잔 어때요?" : "두구두구두구…"}</h2>
        {/* 그림은 미리 받아 두었다가 멈추면 보여 준다 */}
        <div className="relative mt-3">
          <CocktailArt id={artId(won)} name={won.nameKo} className={`mx-auto h-52 w-full ${done ? "" : "invisible"}`} />
          {!done && <span className="absolute top-0 left-1/2 w-52 -translate-x-1/2"><RouletteWheel spin /></span>}
        </div>
        <p aria-hidden={!done} className={`mt-3 flex min-h-16 items-center justify-center text-3xl leading-tight ${done ? "font-bold" : "text-cocoa"}`}>{reel[at].nameKo}</p>
        <p role="status" className="min-h-12">{done && <><span className="sr-only">{won.nameKo}. </span>{won.description} · {abvText(won)}</>}</p>
        <div className="mt-4 flex gap-3">
          <button disabled={!done || items.length < 2} onClick={again} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg disabled:opacity-40">다시 돌리기</button>
          {done
            ? <Link to={`/menu/${won.id}`} className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-order text-lg text-white">자세히 보기</Link>
            : <span className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-cocoa text-lg text-white">고르는 중</span>}
        </div>
        <button onClick={onClose} className="mt-2 min-h-11 px-4 underline underline-offset-4">닫기</button>
      </div>
    </div>
  );
}
