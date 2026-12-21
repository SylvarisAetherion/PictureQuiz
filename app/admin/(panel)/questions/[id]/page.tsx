import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { QuestionForm } from "@/components/questions/QuestionForm";
import type { Question } from "@/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("questions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold">Sửa câu hỏi</h1>
      <QuestionForm initial={data as Question} />
    </div>
  );
}
