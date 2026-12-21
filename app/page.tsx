import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logout } from "./admin/login/actions";

const games = [
  {
    name: "Say the Word",
    href: "/game/words",
    description: "Đoán câu trả lời chuẩn công sở từ một chữ cái.",
    icon: "T___",
  },
  {
    name: "Nhìn hình đoán chữ",
    href: "/game",
    description: "Ghép các manh mối trong ảnh để tìm từ khóa.",
    icon: "▧ + ▧",
  },
  {
    name: "Lucky Draw",
    href: "/game/lucky-draw",
    description: "Ai sẽ mang hợp đồng về đích đầu tiên?",
    icon: "🏃‍♂️",
  },
];

export default async function HomePage() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  const profile = user
    ? (
        await createAdminClient()
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle()
      ).data
    : null;
  const canPlay = profile?.role === "admin" || profile?.role === "user";
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="font-bold tracking-widest text-gold">
          TF / YEAR END PARTY
        </span>
        {user && (
          <div className="flex gap-3">
            {profile?.role === "admin" && (
              <Link className="btn-secondary" href="/admin">
                Quản trị
              </Link>
            )}
            <form action={logout}>
              <button className="btn-secondary">Đăng xuất</button>
            </form>
          </div>
        )}
      </div>
      <h1 className="mb-8 mt-12 text-4xl font-extrabold tracking-tight sm:text-6xl">
        {canPlay ? "Chọn trò chơi" : "Game Show"}
      </h1>
      <div className="grid gap-5 md:grid-cols-2">
        {games.map((game, i) => (
          <Link
            key={game.href}
            href={canPlay ? game.href : "/admin/login"}
            className="card group flex flex-col p-7 transition hover:-translate-y-1 hover:ring-neon focus-visible:ring-neon"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold tracking-widest text-white/60">
                GAME 0{i + 1}
              </span>
              <span
                aria-hidden
                className={
                  i ? "text-3xl text-neon" : "text-3xl font-bold text-gold"
                }
              >
                {game.icon}
              </span>
            </div>
            <h2 className="mb-3 mt-12 text-3xl font-extrabold">{game.name}</h2>
            <p className="mb-8 text-white/70">{game.description}</p>
            <span
              className={
                i
                  ? "mt-auto font-bold text-neon"
                  : "mt-auto font-bold text-gold"
              }
            >
              {canPlay ? "Vào chơi" : "Đăng nhập để chơi"} →
            </span>
          </Link>
        ))}
      </div>
      {user && !canPlay && (
        <p role="alert">
          Không xác định được quyền tài khoản. Vui lòng đăng nhập lại.
        </p>
      )}
    </main>
  );
}
