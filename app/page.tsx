import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const adminSupabase = createAdminClient();
    const { data: profile } = await adminSupabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    isAdmin = profile?.role === "admin";
    const canPlay = profile?.role === "admin" || profile?.role === "user";
    
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 rounded-full bg-gold/10 px-4 py-1 text-sm font-semibold tracking-widest text-gold ring-1 ring-gold/30">
          GAME SHOW
        </p>
        <h1 className="text-5xl font-extrabold leading-tight tracking-tight sm:text-7xl">
          NHÌN HÌNH
          <br />
          <span className="bg-gradient-to-r from-gold to-neon bg-clip-text text-transparent">
            ĐOÁN CHỮ
          </span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-white/60">
          Chọn câu hỏi, chiếu hình thật lớn và hé lộ đáp án đúng lúc.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          {canPlay && (
            <Link href="/game" className="btn-primary px-8 py-4 text-lg">
              Vào chơi
            </Link>
          )}
          <Link href="/admin" className="btn-secondary px-8 py-4 text-lg">
            Quản trị
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
      <p className="mb-4 rounded-full bg-gold/10 px-4 py-1 text-sm font-semibold tracking-widest text-gold ring-1 ring-gold/30">
        GAME SHOW
      </p>
      <h1 className="text-5xl font-extrabold leading-tight tracking-tight sm:text-7xl">
        NHÌN HÌNH
        <br />
        <span className="bg-gradient-to-r from-gold to-neon bg-clip-text text-transparent">
          ĐOÁN CHỮ
        </span>
      </h1>
      <p className="mt-6 max-w-md text-lg text-white/60">
        Chọn câu hỏi, chiếu hình thật lớn và hé lộ đáp án đúng lúc.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/admin/login" className="btn-primary px-8 py-4 text-lg">
          Đăng nhập
        </Link>
        <Link href="/admin" className="btn-secondary px-8 py-4 text-lg">
          Quản trị
        </Link>
      </div>
    </main>
  );
}
