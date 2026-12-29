// 손님이 보는 메뉴판 화면 (맛·도수 필터와 메뉴 카드 목록)
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import MenuCard from "../components/MenuCard";
import { loadGuest } from "../lib/guest";
import { filterMenu, menu, STRENGTHS, TASTES } from "../lib/menu";

function FilterRow({ title, options, selected, onSelect }: {
  title: string;
  options: [string, string][];
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  return (
    <div role="group" aria-label={`${title} 필터`} className="mt-3 flex flex-wrap items-center gap-2">
      <span className="w-9 font-semibold">{title}</span>
      {options.map(([key, label]) => (
        <button
          key={key}
          aria-pressed={selected === key}
          onClick={() => onSelect(selected === key ? null : key)}
          className="min-h-11 rounded-full border border-cocoa/50 bg-white px-3.5 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function MenuPage() {
  const [guest] = useState(loadGuest);
  const [params, setParams] = useSearchParams();
  if (!guest) return <Navigate to="/" replace />;

  const taste = params.get("taste");
  const strength = params.get("strength");
  const available = guest.adult ? menu : filterMenu(menu, null, "none");
  const items = filterMenu(available, taste, strength);

  function select(name: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <header className="pt-4">
        <h1 className="text-center font-cute text-5xl leading-tight">지도리 Bar</h1>
        <p className="text-center text-lg font-semibold">{guest.nickname}님, 오늘은 뭐로 드릴까요?</p>
        {guest.adult ? (
          <div className="mt-5 sm:flex sm:justify-center sm:gap-10">
            <FilterRow title="맛" options={Object.entries(TASTES)} selected={taste} onSelect={(v) => select("taste", v)} />
            <FilterRow title="도수" options={Object.entries(STRENGTHS).map(([k, s]) => [k, s.label])} selected={strength} onSelect={(v) => select("strength", v)} />
          </div>
        ) : (
          <p className="mt-3 text-center">무알코올 메뉴만 보여 드려요.</p>
        )}
      </header>

      <main>
        {items.length === 0 && (
          <div className="paper mt-8 px-6 py-8 text-center">
            <p>이 조합에 맞는 메뉴가 아직 없어요.</p>
            <button onClick={() => setParams({}, { replace: true })} className="mt-3 min-h-11 font-bold underline underline-offset-4">
              필터 지우고 전체 보기
            </button>
          </div>
        )}
        <ul className="mt-7 grid gap-4 pb-8 md:grid-cols-2 md:gap-6">
          {items.map((item, i) => (
            <li key={item.id}>
              <MenuCard item={item} eager={i < 3} />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
