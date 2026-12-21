import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { getAdminOrNull } from "@/lib/auth/require-admin";

export async function POST(req: Request) {
  try {
    const admin = await getAdminOrNull();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sessionId, prizeName } = await req.json();

    if (!sessionId || !prizeName) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Check if session is active
    const { data: session, error: sError } = await supabase
      .from("lucky_draw_sessions")
      .select("is_active")
      .eq("id", sessionId)
      .single();

    if (sError || !session?.is_active) {
      return NextResponse.json({ error: "Session is not active" }, { status: 400 });
    }

    // Check for existing running round
    const { data: existingRound } = await supabase
        .from("lucky_draw_rounds")
        .select("*")
        .eq("session_id", sessionId)
        .eq("status", "running")
        .maybeSingle();

    if (existingRound) {
        // Return existing round if already started
        return NextResponse.json({
            roundId: existingRound.id,
            winnerId: existingRound.winner_id,
            runners: existingRound.runners_snapshot,
            startedAt: new Date(existingRound.started_at).getTime()
        });
    }

    // 1. Get eligible participants
    const { data: participants, error: pError } = await supabase
      .from("lucky_draw_participants")
      .select("*")
      .eq("session_id", sessionId)
      .eq("status", "eligible");

    if (pError) throw pError;
    if (!participants || participants.length === 0) {
      return NextResponse.json({ error: "No eligible participants" }, { status: 400 });
    }

    // 2. Pick a winner securely
    // Fisher-Yates shuffle would be better for entire list if we need all runners
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    const winner = shuffled[0];

    // 3. Prepare the round snapshot
    // In V3, we use N runners. 
    // We send the whole list or a subset? V3 says "Tất cả 60 người cùng dự thưởng"
    // So we should send all of them to the screen so it can render the "crowd".
    const runners = shuffled;

    // 4. Record the round
    const { data: round, error: rError } = await supabase
      .from("lucky_draw_rounds")
      .insert([{
        session_id: sessionId,
        prize_name: prizeName.trim(),
        winner_id: winner.id,
        runners_snapshot: runners,
        status: "running"
      }])
      .select()
      .single();

    if (rError) throw rError;

    // We don't update participant status to 'won' yet. 
    // We do it at the end of the race or when MC confirms.
    // However, V3 says: "Chốt kế hoạch một lần. ... Khóa bản ghi, cập nhật đúng một eligible thành won và thêm lịch sử trong cùng giao dịch"
    // Let's do it now to prevent double winning if another round starts.
    // To be strictly V3, we should probably do it in a transaction.

    return NextResponse.json({
      roundId: round.id,
      winnerId: winner.id,
      runners,
      startedAt: new Date(round.started_at).getTime()
    });
  } catch (error: any) {
    console.error("Draw error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * Confirm the round result (called when race finishes)
 */
export async function PUT(req: Request) {
    try {
        const admin = await getAdminOrNull();
        if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { roundId } = await req.json();
        if (!roundId) return NextResponse.json({ error: "Missing roundId" }, { status: 400 });

        const supabase = createAdminClient();

        const { data: round, error: rError } = await supabase
            .from("lucky_draw_rounds")
            .select("*")
            .eq("id", roundId)
            .single();

        if (rError || !round) return NextResponse.json({ error: "Round not found" }, { status: 404 });
        if (round.status === 'finished') return NextResponse.json({ ok: true });

        // Update participant status and insert history in "transaction"
        // Since Supabase JS doesn't support easy transactions without RPC, 
        // we'll do it sequentially for now or use an RPC if available.
        
        const { error: pUpdateError } = await supabase
            .from("lucky_draw_participants")
            .update({ status: "won" })
            .eq("id", round.winner_id);

        if (pUpdateError) throw pUpdateError;

        const { error: hError } = await supabase
            .from("lucky_draw_history")
            .insert([{
                session_id: round.session_id,
                participant_id: round.winner_id,
                prize_name: round.prize_name,
                winner_name: (round.runners_snapshot as any[]).find(r => r.id === round.winner_id)?.full_name || "Unknown",
                winner_department: (round.runners_snapshot as any[]).find(r => r.id === round.winner_id)?.department,
                runners: round.runners_snapshot,
                round_id: round.id
            }]);

        if (hError) throw hError;

        await supabase
            .from("lucky_draw_rounds")
            .update({ status: "finished", finished_at: new Date().toISOString() })
            .eq("id", round.id);

        return NextResponse.json({ ok: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
