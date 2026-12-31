// 주문 카드의 레시피와 영업 번호 테스트
import { expect, test } from "vitest";
import { fullMenu } from "./guestMenu";
import { addItems, startingBar } from "./inventory";
import { ago, nextSession, pours } from "./orders";

const { cocktails, whiskies } = fullMenu(startingBar());
const find = (id: string) => cocktails.find((c) => c.id === id)!;

test("2잔이면 재료량이 2배다 (PRD 10.2)", () => {
  expect(pours(find("midori-sour"), 2).map((p) => p.amount)).toEqual(["90 ml", "40 ml", "20 ml", "60 ml"]);
  expect(pours(whiskies[0], 2)).toEqual([{ name: whiskies[0].nameKo, amount: "60 ml" }]);
});

test("ml로 재지 않는 재료는 잔 수를 함께 적는다", () => {
  const mint = (n: number) => pours(find("mojito"), n).find((p) => p.name.includes("민트"))!.amount;
  expect(mint(2)).toBe(`${mint(1)} × 2`);
});

test("대체 재료를 쓰면 원래 재료를 함께 알려 준다", () => {
  const bar = addItems({ items: [], learned: {}, seen: [] }, ["미도리", "라임 주스", "탄산수"].map((name) => ({ name })));
  const sour = fullMenu(bar).cocktails.find((c) => c.id === "midori-sour")!;
  expect(pours(sour, 1)).toContainEqual({ name: "라임 주스", amount: "20 ml", insteadOf: "레몬 주스" });
});

test("잠깐 닫았다 열면 같은 영업, 다음 모임이면 새 영업이다", () => {
  const start = 1_800_000_000_000, hour = 3_600_000;
  expect(nextSession(null, start)).toBe(String(start));
  expect(nextSession(String(start), start + hour)).toBe(String(start));
  expect(nextSession(String(start), start + 13 * hour)).toBe(String(start + 13 * hour));
});

test("지난 시간을 짧게 적는다", () => {
  expect([ago(0, 30_000), ago(0, 5 * 60_000), ago(0, 125 * 60_000)]).toEqual(["방금 전", "5분 전", "2시간 전"]);
});
