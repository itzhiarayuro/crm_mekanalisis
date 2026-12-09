import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { prospectToClientInput, prospectUpdateSchema } from "@/lib/prospect-input";
import { toClient, toClientInsert } from "@/lib/client-record";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const input = prospectUpdateSchema.parse(await request.json());
    const { data, error } = await getSupabaseAdmin()
      .from("prospectos")
      .update({ status: input.status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return Response.json(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: prospect, error: fetchError } = await supabase
      .from("prospectos")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!prospect) return Response.json({ error: "Prospecto no encontrado" }, { status: 404 });

    if (prospect.converted_client_id) {
      return Response.json({ ok: true, clientId: prospect.converted_client_id, alreadyConverted: true });
    }

    const clientInput = prospectToClientInput(prospect);
    const { data: clientRow, error: insertError } = await supabase
      .from("clientes")
      .insert(toClientInsert(clientInput))
      .select()
      .single();
    if (insertError) throw new Error(insertError.message);

    const client = toClient(clientRow);
    await supabase
      .from("prospectos")
      .update({
        status: "convertido",
        converted_client_id: client.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    await supabase.from("client_activities").insert({
      client_id: client.id,
      type: "converted",
      description: `Convertido desde campaña ${prospect.campaign_slug} (${prospect.selected_solution})`,
      metadata: { prospect_id: prospect.id, campaign_slug: prospect.campaign_slug },
    });

    return Response.json({ ok: true, clientId: client.id, client }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
