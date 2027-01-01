// 사다리타기 테스트
import { expect, test } from "vitest";
import { descend, makeLadder } from "./ladder";

const PEOPLE = [2, 3, 4, 5, 6, 7, 8];

test("가로대가 맞닿지 않고 칸마다 두 개 이상 있다", () => {
  for (const people of PEOPLE)
    for (let n = 0; n < 100; n++) {
      const { rungs } = makeLadder(people);
      for (const row of rungs) row.forEach((on, i) => expect(on && !!row[i + 1]).toBe(false));
      for (let i = 0; i < people - 1; i++) expect(rungs.filter((row) => row[i]).length).toBeGreaterThanOrEqual(2);
    }
});

test("모두 다른 자리에 도착해 꼭 한 명만 걸린다", () => {
  for (const people of PEOPLE)
    for (let n = 0; n < 100; n++) {
      const ladder = makeLadder(people);
      const ends = Array.from({ length: people }, (_, i) => descend(ladder, i).at(-1)!);
      expect([...ends].sort((a, b) => a - b)).toEqual(Array.from({ length: people }, (_, i) => i));
      expect(ends.filter((end) => end === ladder.hit)).toHaveLength(1);
    }
});

test("어느 자리에서 출발해도 걸릴 확률이 같다", () => {
  const count = [0, 0, 0, 0];
  for (let n = 0; n < 8000; n++) {
    const ladder = makeLadder(4);
    count[count.findIndex((_, i) => descend(ladder, i).at(-1) === ladder.hit)]++;
  }
  for (const hits of count) expect(Math.abs(hits / 8000 - 0.25)).toBeLessThan(0.03);
});
