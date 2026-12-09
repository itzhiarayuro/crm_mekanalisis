import { NextRequest } from "next/server";
import { apiError, requestContext } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase";
import { prospectSubmissionSchema } from "@/lib/prospect-input";
import { sendNewProspectNotification } from "@/lib/email";
import type { CampaignOfferOption } from "@/lib/types";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const { data, error } = await getSupabaseAdmin()
      .from("campaign_links")
      .select("id, slug, title, subtitle, description, badge_text, offer_options, privacy_version, privacy_text, is_active")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return Response.json({ error: "Campaña no disponible" }, { status: 404 });
    return Response.json(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const supabase = getSupabaseAdmin();
    const { data: campaign, error: campaignError } = await supabase
      .from("campaign_links")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (campaignError) throw new Error(campaignError.message);
    if (!campaign) return Response.json({ error: "Esta campaña ya no está activa" }, { status: 404 });

    const input = prospectSubmissionSchema.parse(await request.json());
    const options = Array.isArray(campaign.offer_options) ? (campaign.offer_options as CampaignOfferOption[]) : [];
    const matchedOption = options.find((opt) => opt.label === input.selectedSolution || opt.id === input.selectedSolution);
    const { ip, userAgent } = requestContext(request);
    const now = new Date().toISOString();

    const { data: inserted, error: insertError } = await supabase
      .from("prospectos")
      .insert({
        campaign_link_id: campaign.id,
        campaign_slug: campaign.slug,
        name: input.name,
        business_name: input.businessName || null,
        phone: input.phone,
        email: input.email || null,
        selected_solution: matchedOption?.label || input.selectedSolution,
        estimated_cop: matchedOption?.priceCop ?? 0,
        business_need: input.businessNeed,
        status: "nuevo",
        privacy_accepted: true,
        privacy_accepted_at: now,
        privacy_ip: ip,
        privacy_user_agent: userAgent,
        privacy_version: campaign.privacy_version || "2026-12-01",
      })
      .select("id, created_at")
      .single();

    if (insertError) throw new Error(insertError.message);

    // Best-effort notification: never fail prospect submission if SMTP is not configured or fails.
    sendNewProspectNotification({
      name: input.name,
      businessName: input.businessName || null,
      phone: input.phone,
      email: input.email || null,
      selectedSolution: matchedOption?.label || input.selectedSolution,
      businessNeed: input.businessNeed,
      campaignSlug: campaign.slug,
    }).catch((mailError) => {
      console.error("Failed to send new prospect notification:", mailError);
    });

    return Response.json({ ok: true, id: inserted.id, created_at: inserted.created_at }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
