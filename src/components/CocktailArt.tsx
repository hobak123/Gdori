// 미리 만들어 둔 칵테일 그림을 보여 주는 컴포넌트 (그림은 tools/render로 제작)
export default function CocktailArt({ id, name, className }: { id: string; name: string; className?: string }) {
  return <img src={`/drinks/${id}.webp`} alt={`${name} 그림`} className={`object-contain ${className ?? ""}`} />;
}
