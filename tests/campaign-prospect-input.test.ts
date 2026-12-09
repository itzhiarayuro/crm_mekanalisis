import test from "node:test";
import assert from "node:assert/strict";
import { campaignLinkInputSchema, normalizeSlug } from "../src/lib/campaign-input";
import { prospectSubmissionSchema, prospectToClientInput } from "../src/lib/prospect-input";

test("normaliza slugs de campaña a minúsculas y guiones", () => {
  assert.equal(normalizeSlug(" Diciembre Emprendedores 2026! "), "diciembre-emprendedores-2026");
  assert.equal(normalizeSlug("Campaña_Web"), "campana-web");
});

test("valida creación de enlace de campaña con opciones en COP", () => {
  const parsed = campaignLinkInputSchema.parse({
    slug: "Diciembre Emprendedores",
    title: "Digitaliza tu negocio",
    description: "Oferta especial",
    offerOptions: [
      { id: "web", label: "Página web profesional", priceCop: 5000, billingLabel: "$5.000/mes", description: "Web" },
    ],
    privacyText: "Autorizo el tratamiento de datos personales.",
  });
  assert.equal(parsed.slug, "diciembre-emprendedores");
  assert.equal(parsed.offerOptions[0].priceCop, 5000);
});

test("rechaza envío de prospecto si no acepta tratamiento de datos personales", () => {
  assert.throws(() =>
    prospectSubmissionSchema.parse({
      name: "Laura Gómez",
      businessName: "Panadería Sol",
      phone: "3001234567",
      email: "laura@pan.co",
      selectedSolution: "Página web profesional",
      businessNeed: "Necesito página para pedidos",
      privacyAccepted: false,
    }),
  );
});

test("acepta envío válido y lo transforma a ClientInput conservando origen de campaña", () => {
  const submission = prospectSubmissionSchema.parse({
    name: "Laura Gómez",
    businessName: "Panadería Sol",
    phone: "3001234567",
    email: "",
    selectedSolution: "Aplicación personalizada",
    businessNeed: "Control de ventas e inventario",
    privacyAccepted: true,
  });

  const clientInput = prospectToClientInput(
    {
      name: submission.name,
      business_name: submission.businessName ?? null,
      phone: submission.phone,
      email: submission.email || null,
      selected_solution: submission.selectedSolution,
      estimated_cop: 50000,
      business_need: submission.businessNeed,
      campaign_slug: "diciembre-emprendedores",
    },
  );

  assert.equal(clientInput.name, "Laura Gómez");
  assert.equal(clientInput.company, "Panadería Sol");
  assert.equal(clientInput.source, "campana:diciembre-emprendedores");
  assert.equal(clientInput.status, "prospecto");
  assert.equal(clientInput.estimatedValue, 50000);
});
