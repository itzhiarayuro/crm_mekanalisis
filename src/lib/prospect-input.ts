import { z } from "zod";

export const PROSPECT_STATUS_OPTIONS = [
  ["nuevo", "Nuevo"],
  ["en_revision", "En revisión"],
  ["contactado", "Contactado"],
  ["convertido", "Convertido"],
  ["descartado", "Descartado"],
] as const;

export const prospectStatusSchema = z.enum(PROSPECT_STATUS_OPTIONS.map(([value]) => value));

export const prospectSubmissionSchema = z.object({
  name: z.string().trim().min(2, "Ingresa tu nombre").max(150),
  businessName: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().min(7, "Ingresa un WhatsApp o teléfono válido").max(50),
  email: z.string().trim().email("Correo inválido").or(z.literal("")).optional().nullable(),
  selectedSolution: z.string().trim().min(2, "Selecciona una solución").max(150),
  businessNeed: z.string().trim().min(5, "Cuéntanos brevemente qué necesita tu negocio").max(2000),
  privacyAccepted: z.literal(true, {
    message: "Debes autorizar el tratamiento de datos personales para continuar",
  }),
});

export const prospectUpdateSchema = z.object({
  status: prospectStatusSchema,
});

export interface ProspectConversionSource {
  name: string;
  business_name: string | null;
  phone: string;
  email: string | null;
  selected_solution: string;
  estimated_cop: number;
  business_need: string;
  campaign_slug: string;
}

/** Converts a campaign prospect record into a valid CRM Client payload. */
export function prospectToClientInput(prospect: ProspectConversionSource) {
  return {
    name: prospect.name,
    company: prospect.business_name,
    phone: prospect.phone,
    email: prospect.email || "",
    type: prospect.business_name ? "empresa" : "persona_natural",
    source: `campana:${prospect.campaign_slug}`,
    status: "prospecto" as const,
    estimatedValue: prospect.estimated_cop || 0,
    notes: `Solución de interés: ${prospect.selected_solution}\nNecesidad reportada: ${prospect.business_need}`,
  };
}
