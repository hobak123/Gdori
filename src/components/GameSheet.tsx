// GAME 간판을 누르면 열리는 창. 랜덤뽑기, 사다리타기, 명예의 전당 중에 고른다
import { Link } from "react-router";
import { cloud } from "../lib/firebase";
import CollageSheet from "./CollageSheet";
import GameSign from "./GameSign";

const card = "collage-card disabled:opacity-40";

function Face({ image, name }: { image: string; name: string }) {
  return (
    <>
      <img src={image} alt="" className="h-25 w-26.5 object-contain" />
      <span className="mt-1 text-lg font-bold">{name}</span>
    </>
  );
}

export default function GameSheet({ canDraw, onDraw, onLadder, onClose }: { canDraw: boolean; onDraw: () => void; onLadder: () => void; onClose: () => void }) {
  return (
    <CollageSheet label="GAME" width="max-w-xl" onClose={onClose}>
      <GameSign className="mx-auto w-56" />
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button disabled={!canDraw} onClick={onDraw} className={card} style={{ backgroundImage: "url(/scrap-red.webp)" }}><Face image="/box.webp" name="랜덤뽑기" /></button>
        <button onClick={onLadder} className={card} style={{ backgroundImage: "url(/scrap-green.webp)" }}><Face image="/ladder.webp" name="사다리타기" /></button>
        {cloud && <Link to="/fame" className={card} style={{ backgroundImage: "url(/scrap-yellow.webp)" }}><Face image="/trophy.webp" name="명예의 전당" /></Link>}
      </div>
      <button onClick={onClose} className="mt-3 min-h-11 px-4 underline underline-offset-4">닫기</button>
    </CollageSheet>
  );
}
