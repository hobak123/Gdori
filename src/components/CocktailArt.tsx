// 미리 만들어 둔 칵테일 그림을 보여 주는 컴포넌트 (그림은 tools/render로 제작)
export default function CocktailArt({ id, name, eager, className }: {
  id: string;
  name: string;
  eager?: boolean; // 화면에 바로 보이는 그림이면 먼저 불러온다
  className?: string;
}) {
  return (
    <img
      src={`/drinks/${id}.webp`}
      alt={`${name} 그림`}
      width={600}
      height={720}
      loading={eager ? "eager" : "lazy"}
      className={className}
    />
  );
}
