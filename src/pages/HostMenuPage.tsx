// 호스트가 손님 메뉴판에 올릴 메뉴, 순서, 문구를 정하는 화면
import { useState, type FormEvent } from "react";
import CocktailArt from "../components/CocktailArt";
import HostLayout from "../components/HostLayout";
import ShowSwitch from "../components/ShowSwitch";
import { fullMenu, moveTo, setEdit, setShown, shownIds, type GuestItem } from "../lib/guestMenu";
import { loadBar, saveBar, type Bar } from "../lib/inventory";
import { artId, TASTES, type TasteKey } from "../lib/menu";
import type { MenuEdit } from "../lib/types";

const field = "mt-1 block min-h-11 w-full rounded-xl border border-cocoa bg-white px-3 py-2";
const small = "min-h-11 rounded-full border border-cocoa px-4 disabled:opacity-30";

function EditForm({ item, edited, onSave, onReset }: { item: GuestItem; edited: boolean; onSave: (edit: MenuEdit) => void; onReset: () => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    onSave({
      description: text("description"),
      bartenderNote: text("bartenderNote"),
      ...("taste" in item && {
        origin: text("origin"),
        taste: { ...item.taste, sweet: Number(form.get("sweet")), sour: Number(form.get("sour")), bitter: Number(form.get("bitter")) },
      }),
    });
  }
  return (
    <form onSubmit={submit} className="space-y-3 pb-4">
      <label className="block">맛 설명<input name="description" required maxLength={60} defaultValue={item.description} className={field} /></label>
      <label className="block">바텐더 한마디<input name="bartenderNote" required maxLength={60} defaultValue={item.bartenderNote} className={field} /></label>
      {"taste" in item && (
        <>
          <label className="block">이름의 유래 (비우면 안 보여요)<textarea name="origin" rows={2} maxLength={150} defaultValue={item.origin} className={field} /></label>
          <div className="flex flex-wrap gap-4">
            {(Object.keys(TASTES) as TasteKey[]).map((k) => (
              <label key={k} className="flex items-center gap-2">
                {TASTES[k]}
                <select name={k} defaultValue={item.taste[k]} className="min-h-11 rounded-xl border border-cocoa bg-white px-2">
                  {[0, 1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
            ))}
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="min-h-11 rounded-full bg-order px-6 text-white">저장</button>
        {edited && <button type="button" onClick={onReset} className={small}>원래대로</button>}
      </div>
    </form>
  );
}

export default function HostMenuPage() {
  const [bar, setBar] = useState(loadBar);
  const [kind, setKind] = useState<"cocktails" | "whiskies">("cocktails");
  const [editing, setEditing] = useState<string | null>(null);

  function update(next: Bar) {
    saveBar(next);
    setBar(next);
  }

  const items: GuestItem[] = fullMenu(bar)[kind];
  const ids = items.map((i) => i.id);
  const onMenu = shownIds(bar);
  const shown = items.filter((i) => onMenu.has(i.id));
  const hidden = items.filter((i) => !onMenu.has(i.id));
  const ready = hidden.filter((i) => i.available);

  const row = (item: GuestItem, at: number, list: GuestItem[] | null) => (
    <li key={item.id} className="py-3">
      <div className="flex items-center gap-3">
        <CocktailArt id={artId(item)} name={item.nameKo} className="h-20 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold">
            {item.nameKo} {!item.available && <span className="inline-block text-base text-order">{list ? "오늘은 품절" : "재료 부족"}</span>}
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <ShowSwitch name={item.nameKo} on={!!list} onChange={(on) => update(setShown(bar, [item.id], on))} />
            {list && (
              <span className="flex gap-2">
                <button aria-label={`${item.nameKo} 맨 위로`} disabled={at === 0} onClick={() => update(moveTo(bar, ids, item.id, list[0].id))} className={small}>맨 위로</button>
                <button aria-label={`${item.nameKo} 위로`} disabled={at === 0} onClick={() => update(moveTo(bar, ids, item.id, list[at - 1].id))} className={small}>▲</button>
                <button aria-label={`${item.nameKo} 아래로`} disabled={at === list.length - 1} onClick={() => update(moveTo(bar, ids, item.id, list[at + 1].id))} className={small}>▼</button>
              </span>
            )}
            <button aria-label={`${item.nameKo} 문구 수정`} aria-expanded={editing === item.id} onClick={() => setEditing(editing === item.id ? null : item.id)} className="min-h-11 text-cocoa underline underline-offset-4">
              문구 수정
            </button>
          </div>
        </div>
      </div>
      {editing === item.id && (
        <EditForm
          item={item}
          edited={!!bar.edits?.[item.id]}
          onSave={(edit) => { update(setEdit(bar, item.id, edit)); setEditing(null); }}
          onReset={() => { update(setEdit(bar, item.id, null)); setEditing(null); }}
        />
      )}
    </li>
  );

  const list = "mt-2 divide-y divide-ink/25 border-y border-ink/25";
  return (
    <HostLayout title="메뉴판 편집">
      <div role="group" aria-label="종류" className="mt-3 flex gap-2">
        {([["cocktails", "칵테일"], ["whiskies", "위스키"]] as const).map(([key, label]) => (
          <button key={key} aria-pressed={kind === key} onClick={() => { setKind(key); setEditing(null); }} className={`${small} aria-pressed:bg-ink aria-pressed:text-white`}>{label}</button>
        ))}
      </div>

      <h2 className="mt-6 text-xl font-bold">메뉴판에 있는 것 <span className="text-base font-normal text-cocoa">{shown.length}</span></h2>
      {shown.length ? <ul className={list}>{shown.map((item, i) => row(item, i, shown))}</ul> : <p className="mt-2">아직 올린 메뉴가 없어요.</p>}

      {hidden.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-bold">숨긴 것 <span className="text-base font-normal text-cocoa">{hidden.length}</span></h2>
          {ready.length > 0 && (
            <button onClick={() => update(setShown(bar, ready.map((i) => i.id), true))} className="mt-2 min-h-11 rounded-full bg-order px-6 text-white">
              지금 낼 수 있는 {ready.length}가지 모두 올리기
            </button>
          )}
          <ul className={list}>{hidden.map((item, i) => row(item, i, null))}</ul>
        </>
      )}
      <p className="mt-6">바꾼 내용은 바로 저장돼요. 지금은 이 기기의 메뉴판에만 보여요.</p>
    </HostLayout>
  );
}
