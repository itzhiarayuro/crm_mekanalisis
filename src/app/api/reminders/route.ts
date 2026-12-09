import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    await requireAdminRequest(request);
    const { data, error } = await getSupabaseAdmin()
      .from("client_reminders")
      .select("id, client_id, title, due_at, kind, completed")
      .eq("completed", false)
      .order("due_at", { ascending: true });
    if (error) throw new Error(error.message);
    return Response.json(data || []);
  } catch (error) {
    return apiError(error);
  }
}
