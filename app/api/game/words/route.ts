import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const db = createAdminClient();
  const options = { headers: { "Cache-Control": "private, no-store" } };
  const { data, error } = await db
    .from("word_questions")
    .select("id, prompt, hint, sort_order, answer")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) return new Response(null, { status: 500 });
  return Response.json({ questions: data }, options);
}
