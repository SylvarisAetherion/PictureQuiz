import Link from "next/link";
import { logout } from "@/app/admin/login/actions";

export function AdminNav({ email }: { email: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-navy-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/admin" className="font-extrabold tracking-tight">
          <span className="text-gold">QUIZ</span> Admin
        </Link>
        <nav className="flex flex-wrap gap-1 text-sm">
          <Link
            href="/admin"
            className="rounded-lg px-3 py-1.5 hover:bg-white/5"
          >
            Tổng quan
          </Link>
          <Link
            href="/admin/questions"
            className="rounded-lg px-3 py-1.5 hover:bg-white/5"
          >
            Nhìn hình đoán chữ
          </Link>
          <Link
            href="/admin/words"
            className="rounded-lg px-3 py-1.5 hover:bg-white/5"
          >
            Say the Word
          </Link>
          <Link
            href="/"
            target="_blank"
            className="rounded-lg px-3 py-1.5 hover:bg-white/5"
          >
            Chọn game ↗
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="hidden text-white/50 sm:inline">{email}</span>
          <form action={logout}>
            <button type="submit" className="btn-secondary px-3 py-1.5">
              Đăng xuất
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
