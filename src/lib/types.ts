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
export type GarnishId = "lemon" | "lime" | "orange" | "cherry" | "pineapple" | "coffee-beans";

export type Visual = {
  glass: GlassId;
  colors: string[]; // 위에서 아래 순서
  ice: "cubes" | "crushed" | "none";
  topping: "fizz" | "foam" | "none";
  backdrop: string; // 그림 뒤에 붙이는 색종이 색
};

export type Recipe = {
  id: string;
  nameKo: string;
  nameEn: string;
  ingredients: { typeId: string; ml: number; topUp?: boolean }[];
  garnish: GarnishId[];
  method: "build" | "shake" | "stir";
  steps: string[];
  taste: { sweet: number; sour: number; bitter: number; tags: string[] };
  origin?: string;
  originVerified: boolean;
  bartenderNote: string;
  difficulty: 1 | 2 | 3;
  reviewed: boolean; // 호스트가 맛과 문구를 검수했는지
  visual: Visual;
};
