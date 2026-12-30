// 조합 엔진의 판정이 PRD 10.1과 맞는지 확인하는 테스트
import { expect, test } from "vitest";
import { evaluate, expandOwned } from "./engine";
import { findType } from "./ingredients";
import { menu } from "./menu";

const PRD_OWNED = ["피치트리", "미도리", "블루 큐라소", "오렌지 주스", "레몬 주스", "심플 시럽", "탄산수", "사이다"];
const judge = (names: string[]) => {
  const owned = expandOwned(names.map((n) => findType(n)!.id));
  return Object.fromEntries(menu.map((r) => [r.id, evaluate(r, owned)]));
};

test("PRD 10.1 표의 판정 9개와 부족한 재료가 같다", () => {
  const result = judge(PRD_OWNED);
  expect(Object.fromEntries(Object.entries(result).slice(0, 9).map(([id, v]) => [id, [v.status, ...[...v.missing].sort()]]))).toEqual({
    "fuzzy-navel": ["READY"],
    "midori-sour": ["READY"],
    "blue-lagoon": ["ONE_AWAY", "vodka"],
    "whisky-highball": ["ONE_AWAY", "whiskey"],
    cinderella: ["ONE_AWAY", "pineapple-juice"],
    daiquiri: ["NOT_YET", "lime-juice", "white-rum"],
    "june-bug": ["NOT_YET", "banana-liqueur", "coconut-rum", "pineapple-juice"],
    "blue-hawaii": ["NOT_YET", "pineapple-juice", "vodka", "white-rum"],
    "espresso-martini": ["NOT_YET", "coffee-liqueur", "espresso", "vodka"],
  });
});

test("보드카를 추가하면 블루 라군이 바로 가능해진다", () => {
  expect(judge([...PRD_OWNED, "보드카"])["blue-lagoon"].status).toBe("READY");
});

test("레몬 대신 라임이 있으면 대체로 판정한다", () => {
  expect(judge(["미도리", "라임 주스", "탄산수"])["midori-sour"]).toEqual({
    status: "SUBSTITUTE", missing: [], substituted: [{ from: "lemon-juice", to: "lime-juice" }],
  });
});

test("선택 재료는 없어도 판정에 영향을 주지 않는다", () => {
  expect(evaluate({ ingredients: [{ typeId: "gin", ml: 10, optional: true }] }, expandOwned([])).status).toBe("READY");
});
