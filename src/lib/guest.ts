// 손님의 별명과 음주 가능 여부를 이 브라우저에 저장하고 읽는 함수
export type Guest = { nickname: string; adult: boolean };

const KEY = "jidori-guest";

export function loadGuest(): Guest | null {
  try {
    const guest = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return typeof guest?.nickname === "string" && typeof guest.adult === "boolean" ? guest : null;
  } catch {
    return null;
  }
}

export function saveGuest(guest: Guest) {
  localStorage.setItem(KEY, JSON.stringify(guest));
}
