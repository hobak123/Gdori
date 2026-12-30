// 재료 목록으로 추천표의 줄을 만들고 정렬하는 함수
import { calcAbv } from "./abv";
import { canMake, evaluate, expandOwned, type Status, type Verdict } from "./engine";
import { getIngredient } from "./ingredients";
import { abvIn, ownedTypes, type Bar } from "./inventory";
import { menu, type MenuItem } from "./menu";

export type Row = MenuItem & { verdict: Verdict; bases: string[]; isNew: boolean };

export function recommend(bar: Bar): Row[] {
  const owned = expandOwned(ownedTypes(bar));
  return menu.map((recipe) => {
    const verdict = evaluate(recipe, owned);
    // 도수는 실제로 넣을 재료(대체 재료, 입력한 도수)로 계산한다
    const poured = recipe.ingredients.map((i) => ({ ...i, typeId: verdict.substituted.find((s) => s.from === i.typeId)?.to ?? i.typeId }));
    const bases = recipe.ingredients.map((i) => getIngredient(i.typeId)).filter((t) => t.category === "기주").map((t) => t.nameKo);
    return {
      ...recipe,
      verdict,
      // 대체 재료를 넣으면 손님에게 보이는 재료와 알레르기도 그 재료로 바뀐다
      ingredientNames: poured.map((i) => getIngredient(i.typeId).nameKo),
      allergens: [...new Set(poured.flatMap((i) => getIngredient(i.typeId).allergens))],
      abv: Math.round(calcAbv({ ...recipe, ingredients: poured }, abvIn(bar))),
      bases: bases.length ? bases : ["없음"],
      isNew: canMake(verdict) && !bar.seen.includes(recipe.id),
    };
  });
}

// 추천표를 봤으니 지금 만들 수 있는 것은 다음부터 NEW가 아니다
export const markSeen = (bar: Bar, rows: Row[]): Bar => ({ ...bar, seen: rows.filter((r) => canMake(r.verdict)).map((r) => r.id) });

const ORDER: Status[] = ["READY", "SUBSTITUTE", "ONE_AWAY", "NOT_YET"];
const byName = (a: Row, b: Row) => a.nameKo.localeCompare(b.nameKo, "ko");
export const SORTS = {
  new: { label: "새로 가능해진 순", compare: (a: Row, b: Row) => Number(b.isNew) - Number(a.isNew) || ORDER.indexOf(a.verdict.status) - ORDER.indexOf(b.verdict.status) || byName(a, b) },
  name: { label: "이름순", compare: byName },
  abv: { label: "도수 낮은 순", compare: (a: Row, b: Row) => a.abv - b.abv || byName(a, b) },
};
export type SortKey = keyof typeof SORTS;
