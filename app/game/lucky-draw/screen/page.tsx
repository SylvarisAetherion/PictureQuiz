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
    roundId: string;
    winnerId: string;
    runners: LuckyDrawParticipant[];
    prizeName: string;
    startedAt: number;
  } | null>(null);

  const supabase = createClient();

  useEffect(() => {
    if (!sessionId) return;

    // Listen for new rounds
    const channel = supabase
      .channel("lucky_draw_rounds_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "lucky_draw_rounds",
          filter: `session_id=eq.${sessionId}`,
        },
        async (payload) => {
          const round = payload.new as any;
          
          setActiveDraw({
            roundId: round.id,
            winnerId: round.winner_id,
            runners: round.runners_snapshot,
            prizeName: round.prize_name,
            startedAt: new Date(round.started_at).getTime()
          });
        }
      )
      .subscribe();

    // Initial check for active round
    supabase
        .from("lucky_draw_rounds")
        .select("*")
        .eq("session_id", sessionId)
        .eq("status", "running")
        .maybeSingle()
        .then(({ data }) => {
            if (data) {
                setActiveDraw({
                    roundId: data.id,
                    winnerId: data.winner_id,
                    runners: data.runners_snapshot,
                    prizeName: data.prize_name,
                    startedAt: new Date(data.started_at).getTime()
                });
            }
        });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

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
      key={activeDraw.roundId}
      runners={activeDraw.runners}
      winnerId={activeDraw.winnerId}
      prizeName={activeDraw.prizeName}
      onComplete={() => {}}
      startedAt={activeDraw.startedAt}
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
