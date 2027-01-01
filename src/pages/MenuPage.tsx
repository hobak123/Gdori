// 손님이 보는 메뉴판 화면 (칵테일·위스키 선택, 맛·도수 필터와 옆으로 넘기는 메뉴)
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import BarTitle from "../components/BarTitle";
import GameSheet from "../components/GameSheet";
import GameSign from "../components/GameSign";
import LadderGame from "../components/LadderGame";
import MenuPages from "../components/MenuPages";
import RandomBox from "../components/RandomBox";
import { loadGuest } from "../lib/guest";
import { filterMenu, STRENGTHS, TASTES } from "../lib/menu";
import { isActive } from "../lib/orders";
import { room } from "../lib/room";
import { useGuestMenu } from "../lib/useGuestMenu";

function FilterRow({ title, options, selected, onSelect }: {
  title: string;
  options: [string | null, string][]; // null은 '전체'
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  return (
    <div role="group" aria-label={`${title} 필터`} className="filter-row mr-6 inline-flex max-w-full items-center align-top">
      <span className="mr-1 shrink-0 font-bold">{title}</span>
      {options.map(([key, label]) => (
        <button
          key={label}
          aria-pressed={selected === key}
          onClick={() => onSelect(key)}
          className="min-h-11 shrink-0 px-2.5 text-cocoa underline-offset-8 aria-pressed:font-bold aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-2"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function MenuPage() {
  const [guest] = useState(loadGuest);
  const { menu, failed } = useGuestMenu();
  const { orders } = room.use();
  const [game, setGame] = useState<"menu" | "box" | "ladder" | null>(null);
  const [closeGame] = useState(() => () => setGame(null));
  const [params, setParams] = useSearchParams();
  if (!guest) return <Navigate to="/" replace />;

  const { cocktails, whiskies } = menu ?? { cocktails: [], whiskies: [] };
  const taste = params.get("taste");
  const strength = params.get("strength");
  const whisky = guest.adult && params.get("kind") === "whisky";
  const available = guest.adult ? cocktails : filterMenu(cocktails, null, "none");
  const items = whisky ? whiskies : filterMenu(available, taste, strength);

  const canDraw = items.filter((i) => i.available);
  const going = orders.filter(isActive).length;
  const ready = orders.filter((o) => o.status === "ready").length;

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <main className="menu-screen mx-auto flex max-w-7xl flex-col">
      <header className="shrink-0 px-4">
        <BarTitle
          left={
            <button aria-label="GAME" onClick={() => setGame("menu")} className="flex min-h-11 w-full items-center justify-center">
              <GameSign className="w-full max-w-30" />
            </button>
          }
        />
        <p className="text-center text-cocoa">
          {guest.nickname}님, 오늘은 뭐로 드릴까요?{" "}
          <Link to="/my" className={`inline-flex min-h-11 items-center px-2 font-bold underline underline-offset-4 ${ready ? "text-order" : "text-ink"}`}>
            {ready ? `완성된 주문 ${ready}` : `주문 현황${going ? ` ${going}` : ""}`}
          </Link>
        </p>
        {guest.adult ? (
          <div className="pt-3">
            <FilterRow title="메뉴" options={[[null, "칵테일"], ["whisky", "위스키"]]} selected={whisky ? "whisky" : null} onSelect={(v) => setParams(v ? { kind: v } : {}, { replace: true })} />
            {!whisky && <FilterRow title="맛" options={[[null, "전체"], ...Object.entries(TASTES)]} selected={taste} onSelect={(v) => update({ taste: v, page: null })} />}
            {!whisky && <FilterRow title="도수" options={[[null, "전체"], ...Object.entries(STRENGTHS).map(([k, s]): [string, string] => [k, s.label])]} selected={strength} onSelect={(v) => update({ strength: v, page: null })} />}
          </div>
        ) : (
          <p className="flex min-h-11 items-center pt-3">무알코올 메뉴만 보여 드려요.</p>
        )}
      </header>

      {!menu ? (
        <p role="status" className="px-6 py-12 text-center">{failed ? "메뉴판을 불러오지 못했어요. 새로고침해 주세요." : "메뉴판을 불러오는 중이에요."}</p>
      ) : items.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p>{taste || strength ? "이 조합에 맞는 메뉴가 아직 없어요." : "지금은 준비된 메뉴가 없어요."}</p>
          {(taste || strength) && <button onClick={() => setParams({}, { replace: true })} className="mt-3 min-h-11 font-bold underline underline-offset-4">
            필터 지우고 전체 보기
          </button>}
        </div>
      ) : (
        <MenuPages key={`${whisky}-${taste}-${strength}`} items={items} page={(Number(params.get("page")) || 1) - 1} onPage={(p) => update({ page: p ? String(p + 1) : null })} />
      )}
      {game === "menu" && <GameSheet canDraw={canDraw.length > 0} onDraw={() => setGame("box")} onLadder={() => setGame("ladder")} onClose={closeGame} />}
      {game === "box" && canDraw.length > 0 && <RandomBox items={canDraw} onClose={closeGame} />}
      {game === "ladder" && <LadderGame onClose={closeGame} />}
    </main>
  );
}
