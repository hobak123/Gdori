// 호스트가 손님 메뉴판에 올릴 메뉴, 순서, 문구를 정하는 화면
import { useState, type FormEvent } from "react";
import CocktailArt from "../components/CocktailArt";
import HostLayout from "../components/HostLayout";
import ShowSwitch from "../components/ShowSwitch";
import { fullMenu, moveTo, PICK_COLORS, PICKERS, setEdit, setPick, setShown, shownIds, type GuestItem } from "../lib/guestMenu";
import { cloud } from "../lib/firebase";
import { getIngredient } from "../lib/ingredients";
import { addItems, restock } from "../lib/inventory";
import { artId, TASTES, type TasteKey } from "../lib/menu";
import type { MenuEdit } from "../lib/types";
import { removePick, room } from "../lib/room";
import { useBar } from "../lib/useBar";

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

// 들어가는 재료를 모두 적는다. 늘 있는 얼음, 물, 설탕은 뺀다. 대체재를 쓰는 중이면 무엇 대신인지도 적는다
function Ingredients({ item }: { item: GuestItem }) {
  if (!("verdict" in item)) return null;
  const names = item.ingredients.map((i) => getIngredient(i.typeId)).filter((type) => !type.isStaple).map(({ id, nameKo }) => {
    const swap = item.verdict.substituted.find((s) => s.from === id);
    return swap ? `${getIngredient(swap.to).nameKo}(${nameKo} 대신)` : nameKo;
  });
  return <p className="text-sm text-cocoa"><span className="sr-only">재료: </span>{names.join(" · ")}</p>;
}

// 못 내는 메뉴에 무엇이 부족한지 보여 주고, 누르면 내 재료에 바로 넣는다
function Missing({ item, onHave }: { item: GuestItem; onHave: (typeId: string | null) => void }) {
  if (item.available) return null;
  const lacking = "verdict" in item ? item.verdict.missing.map((id) => ({ id, name: getIngredient(id).nameKo })) : [{ id: null, name: item.nameKo }];
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <span className="font-bold text-order">부족</span>
      {lacking.map(({ id, name }) => (
        <button key={name} aria-label={`${name} 있어요. 내 재료에 추가`} onClick={() => onHave(id)} className="min-h-11 rounded-full border border-order px-4">
          {name} <span className="font-bold text-order">+ 있어요</span>
        </button>
      ))}
    </div>
  );
}

