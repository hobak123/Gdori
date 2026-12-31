// 주문의 모양과 상태 순서, 주문 카드에 보여 줄 레시피를 만드는 함수 모음
import type { GuestItem } from "./guestMenu";
import { getIngredient } from "./ingredients";
import type { GarnishId, GlassId, Recipe } from "./types";

export type OrderStatus = "received" | "making" | "ready" | "served" | "canceled";
export type Order = {
  id: string;
  uid: string; // 주문한 기기
  session: string; // 이번 영업의 번호
  nickname: string;
  menuId: string;
  menuName: string;
  quantity: number;
  note: string;
  status: OrderStatus;
  createdAt: number;
};

export const WATER = { id: "water", nameKo: "물" }; // 물 요청도 주문 한 건으로 보낸다
export const MAX_QUANTITY = 5;

export const STATUS_TEXT: Record<OrderStatus, string> = {
  received: "접수",
  making: "만드는 중",
  ready: "완성!",
  served: "전달 완료",
  canceled: "취소",
};

// 호스트가 누르면 넘어가는 다음 상태
export const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  received: { to: "making", label: "제조 시작" },
  making: { to: "ready", label: "완성" },
  ready: { to: "served", label: "전달 완료" },
};

export const isActive = (order: Order) => !!NEXT[order.status];

// 같은 모임을 잠깐 닫았다 다시 열면 이어서 쓴다. 번호를 바꾸면 만들던 주문이 화면에서 사라진다
const SAME_PARTY = 12 * 60 * 60 * 1000;
export const nextSession = (last: string | null, now: number) => (last && now - Number(last) < SAME_PARTY ? last : String(now));

export function ago(from: number, now: number) {
  const minutes = Math.floor((now - from) / 60000);
  return minutes < 1 ? "방금 전" : minutes < 60 ? `${minutes}분 전` : `${Math.floor(minutes / 60)}시간 전`;
}

export const GLASSES: Record<GlassId, string> = { highball: "하이볼", rocks: "올드 패션드", hurricane: "허리케인", coupe: "쿠페", martini: "마티니" };
export const METHODS: Record<Recipe["method"], string> = { build: "잔에 바로 섞기", shake: "셰이크", stir: "젓기" };
export const GARNISHES: Record<GarnishId, string> = { lemon: "레몬", lime: "라임", orange: "오렌지", cherry: "체리", pineapple: "파인애플", mint: "민트", "coffee-beans": "커피콩" };

export type Pour = { name: string; amount: string; insteadOf?: string };

// 잔 수만큼 곱한 재료 목록. 대체 재료를 쓰면 원래 재료도 알려 준다
export function pours(item: GuestItem, quantity: number): Pour[] {
  if (!("verdict" in item)) return [{ name: item.nameKo, amount: `${30 * quantity} ml` }];
  return item.ingredients.map((i) => {
    const swap = item.verdict.substituted.find((s) => s.from === i.typeId);
    const text = i.amountText && (quantity > 1 ? `${i.amountText} × ${quantity}` : i.amountText);
    return {
      name: getIngredient(swap?.to ?? i.typeId).nameKo,
      amount: text ?? `${i.ml * quantity} ml`,
      ...(swap && { insteadOf: getIngredient(i.typeId).nameKo }),
    };
  });
}
