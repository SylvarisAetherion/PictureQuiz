"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { LuckyDrawSession, LuckyDrawParticipant } from "@/types";
import Link from "next/link";
import { LuckyDrawAnimation } from "@/components/game/LuckyDrawAnimation";

function LuckyDrawControl() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session");
  const [session, setSession] = useState<LuckyDrawSession | null>(null);
  const [participants, setParticipants] = useState<LuckyDrawParticipant[]>([]);
  const [prizeName, setPrizeName] = useState("Giải Khuyến Khích");
  const [sessions, setSessions] = useState<LuckyDrawSession[]>([]);
  const [finished, setFinished] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawResult, setDrawResult] = useState<{
    roundId: string;
    winnerId: string;
    runners: LuckyDrawParticipant[];
    startedAt: number;
  } | null>(null);

  const supabase = createClient();

  useEffect(() => {
    if (sessionId) {
      supabase
        .from("lucky_draw_sessions")
        .select("*")
        .eq("id", sessionId)
        .single()
        .then(({ data }) => setSession(data));

      loadParticipants();
    }
  }, [sessionId]);

  const loadParticipants = () => {
    if (sessionId) {
      supabase
        .from("lucky_draw_participants")
        .select("*")
        .eq("session_id", sessionId)
        .then(({ data }) => setParticipants(data || []));
    }
  };

  const startDraw = async () => {
    if (!sessionId || !prizeName.trim()) return;
    
    setFinished(false);
    setDrawing(true);
    setDrawResult(null);

    try {
      const res = await fetch("/api/lucky-draw/draw", {
        method: "POST",
        body: JSON.stringify({ sessionId, prizeName }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setDrawResult(data);
    } catch (err: any) {
      alert(err.message);
      setDrawing(false);
    }
  };

  if (!sessionId) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="card p-10">
          <h1 className="mb-4 text-2xl font-bold">Chưa chọn phiên</h1>
          <p className="mb-6 text-white/60">Vui lòng chọn một phiên từ trang quản trị.</p>
          <Link href="/admin/lucky-draw" className="btn-primary">
            Đến trang quản trị
          </Link>
        </div>
      </div>
    );
  }

  if (drawResult) {
    return (
      <div className="relative h-screen w-screen">
        <LuckyDrawAnimation
          key={drawResult.roundId}
          runners={drawResult.runners}
          winnerId={drawResult.winnerId}
          prizeName={prizeName}
          onComplete={async () => {
              setFinished(true);
              // Confirm round on server when finished
              await fetch("/api/lucky-draw/draw", {
                  method: "PUT",
                  body: JSON.stringify({ roundId: drawResult.roundId })
              });
          }}
          startedAt={drawResult.startedAt}
        />
        {finished && <button
          onClick={() => {
            setDrawResult(null);
            setDrawing(false);
            loadParticipants();
          }}
          className="btn-primary fixed bottom-2 right-3 z-50 px-4 py-2 text-sm sm:text-base shadow-2xl"
        >
          Lượt tiếp theo →
        </button>}
      </div>
    );
  }

  const eligible = participants.filter(p => p.status === 'eligible');

  return (
    <div className="flex min-h-screen flex-col bg-navy-950 p-4 sm:p-6">
      <header className="mb-8 flex flex-wrap gap-4 items-center justify-between">
        <h1 className="text-3xl font-extrabold text-gold">Lucky Draw Control</h1>
        <div className="flex gap-3">
            <Link href="/admin/lucky-draw" className="btn-secondary">Admin</Link>
            <Link href="/" className="btn-secondary">Home</Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-4xl gap-8 lg:grid-cols-2">
        <section className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 text-xl font-bold">Cấu hình lượt quay</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm text-white/60">Tên giải thưởng</label>
                <input
                  type="text"
                  value={prizeName}
                  onChange={(e) => setPrizeName(e.target.value)}
                  className="input w-full"
                />
              </div>
              <div className="rounded-xl bg-white/5 p-4">
                <p className="text-sm text-white/60">Số người đủ điều kiện:</p>
                <p className="text-4xl font-extrabold text-emerald-400">{eligible.length}</p>
              </div>
              <button
                onClick={startDraw}
                disabled={drawing || eligible.length === 0}
                className="btn-primary w-full py-6 text-2xl"
              >
                {drawing ? "Đang chuẩn bị..." : "BẮT ĐẦU QUAY"}
              </button>
            </div>
          </div>
        </section>

        <section className="card flex min-w-0 max-h-[65dvh] flex-col overflow-hidden">
          <div className="bg-white/5 px-6 py-4 font-bold uppercase tracking-wider text-white/60">
            Danh sách tham gia
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {participants.map(p => (
                    <div key={p.id} className={`rounded-lg break-words p-2 text-sm ${p.status === 'won' ? 'bg-gold/20 text-gold' : 'bg-white/5 text-white/60'}`}>
                        {p.full_name}
                    </div>
                ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function LuckyDrawGamePage() {
  return (
    <Suspense fallback={<div>Đang tải...</div>}>
      <LuckyDrawControl />
    </Suspense>
  );
}
