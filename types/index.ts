export type Difficulty = "easy" | "medium" | "hard";

export type Question = {
  id: string;
  answer: string;
  image_paths: string[];
  sort_order: number;
  difficulty: Difficulty;
  tags: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/** Dữ liệu công khai cho màn hình game (không có đáp án). */
export type GameQuestion = {
  id: string;
  sort_order: number;
  difficulty: Difficulty;
  image_urls: string[];
  answer?: string;
};
