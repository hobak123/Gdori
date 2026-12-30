// 메뉴판 한 페이지에 놓이는 칵테일 한 줄 (왼쪽 그림, 오른쪽 설명)
import { Link } from "react-router";
import { abvText, artId, type MenuItem } from "../lib/menu";
import type { Whisky } from "../lib/types";
import CocktailArt from "./CocktailArt";

export default function MenuEntry({ item }: { item: MenuItem | Whisky }) {
  return (
    <Link to={`/menu/${item.id}`} className="flex h-full min-h-0 items-center gap-[4%]">
      <CocktailArt id={artId(item)} name={item.nameKo} className="h-full max-h-72 w-[41%] shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 className="entry-name border-b border-ink/30 pb-2 text-center font-title leading-tight">{item.nameKo}</h2>
        <dl className="entry-text mt-3 space-y-0.5 leading-snug [&_dd]:inline [&_dt]:inline [&_dt]:font-bold">
          <div className="text-balance"><dt>맛: </dt><dd>{item.description}</dd></div>
          <div><dt>도수: </dt><dd>{abvText(item)}</dd></div>
        </dl>
      </div>
    </Link>
  );
}
