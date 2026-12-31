// 룰렛에서 뽑힐 메뉴와 돌아가는 동안 스쳐 갈 메뉴를 정하는 함수

// 마지막이 뽑힌 메뉴다. 같은 메뉴가 연달아 나오지 않게 하고, 다시 돌리면 방금 나온 메뉴는 뺀다
export function spin<T>(items: T[], steps: number, last: T | null = null, random = Math.random): T[] {
  const pick = (not: T | null) => {
    const pool = items.length > 1 ? items.filter((i) => i !== not) : items;
    return pool[Math.floor(random() * pool.length)];
  };
  const reel = [pick(last)];
  while (reel.length < steps) reel.unshift(pick(reel[0]));
  return reel;
}

// 갈수록 느려지는 간격(ms)
export const delay = (step: number, steps: number) => 60 + 340 * (step / steps) ** 3;
