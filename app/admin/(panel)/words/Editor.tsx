"use client";
import { useState, useTransition } from "react";
import { changeWord } from "./actions";

type Word = {
  id: string;
  prompt: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
};
export default function Editor({ rows }: { rows: Word[] }) {
  const [edit, setEdit] = useState<Word | null>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [version, reset] = useState(0);
  function select(row: Word | null) {
    setEdit(row);
    reset((n) => n + 1);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function submit(form: FormData) {
    setMessage("");
    start(async () => {
      try {
        const error = await changeWord(form);
        if (error) {
          setMessage(error);
          return;
        }
        if (
          form.get("action") === "save" ||
          (form.get("action") === "delete" && form.get("id") === edit?.id)
        ) {
          select(null);
          setSearch("");
        }
        setMessage("Đã cập nhật danh sách.");
      } catch {
        setMessage("Không thể kết nối. Hãy thử lại.");
      }
    });
  }
  function quick(row: Word, action: "toggle" | "delete") {
    if (action === "delete" && !confirm("Xóa câu hỏi “" + row.prompt + "”?"))
      return;
    const f = new FormData();
    f.set("action", action);
    f.set("id", row.id);
    f.set("active", String(!row.is_active));
    submit(f);
  }
  const filtered = rows.filter((r) =>
    (r.prompt + " " + r.answer)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
      <div className="lg:sticky lg:top-24">
        <form
          key={version}
          className="card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <fieldset disabled={pending} className="space-y-4">
            <h2 className="text-xl font-bold">
              {edit ? "Sửa câu hỏi" : "Thêm câu hỏi"}
            </h2>
            <input type="hidden" name="action" value="save" />
            <input type="hidden" name="id" value={edit?.id ?? ""} />
            <label className="block">
              Câu hỏi
              <textarea
                className="input mt-2"
                name="prompt"
                defaultValue={edit?.prompt}
                required
                maxLength={240}
                rows={4}
              />
            </label>
            <label className="block">
              Đáp án
              <input
                className="input mt-2"
                name="answer"
                defaultValue={edit?.answer}
                required
                maxLength={100}
              />
            </label>
            <p className="text-sm text-white/60">
              Chữ đầu tiên của đáp án sẽ hiện làm gợi ý.
            </p>
            <label className="block">
              Thứ tự
              <input
                className="input mt-2"
                name="sort_order"
                type="number"
                required
                min={1}
                max={999999}
                defaultValue={
                  edit?.sort_order ?? (rows.at(-1)?.sort_order ?? 0) + 1
                }
              />
            </label>
            <label className="block">
              <input
                name="active"
                type="checkbox"
                defaultChecked={edit?.is_active ?? true}
              />{" "}
              Hiển thị trong game
            </label>
            <div className="flex gap-3">
              <button className="btn-primary">
                {edit ? "Lưu thay đổi" : "Thêm câu hỏi"}
              </button>
              {edit && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => select(null)}
                >
                  Hủy
                </button>
              )}
            </div>
          </fieldset>
        </form>
        <p role="status" className="mt-3 text-gold">
          {pending ? "Đang lưu…" : message}
        </p>
      </div>
      <section className="min-w-0 space-y-3">
        <p>
          {rows.filter((r) => r.is_active).length} / {rows.length} câu đang hiển
          thị
        </p>
        <input
          type="search"
          className="input"
          placeholder="Tìm câu hỏi hoặc đáp án"
          aria-label="Tìm câu hỏi hoặc đáp án"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!filtered.length && <p>Chưa có câu hỏi phù hợp.</p>}
        {filtered.map((r) => (
          <article className="card break-words p-5" key={r.id}>
            <p className="text-sm text-white/60">
              #{r.sort_order} · {r.is_active ? "Đang hiện" : "Đang ẩn"}
            </p>
            <h3 className="my-2 text-lg font-bold">{r.prompt}</h3>
            <p className="text-gold">{r.answer}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                disabled={pending}
                className="btn-secondary"
                onClick={() => select(r)}
              >
                Sửa
              </button>
              <button
                disabled={pending || edit?.id === r.id}
                className="btn-secondary"
                onClick={() => quick(r, "toggle")}
              >
                {r.is_active ? "Ẩn" : "Hiện"}
              </button>
              <button
                disabled={pending}
                className="btn-danger"
                onClick={() => quick(r, "delete")}
              >
                Xóa
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
