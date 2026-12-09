import { z } from "zod";

/** Normalizes a campaign title or slug into a clean URL-safe lowercase slug. */
export function normalizeSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const campaignOfferOptionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(2).max(120),
  priceCop: z.coerce.number().int().min(0).max(1_000_000_000),
  billingLabel: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).default(""),
});

export const campaignLinkInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .transform(normalizeSlug)
    .refine((val) => val.length >= 2, "El enlace debe tener al menos 2 caracteres válidos"),
  title: z.string().trim().min(3).max(160),
  subtitle: z.string().trim().max(180).optional().nullable(),
  description: z.string().trim().min(5).max(1500),
  badgeText: z.string().trim().max(60).optional().nullable(),
  offerOptions: z.array(campaignOfferOptionSchema).min(1).max(8),
  privacyVersion: z.string().trim().min(1).max(40).default("2026-12-01"),
  privacyText: z.string().trim().min(15).max(2000),
  isActive: z.boolean().optional().default(true),
});

export type CampaignOfferOption = z.infer<typeof campaignOfferOptionSchema>;
export type CampaignLinkInput = z.infer<typeof campaignLinkInputSchema>;
