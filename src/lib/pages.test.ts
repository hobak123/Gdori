// 메뉴판 페이지 나누기 테스트
import { expect, test } from "vitest";
import { chunk, fitPage } from "./pages";

test("아이패드 가로는 2열 2줄, 세로는 2열 3줄, 폰은 1열이다", () => {
  expect(fitPage(1194, 590)).toEqual({ cols: 2, rows: 2 });
  expect(fitPage(834, 850)).toEqual({ cols: 2, rows: 3 });
  expect(fitPage(360, 360)).toEqual({ cols: 1, rows: 2 });
});

test("남는 메뉴는 마지막 페이지에 담는다", () => {
  expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
});
