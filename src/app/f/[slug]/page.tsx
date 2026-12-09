"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import type { CampaignLink } from "@/lib/types";
import { MekanalisisLogo } from "@/components/mekanalisis-logo";
import { formatCop } from "@/lib/currency";

export default function PublicCampaignPage() {
  const { slug } = useParams<{ slug: string }>();
  const [campaign, setCampaign] = useState<CampaignLink | null>(null);
  const [selectedSolution, setSelectedSolution] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/public/campaigns/${slug}`)
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as CampaignLink;
      })
      .then((data) => {
        setCampaign(data);
        if (data?.offer_options?.[0]) setSelectedSolution(data.offer_options[0].label);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!privacyAccepted) {
      setError("Debes autorizar el tratamiento de datos personales para enviar tu solicitud.");
      return;
    }

    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const res = await fetch(`/api/public/campaigns/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        businessName: form.get("businessName"),
        phone: form.get("phone"),
        email: form.get("email"),
        selectedSolution,
        businessNeed: form.get("businessNeed"),
        privacyAccepted,
      }),
    });
    const body = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(body.error || "No fue posible enviar tu solicitud. Intenta nuevamente.");
      return;
    }
    setSubmitted(true);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#131B2D] text-[#F7F5F1] grid place-items-center p-6">
        <p className="text-sm text-[#8892A4]">Cargando información…</p>
      </main>
    );
  }

  if (!campaign) {
    return (
      <main className="min-h-screen bg-[#F7F5F1] grid place-items-center p-6">
        <div className="card p-8 max-w-md text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F7F5F1] border border-[#E4E8F0] grid place-items-center">
            <MekanalisisLogo size={40} />
          </div>
          <h1 className="text-xl font-extrabold text-[#131B2D]">Enlace no disponible</h1>
          <p className="text-sm text-[#5a6578]">Esta campaña finalizó o el enlace ya no se encuentra activo.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#131B2D] via-[#131B2D] to-[#0B3D91] py-10 px-4">
      <div className="max-w-4xl mx-auto grid lg:grid-cols-[1fr_1.15fr] gap-6 items-start">
        <section className="text-[#F7F5F1] space-y-5 p-2">
          <div className="inline-flex items-center gap-3 bg-[#F7F5F1] text-[#131B2D] px-3.5 py-2 rounded-2xl shadow">
            <MekanalisisLogo size={34} />
            <div className="leading-tight pr-1">
              <span className="block font-extrabold text-sm">Mekanálisis</span>
              <span className="block text-[11px] text-[#5a6578] font-semibold">Soluciones Digitales</span>
            </div>
          </div>

          {campaign.badge_text && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4A018] text-[#131B2D] text-xs font-extrabold">
              <Sparkles size={13} /> {campaign.badge_text}
            </span>
          )}

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">{campaign.title}</h1>
            {campaign.subtitle && <p className="text-[#F4A018] font-bold text-sm">{campaign.subtitle}</p>}
          </div>

          <p className="text-sm sm:text-base text-[#E4E8F0] leading-relaxed whitespace-pre-line">
            {campaign.description}
          </p>

          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#F4A018]">
              Elige la solución que te interesa
            </p>
            {(campaign.offer_options || []).map((opt) => {
              const active = selectedSolution === opt.label;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedSolution(opt.label)}
                  className={`w-full text-left p-4 rounded-2xl border transition ${
                    active
                      ? "bg-[#F7F5F1] text-[#131B2D] border-[#F4A018] shadow-lg"
                      : "bg-white/10 text-[#F7F5F1] border-white/15 hover:bg-white/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-base">{opt.label}</span>
                    {opt.priceCop > 0 && (
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          active ? "bg-[#0B3D91] text-white" : "bg-[#F4A018] text-[#131B2D]"
                        }`}
                      >
                        {formatCop(opt.priceCop)}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs font-semibold mt-1 ${active ? "text-[#0B3D91]" : "text-[#F4A018]"}`}>
                    {opt.billingLabel}
                  </p>
                  {opt.description && (
                    <p className={`text-xs mt-1 ${active ? "text-[#5a6578]" : "text-[#E4E8F0]"}`}>
                      {opt.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-[#F7F5F1] text-[#131B2D] rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E4E8F0]">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center mx-auto">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-2xl font-extrabold">¡Solicitud recibida!</h2>
              <p className="text-sm text-[#5a6578]">
                Gracias por contarnos qué necesita tu negocio. Muy pronto te contactaremos por WhatsApp para revisar tu
                caso y ayudarte a dar el siguiente paso.
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold">Cuéntame qué necesita tu negocio</h2>
                <p className="text-xs text-[#5a6578] mt-1">
                  Solución seleccionada:{" "}
                  <strong className="text-[#0B3D91]">{selectedSolution || "Por definir"}</strong>
                </p>
              </div>

              <label className="block">
                <span className="label">Tu nombre *</span>
                <input className="input" name="name" required placeholder="Ej. Laura Gómez" />
              </label>

              <label className="block">
                <span className="label">Nombre de tu negocio o emprendimiento</span>
                <input className="input" name="businessName" placeholder="Ej. Panadería Sol" />
              </label>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="label">WhatsApp *</span>
                  <input className="input" name="phone" required placeholder="Ej. 300 123 4567" />
                </label>
                <label className="block">
                  <span className="label">Correo electrónico</span>
                  <input className="input" name="email" type="email" placeholder="tu@correo.com" />
                </label>
              </div>

              <label className="block">
                <span className="label">¿Qué necesita tu negocio? *</span>
                <textarea
                  className="input"
                  name="businessNeed"
                  rows={4}
                  required
                  placeholder="Cuéntanos qué vendes, cómo gestionas hoy tus clientes o inventario y qué te gustaría mejorar..."
                />
              </label>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-[#E4E8F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-1 shrink-0 accent-[#0B3D91]"
                />
                <span className="text-xs text-[#5a6578] leading-relaxed">
                  <strong className="text-[#131B2D] inline-flex items-center gap-1">
                    <ShieldCheck size={13} className="text-[#0B3D91]" /> Autorización de tratamiento de datos personales:
                  </strong>{" "}
                  {campaign.privacy_text}
                </span>
              </label>

              {error && <p className="text-sm text-red-700 bg-red-50 p-3 rounded-xl">{error}</p>}

              <button type="submit" disabled={submitting} className="btn btn-primary w-full !py-3 text-base">
                {submitting && <span className="spinner" />}
                {submitting ? "Enviando solicitud…" : "Quiero información para mi negocio"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
