// 메뉴판 한 페이지에 놓이는 칵테일 한 줄 (왼쪽 그림, 오른쪽 설명)
import { Link } from "react-router";
import type { PublicItem } from "../lib/publicMenu";
import { abvText, artId } from "../lib/menu";
import { picksFor } from "../lib/picks";
import { room } from "../lib/room";
import CocktailArt from "./CocktailArt";
import PickBadge from "./PickBadge";

export default function MenuEntry({ item }: { item: PublicItem }) {
  const picks = picksFor(item, room.use().picks);
  return (
    <Link to={`/menu/${item.id}`} className="flex h-full min-h-0 items-center gap-[4%]">
      <CocktailArt id={artId(item)} name={item.nameKo} className={`h-full max-h-72 w-[41%] shrink-0 ${item.available ? "" : "opacity-40"}`} />
      <div className="min-w-0 flex-1">
        <h2 className="entry-name border-b border-ink/30 pb-2 text-center font-title leading-tight">{item.nameKo}</h2>
        <dl className="entry-text mt-3 space-y-0.5 leading-snug [&_dd]:inline [&_dt]:inline [&_dt]:font-bold">
          <div className="text-balance"><dt>맛: </dt><dd>{item.description}</dd></div>
          <div><dt>도수: </dt><dd>{abvText(item)}</dd></div>
          {picks.length > 0 && <div><dt className="sr-only">추천: </dt><dd><PickBadge picks={picks} max={2} /></dd></div>}
          {!item.available && <div className="font-bold text-order"><dt className="sr-only">상태: </dt><dd>오늘은 품절</dd></div>}
        </dl>
      </div>
    </Link>
  );
}
