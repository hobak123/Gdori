// 이름을 누르면 선이 사다리를 타고 내려가 한 명이 걸리는 사다리타기 창
import { useEffect, useState } from "react";
import { descend, makeLadder, ROWS, type Ladder } from "../lib/ladder";
import CollageSheet from "./CollageSheet";

const MIN = 2, MAX = 8;
const RUN = 2600; // 한 번 내려가는 시간(ms)
const W = 320, H = 260;
const COLORS = ["#b24a35", "#2f6b4f", "#b3760f", "#2f6685", "#84476f", "#6e5748", "#1f7f7d", "#c2571a"];
const round = "grid size-12 place-items-center rounded-full border border-cocoa text-2xl disabled:opacity-30";

type Point = [number, number];

// 출발부터 도착까지 꺾이는 점들
function route(ladder: Ladder, start: number, people: number): Point[] {
  const x = (i: number) => ((i + 0.5) * W) / people, y = (row: number) => ((row + 1) * H) / (ROWS + 1);
  const way = descend(ladder, start);
  return [[x(start), 0], ...way.slice(1).flatMap((to, row): Point[] => (to === way[row] ? [] : [[x(way[row]), y(row)], [x(to), y(row)]])), [x(way[ROWS]), H]];
}

// 길의 앞쪽 t(0~1)만큼만 남긴 점들
function part(points: Point[], t: number): Point[] {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = lengths.reduce((a, b) => a + b, 0) * t;
  const out = [points[0]];
  for (let i = 0; i < lengths.length && left > 0; i++) {
    const k = Math.min(1, left / lengths[i]), [x0, y0] = points[i], [x1, y1] = points[i + 1];
    out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]);
    left -= lengths[i];
  }
  return out;
}

