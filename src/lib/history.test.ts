// 지난 주문을 손님별, 모임별로 묶는 테스트
import { expect, test } from "vitest";
import { byGuest, byParty, topGuests } from "./history";
import type { Order } from "./orders";

const order = (nickname: string, menuName: string, quantity: number, session: string, createdAt: number, extra: Partial<Order> = {}): Order =>
  ({ id: String(createdAt), uid: "pad", session, nickname, menuId: menuName, menuName, quantity, note: "", status: "served", createdAt, ...extra });
const orders = [
  order("민수", "모히토", 1, "1", 10),
  order("지수", "갓파더", 1, "1", 20),
  order("민수", "모히토", 2, "2", 30),
  order("민수", "김렛", 1, "2", 40),
  order("하나", "김렛", 5, "2", 50, { status: "canceled" }),
  order("지수", "물", 3, "2", 60, { menuId: "water" }),
];

test("손님별로 여러 모임의 잔 수를 더하고 취소와 물은 뺀다", () => {
  expect(byGuest(orders)).toEqual([
    { name: "민수", glasses: 4, parties: 2, last: 40, drinks: [{ name: "모히토", count: 3 }, { name: "김렛", count: 1 }] },
    { name: "지수", glasses: 1, parties: 1, last: 20, drinks: [{ name: "갓파더", count: 1 }] },
  ]);
});

test("모임별로 최근 모임부터 누가 무엇을 마셨는지 보여 준다", () => {
  const parties = byParty(orders);
  expect(parties.map((p) => [p.session, p.date, p.glasses])).toEqual([["2", 30, 3], ["1", 10, 2]]);
  expect(parties[1].guests.map((g) => g.name)).toEqual(["민수", "지수"]);
});

test("많이 시킨 세 명을 뽑고, 같으면 먼저 닿은 사람이 앞선다", () => {
  const list = [order("가", "김렛", 2, "1", 1), order("나", "김렛", 3, "1", 4), order("다", "모히토", 3, "1", 3), order("라", "김렛", 1, "1", 5), order("마", "김렛", 1, "1", 2)];
  expect(topGuests(byGuest(list)).map((g) => g.name)).toEqual(["다", "나", "가"]);
});
