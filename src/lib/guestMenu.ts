// 호스트가 올린 메뉴, 순서, 문구, 품절을 합쳐 손님 메뉴판을 만드는 함수 모음
import { canMake } from "./engine";
import { normalize } from "./ingredients";
import type { Bar } from "./inventory";
import { whiskies as allWhiskies } from "./menu";
import { recommend, type Row } from "./recommend";
import type { MenuEdit, Whisky } from "./types";

// 메뉴를 추천할 수 있는 사람. 여기 적은 순서대로 보인다
export const PICKERS = ["주인장", "김도리"];
export const PICK_COLORS: Record<string, string> = { 주인장: "#b24a35", 김도리: "#1f6b4a" };

type Available = { available: boolean; picks?: string[] };
export type GuestCocktail = Row & Available;
export type GuestWhisky = Whisky & Available;
export type GuestItem = GuestCocktail | GuestWhisky;

// 호스트가 정한 순서와 문구를 입힌 전체 목록. 숨긴 메뉴도 들어 있다
export function fullMenu(bar: Bar): { cocktails: GuestCocktail[]; whiskies: GuestWhisky[] } {
  const place = new Map(bar.order?.map((id, i) => [id, i]));
  const arrange = <T extends { id: string }>(items: T[]) =>
    items
      .map((item) => ({ ...item, ...bar.edits?.[item.id], ...(bar.picks?.[item.id]?.length && { picks: bar.picks[item.id] }) }))
      .sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
  return {
    cocktails: arrange(recommend(bar).map((row) => ({ ...row, available: canMake(row.verdict) }))),
    // 위스키 단품은 이름이 같은 병이 있어야 판다
    whiskies: arrange(
      allWhiskies.map((w) => {
        const bottle = bar.items.find((i) => i.id === normalize(w.nameKo));
        return { ...w, abv: bottle?.abv ?? w.abv, available: bottle?.inStock ?? false };
      }),
    ),
  };
}

// 아직 한 번도 고르지 않았으면 지금 낼 수 있는 메뉴를 올려 둔 것으로 본다
export function shownIds(bar: Bar): Set<string> {
  if (bar.shown) return new Set(bar.shown);
  const { cocktails, whiskies } = fullMenu(bar);
  return new Set([...cocktails, ...whiskies].filter((m) => m.available).map((m) => m.id));
}

export function setShown(bar: Bar, ids: string[], on: boolean): Bar {
  const shown = shownIds(bar);
  for (const id of ids) on ? shown.add(id) : shown.delete(id);
  return { ...bar, shown: [...shown] };
}

// id를 target 자리로 옮긴다. ids는 화면에 보이는 순서의 전체 목록
export function moveTo(bar: Bar, ids: string[], id: string, target: string): Bar {
  const order = ids.filter((i) => i !== id);
  const down = ids.indexOf(id) < ids.indexOf(target);
  order.splice(order.indexOf(target) + (down ? 1 : 0), 0, id);
  return { ...bar, order: [...order, ...(bar.order ?? []).filter((i) => !ids.includes(i))] };
}

export function setEdit(bar: Bar, id: string, edit: MenuEdit | null): Bar {
  const { [id]: _, ...rest } = bar.edits ?? {};
  return { ...bar, edits: edit ? { ...rest, [id]: edit } : rest };
}

export function setPick(bar: Bar, id: string, name: string, on: boolean): Bar {
  const now = bar.picks?.[id] ?? [];
  return { ...bar, picks: { ...bar.picks, [id]: PICKERS.filter((p) => (p === name ? on : now.includes(p))) } };
}

// 재료를 처음 바꾸기 전에 '지금 올라간 메뉴'를 정해 둔다. 그래야 떨어진 메뉴가 사라지지 않고 품절로 보인다
export const pinShown = (bar: Bar): Bar => (bar.shown ? bar : { ...bar, shown: [...shownIds(bar)] });

export function guestMenu(bar: Bar) {
  const shown = shownIds(bar);
  const { cocktails, whiskies } = fullMenu(bar);
  return { cocktails: cocktails.filter((m) => shown.has(m.id)), whiskies: whiskies.filter((m) => shown.has(m.id)) };
}
