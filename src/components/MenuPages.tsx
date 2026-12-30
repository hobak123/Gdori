// 칵테일을 화면 크기에 맞게 여러 페이지로 나누고 옆으로 넘기게 하는 메뉴판
import { useLayoutEffect, useRef, useState } from "react";
import type { MenuItem } from "../lib/menu";
import { chunk, fitPage } from "../lib/pages";
import type { Whisky } from "../lib/types";
import MenuEntry from "./MenuEntry";

export default function MenuPages({ items, page, onPage }: {
  items: (MenuItem | Whisky)[];
  page: number;
  onPage: (page: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ cols: number; rows: number } | null>(null);
  const pages = layout ? chunk(items, layout.cols * layout.rows) : [];
  const current = Math.min(page, Math.max(0, pages.length - 1));

  useLayoutEffect(() => {
    const el = scroller.current!;
    const measure = () => {
      const next = fitPage(el.clientWidth, el.clientHeight);
      setLayout((old) => (old?.cols === next.cols && old.rows === next.rows ? old : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 처음 열 때, 상세에서 돌아올 때, 기기를 돌렸을 때 보던 페이지로 맞춘다
  useLayoutEffect(() => {
    const el = scroller.current!;
    el.scrollLeft = current * el.clientWidth;
    // 손으로 넘길 때마다 다시 맞추면 끊기므로 배치나 목록이 바뀔 때만 실행한다
  }, [layout, items.length]);

  function handleScroll() {
    const el = scroller.current!;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (layout && next !== current) onPage(next);
  }

  function goTo(next: number) {
    const el = scroller.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }

  const arrow = "grid size-11 place-items-center rounded-full text-2xl disabled:opacity-25";
  return (
    <>
      <div ref={scroller} onScroll={handleScroll} className="pages min-h-0 flex-1" tabIndex={0} role="region" aria-label="메뉴. 옆으로 넘겨 보세요">
        {pages.map((group, i) => (
          <ul
            key={i}
            aria-label={`${pages.length}페이지 중 ${i + 1}페이지`}
            className="page"
            style={{ gridTemplateColumns: `repeat(${layout!.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${layout!.rows}, minmax(0, 1fr))` }}
          >
            {group.map((item) => (
              <li key={item.id} className="min-h-0">
                <MenuEntry item={item} />
              </li>
            ))}
          </ul>
        ))}
      </div>
      {pages.length > 1 && (
        <nav aria-label="페이지 이동" className="flex items-center justify-center gap-5 pb-2">
          <button onClick={() => goTo(current - 1)} disabled={current === 0} aria-label="이전 페이지" className={arrow}>‹</button>
          <span className="flex items-center gap-2.5" aria-hidden="true">
            {/* 점이 많으면 폰 화면을 넘치므로 숫자로 보여 준다 */}
            {pages.length > 10 ? `${current + 1} / ${pages.length}` : pages.map((_, i) => (
              <span key={i} className={`size-2.5 rounded-full border border-ink ${i === current ? "bg-ink" : ""}`} />
            ))}
          </span>
          <span className="sr-only" aria-live="polite">{`${pages.length}페이지 중 ${current + 1}페이지`}</span>
          <button onClick={() => goTo(current + 1)} disabled={current === pages.length - 1} aria-label="다음 페이지" className={arrow}>›</button>
        </nav>
      )}
    </>
  );
}
