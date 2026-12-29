// 레시피의 예상 도수(%)를 계산하는 함수
import type { Recipe } from "./types";

const DILUTION = { shake: 0.25, stir: 0.2, build: 0.1 };

export function calcAbv(
  recipe: Pick<Recipe, "ingredients" | "method">,
  abvOf: (typeId: string) => number,
): number {
  let alcohol = 0;
  let mixed = 0;
  let topUp = 0;
  for (const { typeId, ml, topUp: isTopUp } of recipe.ingredients) {
    alcohol += (ml * abvOf(typeId)) / 100;
    // 빌드는 탄산까지 포함한 전체에 희석률을 적용한다 (PRD 6.2)
    if (isTopUp && recipe.method !== "build") topUp += ml;
    else mixed += ml;
  }
  return (alcohol / (mixed * (1 + DILUTION[recipe.method]) + topUp)) * 100;
}
