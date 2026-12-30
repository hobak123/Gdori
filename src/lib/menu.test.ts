// 도수 계산과 메뉴 필터가 PRD와 맞는지 확인하는 테스트
import { expect, test } from "vitest";
import { artId, filterMenu, menu, whiskies } from "./menu";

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
  expect(Object.fromEntries(menu.filter((m) => m.id in PRD_ABV).map((m) => [m.id, m.abv]))).toEqual(PRD_ABV);
});

test("모든 메뉴에 칵테일 그림이 있다", () => {
  const files = Object.keys(import.meta.glob("/public/drinks/*.webp"));
  expect([...menu, ...whiskies].filter((m) => !files.includes(`/public/drinks/${artId(m)}.webp`)).map((m) => m.id)).toEqual([]);
});

test("무알코올 필터는 무알코올 3종만 남긴다", () => {
  expect(filterMenu(menu, null, "none").map((m) => m.id)).toEqual(["cinderella", "shirley-temple", "virgin-mojito"]);
});

test("맛과 도수 필터를 함께 적용한다", () => {
  expect(filterMenu(menu, "sour", "light").every((m) => m.taste.sour >= 3 && m.abv > 0 && m.abv <= 7)).toBe(true);
  expect(filterMenu(menu, "sour", "light").map((m) => m.id)).toContain("midori-sour");
});

test("모든 메뉴에 '칵테일'로 끝나는 맛 설명이 있다", () => {
  expect(menu.filter((m) => !m.description?.endsWith(" 칵테일")).map((m) => m.id)).toEqual([]);
});

test("위스키 13개의 설명이 '위스키'로 끝나고 칵테일과 주소가 겹치지 않는다", () => {
  expect(whiskies.filter((w) => w.description.endsWith(" 위스키"))).toHaveLength(13);
  expect(new Set([...menu, ...whiskies].map((m) => m.id)).size).toBe(54);
});

test("필터가 없으면 전부 보여 준다", () => {
  expect(filterMenu(menu, null, null)).toHaveLength(41);
});
