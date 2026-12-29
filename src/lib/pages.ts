// 화면 크기에 맞춰 메뉴판 한 페이지에 몇 잔을 놓을지 정하는 함수
export function fitPage(width: number, height: number) {
  const cols = width >= 700 ? 2 : 1;
  const rowHeight = cols === 2 ? 190 : 150;
  return { cols, rows: Math.min(3, Math.max(1, Math.floor(height / rowHeight))) };
}

export function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}
