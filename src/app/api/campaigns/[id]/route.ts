import { NextRequest } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { campaignLinkInputSchema } from "@/lib/campaign-input";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRequest(request);
    const { id } = await params;
    const input = campaignLinkInputSchema.parse(await request.json());
    const { data, error } = await getSupabaseAdmin()
      .from("campaign_links")
      .update({
        slug: input.slug,
        title: input.title,
        subtitle: input.subtitle || null,
        description: input.description,
        badge_text: input.badgeText || null,
        offer_options: input.offerOptions,
        privacy_version: input.privacyVersion,
        privacy_text: input.privacyText,
        is_active: input.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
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
    const { error } = await getSupabaseAdmin().from("campaign_links").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
