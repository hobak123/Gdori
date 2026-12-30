// 메뉴판 노출, 품절, 순서, 문구 수정 테스트
import { expect, test } from "vitest";
import { fullMenu, guestMenu, moveTo, pinShown, setEdit, setShown } from "./guestMenu";
import { addItems, patchItem, startingBar } from "./inventory";

const stocked = () => pinShown(addItems(startingBar(), [{ name: "레몬 주스" }, { name: "탄산수" }]));
const ids = (items: { id: string }[]) => items.map((i) => i.id);
const find = (bar: ReturnType<typeof stocked>, id: string) => Object.values(guestMenu(bar)).flat().find((m) => m.id === id);

test("처음에는 낼 수 있는 칵테일 6종과 위스키 13병이 올라가 있다", () => {
  const { cocktails, whiskies } = guestMenu(startingBar());
  expect([cocktails.length, whiskies.length]).toEqual([6, 13]);
});

test("미도리가 떨어지면 미도리 사워가 품절이 되고, 돌아오면 풀린다 (PRD 10.2)", () => {
  expect(find(stocked(), "midori-sour")?.available).toBe(true);
  const out = patchItem(stocked(), "미도리", { inStock: false });
  expect(find(out, "midori-sour")?.available).toBe(false);
  expect(find(patchItem(out, "미도리", { inStock: true }), "midori-sour")?.available).toBe(true);
});

test("위스키 단품도 그 병이 떨어지면 품절이 되고, 입력한 도수를 보여 준다", () => {
  expect(find(patchItem(stocked(), "제임슨", { inStock: false }), "jameson")?.available).toBe(false);
  expect(find(patchItem(stocked(), "제임슨", { abv: 43 }), "jameson")?.abv).toBe(43);
});

test("숨기면 사라지고 올리면 나온다", () => {
  const off = setShown(stocked(), ["godfather"], false);
  expect(find(off, "godfather")).toBeUndefined();
  expect(find(setShown(off, ["godfather", "mojito"], true), "mojito")?.available).toBe(false);
});

test("위아래로 순서를 바꾼다", () => {
  const bar = stocked(), all = ids(fullMenu(bar).cocktails), [a, b, c] = ids(guestMenu(bar).cocktails);
  expect(ids(guestMenu(moveTo(bar, all, c, a)).cocktails).slice(0, 3)).toEqual([c, a, b]);
  expect(ids(guestMenu(moveTo(bar, all, a, b)).cocktails).slice(0, 3)).toEqual([b, a, c]);
  expect(ids(fullMenu(moveTo(bar, all, a, b)).cocktails).sort()).toEqual([...all].sort());
});

test("고친 문구를 보여 주고 원래대로 되돌린다", () => {
  const edited = setEdit(stocked(), "godfather", { description: "새 설명" });
  expect(find(edited, "godfather")?.description).toBe("새 설명");
  expect(find(setEdit(edited, "godfather", null), "godfather")?.description).toContain("아몬드");
});

test("대체 재료를 쓰면 손님에게 그 재료를 보여 준다", () => {
  const bar = addItems(startingBar(), [{ name: "우유" }]);
  const drink = guestMenu(bar).cocktails.find((m) => m.id === "white-russian");
  expect(drink?.ingredientNames).toContain("우유");
  expect(drink?.allergens).toEqual(["우유"]);
});
