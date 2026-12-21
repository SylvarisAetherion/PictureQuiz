"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SessionState = { error?: string } | undefined;

export async function createSession(
  _prev: SessionState,
  formData: FormData
): Promise<SessionState> {
  const name = formData.get("name") as string;
  if (!name) return { error: "Tên phiên không được để trống" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("lucky_draw_sessions")
    .insert([{ name, created_by: user.id }])
    .select()
    .single();

  if (error) return { error: error.message };

  redirect(`/admin/lucky-draw/${data.id}`);
}
