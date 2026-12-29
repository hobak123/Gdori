// 화면 뒤에서 천천히 내리는 눈 결정과 바닥에 얕게 쌓인 눈 (쌓인 눈 그림은 tools/render로 제작)
import type { CSSProperties } from "react";

// 눈 결정마다 자리, 크기, 속도를 고르게 흩어 놓는다
const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const mix = (k: number) => (i * k) % 1;
  const size = 11 + mix(0.618) * 17;
  const time = 34 - size * 0.55 + mix(0.37) * 6; // 큰 결정이 조금 더 빨리 떨어진다
  return {
    size,
    style: {
      left: `${(mix(0.7549) * 100).toFixed(1)}%`,
      opacity: 0.2 + mix(0.271) * 0.25,
      "--rest": `${(mix(0.5698) * 90).toFixed(1)}vh`,
      "--drift": `${14 + mix(0.43) * 26}px`,
      "--turn": `${i % 2 ? 160 : -160}deg`,
      animationDuration: `${time.toFixed(1)}s`,
      animationDelay: `${(-mix(0.5698) * time).toFixed(1)}s`,
    } as CSSProperties,
    sway: { animationDuration: `${(5 + mix(0.83) * 4).toFixed(1)}s` },
  };
});

const ARM = "M0 0V-10M0 -4.2L-2.6 -6.6M0 -4.2L2.6 -6.6M0 -7L-1.9 -8.8M0 -7L1.9 -8.8";

export default function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map(({ size, style, sway }, i) => (
        <span key={i} className="flake" style={style}>
          <svg className="sway" style={sway} width={size} height={size} viewBox="-11 -11 22 22" fill="none" stroke="#7FA6C2" strokeWidth="1.2" strokeLinecap="round">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path key={a} d={ARM} transform={`rotate(${a})`} />
            ))}
          </svg>
        </span>
      ))}
      <img src="/drift.webp" alt="" className="drift" />
    </div>
  );
}
