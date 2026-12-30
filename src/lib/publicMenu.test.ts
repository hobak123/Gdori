// 손님에게 공개하는 메뉴 문서 테스트
import { expect, test } from "vitest";
import { guestMenu, moveTo, pinShown, setShown } from "./guestMenu";
import { patchItem, startingBar } from "./inventory";
import { changes, publicDocs, toMenu } from "./publicMenu";

const bar = pinShown(startingBar());
const ids = (items: { id: string }[]) => items.map((i) => i.id);

test("공개 문서를 다시 합치면 메뉴판과 순서까지 같다", () => {
  const menu = toMenu(Object.values(publicDocs(bar)).reverse());
  expect(ids(menu.cocktails)).toEqual(ids(guestMenu(bar).cocktails));
  expect(ids(menu.whiskies)).toEqual(ids(guestMenu(bar).whiskies));
});

test("숨긴 메뉴, 재료 보유 상황, 만드는 법은 공개하지 않는다", () => {
  const docs = publicDocs(setShown(bar, ["godfather"], false));
  expect(docs.godfather).toBeUndefined();
  for (const doc of Object.values(docs)) for (const key of ["verdict", "ingredients", "steps"]) expect(doc).not.toHaveProperty(key);
});

test("바뀐 문서만 저장하고 숨긴 문서는 지운다", () => {
  const before = publicDocs(bar);
  expect(changes(before, publicDocs(bar))).toEqual({ save: [], remove: [] });
  const out = changes(before, publicDocs(patchItem(bar, "제임슨", { inStock: false })));
  expect(out.save.find((d) => d.id === "jameson")?.available).toBe(false);
  expect(changes(before, publicDocs(setShown(bar, ["godfather"], false))).remove).toEqual(["godfather"]);
});

test("항목 순서만 다른 문서는 바뀐 것으로 보지 않는다", () => {
  const before = publicDocs(bar);
  const shuffled = Object.fromEntries(Object.entries(before).map(([id, d]) => [id, Object.fromEntries(Object.entries(d).reverse())])) as typeof before;
  expect(changes(shuffled, before).save).toEqual([]);
});

// 화면은 저장이 끝나기 전에 변경을 먼저 보여 주므로 같은 변경이 두 번 적용될 수 있다
test("같은 변경을 두 번 적용해도 결과가 같다", () => {
  const all = ids(guestMenu(bar).cocktails);
  const move = (b: typeof bar) => moveTo(b, all, all[2], all[0]);
  expect(publicDocs(move(move(bar)))).toEqual(publicDocs(move(bar)));
});
