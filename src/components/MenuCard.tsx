// 메뉴판 목록에 놓이는 종이 카드 한 장
import { Link } from "react-router";
import { abvText, tasteLine, type MenuItem } from "../lib/menu";
import CocktailArt from "./CocktailArt";

export default function MenuCard({ item, eager }: { item: MenuItem; eager: boolean }) {
  return (
    <Link to={`/menu/${item.id}`} className="paper menu-card flex items-center gap-2 px-4 pt-6 pb-4">
      <span className="tape" aria-hidden="true" />
      <CocktailArt id={item.id} name={item.nameKo} eager={eager} className="w-[48%] max-w-56 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-script text-2xl leading-tight">{item.nameEn}</p>
        <h2 className="font-menu text-[1.4rem] leading-snug font-bold">{item.nameKo}</h2>
        <p className="mt-2">{tasteLine(item)}</p>
        <p className="mt-1 font-semibold">{abvText(item.abv)}</p>
      </div>
    </Link>
  );
}
