"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/auth/require-admin";
import { questionSchema } from "@/lib/validations/question";
import { IMAGE_PATH_REGEX, STORAGE_BUCKET } from "@/lib/utils";

export type ActionResult = { ok: true } | { ok: false; error: string };

const UNAUTHORIZED: ActionResult = {
  ok: false,
  error: "Phiên đăng nhập đã hết hạn hoặc bạn không có quyền.",
};

function revalidateAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/game");
}

/**
 * Tạo / cập nhật câu hỏi. Ảnh đã được trình duyệt upload thẳng lên Storage
 * (tránh giới hạn 4.5 MB request body của Vercel); ở đây chỉ nhận image_paths.
 */
export async function saveQuestion(formData: FormData): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return UNAUTHORIZED;
  const { supabase } = admin;

  const id = String(formData.get("id") ?? "");

  const parsed = questionSchema.safeParse({
    answer: String(formData.get("answer") ?? ""),
    image_paths: formData.getAll("image_paths").map(String),
    difficulty: String(formData.get("difficulty") ?? "medium"),
    sort_order: String(formData.get("sort_order") ?? ""),
    tags: String(formData.get("tags") ?? ""),
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }
  const input = parsed.data;

  if (id) {
    const { data: existing, error: findError } = await supabase
      .from("questions")
      .select("image_paths, sort_order")
      .eq("id", id)
      .maybeSingle();

    if (findError || !existing) {
      return { ok: false, error: "Không tìm thấy câu hỏi." };
    }

    const { error } = await supabase
      .from("questions")
      .update({
        answer: input.answer,
        image_paths: input.image_paths,
        difficulty: input.difficulty,
        tags: input.tags,
        is_active: input.is_active,
        sort_order: input.sort_order ?? existing.sort_order,
      })
      .eq("id", id);

    if (error) return { ok: false, error: `Không lưu được: ${error.message}` };

    // Xóa những ảnh không còn sử dụng trong danh sách mới.
    const toRemove = existing.image_paths.filter((p: string) => !input.image_paths.includes(p));
    if (toRemove.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(toRemove);
    }
  } else {
    let sortOrder = input.sort_order;
    if (sortOrder === null) {
      const { data: last } = await supabase
        .from("questions")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      sortOrder = (last?.sort_order ?? 0) + 1;
    }

    const { error } = await supabase.from("questions").insert({
      answer: input.answer,
      image_paths: input.image_paths,
      difficulty: input.difficulty,
      tags: input.tags,
      is_active: input.is_active,
      sort_order: sortOrder,
    });

    if (error) return { ok: false, error: `Không lưu được: ${error.message}` };
  }

  revalidateAll();
  return { ok: true };
}

export async function deleteQuestion(id: string): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return UNAUTHORIZED;
  const { supabase } = admin;

  const { data: existing } = await supabase
    .from("questions")
    .select("image_paths")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { ok: false, error: "Không tìm thấy câu hỏi." };

  const { error } = await supabase.from("questions").delete().eq("id", id);
  if (error) return { ok: false, error: `Không xóa được: ${error.message}` };

  if (existing.image_paths && existing.image_paths.length > 0) {
    const validPaths = existing.image_paths.filter((p: string) => IMAGE_PATH_REGEX.test(p));
    if (validPaths.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(validPaths);
    }
  }

  revalidateAll();
  return { ok: true };
}

export async function toggleActive(id: string, next: boolean): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return UNAUTHORIZED;

  const { error } = await admin.supabase
    .from("questions")
    .update({ is_active: next })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true };
}

/** Đổi chỗ câu hỏi với câu liền trước / liền sau rồi đánh lại số thứ tự 1..n. */
export async function moveQuestion(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return UNAUTHORIZED;
  const { supabase } = admin;

  const { data, error } = await supabase
    .from("questions")
    .select("id")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !data) return { ok: false, error: "Không tải được danh sách." };

  const ids = data.map((r) => r.id);
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;

  if (index === -1 || target < 0 || target >= ids.length) return { ok: true };

  [ids[index], ids[target]] = [ids[target], ids[index]];

  const { error: rpcError } = await supabase.rpc("reorder_questions", { ids });
  if (rpcError) return { ok: false, error: rpcError.message };

  revalidateAll();
  return { ok: true };
}
