import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { campaignLinkInputSchema } from "@/lib/campaign-input";

export async function GET(request: NextRequest) {
  try {
    await requireAdminRequest(request);
    const { data, error } = await getSupabaseAdmin()
      .from("campaign_links")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return Response.json(data || []);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminRequest(request);
    const input = campaignLinkInputSchema.parse(await request.json());
    const { data, error } = await getSupabaseAdmin()
      .from("campaign_links")
      .insert({
        slug: input.slug,
        title: input.title,
        subtitle: input.subtitle || null,
        description: input.description,
        badge_text: input.badgeText || null,
        offer_options: input.offerOptions,
        privacy_version: input.privacyVersion,
        privacy_text: input.privacyText,
        is_active: input.isActive,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return Response.json(data, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
