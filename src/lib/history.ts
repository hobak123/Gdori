// 지난 주문을 손님별, 모임별로 묶는 함수 모음
import { WATER, type Order } from "./orders";

export type Drink = { name: string; count: number };
export type GuestHistory = { name: string; glasses: number; parties: number; last: number; drinks: Drink[] };
export type PartyHistory = { session: string; date: number; glasses: number; guests: { name: string; drinks: Drink[] }[] };

// 취소한 주문과 물은 마신 술이 아니므로 뺀다
const drunk = (orders: Order[]) => orders.filter((o) => o.status !== "canceled" && o.menuId !== WATER.id);

function groupBy(orders: Order[], key: (o: Order) => string) {
  const groups = new Map<string, Order[]>();
  for (const o of orders) groups.set(key(o), [...(groups.get(key(o)) ?? []), o]);
  return [...groups];
}
const glassesOf = (orders: Order[]) => orders.reduce((sum, o) => sum + o.quantity, 0);
// 많이 마신 것부터
const drinksOf = (orders: Order[]): Drink[] =>
  groupBy(orders, (o) => o.menuName).map(([name, list]) => ({ name, count: glassesOf(list) })).sort((a, b) => b.count - a.count);

// 별명이 같으면 같은 사람으로 본다. 최근에 온 사람부터
export const byGuest = (orders: Order[]): GuestHistory[] =>
  groupBy(drunk(orders), (o) => o.nickname)
    .map(([name, list]) => ({
      name,
      glasses: glassesOf(list),
      parties: new Set(list.map((o) => o.session)).size,
      last: Math.max(...list.map((o) => o.createdAt)),
      drinks: drinksOf(list),
    }))
    .sort((a, b) => b.last - a.last);

export const byParty = (orders: Order[]): PartyHistory[] =>
  groupBy(drunk(orders), (o) => o.session)
    .map(([session, list]) => ({
      session,
      date: Math.min(...list.map((o) => o.createdAt)),
      glasses: glassesOf(list),
      guests: groupBy(list, (o) => o.nickname).map(([name, own]) => ({ name, drinks: drinksOf(own) })),
    }))
    .sort((a, b) => b.date - a.date);

// 술 종류와 상관없이 가장 많이 시킨 세 명. 잔 수가 같으면 그 잔 수에 먼저 닿은 사람이 앞선다
export const topGuests = (guests: GuestHistory[]) => [...guests].sort((a, b) => b.glasses - a.glasses || a.last - b.last).slice(0, 3);
