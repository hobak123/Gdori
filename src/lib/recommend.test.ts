// 추천표의 NEW 표시와 도수, 정렬 테스트
import { expect, test } from "vitest";
import { addItems, patchItem, startingBar } from "./inventory";
import { markSeen, recommend, SORTS } from "./recommend";

const newIds = (bar: ReturnType<typeof startingBar>) => recommend(bar).filter((r) => r.isNew).map((r) => r.id);

test("재료를 더하면 새로 가능해진 칵테일만 NEW이고, 추천표를 보면 사라진다", () => {
  let bar = startingBar();
  bar = markSeen(bar, recommend(bar));
  bar = addItems(bar, [{ name: "오렌지 주스" }]);
  expect(newIds(bar)).toEqual(["fuzzy-navel", "screwdriver", "tequila-sunrise"]);
  bar = markSeen(bar, recommend(bar));
  expect(newIds(bar)).toEqual([]);
  expect(newIds(addItems(bar, [{ name: "탄산수" }]))).toEqual(["whisky-highball", "apple-highball"]);
});

test("입력한 도수로 다시 계산하고, NEW를 맨 앞에 둔다", () => {
  const bar = patchItem(addItems(startingBar(), [{ name: "라임 주스" }]), "바카디", { abv: 60 });
  const rows = recommend(bar).sort(SORTS.new.compare);
  expect(rows[0].isNew).toBe(true);
  expect(rows.find((r) => r.id === "daiquiri")?.abv).toBe(30);
});
