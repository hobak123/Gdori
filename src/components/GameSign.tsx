// 색종이를 오려 붙인 GAME 네온 간판 (그림은 tools/render의 collage.js로 제작). 네온은 간판, 트리와 함께 지지직거린다
export default function GameSign({ className = "" }: { className?: string }) {
  return (
    <span className={`relative block ${className}`}>
      <img src="/game.webp" width={660} height={290} alt="" className="h-auto w-full" />
      <img src="/game-glow.webp" alt="" className="neon absolute top-0 left-0 h-full w-full" />
    </span>
  );
}
