// 호스트의 재료 목록을 이 기기에 저장하고 바꾸는 함수 모음 (3단계에서 Firestore로 옮긴다)
import startingNames from "../../seed/inventory.json";
import { findType, getIngredient, normalize } from "./ingredients";
import type { MenuEdit } from "./types";

export type InventoryItem = {
  id: string; // 이름을 정리한 값. 같은 이름은 한 번만 담는다
  inputName: string;
  typeId: string | null;
  category?: string; // 사전에 없는 재료에 호스트가 고른 분류. typeId와 이 값이 모두 없으면 '분류 필요'
  abv?: number;
  inStock: boolean;
};
export type Kind = Pick<InventoryItem, "typeId" | "category">;
export type Bar = {
  items: InventoryItem[];
  learned: Record<string, Kind>; // 호스트가 직접 고른 분류. 다음에 같은 이름을 넣으면 그대로 쓴다
  seen: string[]; // 추천표에서 이미 본 '만들 수 있는' 칵테일
  shown?: string[]; // 메뉴판에 올린 메뉴. 한 번도 고르지 않았으면 비어 있다(undefined)
  order?: string[]; // 호스트가 바꾼 순서
  edits?: Record<string, MenuEdit>; // 호스트가 고친 문구. 원본 레시피는 그대로 둔다
  picks?: Record<string, string[]>; // 메뉴마다 추천한 사람
};

export function addItems(bar: Bar, entries: { name: string; abv?: number }[]): Bar {
  const items = [...bar.items];
  for (const { name, abv } of entries) {
    const id = normalize(name);
    if (!id) continue;
    const at = items.findIndex((i) => i.id === id);
    if (at >= 0) items[at] = { ...items[at], inStock: true, ...(abv !== undefined && { abv }) };
    else items.push({ id, inputName: name, ...(bar.learned[id] ?? { typeId: findType(name)?.id ?? null }), ...(abv !== undefined && { abv }), inStock: true });
  }
  return { ...bar, items };
}

// '있어요'를 눌렀을 때. 같은 재료가 한 병만 등록돼 있으면 그 병을 되살리고, 아니면 재료 이름으로 더한다
export function restock(bar: Bar, typeId: string): Bar {
  const same = bar.items.filter((i) => i.typeId === typeId);
  return same.length === 1 ? patchItem(bar, same[0].id, { inStock: true }) : addItems(bar, [{ name: getIngredient(typeId).nameKo }]);
}

export const patchItem = (bar: Bar, id: string, patch: Partial<InventoryItem>): Bar => ({
  ...bar,
  items: bar.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
});

export const classify = (bar: Bar, id: string, kind: Kind): Bar => ({
  ...patchItem(bar, id, { typeId: kind.typeId, category: kind.category }),
  learned: { ...bar.learned, [id]: kind },
});

export const removeItem = (bar: Bar, id: string): Bar => ({ ...bar, items: bar.items.filter((i) => i.id !== id) });

export const categoryOf = (item: InventoryItem) => (item.typeId ? getIngredient(item.typeId).category : item.category ?? null);

export const ownedTypes = (bar: Bar) => bar.items.flatMap((i) => (i.inStock && i.typeId ? [i.typeId] : []));

// 병에 적힌 도수를 입력했으면 그 값을, 아니면 기본 도수를 쓴다
export const abvIn = (bar: Bar) => (typeId: string) =>
  bar.items.find((i) => i.inStock && i.typeId === typeId && i.abv !== undefined)?.abv ?? getIngredient(typeId).defaultAbv;

export const startingBar = () => addItems({ items: [], learned: {}, seen: [] }, startingNames.map((name) => ({ name })));

const KEY = "jidori-bar";

export function loadBar(): Bar {
  try {
    const bar = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(bar?.items) ? bar : startingBar();
  } catch {
    return startingBar();
  }
}

// 다른 탭에서 저장했거나 이 화면으로 돌아왔을 때 알린다. 아이패드는 뒤에 있던 탭에 저장 소식을 전하지 않을 수 있다
export function watchBar(onChange: () => void) {
  const events = [[window, "storage"], [window, "pageshow"], [document, "visibilitychange"]] as const;
  for (const [target, name] of events) target.addEventListener(name, onChange);
  return () => events.forEach(([target, name]) => target.removeEventListener(name, onChange));
}

export function saveBar(bar: Bar) {
  localStorage.setItem(KEY, JSON.stringify(bar));
}
