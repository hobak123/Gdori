// 랜덤박스에서 뽑힐 메뉴와 그 앞에 지나갈 메뉴를 정하는 함수

// 마지막이 뽑힌 메뉴다. 같은 메뉴가 연달아 나오지 않게 하고, 다시 뽑으면 방금 나온 메뉴는 뺀다
export function draw<T>(items: T[], steps: number, last: T | null = null, random = Math.random): T[] {
  const pick = (not: T | null) => {
    const pool = items.length > 1 ? items.filter((i) => i !== not) : items;
    return pool[Math.floor(random() * pool.length)];
  };
  const reel = [pick(last)];
  while (reel.length < steps) reel.unshift(pick(reel[0]));
  return reel;
}
