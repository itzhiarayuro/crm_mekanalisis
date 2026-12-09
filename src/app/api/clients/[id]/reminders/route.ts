import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { reminderInputSchema } from "@/lib/reminder-input";

const toggleSchema = z.object({
  reminderId: z.string().uuid(),
  completed: z.boolean(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const input = reminderInputSchema.parse(await request.json());
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("client_reminders")
      .insert({
        client_id: id,
        title: input.title,
        due_at: input.dueAt,
        kind: input.kind,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase.from("client_activities").insert({
      client_id: id,
      type: "reminder",
      description: `Recordatorio programado: ${input.title}`,
      metadata: { reminder_id: data.id, due_at: input.dueAt, kind: input.kind },
    });

    return Response.json(data, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const input = toggleSchema.parse(await request.json());
    const { data, error } = await getSupabaseAdmin()
      .from("client_reminders")
      .update({
        completed: input.completed,
        completed_at: input.completed ? new Date().toISOString() : null,
      })
      .eq("id", input.reminderId)
      .eq("client_id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return Response.json(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const reminderId = new URL(request.url).searchParams.get("reminderId");
    if (!reminderId) throw new Error("reminderId requerido");
    const { error } = await getSupabaseAdmin()
      .from("client_reminders")
      .delete()
      .eq("id", reminderId)
      .eq("client_id", id);
    if (error) throw new Error(error.message);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
