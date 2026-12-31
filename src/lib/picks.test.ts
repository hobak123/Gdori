// 손님 추천의 색과 제한 테스트
import { expect, test } from "vitest";
import { pickProblem, picksFor, type GuestPick } from "./picks";

const pick = (name: string, menuId: string, n = 0): GuestPick => ({ id: `${name}-${menuId}`, uid: "pad", name, menuId, createdAt: n });
const all = [pick("민수", "mojito"), pick("지수", "mojito"), pick("민수", "godfather"), pick("하나", "godfather")];

test("호스트 추천이 먼저 나오고 사람마다 색이 다르다", () => {
  const shown = picksFor({ id: "mojito", picks: ["주인장", "김도리"] }, all);
  expect(shown.map((p) => p.name)).toEqual(["주인장", "김도리", "민수", "지수"]);
  expect(new Set(shown.map((p) => p.color)).size).toBe(4);
});

test("같은 사람은 어느 메뉴에서나 같은 색이다", () => {
  const color = (id: string) => picksFor({ id }, all).find((p) => p.name === "민수")!.color;
  expect(color("mojito")).toBe(color("godfather"));
});

test("호스트 이름, 같은 메뉴 두 번, 네 번째 추천은 막는다", () => {
  expect(pickProblem("주인장", "mojito", all)).toContain("쓸 수 없는");
  expect(pickProblem("민수", "mojito", all)).toContain("이미");
  expect(pickProblem("민수", "daiquiri", all)).toBeNull();
  expect(pickProblem("민수", "gimlet", [...all, pick("민수", "daiquiri")])).toContain("3개까지");
});