function Play({ names, onSetup, onClose }: { names: string[]; onSetup: () => void; onClose: () => void }) {
  const people = names.length;
  const [ladder, setLadder] = useState(() => makeLadder(people));
  const [done, setDone] = useState<number[]>([]);
  const [running, setRunning] = useState<number[]>([]);
  const [t, setT] = useState(0);
  const end = (i: number) => descend(ladder, i)[ROWS];
  const loser = done.find((i) => end(i) === ladder.hit);
  const over = loser !== undefined;

  // 아이패드에서 CSS 움직임이 멈춘 적이 있어 코드로 직접 움직인다
  useEffect(() => {
    if (!running.length) return;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : RUN;
    const start = performance.now();
    let frame = requestAnimationFrame(function move(now) {
      const next = Math.min(1, Math.max(0, now - start) / time);
      setT(next);
      if (next < 1) return void (frame = requestAnimationFrame(move));
      setDone((old) => [...old, ...running]);
      setRunning([]);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);

  function ride(who: number[]) {
    setT(0);
    setRunning(who);
  }
  function again() {
    setLadder(makeLadder(people));
    setDone([]);
  }

  const columns = { gridTemplateColumns: `repeat(${people}, minmax(0, 1fr))` };
  const rest = names.map((_, i) => i).filter((i) => !done.includes(i));
  return (
    <>
      <p role="status" className="mt-1 text-lg">{over ? <><b className="text-2xl text-order">{names[loser]}</b> 당첨!</> : running.length ? "두구두구두구…" : done.length ? "통과! 다음 이름을 눌러 주세요." : "이름을 누르면 사다리를 타요."}</p>
      <div className="mt-3 grid" style={columns}>
        {names.map((name, i) => (
          <button key={i} disabled={over || running.length > 0 || done.includes(i)} onClick={() => ride([i])}
            className={`collage-tag mx-0.5 min-h-12 leading-tight font-bold text-white ${people > 5 ? "text-xs" : "text-sm"} ${over && i !== loser ? "opacity-40" : ""}`} style={{ backgroundColor: COLORS[i], transform: `rotate(${i % 2 ? 2 : -2}deg)` }}>{name}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <g stroke="#cdb08a" strokeWidth="6">
          {names.map((_, i) => <path key={i} d={`M${((i + 0.5) * W) / people} 0V${H}`} strokeLinecap="butt" />)}
          {ladder.rungs.map((row, r) => row.map((on, i) => on && <path key={`${r}-${i}`} d={`M${((i + 0.5) * W) / people} ${((r + 1) * H) / (ROWS + 1)}h${W / people}`} />))}
        </g>
        {[...done, ...running].map((i) => {
          const line = part(route(ladder, i, people), done.includes(i) ? 1 : t), [x, y] = line[line.length - 1];
          return (
            <g key={i} opacity={over && i !== loser ? 0.25 : 1}>
              <polyline points={line.join(" ")} stroke={COLORS[i]} strokeWidth="5" />
              {running.includes(i) && <circle cx={x} cy={y} r="8" fill={COLORS[i]} stroke="#fffaf0" strokeWidth="2.5" />}
            </g>
          );
        })}
      </svg>
      <ul className="grid" style={columns}>
        {names.map((_, slot) => {
          const known = over || done.some((i) => end(i) === slot), hit = known && slot === ladder.hit;
          return <li key={slot} className={`collage-tag mx-0.5 flex min-h-11 items-center justify-center text-sm font-bold ${hit ? "bg-order text-white" : "bg-[#ecd5ae]"}`}>{known ? (hit ? "당첨" : "통과") : "?"}</li>;
        })}
      </ul>
      <div className="mt-4 flex gap-3">
        <button disabled={running.length > 0} onClick={onSetup} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg disabled:opacity-40">이름 바꾸기</button>
        {over
          ? <button onClick={again} className="min-h-14 flex-1 rounded-full bg-order text-lg text-white">다시 하기</button>
          : <button disabled={running.length > 0} onClick={() => ride(rest)} className="min-h-14 flex-1 rounded-full bg-order text-lg text-white disabled:bg-cocoa">한꺼번에 타기</button>}
      </div>
      <button onClick={onClose} className="mt-2 min-h-11 px-4 underline underline-offset-4">닫기</button>
    </>
  );
}

export default function LadderGame({ onClose }: { onClose: () => void }) {
  const [names, setNames] = useState(["", "", "", ""]);
  const [playing, setPlaying] = useState(false);
  return (
    <CollageSheet label="사다리타기" width="max-w-lg" onClose={onClose}>
      <h2 className="text-2xl font-bold">사다리타기</h2>
      {playing ? (
        <Play names={names.map((name, i) => name.trim() || `${i + 1}번`)} onSetup={() => setPlaying(false)} onClose={onClose} />
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setPlaying(true); }}>
          <div role="group" aria-label="사람 수" className="mt-4 flex items-center justify-between">
            <span className="font-bold">몇 명이 하나요?</span>
            <span className="flex items-center gap-3">
              <button type="button" aria-label="한 명 빼기" disabled={names.length === MIN} onClick={() => setNames(names.slice(0, -1))} className={round}>−</button>
              <span aria-live="polite" className="w-12 text-xl">{names.length}명</span>
              <button type="button" aria-label="한 명 더하기" disabled={names.length === MAX} onClick={() => setNames([...names, ""])} className={round}>+</button>
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {names.map((name, i) => (
              <input key={i} aria-label={`${i + 1}번 이름`} value={name} maxLength={5} autoComplete="off" placeholder={`${i + 1}번`} onChange={(e) => setNames(names.map((old, k) => (k === i ? e.target.value : old)))}
                className="h-12 w-full rounded-xl border border-cocoa bg-white px-4 placeholder:text-cocoa" />
            ))}
          </div>
          <p className="mt-3">이름을 비워 두면 번호로 해요. 한 명이 걸려요.</p>
          <div className="mt-4 flex gap-3">
            <button type="button" onClick={onClose} className="min-h-14 flex-1 rounded-full border border-cocoa text-lg">닫기</button>
            <button className="min-h-14 flex-[2] rounded-full bg-order text-xl text-white">사다리 만들기</button>
          </div>
        </form>
      )}
    </CollageSheet>
  );
}
