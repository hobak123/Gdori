// 색을 입힌 정사각형 종이 위에 칵테일 그림을 보여 주는 컴포넌트 (그림은 tools/render로 제작)
export default function CocktailArt({ id, name, panel, eager, className }: {
  id: string;
  name: string;
  panel: string; // 그림 뒤 종이 색
  eager?: boolean; // 화면에 바로 보이는 그림이면 먼저 불러온다
  className?: string;
}) {
  return (
    <img
      src={`/drinks/${id}.webp`}
      alt={`${name} 그림`}
      width={600}
      height={600}
      loading={eager ? "eager" : "lazy"}
      style={{ backgroundColor: panel }}
      className={`tinted-paper aspect-square object-contain p-[4%] ${className ?? ""}`}
    />
  );
}
