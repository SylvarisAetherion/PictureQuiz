import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="card w-full max-w-sm p-8">
        <p className="text-xs font-semibold tracking-widest text-gold">
          TF GAME SHOW
        </p>
        <h1 className="mt-1 text-2xl font-extrabold">Đăng nhập</h1>
        {error === "forbidden" && (
          <p className="mt-4 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
            Tài khoản này không có quyền truy cập khu vực này.
          </p>
        )}
        <LoginForm />
        <Link
          href="/"
          className="mt-6 block text-center text-sm text-white/50 hover:text-white"
        >
          ← Về trang chủ
        </Link>
      </div>
    </main>
  );
}
