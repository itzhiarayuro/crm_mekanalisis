import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    await requireAdminRequest(request);
    const { data, error } = await getSupabaseAdmin()
      .from("prospectos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return Response.json(data || []);
  } catch (error) {
    return apiError(error);
  }
}
