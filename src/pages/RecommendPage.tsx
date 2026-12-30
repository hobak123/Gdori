// 가진 재료로 만들 수 있는 칵테일과 부족한 재료를 보여 주는 추천표 화면
import { useEffect, useState, type ReactNode } from "react";
import CocktailArt from "../components/CocktailArt";
import HostLayout from "../components/HostLayout";
import ShowSwitch from "../components/ShowSwitch";
import { STATUS_TEXT, type Status } from "../lib/engine";
import { getIngredient } from "../lib/ingredients";
import { loadBar, saveBar } from "../lib/inventory";
import { setShown, shownIds } from "../lib/guestMenu";
import { abvText, filterMenu, STRENGTHS, TASTES } from "../lib/menu";
import { markSeen, recommend, SORTS, type Row, type SortKey } from "../lib/recommend";

const nameOf = (id: string) => getIngredient(id).nameKo;
const DIFFICULTY = ["", "쉬움", "보통", "어려움"];

function Pick({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <label className="flex items-center gap-2">
      <span className="font-bold">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-11 rounded-xl border border-cocoa bg-white px-2">{children}</select>
    </label>
  );
}

function RecipeRow({ row, shown, onShow }: { row: Row; shown: boolean; onShow: (on: boolean) => void }) {
  const { status, missing, substituted } = row.verdict;
  const have = row.ingredients.map((i) => i.typeId).filter((id) => !missing.includes(id) && !substituted.some((s) => s.from === id));
  const tastes = Object.entries(TASTES).filter(([k]) => row.taste[k as keyof typeof TASTES] >= 3).map(([, label]) => label);
  return (
    <li className="flex gap-4 py-4">
      <CocktailArt id={row.id} name={row.nameKo} className="h-28 w-24 shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-bold">
          {row.nameKo} {row.isNew && <span className="ml-1 rounded-full bg-order px-2.5 py-0.5 align-middle text-sm text-white">NEW</span>}
        </h2>
        <p className="font-bold">{STATUS_TEXT[status]}</p>
        {missing.length > 0 && <p>부족: <strong>{missing.map(nameOf).join(", ")}</strong></p>}
        {substituted.map((s) => <p key={s.from}>대체: {nameOf(s.from)} 대신 <strong>{nameOf(s.to)}</strong></p>)}
        {have.length > 0 && <p>있음: {have.map(nameOf).join(", ")}</p>}
        <p className="mt-1 text-cocoa">{[tastes.join("·") || "담백", abvText(row), `기주 ${row.bases.join("·")}`, `난이도 ${DIFFICULTY[row.difficulty]}`].join(" / ")}</p>
        <div className="mt-2"><ShowSwitch name={row.nameKo} on={shown} onChange={onShow} /></div>
      </div>
    </li>
  );
}

export default function RecommendPage() {
  const [bar, setBar] = useState(loadBar);
  const [rows] = useState(() => recommend(bar));
  const [status, setStatus] = useState("");
  const [base, setBase] = useState("");
  const [taste, setTaste] = useState("");
  const [strength, setStrength] = useState("");
  const [sort, setSort] = useState<SortKey>("new");
  useEffect(() => {
    saveBar(markSeen(loadBar(), rows));
  }, [rows]);

  const onMenu = shownIds(bar);
  function show(id: string, on: boolean) {
    const next = setShown(loadBar(), [id], on);
    saveBar(next);
    setBar(next);
  }

  const count = (s: Status) => rows.filter((r) => r.verdict.status === s).length;
  const shown = filterMenu(rows, taste, strength)
    .filter((r) => (status ? r.verdict.status === status : r.verdict.status !== "NOT_YET") && (!base || r.bases.includes(base)))
    .sort(SORTS[sort].compare);

  return (
    <HostLayout title="추천표">
      <p className="mt-4 text-lg">
        지금 만들 수 있는 칵테일은 <strong>{count("READY") + count("SUBSTITUTE")}가지</strong>, 하나만 더 사면 되는 칵테일은 <strong>{count("ONE_AWAY")}가지</strong>예요.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        <Pick label="상태" value={status} onChange={setStatus}>
          <option value="">가능하거나 하나 부족</option>
          {Object.entries(STATUS_TEXT).map(([k, label]) => <option key={k} value={k}>{label} ({count(k as Status)})</option>)}
        </Pick>
        <Pick label="기주" value={base} onChange={setBase}>
          <option value="">전체</option>
          {[...new Set(rows.flatMap((r) => r.bases))].map((b) => <option key={b}>{b}</option>)}
        </Pick>
        <Pick label="맛" value={taste} onChange={setTaste}>
          <option value="">전체</option>
          {Object.entries(TASTES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Pick>
        <Pick label="도수" value={strength} onChange={setStrength}>
          <option value="">전체</option>
          {Object.entries(STRENGTHS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </Pick>
        <Pick label="정렬" value={sort} onChange={(v) => setSort(v as SortKey)}>
          {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </Pick>
      </div>
      {shown.length ? (
        <ul className="mt-4 divide-y divide-ink/25 border-y border-ink/25">{shown.map((r) => <RecipeRow key={r.id} row={r} shown={onMenu.has(r.id)} onShow={(on) => show(r.id, on)} />)}</ul>
      ) : (
        <p className="mt-10 text-center">조건에 맞는 칵테일이 없어요.</p>
      )}
    </HostLayout>
  );
}
