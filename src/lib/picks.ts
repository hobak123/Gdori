// 호스트와 손님의 추천을 합치고 사람마다 다른 색을 정하는 함수 모음
import { PICK_COLORS, PICKERS } from "./guestMenu";

export type GuestPick = { id: string; uid: string; name: string; menuId: string; createdAt: number };
export type Pick = { name: string; color: string };

export const MAX_PICKS = 3; // 한 사람이 추천할 수 있는 메뉴 수
const COLORS = ["#2f5f9e", "#7a3f98", "#8a5a00", "#0e6f7c", "#b0307a", "#56621a", "#5b4bb5", "#7a4a2a"];

const unique = (names: string[]) => [...new Set(names)];

// 먼저 추천한 사람부터 색을 하나씩 나눠 준다. 8명까지는 색이 겹치지 않는다
export function picksFor(item: { id: string; picks?: string[] }, all: GuestPick[]): Pick[] {
  const people = unique(all.map((p) => p.name));
  return [
    ...(item.picks ?? []).map((name) => ({ name, color: PICK_COLORS[name] })),
    ...unique(all.filter((p) => p.menuId === item.id).map((p) => p.name)).map((name) => ({ name, color: COLORS[people.indexOf(name) % COLORS.length] })),
  ];
}

// 추천할 수 없으면 그 이유를 돌려준다
export function pickProblem(name: string, menuId: string, all: GuestPick[]): string | null {
  const mine = all.filter((p) => p.name === name);
  if (PICKERS.includes(name)) return `‘${name}’은 손님이 쓸 수 없는 이름이에요.`;
  if (mine.some((p) => p.menuId === menuId)) return `${name}님은 이미 이 메뉴를 추천했어요.`;
  if (mine.length >= MAX_PICKS) return `한 사람이 ${MAX_PICKS}개까지 추천할 수 있어요. 다른 추천을 지우고 다시 해 주세요.`;
  return null;
}
