import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Chỉ trả đáp án của đúng một câu khi người quản trò bấm "Hiện đáp án".
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!UUID.test(id)) {
    return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminSupabase = createAdminClient();
  const { data: profile } = await adminSupabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin" && profile?.role !== "user") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabase.rpc("get_question_answer", {
    q_id: id,
  });

  if (error) {
    return NextResponse.json(
      { error: "Không lấy được đáp án." },
      { status: 500 },
    );
  }
  if (data === null || data === undefined) {
    return NextResponse.json(
      { error: "Không tìm thấy câu hỏi." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { answer: data as string },
    { headers: { "Cache-Control": "no-store" } },
  );
}
