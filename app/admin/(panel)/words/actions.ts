"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/auth/require-admin";

const id = z.string().uuid();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("delete"), id }),
  z.object({
    action: z.literal("toggle"),
    id,
    active: z.enum(["true", "false"]),
  }),
  z.object({
    action: z.literal("save"),
    id: id.or(z.literal("")),
    prompt: z.string().trim().min(1).max(240),
    answer: z.string().trim().min(1).max(100),
    sort_order: z.coerce.number().int().min(1).max(999999),
    active: z.literal("on").optional(),
  }),
]);
export async function changeWord(form: FormData) {
  const admin = await getAdminOrNull();
  if (!admin) return "Vui lòng đăng nhập lại bằng tài khoản quản trị.";
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Kiểm tra lại câu hỏi, đáp án và thứ tự.";
  const v = parsed.data;
  const table = admin.supabase.from("word_questions");
  function mutation() {
    if (v.action === "delete") return table.delete().eq("id", v.id);
    if (v.action === "toggle")
      return table.update({ is_active: v.active === "true" }).eq("id", v.id);
    const values = {
      prompt: v.prompt,
      answer: v.answer.normalize("NFC"),
      sort_order: v.sort_order,
      is_active: !!v.active,
    };
    return v.id ? table.update(values).eq("id", v.id) : table.insert(values);
  }
  const { error } = await mutation().select("id").single();
  if (error)
    return "Không thể lưu thay đổi. Hãy kiểm tra kết nối và tải lại danh sách.";
  revalidatePath("/admin/words");
  return null;
}
