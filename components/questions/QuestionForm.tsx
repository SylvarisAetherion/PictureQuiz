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

type FileItem = {
  id: string;
  file: File | null;
  path: string | null;
  preview: string | null;
};

export function QuestionForm({ initial }: { initial?: Question }) {
  const router = useRouter();
  const [items, setItems] = useState<FileItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (initial) {
      setItems(
        initial.image_paths.map((p) => ({
          id: crypto.randomUUID(),
          file: null,
          path: p,
          preview: imageUrl(p),
        }))
      );
    } else {
      setItems([]);
    }
  }, [initial]);

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setError(null);

    const newItems: FileItem[] = [];
    for (const f of files) {
      if (!ALLOWED_IMAGE_TYPES[f.type]) {
        setError(`Loại file ${f.type} không được hỗ trợ.`);
        continue;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        setError(`File ${f.name} vượt quá 5 MB.`);
        continue;
      }
      newItems.push({
        id: crypto.randomUUID(),
        file: f,
        path: null,
        preview: URL.createObjectURL(f),
      });
    }

    setItems((prev) => [...prev, ...newItems]);
    e.target.value = "";
  }

  function removeItem(id: string) {
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item?.file && item.preview) {
        URL.revokeObjectURL(item.preview);
      }
      return prev.filter((i) => i.id !== id);
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const fd = new FormData(e.currentTarget);
    if (!String(fd.get("answer") ?? "").trim()) {
      setError("Vui lòng nhập đáp án.");
      return;
    }
    if (items.length === 0) {
      setError("Vui lòng chọn ít nhất 1 ảnh cho câu hỏi.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    const uploadedPaths: string[] = [];

    try {
      const finalPaths: string[] = [];

      for (const item of items) {
        if (item.path) {
          finalPaths.push(item.path);
        } else if (item.file) {
          const ext = ALLOWED_IMAGE_TYPES[item.file.type];
          const uploadedPath = `${crypto.randomUUID()}.${ext}`;
          const { error: upError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(uploadedPath, item.file, {
              contentType: item.file.type,
              upsert: false,
              cacheControl: "31536000",
            });
          if (upError) {
            throw new Error(`Upload ảnh thất bại: ${upError.message}`);
          }
          uploadedPaths.push(uploadedPath);
          finalPaths.push(uploadedPath);
        }
      }

      finalPaths.forEach((p) => fd.append("image_paths", p));
      if (initial) fd.set("id", initial.id);

      const res = await saveQuestion(fd);
      if (!res.ok) throw new Error(res.error);

      router.push("/admin/questions?saved=1");
      router.refresh();
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(uploadedPaths);
      }
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
      setPending(false);
    }
  }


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

      <div className="space-y-4">
        <label className="label">
          Hình ảnh <span className="text-rose-400">*</span>
        </label>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-square overflow-hidden rounded-xl bg-navy-950 ring-1 ring-white/10"
            >
              {item.preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.preview}
                  alt="Xem trước"
                  className="h-full w-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                &times;
              </button>
            </div>
          ))}
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/10 bg-navy-900/50 hover:bg-navy-900">
            <span className="text-2xl text-white/40">+</span>
            <span className="text-xs text-white/40 text-center px-2">Thêm ảnh</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={onPickFiles}
              className="hidden"
            />
          </label>
        </div>
        <p className="text-xs text-white/40">
          JPG, PNG hoặc WEBP, tối đa 5 MB mỗi ảnh. Bạn có thể chọn nhiều ảnh.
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
