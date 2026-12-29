// 메뉴판에 걸리는 칵테일 포스터 한 장
import { Link } from "react-router";
import { abvText, tasteLine, type MenuItem } from "../lib/menu";
import CocktailArt from "./CocktailArt";

export default function MenuCard({ item, eager }: { item: MenuItem; eager: boolean }) {
  return (
    <Link to={`/menu/${item.id}`} className="poster flex h-full flex-col p-2.5 pt-3.5 text-center transition-transform hover:-translate-y-1 sm:p-4 sm:pt-5">
      <h2 className="grid min-h-[2.4em] place-items-center font-cute text-xl leading-tight text-balance sm:min-h-0 sm:text-2xl">{item.nameKo}</h2>
      <div className="mt-2.5 sm:mt-3" style={{ background: item.panel }}>
        <CocktailArt id={item.id} name={item.nameKo} eager={eager} className="mx-auto w-full max-w-64 px-1 pt-2 pb-1" />
      </div>
      <p className="mt-3 text-balance">{tasteLine(item)}</p>
      <p className="mt-auto pt-1 pb-1 font-bold">{abvText(item.abv)}</p>
    </Link>
  );
}
