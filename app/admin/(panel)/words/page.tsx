import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import Editor from "./Editor";
export default async function Words() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("word_questions")
    .select("id,prompt,answer,sort_order,is_active")
    .order("sort_order")
    .order("created_at")
    .order("id");
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Say the Word</h1>
        <Link href="/game/words" target="_blank" className="btn-secondary">
          Mở trò chơi ↗
        </Link>
      </header>
      {error ? (
        <p role="alert">
          Không tải được câu hỏi. Kiểm tra kết nối và migration
          0004_word_questions.sql.
        </p>
      ) : (
        <Editor rows={data} />
      )}
    </>
  );
}