// 손님이 한 추천을 새것부터 모아 보여 주고 지우게 한다
function GuestPicks({ nameOf }: { nameOf: (menuId: string) => string }) {
  const { picks } = room.use();
  const [notice, setNotice] = useState("");
  if (!picks.length) return null;
  function remove(id: string, label: string) {
    if (!confirm(`${label} 추천을 지울까요?`)) return;
    setNotice("");
    removePick(id).catch(() => setNotice("지우지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."));
  }
  return (
    <details className="mt-4">
      <summary className="min-h-11 cursor-pointer text-lg font-bold">손님 추천 {picks.length}</summary>
      <p role="status" className="text-order">{notice}</p>
      <ul className="divide-y divide-ink/25 border-y border-ink/25">
        {[...picks].reverse().map((p) => {
          const label = `${p.name}님의 ${nameOf(p.menuId)}`;
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0"><strong>{p.name}</strong> · {nameOf(p.menuId)}</span>
              <button aria-label={`${label} 추천 지우기`} onClick={() => remove(p.id, label)} className={`${small} shrink-0`}>지우기</button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export default function HostMenuPage() {
  const [bar, update] = useBar();
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<"cocktails" | "whiskies">("cocktails");
  const [editing, setEditing] = useState<string | null>(null);

  function have(item: GuestItem, typeId: string | null) {
    update((b) => (typeId ? restock(b, typeId) : addItems(b, [{ name: item.nameKo }])));
    setNotice(`${typeId ? getIngredient(typeId).nameKo : item.nameKo}: ‘있음’으로 바꿨어요. 잘못 눌렀으면 내 재료에서 되돌려 주세요.`);
  }

  const all = fullMenu(bar);
  const items: GuestItem[] = all[kind];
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
            {item.nameKo} {list && !item.available && <span className="inline-block text-base text-order">오늘은 품절</span>}
          </h3>
          <Ingredients item={item} />
          <Missing item={item} onHave={(typeId) => have(item, typeId)} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <ShowSwitch name={item.nameKo} on={!!list} onChange={(on) => update((b) => setShown(b, [item.id], on))} />
            {list && (
              <span className="flex gap-2">
                <button aria-label={`${item.nameKo} 맨 위로`} disabled={at === 0} onClick={() => update((b) => moveTo(b, ids, item.id, list[0].id))} className={small}>맨 위로</button>
                <button aria-label={`${item.nameKo} 위로`} disabled={at === 0} onClick={() => update((b) => moveTo(b, ids, item.id, list[at - 1].id))} className={small}>▲</button>
                <button aria-label={`${item.nameKo} 아래로`} disabled={at === list.length - 1} onClick={() => update((b) => moveTo(b, ids, item.id, list[at + 1].id))} className={small}>▼</button>
              </span>
            )}
            <button aria-label={`${item.nameKo} 문구 수정`} aria-expanded={editing === item.id} onClick={() => setEditing(editing === item.id ? null : item.id)} className="min-h-11 text-cocoa underline underline-offset-4">
              문구 수정
            </button>
            <span role="group" aria-label={`${item.nameKo} 추천`} className="flex flex-wrap gap-2">
              {PICKERS.map((name) => {
                const on = !!item.picks?.includes(name);
                return (
                  <button key={name} aria-pressed={on} onClick={() => update((b) => setPick(b, item.id, name, !on))} style={on ? { background: PICK_COLORS[name], borderColor: PICK_COLORS[name] } : undefined} className="min-h-11 rounded-full border border-cocoa px-4 aria-pressed:text-white">
                    {on ? "♥" : "♡"} {name} 추천
                  </button>
                );
              })}
            </span>
          </div>
        </div>
      </div>
      {editing === item.id && (
        <EditForm
          item={item}
          edited={!!bar.edits?.[item.id]}
          onSave={(edit) => { update((b) => setEdit(b, item.id, edit)); setEditing(null); }}
          onReset={() => { update((b) => setEdit(b, item.id, null)); setEditing(null); }}
        />
      )}
    </li>
  );

  const list = "mt-2 divide-y divide-ink/25 border-y border-ink/25";
  return (
    <HostLayout title="메뉴판 편집">
      <GuestPicks nameOf={(id) => [...all.cocktails, ...all.whiskies].find((m) => m.id === id)?.nameKo ?? "없어진 메뉴"} />
      <div role="group" aria-label="종류" className="mt-3 flex gap-2">
        {([["cocktails", "칵테일"], ["whiskies", "위스키"]] as const).map(([key, label]) => (
          <button key={key} aria-pressed={kind === key} onClick={() => { setKind(key); setEditing(null); }} className={`${small} aria-pressed:bg-ink aria-pressed:text-white`}>{label}</button>
        ))}
      </div>

      <p role="status" className="mt-3 min-h-6">{notice}</p>
      <h2 className="mt-3 text-xl font-bold">메뉴판에 있는 것 <span className="text-base font-normal text-cocoa">{shown.length}</span></h2>
      {shown.length ? <ul className={list}>{shown.map((item, i) => row(item, i, shown))}</ul> : <p className="mt-2">아직 올린 메뉴가 없어요.</p>}

      {hidden.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-bold">숨긴 것 <span className="text-base font-normal text-cocoa">{hidden.length}</span></h2>
          {ready.length > 0 && (
            <button onClick={() => update((b) => setShown(b, ready.map((i) => i.id), true))} className="mt-2 min-h-11 rounded-full bg-order px-6 text-white">
              지금 낼 수 있는 {ready.length}가지 모두 올리기
            </button>
          )}
          <ul className={list}>{hidden.map((item, i) => row(item, i, null))}</ul>
        </>
      )}
      <p className="mt-6">바꾼 내용은 바로 저장돼요. {cloud ? "모든 기기의 메뉴판에 나와요." : "지금은 이 기기의 메뉴판에만 보여요."}</p>
    </HostLayout>
  );
}
