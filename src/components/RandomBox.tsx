// 지금 주문할 수 있는 메뉴들이 옆으로 지나가다가 하나가 뽑히는 랜덤박스 창
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { draw } from "../lib/draw";
import { abvText, artId } from "../lib/menu";
import type { PublicItem } from "../lib/publicMenu";
import CocktailArt from "./CocktailArt";

const STEPS = 26;
const CARD = 128; // 지나가는 카드 하나의 폭(px). 아래 w-32와 같다
const RUN = 3800; // 지나가는 시간(ms)
const REST = 700; // 멈춘 카드를 잠깐 보여 주는 시간(ms)

const steps = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : STEPS);

// 카드 줄. 마지막 카드가 가운데에 오면 멈춘다
function Strip({ reel, onStop }: { reel: PublicItem[]; onStop: () => void }) {
  const row = useRef<HTMLUListElement>(null);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    const start = performance.now();
    let frame = requestAnimationFrame(function move(now) {
      const t = Math.min(1, Math.max(0, now - start) / RUN);
      const at = (1 - (1 - t) ** 3.2) * (reel.length - 1);
      row.current!.style.transform = `translateX(${-(at + 0.5) * CARD}px)`;
      if (t < 1) frame = requestAnimationFrame(move);
      else setStopped(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [reel]);
  useEffect(() => {
    if (!stopped) return;
    const timer = setTimeout(onStop, REST);
    return () => clearTimeout(timer);
  }, [stopped, onStop]);
  return (
    <div aria-hidden="true" className="relative h-40 overflow-hidden rounded-2xl bg-[#EAD9BF]">
      <ul ref={row} className="absolute top-0 left-1/2 flex h-full" style={{ transform: `translateX(${-CARD / 2}px)`, willChange: "transform" }}>
        {reel.map((item, i) => (
          <li key={i} className={`flex w-32 shrink-0 flex-col items-center justify-center px-2 ${stopped && i < reel.length - 1 ? "opacity-30" : ""}`}>
            <CocktailArt id={artId(item)} name="" className="h-24 w-full" />
            <span className="mt-1 w-full truncate text-sm font-bold">{item.nameKo}</span>
          </li>
        ))}
      </ul>
      <span className={`absolute top-1 bottom-1 left-1/2 w-32 -translate-x-1/2 rounded-xl border-4 ${stopped ? "border-order" : "border-cocoa"}`} />
    </div>
  );
}

export default function RandomBox({ items, onClose }: { items: PublicItem[]; onClose: () => void }) {
  const [reel, setReel] = useState(() => draw(items, steps()));
  const [done, setDone] = useState(reel.length === 1);
  const [stop] = useState(() => () => setDone(true));
  const won = reel[reel.length - 1];

  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  function again() {
    const next = draw(items, steps(), won);
    setReel(next);
    setDone(next.length === 1);
  }

  return (
    <div className="fixed top-0 left-0 z-30 flex h-full w-full items-center justify-center overflow-y-auto bg-ink/50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="box-title" className="m-auto w-full max-w-md rounded-3xl bg-[#FBF3E6] p-6 text-center">
        <h2 id="box-title" className="text-xl">{done ? "오늘은 이 한 잔 어때요?" : "두구두구두구…"}</h2>
        {/* 뽑는 동안과 뽑힌 뒤의 높이를 같게 두어 창이 움직이지 않는다 */}
        <div className="mt-3 flex h-84 flex-col justify-center">
          {done ? (
            <>
              <CocktailArt id={artId(won)} name={won.nameKo} className="mx-auto h-52 w-full" />
              <p className="mt-3 text-3xl leading-tight font-bold">{won.nameKo}</p>
            </>
          ) : (
            <>
              <img src="/box.webp" alt="" className="mx-auto mb-3 h-40" />
              <Strip reel={reel} onStop={stop} />
            </>
          )}
          <p role="status" className={done ? "mt-2" : ""}>{done && <><span className="sr-only">{won.nameKo}. </span>{won.description} · {abvText(won)}</>}</p>
        </div>
        <div className="mt-4 flex gap-3">
          <button disabled={!done || items.length < 2} onClick={again} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg disabled:opacity-40">다시 뽑기</button>
          {done
            ? <Link to={`/menu/${won.id}`} className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-order text-lg text-white">자세히 보기</Link>
            : <span className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-cocoa text-lg text-white">뽑는 중</span>}
        </div>
        <button onClick={onClose} className="mt-2 min-h-11 px-4 underline underline-offset-4">닫기</button>
      </div>
    </div>
  );
}
