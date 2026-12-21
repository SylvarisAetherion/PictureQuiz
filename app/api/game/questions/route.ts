import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { imageUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Danh sách câu hỏi cho game kèm đáp án. */
export async function GET() {
  const adminSupabase = createAdminClient();
  const { data, error } = await adminSupabase
    .from("questions")
    .select("id, sort_order, difficulty, image_paths, answer")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Không tải được danh sách câu hỏi." },
      { status: 500 },
    );
  }

  const questions = (data ?? []).map((q: any) => ({
    id: q.id,
    sort_order: q.sort_order,
    difficulty: q.difficulty,
    image_urls: (q.image_paths || []).map(imageUrl),
    answer: q.answer,
  }));

  return NextResponse.json(
    { questions },
    { headers: { "Cache-Control": "no-store" } },
  );
}
