import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/utils";
import type { GameQuestion } from "@/types";

export const dynamic = "force-dynamic";

/** Danh sách câu hỏi cho game: chỉ id, thứ tự, độ khó, ảnh. KHÔNG có đáp án. */
export async function GET() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("game_questions")
    .select("id, sort_order, difficulty, image_paths")
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Không tải được danh sách câu hỏi." },
      { status: 500 },
    );
  }

  const questions: GameQuestion[] = (data ?? []).map((q) => ({
    id: q.id,
    sort_order: q.sort_order,
    difficulty: q.difficulty,
    image_urls: (q.image_paths as string[]).map(imageUrl),
  }));

  return NextResponse.json(
    { questions },
    { headers: { "Cache-Control": "no-store" } },
  );
}
