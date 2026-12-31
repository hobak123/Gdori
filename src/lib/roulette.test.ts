// 룰렛 뽑기 테스트
import { expect, test } from "vitest";
import { delay, spin } from "./roulette";

const items = ["가", "나", "다", "라"];

test("연달아 같은 메뉴가 나오지 않고, 다시 돌리면 방금 나온 메뉴는 빠진다", () => {
  for (let n = 0; n < 300; n++) {
    const reel = spin(items, 20, "가");
    expect(reel).toHaveLength(20);
    expect(reel[19]).not.toBe("가");
    reel.slice(1).forEach((item, i) => expect(item).not.toBe(reel[i]));
  }
});

test("모든 메뉴가 고르게 뽑힌다", () => {
  const count: Record<string, number> = {};
  for (let n = 0; n < 8000; n++) {
    const [won] = spin(items, 1);
    count[won] = (count[won] ?? 0) + 1;
  }
  for (const item of items) expect(count[item] / 8000).toBeCloseTo(0.25, 1);
});

test("메뉴가 하나뿐이면 그 메뉴가 나온다", () => {
  expect(spin(["가"], 3, "가")).toEqual(["가", "가", "가"]);
});

test("갈수록 느려진다", () => {
  expect(delay(1, 20)).toBeLessThan(delay(10, 20));
  expect(delay(10, 20)).toBeLessThan(delay(20, 20));
});
