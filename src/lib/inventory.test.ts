// 재료 이름 알아보기, 붙여넣기, 재료 목록 변경 테스트
import { expect, test } from "vitest";
import { findType, ingredientTypes, normalize, parseIngredients } from "./ingredients";
import { abvIn, addItems, classify, ownedTypes, patchItem, restock, startingBar, type Bar } from "./inventory";
import { whiskies } from "./menu";

const empty: Bar = { items: [], learned: {}, seen: [] };

test("별칭과 제품 이름으로 재료를 알아본다", () => {
  const cases = {
    "피치 트리": "peach-liqueur", Peachtree: "peach-liqueur", midori: "melon-liqueur", "앱솔루트 오리지널": "vodka",
    바카디: "white-rum", "바카디 모히토": "mojito-liqueur", "잭 다니엘": "whiskey", "잭 다니엘 애플": "apple-whiskey", 진: "gin",
  };
  expect(Object.fromEntries(Object.keys(cases).map((n) => [n, findType(n)?.id]))).toEqual(cases);
});

test("모르는 재료를 다른 재료로 잘못 알아보지 않는다", () => {
  expect(["ginger ale", "tonic water", "진저에일", "토닉워터", "캄파리"].map((n) => findType(n)?.id)).toEqual(["ginger-ale", "tonic-water", "ginger-ale", "tonic-water", undefined]);
});

test("과일과 탄산수 상표도 알아보되, 과일 이름이 든 다른 재료와 헷갈리지 않는다", () => {
  expect(["레몬", "라임", "트레비", "레몬 시럽"].map((n) => findType(n)?.id)).toEqual(["lemon-juice", "lime-juice", "soda-water", undefined]);
});

test("'있어요'를 누르면 떨어진 병을 되살리고, 없던 재료는 새로 넣는다", () => {
  const out = patchItem(startingBar(), "미도리", { inStock: false });
  const back = restock(restock(out, "melon-liqueur"), "lemon-juice");
  expect(back.items).toHaveLength(31);
  expect(ownedTypes(back)).toEqual(expect.arrayContaining(["melon-liqueur", "lemon-juice"]));
});

test("같은 이름이 두 재료에 겹쳐 있지 않다", () => {
  const keys = ingredientTypes.flatMap((t) => [...new Set([t.nameKo, ...t.aliases].map(normalize))]);
  expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
});

test("제목, 분류, 괄호 설명, 도수가 섞인 글을 나눈다", () => {
  const text = "리큐르 (10)\n\n오렌지: 트리플 섹(투명), 블루 큐라소, 오렌지 리큐르 1병 더❓\n그레나딘 시럽 (석류, 제품에 따라 달라요)\n- 봄베이 47%";
  expect(parseIngredients(text)).toEqual([
    { name: "트리플 섹" }, { name: "블루 큐라소" }, { name: "오렌지 리큐르" }, { name: "그레나딘 시럽" }, { name: "봄베이", abv: 47 },
  ]);
});

test("처음 들어 있는 30병을 모두 알아보고, 위스키 메뉴 13개가 모두 들어 있다", () => {
  const { items } = startingBar();
  expect(items).toHaveLength(30);
  expect(items.filter((i) => !i.typeId)).toEqual([]);
  expect(items.filter((i) => i.typeId === "whiskey").map((i) => i.inputName)).toEqual(whiskies.map((w) => w.nameKo));
});

test("떨어짐으로 바꾸면 목록에는 남고 보유에서 빠지며, 다시 넣으면 돌아온다", () => {
  const out = patchItem(addItems(empty, [{ name: "미도리" }]), "미도리", { inStock: false });
  expect(out.items).toHaveLength(1);
  expect(ownedTypes(out)).toEqual([]);
  expect(ownedTypes(addItems(out, [{ name: "미도리" }]))).toEqual(["melon-liqueur"]);
});

test("직접 고른 분류를 기억하고, 입력한 도수를 먼저 쓴다", () => {
  let bar = addItems(empty, [{ name: "우리집 보드", abv: 50 }]);
  expect(bar.items[0].typeId).toBeNull();
  bar = classify(bar, "우리집보드", { typeId: "vodka" });
  expect(abvIn(bar)("vodka")).toBe(50);
  expect(addItems({ ...bar, items: [] }, [{ name: "우리집 보드" }]).items[0].typeId).toBe("vodka");
});
