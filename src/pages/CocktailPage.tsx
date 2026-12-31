// 칵테일이나 위스키 한 잔의 재료, 맛, 도수, 유래를 보여 주는 상세 화면
import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import CocktailArt from "../components/CocktailArt";
import OrderSheet from "../components/OrderSheet";
import PickBadge from "../components/PickBadge";
import PickSheet from "../components/PickSheet";
import { cloud } from "../lib/firebase";
import { loadGuest } from "../lib/guest";
import { abvText, artId, DRUNK_LEVELS, drunkLevel, TASTES, type TasteKey } from "../lib/menu";
import { picksFor } from "../lib/picks";
import { room } from "../lib/room";
import { useGuestMenu } from "../lib/useGuestMenu";

export default function CocktailPage() {
  const { id } = useParams();
  const { key } = useLocation();
  const navigate = useNavigate();
  const [guest] = useState(loadGuest);
  const { menu, failed } = useGuestMenu();
  const { open, picks: guestPicks } = room.use();
  const [sheet, setSheet] = useState<"order" | "pick" | null>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const cocktail = menu?.cocktails.find((m) => m.id === id);
  const whisky = menu?.whiskies.find((w) => w.id === id);
  const item = cocktail ?? whisky;
  if (!guest) return <Navigate to="/" replace />;
  if (!menu) return <p role="status" className="px-6 py-20 text-center">{failed ? "메뉴판을 불러오지 못했어요. 새로고침해 주세요." : "메뉴판을 불러오는 중이에요."}</p>;
  if (!item || (!guest.adult && item.abv !== 0)) return <Navigate to="/menu" replace />;

  const level = drunkLevel(item.abv);
  const picks = picksFor(item, guestPicks);

  return (
    <div className="detail-screen relative mx-auto max-w-5xl px-4">
      {/* 메뉴판에서 왔으면 보던 위치로 돌아간다 */}
      <button onClick={() => (key === "default" ? navigate(whisky ? "/menu?kind=whisky" : "/menu") : navigate(-1))} className="absolute top-5 left-4 z-10 min-h-11 rounded-full border border-cocoa/60 px-4 font-semibold">
        ← 메뉴판으로
      </button>

      <main className="flex flex-1 flex-col px-1 pb-11 after:flex-1 after:content-['']">
        <h1 className="detail-name border-b border-ink/30 text-center font-title text-4xl leading-tight text-balance">{item.nameKo}</h1>
        <div className="flex flex-wrap gap-x-8 gap-y-5 pt-5">
          <CocktailArt id={artId(item)} name={item.nameKo} className="max-h-[34rem] w-0 min-w-0 flex-[1_1_18rem] self-center" />
          <div className="min-w-0 flex-[1_1_18rem]">
        {picks.length > 0 && <p className="mb-2 text-center"><PickBadge picks={picks} /></p>}
        <p className="text-center font-title text-xl text-balance">“{item.bartenderNote}”</p>

        <dl className="mt-4 divide-y divide-ink/40 border-y border-ink/40 [&>div]:py-3 [&_dt]:font-title [&_dt]:text-xl [&_dd]:mt-1">
          {whisky && (
            <div>
              <dt>종류</dt>
              <dd>{whisky.kind}</dd>
            </div>
          )}
          {cocktail && <div>
            <dt>재료</dt>
            <dd>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                {cocktail.ingredientNames.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </dd>
          </div>}
          <div>
            <dt>맛</dt>
            {cocktail && (Object.keys(TASTES) as TasteKey[]).map((k) => (
              <dd key={k} className="flex gap-3">
                <span className="w-10">{TASTES[k]}</span>
                <span role="img" aria-label={`5점 중 ${cocktail.taste[k]}점`} className="tracking-widest">
                  {"●".repeat(cocktail.taste[k]) + "○".repeat(5 - cocktail.taste[k])}
                </span>
              </dd>
            ))}
            <dd>{(whisky?.tags ?? cocktail!.taste.tags).join(", ")}</dd>
          </div>
          {whisky && (
            <div>
              <dt>마시는 법</dt>
              <dd>한 잔은 30ml예요. 그대로(니트) 또는 얼음을 넣어(온더록스) 드려요.</dd>
            </div>
          )}
          <div>
            <dt>도수</dt>
            <dd className="text-lg font-semibold">{abvText(item)}</dd>
            <dd>
              <div className="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
                {DRUNK_LEVELS.map((name, i) => (
                  <span key={name} className={`h-3 rounded-full border border-cocoa ${i <= level ? "bg-order" : ""}`} />
                ))}
              </div>
              <p className="mt-2">취기 게이지: <strong>{DRUNK_LEVELS[level]}</strong></p>
              <p className="mt-1">재미로 보는 눈금이에요. 실제 취한 정도나 운전 가능 여부를 뜻하지 않아요.</p>
              {level === 3 && <p className="mt-2 font-bold text-order">도수가 높아요. 천천히 즐기세요.</p>}
            </dd>
          </div>
          {cocktail?.origin && (
            <div>
              <dt>이름의 유래</dt>
              <dd>{cocktail.origin}</dd>
            </div>
          )}
          {cocktail && cocktail.allergens.length > 0 && (
            <div>
              <dt>알레르기</dt>
              <dd>{cocktail.allergens.join(", ")}</dd>
            </div>
          )}
        </dl>

        <button disabled={!item.available || !open} onClick={() => setSheet("order")} className="mt-6 h-14 w-full rounded-full bg-order font-title text-xl text-white disabled:cursor-not-allowed disabled:bg-cocoa">
          {!item.available ? "오늘은 품절이에요" : open === false ? "지금은 주문을 받지 않아요" : "이걸로 주문하기"}
        </button>
        {cloud && <button onClick={() => setSheet("pick")} className="mt-3 min-h-12 w-full rounded-full border border-cocoa text-lg">♡ 나도 추천</button>}
          </div>
        </div>
      </main>
      {sheet === "order" && <OrderSheet item={item} onClose={() => setSheet(null)} />}
      {sheet === "pick" && <PickSheet item={item} onClose={() => setSheet(null)} />}
    </div>
  );
}
