"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LuckyDrawAnimation } from "@/components/game/LuckyDrawAnimation";
import type { LuckyDrawHistory, LuckyDrawParticipant } from "@/types";

function ScreenContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session");
  const [lastHistoryId, setLastHistoryId] = useState<string | null>(null);
  const [activeDraw, setActiveDraw] = useState<{
    winner: LuckyDrawParticipant;
    runners: LuckyDrawParticipant[];
    prizeName: string;
  } | null>(null);

  const supabase = createClient();

  useEffect(() => {
    if (!sessionId) return;

    // Listen for new history records
    const channel = supabase
      .channel("lucky_draw_history_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "lucky_draw_history",
          filter: `session_id=eq.${sessionId}`,
        },
        async (payload) => {
          const history = payload.new as LuckyDrawHistory & { runners: LuckyDrawParticipant[] };
          if (history.id === lastHistoryId) return;
          
          setLastHistoryId(history.id);
          setActiveDraw({
            winner: { id: history.participant_id, full_name: history.winner_name, department: history.winner_department } as any,
            runners: history.runners,
            prizeName: history.prize_name
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId, lastHistoryId]);

  if (!sessionId) return <div>No session ID</div>;

  if (!activeDraw) {
    return (
      <div className="flex h-screen items-center justify-center bg-navy-950">
        <h1 className="text-4xl font-extrabold text-gold opacity-20">LUCKY DRAW</h1>
      </div>
    );
  }

  return (
    <LuckyDrawAnimation
      runners={activeDraw.runners}
      winnerId={activeDraw.winner.id}
      prizeName={activeDraw.prizeName}
      onComplete={() => {}}
    />
  );
}

export default function LuckyDrawScreenPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ScreenContent />
        </Suspense>
    )
}
