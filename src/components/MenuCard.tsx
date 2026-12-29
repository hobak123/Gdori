// 메뉴판의 칵테일 카드 한 장 (왼쪽 정사각형 그림, 오른쪽 이름·맛·도수)
import { Link } from "react-router";
import { abvText, tasteLine, type MenuItem } from "../lib/menu";
import CocktailArt from "./CocktailArt";

export default function MenuCard({ item, eager }: { item: MenuItem; eager: boolean }) {
  return (
    <Link to={`/menu/${item.id}`} className="paper flex h-full items-center gap-4 p-3">
      <CocktailArt id={item.id} name={item.nameKo} panel={item.panel} eager={eager} className="w-[45%] shrink-0" />
      <div className="min-w-0 flex-1 self-stretch pt-2 pr-1">
        <h2 className="card-name border-b border-ink/25 pb-2 text-center font-cute leading-tight">{item.nameKo}</h2>
        <dl className="card-text mt-3 space-y-1 [&_dd]:inline [&_dt]:inline [&_dt]:font-bold">
          <div><dt>맛: </dt><dd>{tasteLine(item)}</dd></div>
          <div><dt>도수: </dt><dd>{abvText(item.abv)}</dd></div>
        </dl>
      </div>
    </Link>
  );
}
