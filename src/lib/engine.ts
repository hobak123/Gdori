// 가진 재료로 어떤 칵테일을 만들 수 있는지 판정하는 조합 엔진
import { ingredientTypes } from "./ingredients";
import type { Recipe } from "./types";

export type Status = "READY" | "SUBSTITUTE" | "ONE_AWAY" | "NOT_YET";
export type Verdict = { status: Status; missing: string[]; substituted: { from: string; to: string }[] };

export const STATUS_TEXT: Record<Status, string> = {
  READY: "바로 가능",
  SUBSTITUTE: "대체하면 가능",
  ONE_AWAY: "하나만 더 사면 가능",
  NOT_YET: "두 가지 이상 부족",
};

// 기본 재료(얼음, 물, 설탕)와, 가진 재료로 만들 수 있는 재료(심플 시럽 등)까지 가진 것으로 본다
export function expandOwned(typeIds: Iterable<string>): Set<string> {
  const owned = new Set([...typeIds, ...ingredientTypes.filter((t) => t.isStaple).map((t) => t.id)]);
  for (let before = -1; before !== owned.size; ) {
    before = owned.size;
    for (const { id, derivedFrom } of ingredientTypes) if (derivedFrom?.every((d) => owned.has(d))) owned.add(id);
  }
  return owned;
}

export function evaluate(recipe: Pick<Recipe, "ingredients">, owned: Set<string>): Verdict {
  const missing: string[] = [];
  const substituted: Verdict["substituted"] = [];
  for (const { typeId, optional, substitutes } of recipe.ingredients) {
    if (optional || owned.has(typeId)) continue;
    const to = substitutes?.find((id) => owned.has(id));
    if (to) substituted.push({ from: typeId, to });
    else missing.push(typeId);
  }
  const status = missing.length > 1 ? "NOT_YET" : missing.length === 1 ? "ONE_AWAY" : substituted.length ? "SUBSTITUTE" : "READY";
  return { status, missing, substituted };
}

export const canMake = ({ status }: Verdict) => status === "READY" || status === "SUBSTITUTE";
