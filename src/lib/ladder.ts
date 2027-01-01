// 사다리타기의 사다리를 만들고, 어디서 출발하면 어디로 내려가는지 따라가는 함수

export const ROWS = 9;
export type Ladder = {
  rungs: boolean[][]; // rungs[줄][칸]이 참이면 그 칸의 왼쪽과 오른쪽 세로줄이 이어진다
  hit: number; // 당첨이 놓인 아래쪽 자리
};

// 한 줄에서 가로대끼리 맞닿지 않게 하고, 모든 칸에 가로대를 두 개 이상 둔다
export function makeLadder(people: number, random = Math.random): Ladder {
  const gaps = people - 1;
  let rungs: boolean[][];
  do {
    rungs = Array.from({ length: ROWS }, () => {
      const row: boolean[] = [];
      for (let i = 0; i < gaps; i++) row.push(!row[i - 1] && random() < 0.5);
      return row;
    });
  } while (!Array.from({ length: gaps }, (_, i) => rungs.filter((row) => row[i]).length >= 2).every(Boolean));
  return { rungs, hit: Math.floor(random() * people) };
}

// 줄을 지날 때마다 서 있는 세로줄의 번호. 첫 값이 출발, 마지막 값이 도착한 자리다
export function descend({ rungs }: Ladder, start: number): number[] {
  const way = [start];
  for (const row of rungs) {
    const at = way[way.length - 1];
    way.push(row[at] ? at + 1 : row[at - 1] ? at - 1 : at);
  }
  return way;
}
