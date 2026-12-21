import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="card p-5">
      <p className="text-sm text-white/60">{label}</p>
      <p className={`mt-2 text-4xl font-extrabold ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("questions")
    .select("difficulty, is_active");

  const rows = data ?? [];
  const active = rows.filter((r) => r.is_active);
  const count = (d: string) => active.filter((r) => r.difficulty === d).length;

  return (
    <div>
      <div className="card mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
        <h2 className="text-xl font-bold">01 · Say the Word</h2>
        <Link href="/admin/words" className="btn-primary">
          Quản lý câu hỏi và đáp án
        </Link>
      </div>

      <div className="card mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex flex-col">
          <h2 className="text-xl font-bold">03 · Lucky Draw</h2>
          <p className="text-sm text-white/60">Đường đua hợp đồng</p>
        </div>
        <Link href="/admin/lucky-draw" className="btn-primary">
          Quản lý danh sách và phiên
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">02 · Nhìn hình đoán chữ</h1>
        <div className="flex gap-2">
          <Link href="/admin/questions" className="btn-secondary">
            Danh sách câu hỏi
          </Link>
          <Link href="/admin/questions/new" className="btn-primary">
            + Tạo câu hỏi
          </Link>
        </div>
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
          Không tải được số liệu: {error.message}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Đang hoạt động" value={active.length} tone="text-gold" />
        <Stat label="Câu dễ" value={count("easy")} tone="text-emerald-300" />
        <Stat label="Câu vừa" value={count("medium")} tone="text-amber-300" />
        <Stat label="Câu khó" value={count("hard")} tone="text-rose-300" />
        <Stat label="Đang ẩn" value={rows.length - active.length} />
      </div>

      {rows.length === 0 && !error && (
        <div className="card mt-8 p-10 text-center">
          <p className="text-lg font-semibold">Chưa có câu hỏi nào</p>
          <p className="mt-1 text-white/60">
            Tạo câu hỏi đầu tiên để bắt đầu trò chơi.
          </p>
          <Link href="/admin/questions/new" className="btn-primary mt-5">
            + Tạo câu hỏi
          </Link>
        </div>
      )}
    </div>
  );
}
