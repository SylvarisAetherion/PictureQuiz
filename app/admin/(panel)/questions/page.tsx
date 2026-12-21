import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { RowActions } from "@/components/questions/RowActions";
import {
  DIFFICULTY_LABEL,
  DIFFICULTY_STYLE,
  imageUrl,
} from "@/lib/utils";
import type { Difficulty, Question } from "@/types";

type SearchParams = {
  q?: string;
  difficulty?: string;
  status?: string;
  saved?: string;
};

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();

  const q = (sp.q ?? "").trim();
  const difficulty = ["easy", "medium", "hard"].includes(sp.difficulty ?? "")
    ? (sp.difficulty as Difficulty)
    : "";
  const status = sp.status === "active" || sp.status === "hidden" ? sp.status : "";
  const filtering = Boolean(q || difficulty || status);

  let query = supabase
    .from("questions")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (q) {
    // Bỏ ký tự đặc biệt của pattern ilike để tìm theo nghĩa đen.
    const safe = q.replace(/[%_\\]/g, (c) => `\\${c}`);
    query = query.ilike("answer", `%${safe}%`);
  }
  if (difficulty) query = query.eq("difficulty", difficulty);
  if (status) query = query.eq("is_active", status === "active");

  const { data, error } = await query;
  const questions = (data ?? []) as Question[];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Câu hỏi</h1>
        <Link href="/admin/questions/new" className="btn-primary">
          + Tạo câu hỏi
        </Link>
      </div>

      {sp.saved && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300"
        >
          Đã lưu câu hỏi thành công.
        </p>
      )}

      <form className="card mt-6 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto]" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Tìm theo đáp án…"
          className="input"
          aria-label="Tìm theo đáp án"
        />
        <select name="difficulty" defaultValue={difficulty} className="input" aria-label="Độ khó">
          <option value="">Mọi độ khó</option>
          <option value="easy">Dễ</option>
          <option value="medium">Vừa</option>
          <option value="hard">Khó</option>
        </select>
        <select name="status" defaultValue={status} className="input" aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          <option value="active">Đang sử dụng</option>
          <option value="hidden">Đang ẩn</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-secondary">
            Lọc
          </button>
          {filtering && (
            <Link href="/admin/questions" className="btn-secondary">
              Xóa lọc
            </Link>
          )}
        </div>
      </form>

      {error && (
        <p className="mt-6 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
          Không tải được danh sách: {error.message}
        </p>
      )}

      {!error && questions.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          <p className="text-lg font-semibold">
            {filtering ? "Không có câu hỏi phù hợp" : "Chưa có câu hỏi nào"}
          </p>
          {!filtering && (
            <Link href="/admin/questions/new" className="btn-primary mt-5">
              + Tạo câu hỏi đầu tiên
            </Link>
          )}
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/10 text-white/50">
              <tr>
                <th className="px-4 py-3 font-medium">Ảnh</th>
                <th className="px-4 py-3 font-medium">Đáp án</th>
                <th className="px-4 py-3 font-medium">Độ khó</th>
                <th className="px-4 py-3 font-medium">Thứ tự</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {questions.map((item, i) => (
                <tr key={item.id} className={item.is_active ? "" : "opacity-60"}>
                  <td className="px-4 py-3">
                    <div className="relative h-14 w-20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl(item.image_paths[0])}
                        alt=""
                        loading="lazy"
                        className="h-full w-full rounded-lg bg-navy-800 object-cover"
                      />
                      {item.image_paths.length > 1 && (
                        <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-navy-950 ring-2 ring-navy-900">
                          {item.image_paths.length}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{item.answer}</p>
                    {item.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-white/5 px-1.5 py-0.5 text-xs text-white/60"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${DIFFICULTY_STYLE[item.difficulty]}`}
                    >
                      {DIFFICULTY_LABEL[item.difficulty]}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{item.sort_order}</td>
                  <td className="px-4 py-3">
                    {item.is_active ? "Đang sử dụng" : "Đang ẩn"}
                  </td>
                  <td className="px-4 py-3">
                    <RowActions
                      id={item.id}
                      isActive={item.is_active}
                      canReorder={!filtering}
                      isFirst={i === 0}
                      isLast={i === questions.length - 1}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtering && questions.length > 0 && (
        <p className="mt-3 text-xs text-white/40">
          Nút đổi thứ tự chỉ hiện khi không dùng bộ lọc.
        </p>
      )}
    </div>
  );
}
