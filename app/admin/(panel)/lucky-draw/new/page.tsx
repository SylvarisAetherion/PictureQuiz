"use client";

import { createSession } from "../actions";
import Link from "next/link";
import { useActionState } from "react";

export default function NewSessionPage() {
  const [state, action, pending] = useActionState(createSession, undefined);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Tạo phiên mới</h1>
        <Link href="/admin/lucky-draw" className="text-white/60 hover:text-white">
          Hủy
        </Link>
      </div>

      <form action={action} className="card p-6 space-y-6">
        <div>
          <label htmlFor="name" className="mb-2 block text-sm font-medium">
            Tên phiên (ví dụ: Year End Party 2024)
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            placeholder="Nhập tên phiên..."
            className="input w-full"
            autoFocus
          />
        </div>

        {state?.error && (
          <p role="alert" className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-primary w-full py-4 text-lg">
          {pending ? "Đang tạo…" : "Tạo và tiếp tục →"}
        </button>
      </form>
    </div>
  );
}
