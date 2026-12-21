import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sessionId, prizeName } = await req.json();

    if (!sessionId || !prizeName) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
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

    // 2. Pick a winner
    const winner = participants[Math.floor(Math.random() * participants.length)];

    // 3. Pick 4 more runners (for the animation)
    const others = participants
      .filter(p => p.id !== winner.id)
      .sort(() => 0.5 - Math.random())
      .slice(0, 4);

    const runners = [winner, ...others].sort(() => 0.5 - Math.random());

    // 4. Record the result (In a real app, this should be a transaction)
    // For now, we update the participant status and insert into history
    const { error: updateError } = await supabase
      .from("lucky_draw_participants")
      .update({ status: "won" })
      .eq("id", winner.id);

    if (updateError) throw updateError;

    const { data: history, error: hError } = await supabase
      .from("lucky_draw_history")
      .insert([{
        session_id: sessionId,
        participant_id: winner.id,
        prize_name: prizeName,
        winner_name: winner.full_name,
        winner_department: winner.department,
        runners: runners
      }])
      .select()
      .single();

    if (hError) throw hError;

    return NextResponse.json({
      winner,
      runners,
      historyId: history.id
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
