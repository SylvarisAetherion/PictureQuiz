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

export type LuckyDrawSession = {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
};

export type LuckyDrawParticipant = {
  id: string;
  session_id: string;
  full_name: string;
  employee_code?: string;
  department?: string;
  short_name?: string;
  status: "eligible" | "won" | "excluded";
  created_at: string;
};

export type LuckyDrawHistory = {
  id: string;
  session_id: string;
  participant_id: string;
  prize_name: string;
  drawn_at: string;
  winner_name: string;
  winner_department?: string;
};
