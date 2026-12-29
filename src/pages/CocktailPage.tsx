// 칵테일 한 잔의 재료, 맛, 도수, 유래를 보여 주는 상세 화면
import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import CocktailArt from "../components/CocktailArt";
import { loadGuest } from "../lib/guest";
import { abvText, DRUNK_LEVELS, drunkLevel, menu, TASTES, type TasteKey } from "../lib/menu";

export default function CocktailPage() {
  const { id } = useParams();
  const { key } = useLocation();
  const navigate = useNavigate();
  const [guest] = useState(loadGuest);
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const item = menu.find((m) => m.id === id);
  if (!guest) return <Navigate to="/" replace />;
  if (!item || (!guest.adult && item.abv > 0)) return <Navigate to="/menu" replace />;

  const level = drunkLevel(item.abv);

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      {/* 메뉴판에서 왔으면 보던 위치로 돌아간다 */}
      <button onClick={() => (key === "default" ? navigate("/menu") : navigate(-1))} className="min-h-11 rounded-full border border-cocoa/50 bg-white px-4 font-semibold">
        ← 메뉴판으로
      </button>

      <main className="paper mt-5 px-5 pt-6 pb-6">
        <h1 className="text-center font-cute text-4xl leading-tight text-balance">{item.nameKo}</h1>
        <p className="mt-1 text-center font-cute text-lg text-cocoa">{item.nameEn}</p>
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-5">
          <CocktailArt id={item.id} name={item.nameKo} panel={item.panel} eager className="min-w-0 flex-[1_1_18rem] self-start [position:sticky] top-5" />
          <div className="min-w-0 flex-[1_1_18rem]">
        <p className="text-center font-cute text-xl text-balance">“{item.bartenderNote}”</p>

        <dl className="mt-4 divide-y divide-ink/40 border-y border-ink/40 [&>div]:py-3 [&_dt]:font-cute [&_dt]:text-xl [&_dd]:mt-1">
          <div>
            <dt>재료</dt>
            <dd>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                {item.ingredientNames.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>맛</dt>
            {(Object.keys(TASTES) as TasteKey[]).map((k) => (
              <dd key={k} className="flex gap-3">
                <span className="w-10">{TASTES[k]}</span>
                <span role="img" aria-label={`5점 중 ${item.taste[k]}점`} className="tracking-widest">
                  {"●".repeat(item.taste[k]) + "○".repeat(5 - item.taste[k])}
                </span>
              </dd>
            ))}
            <dd>{item.taste.tags.join(", ")}</dd>
          </div>
          <div>
            <dt>도수</dt>
            <dd className="text-lg font-semibold">{abvText(item.abv)}</dd>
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
          {item.origin && (
            <div>
              <dt>이름의 유래</dt>
              <dd>{item.origin}</dd>
            </div>
          )}
          {item.allergens.length > 0 && (
            <div>
              <dt>알레르기</dt>
              <dd>{item.allergens.join(", ")}</dd>
            </div>
          )}
        </dl>

        {/* TODO: 3단계에서 실제 주문으로 연결 */}
        <button onClick={() => setNotice(true)} className="mt-6 h-14 w-full rounded-full bg-order font-cute text-xl text-white">
          이걸로 주문하기
        </button>
        <p role="status" className="mt-2 min-h-6 text-center">{notice && "주문 기능은 아직 준비 중이에요."}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
