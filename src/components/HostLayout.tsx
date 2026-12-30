// 호스트 화면의 제목과 화면 이동 메뉴를 담는 공통 틀
import type { ReactNode } from "react";
import { NavLink } from "react-router";

const LINKS = [["/host/ingredients", "내 재료"], ["/host/recommend", "추천표"], ["/host/menu", "메뉴판 편집"], ["/menu", "손님 메뉴판"]];

export default function HostLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-28">
      <nav aria-label="호스트 메뉴" className="flex flex-wrap gap-x-5 pt-3">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} className="flex min-h-11 items-center text-cocoa underline-offset-8 aria-[current=page]:font-bold aria-[current=page]:text-ink aria-[current=page]:underline">
            {label}
          </NavLink>
        ))}
      </nav>
      <h1 className="mt-3 border-b border-ink/30 pb-3 text-3xl">{title}</h1>
      {children}
    </main>
  );
}
