"use client";

import { useState, useRef } from "react";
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const addParticipants = async (items: Partial<LuckyDrawParticipant>[]) => {
    const newItems = items.map(item => ({
        ...item,
        session_id: sessionId,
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
    addParticipants(lines.map(name => ({ full_name: name })));
    setInput("");
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setImporting(true);
      const reader = new FileReader();
      reader.onload = async (event) => {
          const text = event.target?.result as string;
          const lines = text.split("\n").map(l => l.trim()).filter(l => l);
          // Simple CSV parser (assuming comma separated and header)
          const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
          const nameIdx = headers.indexOf("full_name");
          const codeIdx = headers.indexOf("employee_code");
          const deptIdx = headers.indexOf("department");
          const shortIdx = headers.indexOf("short_name");

          if (nameIdx === -1) {
              alert("CSV phải có cột 'full_name'");
              setImporting(false);
              return;
          }

          const newRunners = lines.slice(1).map(line => {
              const cells = line.split(",").map(c => c.trim());
              return {
                  full_name: cells[nameIdx],
                  employee_code: codeIdx !== -1 ? cells[codeIdx] : undefined,
                  department: deptIdx !== -1 ? cells[deptIdx] : undefined,
                  short_name: shortIdx !== -1 ? cells[shortIdx] : undefined,
              };
          }).filter(r => r.full_name);

          await addParticipants(newRunners);
          setImporting(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
      };
      reader.readAsText(file);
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
          <div className="mt-4 pt-4 border-t border-white/5">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleCsvImport} 
                accept=".csv" 
                className="hidden" 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="btn-secondary w-full text-sm"
              >
                  {importing ? "Đang xử lý..." : "Nhập từ CSV"}
              </button>
              <p className="mt-2 text-[10px] text-white/40 leading-relaxed">
                  CSV cần các cột: full_name, employee_code, department, short_name (chỉ full_name bắt buộc).
              </p>
          </div>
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
