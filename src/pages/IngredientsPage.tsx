// 호스트가 가진 재료를 추가하고 있음·떨어짐과 분류를 관리하는 화면
import { useState, type FormEvent } from "react";
import HostLayout from "../components/HostLayout";
import { pinShown } from "../lib/guestMenu";
import { CATEGORIES, getIngredient, ingredientTypes, parseIngredients, suggest } from "../lib/ingredients";
import { addItems, categoryOf, classify, loadBar, patchItem, removeItem, saveBar, type Bar, type InventoryItem } from "../lib/inventory";

const field = "min-h-11 rounded-xl border border-cocoa bg-white px-3";

// 값은 'type:재료' 또는 'category:분류'
function KindSelect({ item, onPick }: { item: InventoryItem; onPick: (value: string) => void }) {
  return (
    <select
      aria-label={`${item.inputName} 분류`}
      value={item.typeId ? `type:${item.typeId}` : item.category ? `category:${item.category}` : ""}
      onChange={(e) => onPick(e.target.value)}
      className={`${field} max-w-full`}
    >
      <option value="" disabled>무엇인지 골라 주세요</option>
      {CATEGORIES.map((category) => (
        <optgroup key={category} label={category}>
          {ingredientTypes.filter((t) => t.category === category && !t.isStaple).map((t) => (
            <option key={t.id} value={`type:${t.id}`}>{t.nameKo}</option>
          ))}
          <option value={`category:${category}`}>그 밖의 {category}</option>
        </optgroup>
      ))}
    </select>
  );
}

export default function IngredientsPage() {
  const [bar, setBar] = useState(() => pinShown(loadBar()));
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  function update(next: Bar) {
    saveBar(next);
    setBar(next);
  }

  function add(entries: { name: string; abv?: number }[]) {
    if (!entries.length) return;
    const next = addItems(bar, entries);
    const added = next.items.length - bar.items.length;
    const unknown = next.items.slice(bar.items.length).filter((i) => !categoryOf(i)).length;
    update(next);
    setText("");
    setNotice(
      (added ? `${added}가지를 추가했어요.` : "이미 있는 재료예요. ‘있음’으로 표시했어요.") +
        (unknown ? ` ${unknown}가지는 무엇인지 골라 주세요.` : ""),
    );
  }

  function pickKind(id: string, value: string) {
    const [kind, name] = [value.slice(0, value.indexOf(":")), value.slice(value.indexOf(":") + 1)];
    update(classify(bar, id, kind === "type" ? { typeId: name } : { typeId: null, category: name }));
  }

  const suggestions = /[,\n]/.test(text) ? [] : suggest(text);
  const groups = [null, ...CATEGORIES]
    .map((category) => ({ category, items: bar.items.filter((i) => categoryOf(i) === category) }))
    .filter((g) => g.items.length);

  return (
    <HostLayout title="내 재료">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); add(parseIngredients(text)); }} className="mt-4">
        <label htmlFor="new-items" className="font-bold">재료 추가</label>
        <textarea
          id="new-items"
          value={text}
          onChange={(e) => { setText(e.target.value); setNotice(""); }}
          rows={2}
          placeholder="예: 오렌지 주스, 탄산수 (쉼표나 줄바꿈으로 여러 개)"
          className={`${field} mt-2 block w-full py-2 placeholder:text-cocoa`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button disabled={!text.trim()} className="min-h-11 rounded-full bg-order px-6 text-white disabled:opacity-50">추가</button>
          {suggestions.map((t) => (
            <button key={t.id} type="button" onClick={() => add([{ name: t.nameKo }])} className="min-h-11 rounded-full border border-cocoa px-4">
              + {t.nameKo}
            </button>
          ))}
        </div>
        <p role="status" className="mt-2 min-h-6">{notice}</p>
      </form>

      {groups.map(({ category, items }) => (
        <section key={category ?? "none"} className="mt-6">
          <h2 className="text-xl font-bold">{category ?? "분류 필요"} <span className="text-base font-normal text-cocoa">{items.length}</span></h2>
          <ul className="mt-2 divide-y divide-ink/25 border-y border-ink/25">
            {items.map((item) => (
              <li key={item.id} className="py-2">
                <div className="flex items-center gap-3">
                  <div className={`min-w-0 flex-1 ${item.inStock ? "" : "text-cocoa line-through"}`}>
                    <span className="text-lg">{item.inputName}</span>
                    {item.typeId && getIngredient(item.typeId).nameKo !== item.inputName && (
                      <span className="ml-2 inline-block text-cocoa">{getIngredient(item.typeId).nameKo}</span>
                    )}
                    {item.abv !== undefined && <span className="ml-2 inline-block text-cocoa">{item.abv}도</span>}
                  </div>
                  <button
                    aria-label={`${item.inputName} 수정`}
                    aria-expanded={editing === item.id}
                    onClick={() => setEditing(editing === item.id ? null : item.id)}
                    className="min-h-11 shrink-0 px-2 text-cocoa underline underline-offset-4"
                  >
                    수정
                  </button>
                  <button
                    aria-label={`${item.inputName} ${item.inStock ? "있음" : "떨어짐"}. 눌러서 바꾸기`}
                    onClick={() => update(patchItem(bar, item.id, { inStock: !item.inStock }))}
                    className={`min-h-11 w-24 shrink-0 rounded-full border border-ink ${item.inStock ? "bg-ink text-white" : ""}`}
                  >
                    {item.inStock ? "있음" : "떨어짐"}
                  </button>
                </div>
                {!category && <div className="mt-2"><KindSelect item={item} onPick={(v) => pickKind(item.id, v)} /></div>}
                {editing === item.id && (
                  <div className="flex flex-wrap items-center gap-3 py-2">
                    {category && <KindSelect item={item} onPick={(v) => pickKind(item.id, v)} />}
                    <label className="flex items-center gap-2">
                      병에 적힌 도수
                      <input
                        type="number" inputMode="decimal" min={0} max={96} step={0.1}
                        value={item.abv ?? ""}
                        onChange={(e) => {
                          const abv = e.target.value === "" ? undefined : Number(e.target.value);
                          if (abv === undefined || (abv >= 0 && abv <= 96)) update(patchItem(bar, item.id, { abv }));
                        }}
                        className={`${field} w-24`}
                      />
                    </label>
                    <button onClick={() => confirm(`${item.inputName}을(를) 목록에서 지울까요?`) && update(removeItem(bar, item.id))} className="min-h-11 rounded-full border border-order px-4 text-order">
                      목록에서 지우기
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-6">얼음, 물, 설탕은 항상 있는 것으로 계산해요. 이 목록은 지금 이 기기에만 저장돼요.</p>
    </HostLayout>
  );
}
