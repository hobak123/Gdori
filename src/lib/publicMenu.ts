// 손님에게 공개할 메뉴 문서를 만들고, 바뀐 문서만 골라내고, 다시 메뉴판으로 합치는 함수 모음
import { guestMenu, type GuestCocktail, type GuestWhisky } from "./guestMenu";
import type { Bar } from "./inventory";

// 재료 보유 상황과 만드는 법은 넣지 않는다
export type PublicCocktail = Pick<GuestCocktail, "id" | "nameKo" | "ingredientNames" | "taste" | "description" | "abv" | "origin" | "bartenderNote" | "allergens" | "available" | "picks">;
export type PublicWhisky = Pick<GuestWhisky, "id" | "nameKo" | "kind" | "abv" | "pour" | "tags" | "description" | "bartenderNote" | "available" | "picks">;
export type PublicItem = PublicCocktail | PublicWhisky;
export type PublicMenu = { cocktails: PublicCocktail[]; whiskies: PublicWhisky[] };
export type PublicDoc = PublicItem & { order: number };
export type PublicDocs = Record<string, PublicDoc>;

export function publicDocs(bar: Bar): PublicDocs {
  const { cocktails, whiskies } = guestMenu(bar);
  const docs: PublicDoc[] = [
    ...cocktails.map(({ id, nameKo, ingredientNames, taste, description, abv, origin, bartenderNote, allergens, available, picks }, order) =>
      ({ id, nameKo, ingredientNames, taste, description, abv, origin, bartenderNote, allergens, available, order, ...(picks && { picks }) })),
    ...whiskies.map(({ id, nameKo, kind, abv, pour, tags, description, bartenderNote, available, picks }, order) =>
      ({ id, nameKo, kind, abv, pour, tags, description, bartenderNote, available, order, ...(picks && { picks }) })),
  ];
  return Object.fromEntries(docs.map((d) => [d.id, d]));
}

// Firestore는 항목 순서를 바꿔 돌려주므로 이름순으로 맞춰 비교한다
const text = (value: unknown) =>
  JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
export const same = (a: unknown, b: unknown) => text(a) === text(b);

export const changes = (before: PublicDocs, after: PublicDocs) => ({
  save: Object.values(after).filter((d) => !same(before[d.id], d)),
  remove: Object.keys(before).filter((id) => !after[id]),
});

export function toMenu(docs: PublicDoc[]): PublicMenu {
  const sorted = [...docs].sort((a, b) => a.order - b.order);
  return {
    cocktails: sorted.filter((d): d is PublicCocktail & { order: number } => !("pour" in d)),
    whiskies: sorted.filter((d): d is PublicWhisky & { order: number } => "pour" in d),
  };
}
