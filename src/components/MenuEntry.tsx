// 메뉴판 한 페이지에 놓이는 칵테일 한 줄 (왼쪽 그림, 오른쪽 설명)
import { Link } from "react-router";
import { abvText, tasteLine, type MenuItem } from "../lib/menu";
import CocktailArt from "./CocktailArt";

export default function MenuEntry({ item }: { item: MenuItem }) {
  return (
    <Link to={`/menu/${item.id}`} className="flex h-full min-h-0 items-center gap-[4%]">
      <CocktailArt id={item.id} name={item.nameKo} className="h-full max-h-72 w-[41%] shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 className="entry-name text-center font-title leading-tight">{item.nameKo}</h2>
        <p className="text-center font-title text-cocoa">{item.nameEn}</p>
        <dl className="entry-text mt-2 space-y-0.5 leading-snug [&_dd]:inline [&_dt]:inline [&_dt]:font-bold">
          <div><dt>재료: </dt><dd>{item.ingredientNames.join(", ")}</dd></div>
          <div><dt>맛: </dt><dd>{tasteLine(item)}</dd></div>
          <div><dt>도수: </dt><dd>{abvText(item.abv)}</dd></div>
        </dl>
      </div>
    </Link>
  );
}
