// 샘플 데이터를 손님 메뉴판에 보여 줄 형태로 바꾸고 거르는 함수 모음
import ingredientsJson from "../../seed/ingredients.json";
import recipesJson from "../../seed/recipes.json";
import { calcAbv } from "./abv";
import type { IngredientType, Recipe } from "./types";

const ingredients = new Map((ingredientsJson as IngredientType[]).map((i) => [i.id, i]));

function getIngredient(id: string): IngredientType {
  const found = ingredients.get(id);
  if (!found) throw new Error(`재료 사전에 없는 재료: ${id}`);
  return found;
}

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

export const TASTES = { sweet: "달콤", sour: "새콤", bitter: "쓴맛" } as const;
export type TasteKey = keyof typeof TASTES;

export const STRENGTHS = {
  none: { label: "무알코올", match: (abv: number) => abv === 0 },
  light: { label: "가볍게 (1~7%)", match: (abv: number) => abv > 0 && abv <= 7 },
  medium: { label: "적당히 (8~14%)", match: (abv: number) => abv >= 8 && abv < 15 },
  strong: { label: "진하게 (15%~)", match: (abv: number) => abv >= 15 },
};
export type StrengthKey = keyof typeof STRENGTHS;

export function filterMenu(items: MenuItem[], taste: string | null, strength: string | null) {
  return items.filter(
    (item) =>
      (!taste || !(taste in TASTES) || item.taste[taste as TasteKey] >= 3) &&
      (!strength || !(strength in STRENGTHS) || STRENGTHS[strength as StrengthKey].match(item.abv)),
  );
}

export function tasteLine(item: MenuItem): string {
  const strong = (Object.keys(TASTES) as TasteKey[]).filter((k) => item.taste[k] >= 3).map((k) => TASTES[k]);
  return [...strong, item.taste.tags[0]].join(" · ");
}

export const abvText = (abv: number) => (abv === 0 ? "무알코올" : `약 ${abv}%`);

export const DRUNK_LEVELS = ["말짱함", "볼 빨개짐", "노래 시작", "내일의 나에게 맡김"];
export const drunkLevel = (abv: number) => (abv === 0 ? 0 : abv <= 7 ? 1 : abv < 15 ? 2 : 3);
