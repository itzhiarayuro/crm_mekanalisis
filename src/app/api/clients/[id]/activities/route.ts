import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

const activitySchema = z.object({
  type: z.enum(["note", "whatsapp", "email", "stage_change"]).default("note"),
  description: z.string().trim().min(1).max(2000),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const input = activitySchema.parse(await request.json());
    const { data, error } = await getSupabaseAdmin()
      .from("client_activities")
      .insert({
        client_id: id,
        type: input.type,
        description: input.description,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return Response.json(data, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
