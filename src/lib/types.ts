// 재료와 레시피 데이터의 모양을 정의하는 타입
export type IngredientType = {
  id: string;
  nameKo: string;
  category: string;
  aliases: string[];
  defaultAbv: number;
  allergens: string[];
  isStaple: boolean;
  derivedFrom?: string[];
};

export type GlassId = "highball" | "rocks" | "hurricane" | "coupe" | "martini";
export type GarnishId = "lemon" | "lime" | "orange" | "cherry" | "pineapple" | "mint" | "coffee-beans";

// tools/render가 칵테일 그림을 만들 때 쓰는 값
export type Visual = {
  glass: GlassId;
  colors: string[]; // 위에서 아래 순서
  ice: "cubes" | "crushed" | "none";
  topping: "fizz" | "foam" | "none";
  clarity: number; // 술의 투명한 정도. 0 불투명 ~ 1 맑음
};

// 칵테일이 아니라 병째 고르는 위스키 단품
export type Whisky = {
  id: string;
  nameKo: string;
  kind: string; // "일본 싱글몰트"
  abv: number; // 병에 적힌 도수
  pour: "gold" | "amber" | "mahogany"; // 잔 그림의 술 색 (public/drinks/whisky-*.webp)
  tags: string[];
  description: string;
  bartenderNote: string;
  reviewed: boolean;
};

// 호스트가 메뉴판에서 고칠 수 있는 값
export type MenuEdit = Partial<Pick<Recipe, "description" | "bartenderNote" | "origin" | "taste">>;

export type Recipe = {
  id: string;
  nameKo: string;
  nameEn: string;
  ingredients: { typeId: string; ml: number; amountText?: string; topUp?: boolean; optional?: boolean; substitutes?: string[] }[];
  garnish: GarnishId[];
  method: "build" | "shake" | "stir";
  steps: string[];
  taste: { sweet: number; sour: number; bitter: number; tags: string[] };
  description: string; // 메뉴판의 맛 설명. 주재료를 나열하고 직관적인 맛 하나로 끝낸다
  origin?: string;
  originVerified: boolean;
  bartenderNote: string;
  difficulty: 1 | 2 | 3;
  reviewed: boolean; // 호스트가 맛과 문구를 검수했는지
  visual: Visual;
};
