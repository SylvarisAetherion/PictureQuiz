"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { saveQuestion } from "@/app/admin/(panel)/questions/actions";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  STORAGE_BUCKET,
  imageUrl,
} from "@/lib/utils";
import type { Question } from "@/types";

export function QuestionForm({ initial }: { initial?: Question }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const currentUrl = initial ? imageUrl(initial.image_path) : null;

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setError(null);
    if (!f) {
      setFile(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES[f.type]) {
      setError("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.");
      e.target.value = "";
      setFile(null);
      return;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      setError("Ảnh tối đa 5 MB.");
      e.target.value = "";
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const fd = new FormData(e.currentTarget);
    if (!String(fd.get("answer") ?? "").trim()) {
      setError("Vui lòng nhập đáp án.");
      return;
    }
    if (!file && !initial) {
      setError("Vui lòng chọn ảnh cho câu hỏi.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    let uploadedPath: string | null = null;
    let imagePath = initial?.image_path ?? "";

    try {
      if (file) {
        const ext = ALLOWED_IMAGE_TYPES[file.type];
        uploadedPath = `${crypto.randomUUID()}.${ext}`;
        const { error: upError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(uploadedPath, file, {
            contentType: file.type,
            upsert: false,
            cacheControl: "31536000",
          });
        if (upError) {
          uploadedPath = null;
          throw new Error(`Upload ảnh thất bại: ${upError.message}`);
        }
        imagePath = uploadedPath;
      }

      fd.set("image_path", imagePath);
      if (initial) fd.set("id", initial.id);

      const res = await saveQuestion(fd);
      if (!res.ok) throw new Error(res.error);

      router.push("/admin/questions?saved=1");
      router.refresh();
    } catch (err) {
      // Lưu lỗi: dọn ảnh vừa upload để không để lại file rác.
      if (uploadedPath) {
        await supabase.storage.from(STORAGE_BUCKET).remove([uploadedPath]);
      }
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
      setPending(false);
    }
  }

  const shownImage = preview ?? currentUrl;

  return (
    <form onSubmit={onSubmit} className="card grid gap-8 p-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <label htmlFor="answer" className="label">
            Đáp án <span className="text-rose-400">*</span>
          </label>
          <input
            id="answer"
            name="answer"
            required
            maxLength={200}
            defaultValue={initial?.answer}
            className="input"
            placeholder="VD: Mèo béo"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="difficulty" className="label">
              Độ khó
            </label>
            <select
              id="difficulty"
              name="difficulty"
              defaultValue={initial?.difficulty ?? "medium"}
              className="input"
            >
              <option value="easy">Dễ</option>
              <option value="medium">Vừa</option>
              <option value="hard">Khó</option>
            </select>
          </div>
          <div>
            <label htmlFor="sort_order" className="label">
              Thứ tự
            </label>
            <input
              id="sort_order"
              name="sort_order"
              type="number"
              min={0}
              step={1}
              defaultValue={initial?.sort_order}
              placeholder="Tự động"
              className="input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="tags" className="label">
            Tag <span className="text-white/40">(phân cách bằng dấu phẩy)</span>
          </label>
          <input
            id="tags"
            name="tags"
            defaultValue={initial?.tags.join(", ")}
            className="input"
            placeholder="động vật, thành ngữ"
          />
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={initial?.is_active ?? true}
            className="h-5 w-5 rounded accent-amber-400"
          />
          Đang sử dụng (hiện trong game)
        </label>
      </div>

      <div className="space-y-3">
        <label htmlFor="image" className="label">
          Hình ảnh {!initial && <span className="text-rose-400">*</span>}
        </label>
        <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-navy-950 ring-1 ring-white/10">
          {shownImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shownImage} alt="Xem trước ảnh" className="h-full w-full object-contain" />
          ) : (
            <span className="text-sm text-white/40">Chưa chọn ảnh</span>
          )}
        </div>
        <input
          id="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPickFile}
          className="block w-full text-sm text-white/70 file:mr-4 file:rounded-lg file:border-0 file:bg-navy-700 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-navy-800"
        />
        <p className="text-xs text-white/40">
          JPG, PNG hoặc WEBP, tối đa 5 MB.
          {initial && " Bỏ trống để giữ ảnh hiện tại."}
        </p>
      </div>

      <div className="lg:col-span-2">
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? "Đang lưu…" : initial ? "Lưu thay đổi" : "Tạo câu hỏi"}
          </button>
          <Link href="/admin/questions" className="btn-secondary">
            Hủy
          </Link>
        </div>
      </div>
    </form>
  );
}
