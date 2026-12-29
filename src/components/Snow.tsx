// 화면 뒤에서 천천히 내리는 눈 결정과 바닥에 얕게 쌓인 눈 (쌓인 눈 그림은 tools/render로 제작)
import { useEffect, useRef } from "react";

// 눈 결정마다 자리, 크기, 속도를 고르게 흩어 놓는다 (x, y는 화면에 대한 비율, speed는 1초에 내려가는 px)
const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const mix = (k: number) => (i * k) % 1;
  const size = 11 + mix(0.618) * 17;
  return { x: mix(0.7549), y: mix(0.5698), size, speed: 18 + size * 0.7 + mix(0.37) * 8, alpha: 0.6 + mix(0.271) * 0.35, sway: 14 + mix(0.43) * 26, phase: i * 1.7, turn: i % 2 ? 0.22 : -0.22 };
});

const SPRITE = 96;

// 눈 결정 한 개를 미리 그려 두고 도장처럼 찍는다
function drawSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SPRITE;
  const c = canvas.getContext("2d")!;
  c.translate(SPRITE / 2, SPRITE / 2);
  c.scale(SPRITE / 22, SPRITE / 22);
  c.strokeStyle = "#fff";
  c.lineWidth = 1.2;
  c.lineCap = "round";
  for (let arm = 0; arm < 6; arm++) {
    c.beginPath();
    for (const [x0, y0, x1, y1] of [[0, 0, 0, -10], [0, -4.2, -2.6, -6.6], [0, -4.2, 2.6, -6.6], [0, -7, -1.9, -8.8], [0, -7, 1.9, -8.8]]) {
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
    }
    c.stroke();
    c.rotate(Math.PI / 3);
  }
  return canvas;
}

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  // 결정을 하나씩 CSS로 움직이면 아이패드 사파리에서 멈춰서 캔버스에 직접 그린다
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    const sprite = drawSprite();
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0;

    function draw(seconds: number) {
      c.clearRect(0, 0, width, height);
      for (const f of FLAKES) {
        const y = ((f.y * (height + 40) + f.speed * seconds) % (height + 40)) - 20;
        const x = f.x * width + Math.sin(seconds * 0.6 + f.phase) * f.sway;
        c.save();
        c.globalAlpha = f.alpha;
        c.translate(x, y);
        c.rotate(seconds * f.turn + f.phase);
        c.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        c.restore();
      }
    }
    function resize() {
      const ratio = Math.min(2, devicePixelRatio);
      width = innerWidth;
      height = innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      c.scale(ratio, ratio);
      draw(calm.matches ? 0 : performance.now() / 1000);
    }
    function tick(now: number) {
      if (!calm.matches) draw(now / 1000);
      frame = requestAnimationFrame(tick);
    }
    resize();
    frame = requestAnimationFrame(tick);
    addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="snow" aria-hidden="true">
      <canvas ref={ref} className="absolute top-0 left-0 h-full w-full" />
      <img src="/drift.webp" alt="" className="drift" />
    </div>
  );
}
