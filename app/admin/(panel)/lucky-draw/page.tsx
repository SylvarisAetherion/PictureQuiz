import { requireAdmin } from "@/lib/auth/require-admin";
import Link from "next/link";

export default async function LuckyDrawAdminPage() {
  const { supabase } = await requireAdmin();

  const { data: sessions } = await supabase
    .from("lucky_draw_sessions")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Lucky Draw Sessions</h1>
        <Link href="/admin/lucky-draw/new" className="btn-primary">
          + Tạo phiên mới
        </Link>
      </div>

      <div className="grid gap-4">
        {sessions?.map((session) => (
          <div key={session.id} className="card flex items-center justify-between p-5">
            <div>
              <h2 className="text-xl font-bold">{session.name}</h2>
              <p className="text-sm text-white/60">
                Tạo ngày {new Date(session.created_at).toLocaleDateString("vi-VN")}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/admin/lucky-draw/${session.id}`} className="btn-secondary">
                Quản lý danh sách
              </Link>
              <Link href={`/game/lucky-draw?session=${session.id}`} className="btn-primary">
                Mở điều khiển
              </Link>
            </div>
          </div>
        ))}
        {(!sessions || sessions.length === 0) && (
          <div className="card p-10 text-center">
            <p className="text-white/60">Chưa có phiên nào. Hãy tạo phiên đầu tiên.</p>
          </div>
        )}
      </div>
    </div>
  );
}
