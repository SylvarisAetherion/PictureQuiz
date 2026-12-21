import { requireAdmin } from "@/lib/auth/require-admin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ParticipantManager } from "./ParticipantManager";

export default async function SessionDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const { data: session } = await supabase
    .from("lucky_draw_sessions")
    .select("*")
    .eq("id", id)
    .single();

  if (!session) notFound();

  const { data: participants } = await supabase
    .from("lucky_draw_participants")
    .select("*")
    .eq("session_id", id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/lucky-draw" className="btn-secondary">
            ← Quay lại
          </Link>
          <h1 className="text-3xl font-extrabold">{session.name}</h1>
        </div>
        <Link href={`/game/lucky-draw?session=${session.id}`} className="btn-primary">
          Mở điều khiển →
        </Link>
      </div>

      <ParticipantManager sessionId={id} initialParticipants={participants || []} />
    </div>
  );
}
