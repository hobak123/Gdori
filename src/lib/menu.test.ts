// 도수 계산과 메뉴 필터가 PRD와 맞는지 확인하는 테스트
import { expect, test } from "vitest";
import { filterMenu, menu, tasteLine } from "./menu";

// PRD 6.3 표의 약 도수
const PRD_ABV: Record<string, number> = {
  "fuzzy-navel": 5,
  "june-bug": 5,
  "midori-sour": 7,
  "blue-lagoon": 8,
  "blue-hawaii": 9,
  daiquiri: 20,
  "whisky-highball": 9,
  "espresso-martini": 17,
  cinderella: 0,
};

test("샘플 9종의 도수가 PRD 표와 같다", () => {
  expect(Object.fromEntries(menu.map((m) => [m.id, m.abv]))).toEqual(PRD_ABV);
});

test("모든 메뉴에 칵테일 그림이 있다", () => {
  const files = Object.keys(import.meta.glob("/public/drinks/*.webp"));
  expect(menu.filter((m) => !files.includes(`/public/drinks/${m.id}.webp`)).map((m) => m.id)).toEqual([]);
});

test("무알코올 필터는 신데렐라만 남긴다", () => {
  expect(filterMenu(menu, null, "none").map((m) => m.id)).toEqual(["cinderella"]);
});

test("맛과 도수 필터를 함께 적용한다", () => {
  expect(filterMenu(menu, "sour", "light").map((m) => m.id)).toEqual(["midori-sour"]);
});

test("카드의 맛은 재료 맛 다음에 달콤·새콤·쓴맛을 붙인다", () => {
  expect(tasteLine(menu.find((m) => m.id === "fuzzy-navel")!)).toBe("복숭아, 오렌지, 달콤");
});

test("필터가 없으면 전부 보여 준다", () => {
  expect(filterMenu(menu, null, null)).toHaveLength(9);
});
