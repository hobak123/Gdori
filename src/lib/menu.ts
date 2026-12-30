// 샘플 데이터를 손님 메뉴판에 보여 줄 형태로 바꾸고 거르는 함수 모음
import recipesJson from "../../seed/recipes.json";
import whiskiesJson from "../../seed/whiskies.json";
import { calcAbv } from "./abv";
import { getIngredient } from "./ingredients";
import type { Recipe, Whisky } from "./types";

export type MenuItem = Recipe & { abv: number; ingredientNames: string[]; allergens: string[] };

export const menu: MenuItem[] = (recipesJson as Recipe[]).map((recipe) => {
  const used = recipe.ingredients.map((i) => getIngredient(i.typeId));
  return {
    ...recipe,
    abv: Math.round(calcAbv(recipe, (id) => getIngredient(id).defaultAbv)),
    ingredientNames: used.map((i) => i.nameKo),
    allergens: [...new Set(used.flatMap((i) => i.allergens))],
  };
});

export const whiskies = whiskiesJson as Whisky[];
export const artId = (item: MenuItem | Whisky) => ("pour" in item ? `whisky-${item.pour}` : item.id);

export const TASTES = { sweet: "달콤", sour: "새콤", bitter: "쓴맛" } as const;
export type TasteKey = keyof typeof TASTES;

export const STRENGTHS = {
  none: { label: "무알코올", match: (abv: number) => abv === 0 },
  light: { label: "가볍게 (1~7도)", match: (abv: number) => abv > 0 && abv <= 7 },
  medium: { label: "적당히 (8~14도)", match: (abv: number) => abv >= 8 && abv < 15 },
  strong: { label: "진하게 (15도~)", match: (abv: number) => abv >= 15 },
};
export type StrengthKey = keyof typeof STRENGTHS;

export function filterMenu<T extends MenuItem>(items: T[], taste: string | null, strength: string | null) {
  return items.filter(
    (item) =>
      (!taste || !(taste in TASTES) || item.taste[taste as TasteKey] >= 3) &&
      (!strength || !(strength in STRENGTHS) || STRENGTHS[strength as StrengthKey].match(item.abv)),
  );
}

// 위스키는 병에 적힌 도수라 '약'을 붙이지 않는다
export const abvText = (item: MenuItem | Whisky) =>
  item.abv === null ? "병마다 달라요. 바텐더에게 물어보세요" : item.abv === 0 ? "무알코올" : `${"pour" in item ? "" : "약 "}${item.abv}도`;

export const DRUNK_LEVELS = ["말짱함", "볼 빨개짐", "노래 시작", "내일의 나에게 맡김"];
export const drunkLevel = (abv: number | null) => (abv === null ? 3 : abv === 0 ? 0 : abv <= 7 ? 1 : abv < 15 ? 2 : 3);
