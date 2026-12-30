// 재료 사전에서 재료를 찾고, 입력한 글을 재료 이름으로 나누어 알아보는 함수 모음
import ingredientsJson from "../../seed/ingredients.json";
import type { IngredientType } from "./types";

export const ingredientTypes = ingredientsJson as IngredientType[];
const byId = new Map(ingredientTypes.map((i) => [i.id, i]));

export function getIngredient(id: string): IngredientType {
  const found = byId.get(id);
  if (!found) throw new Error(`재료 사전에 없는 재료: ${id}`);
  return found;
}

export const CATEGORIES = ["기주", "리큐르", "주스", "탄산", "시럽·당류", "신선 재료", "유제품·달걀", "기타"];

// 띄어쓰기, 기호, 대소문자가 달라도 같은 이름으로 본다
export const normalize = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const names = ingredientTypes.flatMap((type) => [type.nameKo, ...type.aliases].map((name) => ({ type, key: normalize(name) })));

// 과일은 짜서 주스로 쓴다. '레몬 시럽'이 주스가 되지 않게 이름이 똑같을 때만 알아본다
const FRUITS: Record<string, string> = { 레몬: "lemon-juice", 라임: "lime-juice", 오렌지: "orange-juice", 자몽: "grapefruit-juice", 파인애플: "pineapple-juice" };

// '앱솔루트 오리지널'처럼 아는 이름이 들어 있어도 알아본다. 가장 긴 이름을 골라 '바카디 모히토'가 럼이 되지 않게 한다
export function findType(input: string): IngredientType | null {
  const key = normalize(input);
  const exact = names.find((n) => n.key === key);
  if (exact) return exact.type;
  if (Object.hasOwn(FRUITS, key)) return getIngredient(FRUITS[key]);
  const inside = names
    .filter((n) => !n.type.isStaple && n.key.length >= (/^[a-z]+$/.test(n.key) ? 5 : 2) && key.includes(n.key))
    .sort((a, b) => b.key.length - a.key.length);
  return inside[0]?.type ?? null;
}

export function suggest(input: string): IngredientType[] {
  const key = normalize(input);
  if (!key) return [];
  return [...new Set(names.filter((n) => !n.type.isStaple && n.key.includes(key)).map((n) => n.type))].slice(0, 6);
}

// 쉼표나 줄바꿈으로 나눈다. '위스키 (13)' 같은 제목 줄, '버번:' 같은 분류, 괄호 속 설명은 뺀다
export function parseIngredients(text: string): { name: string; abv?: number }[] {
  const lines = text.split("\n").filter((line, _, all) => all.length === 1 || !/^[^,:]*\(\d+\)\s*$/.test(line));
  return lines
    .map((line) => line.replace(/\([^)]*\)/g, " ").replace(/^[^,:]*:/, ""))
    .flatMap((line) => line.split(/[,，、;]/))
    .flatMap((part) => {
      const strength = part.match(/(\d+(?:\.\d+)?)\s*(?:%|도(?=\s|$))/);
      const name = part
        .replace(strength?.[0] ?? "", " ")
        .replace(/\d+\s*병(\s*더)?/, " ")
        .replace(/[❓❔?]/gu, " ")
        .replace(/^\s*[-•*]\s*/, "")
        .replace(/\s+/g, " ")
        .trim();
      return name ? [{ name, ...(strength && { abv: Number(strength[1]) }) }] : [];
    });
}
