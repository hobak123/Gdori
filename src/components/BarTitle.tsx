// 뒤에서 은은한 빛이 나는 '지도리 Bar' 겨울 간판 (그림은 tools/render로 제작)과 그 옆의 조명 트리. 왼쪽 빈자리에는 left, 트리 아래에는 right를 놓는다
import type { ReactNode } from "react";
import LightTree from "./LightTree";

export default function BarTitle({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="bar-title">
      <div className="title-left">{left}</div>
      <h1 className="relative min-w-0 flex-[0_1_26rem]">
        <img src="/glow.webp?bright2" alt="" className="neon title-glow" />
        <img src="/title.webp" width={1200} height={354} alt="지도리 Bar" className="relative h-auto w-full" />
      </h1>
      <LightTree />
      {right}
    </div>
  );
}
