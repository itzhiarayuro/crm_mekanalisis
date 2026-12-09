"use client";

import { FormEvent, useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Plus, X } from "lucide-react";
import type { CampaignLink, CampaignOfferOption } from "@/lib/types";
import { formatCop } from "@/lib/currency";

const DEFAULT_PRIVACY =
  "Autorizo de manera previa, expresa e informada a Mekanálisis para el tratamiento de mis datos personales con la finalidad de contactarme, enviarme información comercial sobre la solución seleccionada y gestionar mi solicitud conforme a la Ley 1581 de 2012.";

const DEFAULT_OFFERS: CampaignOfferOption[] = [
  {
    id: "web-profesional",
    label: "Página web profesional",
    priceCop: 5000,
    billingLabel: "desde $5.000 COP mensuales (pago anual de $60.000 COP)",
    description: "Presencia profesional para tu negocio.",
  },
  {
    id: "app-personalizada",
    label: "Aplicación personalizada",
    priceCop: 50000,
    billingLabel: "$50.000 COP mensuales",
    description: "Gestión de clientes, ventas, inventario y procesos.",
  },
];

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [editing, setEditing] = useState<CampaignLink | null | undefined>(undefined);
  const [offers, setOffers] = useState<CampaignOfferOption[]>(DEFAULT_OFFERS);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/campaigns");
    if (res.ok) setCampaigns(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/campaigns")
      .then(async (res) => {
        if (active && res.ok) setCampaigns(await res.json());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openNew() {
    setOffers(DEFAULT_OFFERS);
    setError("");
    setEditing(null);
  }

  function openEdit(c: CampaignLink) {
    setOffers(c.offer_options?.length ? c.offer_options : DEFAULT_OFFERS);
    setError("");
    setEditing(c);
  }

  async function copyLink(slug: string) {
    const url = `${window.location.origin}/f/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      slug: String(form.get("slug") || ""),
      title: String(form.get("title") || ""),
      subtitle: String(form.get("subtitle") || ""),
      description: String(form.get("description") || ""),
      badgeText: String(form.get("badgeText") || ""),
      privacyText: String(form.get("privacyText") || ""),
      privacyVersion: String(form.get("privacyVersion") || "2026-12-01"),
      isActive: form.get("isActive") === "on",
      offerOptions: offers,
    };

    const res = await fetch(editing ? `/api/campaigns/${editing.id}` : "/api/campaigns", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error || "No se pudo guardar el enlace de campaña");
      return;
    }
    setEditing(undefined);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#131B2D]">Generador de Enlaces de Campaña</h1>
          <p className="text-sm text-[#8892A4] mt-1">
            Crea formularios públicos con diseño propio y validación obligatoria de tratamiento de datos personales.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={17} /> Nuevo enlace
        </button>
      </div>

      {loading ? (
        <div className="card p-8 text-sm text-[#8892A4]">Cargando campañas…</div>
      ) : campaigns.length === 0 ? (
        <div className="card p-8 text-sm text-[#8892A4] text-center">
          Aún no hay enlaces creados. Crea tu primer enlace de campaña.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {campaigns.map((c) => (
            <article key={c.id} className="card p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`badge ${c.is_active ? "badge-SIGNED" : "badge-REVOKED"}`}>
                    {c.is_active ? "Activo" : "Inactivo"}
                  </span>
                  {c.badge_text && <span className="badge !bg-[#F4A018]/20 !text-[#131B2D]">{c.badge_text}</span>}
                </div>
                <h2 className="text-xl font-extrabold text-[#131B2D]">{c.title}</h2>
                {c.subtitle && <p className="text-xs font-bold text-[#0B3D91]">{c.subtitle}</p>}
                <p className="text-sm text-[#5a6578] line-clamp-2">{c.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(c.offer_options || []).map((opt) => (
                    <span key={opt.id} className="text-[11px] px-2.5 py-1 rounded-lg bg-[#F7F5F1] border border-[#E4E8F0] font-semibold">
                      {opt.label} · {formatCop(opt.priceCop)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E4E8F0] pt-3 space-y-2.5">
                <div className="text-xs font-mono bg-[#F7F5F1] border border-[#E4E8F0] rounded-lg px-3 py-2 text-[#131B2D] truncate">
                  /f/{c.slug}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-amber !py-1.5 !px-3 !text-xs" onClick={() => void copyLink(c.slug)}>
                    {copiedSlug === c.slug ? <Check size={14} /> : <Copy size={14} />}
                    {copiedSlug === c.slug ? "Copiado" : "Copiar enlace"}
                  </button>
                  <a
                    href={`/f/${c.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary !py-1.5 !px-3 !text-xs"
                  >
                    <ExternalLink size={14} /> Abrir formulario
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary !py-1.5 !px-3 !text-xs ml-auto"
                    onClick={() => openEdit(c)}
                  >
                    Editar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing !== undefined && (
        <div className="fixed inset-0 bg-[#131B2D]/45 grid place-items-center p-4 z-50">
          <form
            onSubmit={(e) => void submit(e)}
            key={editing?.id || "new-campaign"}
            className="card p-6 w-full max-w-2xl space-y-4 max-h-[90vh] overflow-auto"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-extrabold text-[#131B2D]">
                {editing ? "Editar enlace de campaña" : "Nuevo enlace de campaña"}
              </h2>
              <button type="button" onClick={() => setEditing(undefined)}>
                <X />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="label">Slug de URL (/f/...)</span>
                <input
                  className="input"
                  name="slug"
                  required
                  defaultValue={editing?.slug || ""}
                  placeholder="diciembre-emprendedores"
                />
              </label>
              <label className="block">
                <span className="label">Etiqueta destacada</span>
                <input
                  className="input"
                  name="badgeText"
                  defaultValue={editing?.badge_text || "Exclusiva Diciembre"}
                />
              </label>
            </div>

            <label className="block">
              <span className="label">Título principal</span>
              <input className="input" name="title" required defaultValue={editing?.title || ""} />
            </label>
            <label className="block">
              <span className="label">Subtítulo</span>
              <input className="input" name="subtitle" defaultValue={editing?.subtitle || ""} />
            </label>
            <label className="block">
              <span className="label">Mensaje de la campaña</span>
              <textarea className="input" name="description" rows={3} required defaultValue={editing?.description || ""} />
            </label>

            <div className="space-y-2 border border-[#E4E8F0] rounded-xl p-3.5 bg-[#F7F5F1]">
              <div className="flex justify-between items-center">
                <span className="text-xs font-extrabold uppercase text-[#131B2D]">Soluciones ofrecidas (COP)</span>
                <button
                  type="button"
                  className="text-xs font-bold text-[#0B3D91] hover:underline"
                  onClick={() =>
                    setOffers((prev) => [
                      ...prev,
                      { id: `opt-${Date.now()}`, label: "", priceCop: 0, billingLabel: "", description: "" },
                    ])
                  }
                >
                  + Agregar solución
                </button>
              </div>
              {offers.map((opt, idx) => (
                <div key={opt.id} className="grid sm:grid-cols-[1fr_110px_1fr_auto] gap-2 items-center bg-white p-2 rounded-lg border border-[#E4E8F0]">
                  <input
                    className="input !py-1 text-xs"
                    placeholder="Nombre solución"
                    value={opt.label}
                    required
                    onChange={(e) =>
                      setOffers((prev) => prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)))
                    }
                  />
                  <input
                    className="input !py-1 text-xs"
                    type="number"
                    placeholder="COP"
                    value={opt.priceCop}
                    required
                    onChange={(e) =>
                      setOffers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, priceCop: Number(e.target.value) } : item)),
                      )
                    }
                  />
                  <input
                    className="input !py-1 text-xs"
                    placeholder="Etiqueta precio"
                    value={opt.billingLabel}
                    required
                    onChange={(e) =>
                      setOffers((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, billingLabel: e.target.value } : item)),
                      )
                    }
                  />
                  {offers.length > 1 && (
                    <button
                      type="button"
                      className="text-red-600 p-1"
                      onClick={() => setOffers((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-[1fr_140px] gap-3">
              <label className="block">
                <span className="label">Texto autorización tratamiento de datos</span>
                <textarea
                  className="input text-xs"
                  name="privacyText"
                  rows={3}
                  required
                  defaultValue={editing?.privacy_text || DEFAULT_PRIVACY}
                />
              </label>
              <label className="block">
                <span className="label">Versión política</span>
                <input
                  className="input text-xs"
                  name="privacyVersion"
                  defaultValue={editing?.privacy_version || "2026-12-01"}
                />
                <label className="flex items-center gap-2 mt-4 text-sm font-bold">
                  <input type="checkbox" name="isActive" defaultChecked={editing ? editing.is_active : true} />
                  Enlace activo
                </label>
              </label>
            </div>

            {error && <p className="text-red-700 text-sm">{error}</p>}
            <button className="btn btn-primary w-full">Guardar enlace de campaña</button>
          </form>
        </div>
      )}
    </div>
  );
}
