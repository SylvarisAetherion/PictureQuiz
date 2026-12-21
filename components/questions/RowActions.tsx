"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteQuestion,
  moveQuestion,
  toggleActive,
  type ActionResult,
} from "@/app/admin/(panel)/questions/actions";

export function RowActions({
  id,
  isActive,
  canReorder,
  isFirst,
  isLast,
}: {
  id: string;
  isActive: boolean;
  canReorder: boolean;
  isFirst: boolean;
  isLast: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {canReorder && (
          <>
            <button
              type="button"
              aria-label="Chuyển lên"
              title="Chuyển lên"
              disabled={pending || isFirst}
              onClick={() => run(() => moveQuestion(id, "up"))}
              className="btn-secondary px-2.5 py-1.5"
            >
              ↑
            </button>
            <button
              type="button"
              aria-label="Chuyển xuống"
              title="Chuyển xuống"
              disabled={pending || isLast}
              onClick={() => run(() => moveQuestion(id, "down"))}
              className="btn-secondary px-2.5 py-1.5"
            >
              ↓
            </button>
          </>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => toggleActive(id, !isActive))}
          className="btn-secondary px-3 py-1.5"
        >
          {isActive ? "Ẩn" : "Hiện"}
        </button>
        <Link href={`/admin/questions/${id}`} className="btn-secondary px-3 py-1.5">
          Sửa
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(
                "Xóa câu hỏi này? Ảnh liên quan cũng sẽ bị xóa và không thể khôi phục.",
              )
            ) {
              run(() => deleteQuestion(id));
            }
          }}
          className="btn-danger px-3 py-1.5"
        >
          Xóa
        </button>
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
