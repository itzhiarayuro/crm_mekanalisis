import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { toClient } from "@/lib/client-record";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const [{ data: clientRow, error: clientError }, { data: contracts }, { data: reminders }, { data: activities }] =
      await Promise.all([
        supabase.from("clientes").select("*").eq("id", id).maybeSingle(),
        supabase.from("contracts").select("id, title, status, public_id, created_at, signed_at").eq("client_id", id).order("created_at", { ascending: false }),
        supabase.from("client_reminders").select("*").eq("client_id", id).order("completed", { ascending: true }).order("due_at", { ascending: true }),
        supabase.from("client_activities").select("*").eq("client_id", id).order("created_at", { ascending: false }).limit(50),
      ]);

    if (clientError) throw new Error(clientError.message);
    if (!clientRow) return Response.json({ error: "Cliente no encontrado" }, { status: 404 });

    return Response.json({
      client: toClient(clientRow),
      contracts: contracts || [],
      reminders: reminders || [],
      activities: activities || [],
    });
  } catch (error) {
    return apiError(error);
  }
}
