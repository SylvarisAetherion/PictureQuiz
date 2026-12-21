"use client";

import { useState } from "react";
import type { LuckyDrawParticipant } from "@/types";
import { createClient } from "@/lib/supabase/client";

export function ParticipantManager({
  sessionId,
  initialParticipants,
}: {
  sessionId: string;
  initialParticipants: LuckyDrawParticipant[];
}) {
  const [participants, setParticipants] = useState(initialParticipants);
  const [importing, setImporting] = useState(false);
  const [input, setInput] = useState("");
  const supabase = createClient();

  const addParticipants = async (names: string[]) => {
    const newItems = names
      .map((n) => n.trim())
      .filter((n) => n.length > 0)
      .map((name) => ({
        session_id: sessionId,
        full_name: name,
        status: "eligible" as const,
      }));

    if (newItems.length === 0) return;

    const { data, error } = await supabase
      .from("lucky_draw_participants")
      .insert(newItems)
      .select();

    if (error) {
      alert("Lỗi: " + error.message);
    } else if (data) {
      setParticipants((prev) => [...data, ...prev]);
    }
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const lines = input.split("\n").filter((l) => l.trim());
    addParticipants(lines);
    setInput("");
  };

  const deleteParticipant = async (id: string) => {
    if (!confirm("Xóa người này?")) return;
    const { error } = await supabase
      .from("lucky_draw_participants")
      .delete()
      .eq("id", id);
    if (error) {
      alert(error.message);
    } else {
      setParticipants((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const clearAll = async () => {
    if (!confirm("Xóa TẤT CẢ người tham gia trong phiên này?")) return;
    const { error } = await supabase
      .from("lucky_draw_participants")
      .delete()
      .eq("session_id", sessionId);
    if (error) {
      alert(error.message);
    } else {
      setParticipants([]);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
      <div className="space-y-4">
        <div className="card overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 text-sm font-bold uppercase tracking-wider text-white/60">
                <th className="px-6 py-4">Họ và tên</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {participants.map((p) => (
                <tr key={p.id} className="group hover:bg-white/5">
                  <td className="px-6 py-4 font-medium">{p.full_name}</td>
                  <td className="px-6 py-4 text-sm">
                    {p.status === "eligible" && (
                      <span className="text-emerald-400">Đủ điều kiện</span>
                    )}
                    {p.status === "won" && (
                      <span className="text-gold">Đã trúng</span>
                    )}
                    {p.status === "excluded" && (
                      <span className="text-white/40">Bị loại</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => deleteParticipant(p.id)}
                      className="text-rose-400 opacity-0 transition group-hover:opacity-100 hover:text-rose-300"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
              {participants.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-white/40">
                    Chưa có ai trong danh sách
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="space-y-6">
        <div className="card p-5">
          <h3 className="mb-4 font-bold">Thêm nhanh</h3>
          <form onSubmit={handleManualAdd} className="space-y-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập họ tên (mỗi người một dòng)..."
              rows={5}
              className="input w-full text-sm"
            />
            <button type="submit" className="btn-primary w-full">
              Thêm vào danh sách
            </button>
          </form>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 font-bold">Thống kê</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-white/60">Tổng số:</span>
              <span className="font-bold">{participants.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Đã trúng:</span>
              <span className="font-bold text-gold">
                {participants.filter((p) => p.status === "won").length}
              </span>
            </div>
          </div>
          <button
            onClick={clearAll}
            className="mt-6 w-full text-xs text-rose-400 hover:underline"
          >
            Xóa sạch danh sách
          </button>
        </div>
      </aside>
    </div>
  );
}
