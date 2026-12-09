"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, MessageCircle, X } from "lucide-react";
import type { Prospect } from "@/lib/types";
import { PROSPECT_STATUS_OPTIONS } from "@/lib/prospect-input";
import { formatCop } from "@/lib/currency";
import { WorkTable, type WorkTableColumn } from "@/components/work-table";

const STATUS_LABELS: Record<string, string> = Object.fromEntries(PROSPECT_STATUS_OPTIONS);

export default function ProspectsPage() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Prospect | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/prospects");
    if (res.ok) setProspects(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/prospects")
      .then(async (res) => {
        if (active && res.ok) setProspects(await res.json());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function changeStatus(id: string, status: string) {
    setError("");
    setBusyId(id);
    const res = await fetch(`/api/prospects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusyId(null);
    if (!res.ok) {
      const body = await res.json();
      setError(body.error || "No se pudo actualizar el estado");
      return;
    }
    await load();
  }

  async function convertToClient(prospect: Prospect) {
    setError("");
    setBusyId(prospect.id);
    const res = await fetch(`/api/prospects/${prospect.id}`, { method: "POST" });
    const body = await res.json();
    setBusyId(null);
    if (!res.ok) {
      setError(body.error || "No se pudo convertir a cliente");
      return;
    }
    await load();
  }

  const columns: WorkTableColumn<Prospect>[] = [
    {
      key: "created_at",
      label: "Fecha",
      type: "date",
      width: 130,
      value: (row) => row.created_at.slice(0, 10),
      render: (row) => (
        <span className="text-xs text-[#5a6578]">
          {new Date(row.created_at).toLocaleDateString("es-CO")}
        </span>
      ),
    },
    {
      key: "name",
      label: "Emprendedor",
      width: 180,
      render: (row) => (
        <div>
          <p className="font-bold text-[#131B2D]">{row.name}</p>
          <p className="text-xs text-[#8892A4]">{row.business_name || "Sin nombre de negocio"}</p>
        </div>
      ),
    },
    {
      key: "phone",
      label: "WhatsApp",
      width: 145,
      render: (row) => {
        const digits = row.phone.replace(/\D/g, "");
        return (
          <a
            href={`https://wa.me/${digits.length === 10 ? `57${digits}` : digits}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3D91] hover:underline"
          >
            <MessageCircle size={14} className="text-emerald-600" />
            {row.phone}
          </a>
        );
      },
    },
    {
      key: "selected_solution",
      label: "Solución",
      width: 190,
      render: (row) => <span className="font-semibold text-xs">{row.selected_solution}</span>,
    },
    {
      key: "estimated_cop",
      label: "Valor COP",
      type: "number",
      width: 135,
      render: (row) => <span className="font-bold text-[#131B2D]">{formatCop(row.estimated_cop)}</span>,
    },
    {
      key: "campaign_slug",
      label: "Campaña",
      width: 165,
      render: (row) => <span className="badge">{row.campaign_slug}</span>,
    },
    {
      key: "privacy_accepted",
      label: "Datos",
      width: 110,
      sortable: false,
      render: (row) =>
        row.privacy_accepted ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={14} /> Aceptó
          </span>
        ) : (
          <span className="text-xs text-red-700">Sin registro</span>
        ),
    },
    {
      key: "status",
      label: "Estado",
      width: 150,
      value: (row) => STATUS_LABELS[row.status] || row.status,
      render: (row) => (
        <select
          className="border border-[#E4E8F0] rounded-lg px-2 py-1 text-xs font-semibold bg-white text-[#131B2D]"
          value={row.status}
          disabled={busyId === row.id}
          onChange={(e) => void changeStatus(row.id, e.target.value)}
        >
          {PROSPECT_STATUS_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "actions",
      label: "Acciones",
      width: 220,
      sortable: false,
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-secondary !py-1 !px-2.5 !text-xs"
            onClick={() => setSelected(row)}
          >
            <Eye size={13} /> Detalle
          </button>
          {row.converted_client_id ? (
            <Link
              href={`/admin/clientes/${row.converted_client_id}`}
              className="btn btn-secondary !py-1 !px-2.5 !text-xs !text-[#0B3D91]"
            >
              Ver cliente <ArrowRight size={13} />
            </Link>
          ) : (
            <button
              type="button"
              disabled={busyId === row.id}
              className="btn btn-primary !py-1 !px-2.5 !text-xs"
              onClick={() => void convertToClient(row)}
            >
              Convertir
            </button>
          )}
        </div>
      ),
    },
  ];

  const totalNuevos = prospects.filter((p) => p.status === "nuevo").length;
  const totalConvertidos = prospects.filter((p) => Boolean(p.converted_client_id)).length;
  const valorPotencial = prospects
    .filter((p) => p.status !== "descartado")
    .reduce((acc, p) => acc + (p.estimated_cop || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#131B2D]">Prospectos de Campaña</h1>
          <p className="text-sm text-[#8892A4] mt-1">
            Registros recibidos desde tus enlaces públicos con autorización de datos personales.
          </p>
        </div>
        <Link href="/admin/campanas" className="btn btn-amber">
          Gestionar enlaces
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total prospectos" value={String(prospects.length)} />
        <StatCard label="Nuevos sin revisar" value={String(totalNuevos)} accent="#F4A018" />
        <StatCard label="Convertidos a clientes" value={String(totalConvertidos)} accent="#0B3D91" />
        <StatCard label="Potencial estimado" value={formatCop(valorPotencial)} />
      </div>

      {error && <p className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</p>}

      <section className="card p-4">
        {loading ? (
          <p className="p-8 text-sm text-[#8892A4]">Cargando prospectos…</p>
        ) : (
          <WorkTable
            tableId="prospectos-campana"
            rows={prospects}
            columns={columns}
            emptyMessage="Aún no han ingresado prospectos desde tus enlaces de campaña."
          />
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 bg-[#131B2D]/45 grid place-items-center p-4 z-50">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#131B2D]">{selected.name}</h2>
                <p className="text-sm text-[#8892A4]">{selected.business_name || "Emprendimiento"}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Cerrar">
                <X />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm bg-[#F7F5F1] p-4 rounded-xl border border-[#E4E8F0]">
              <div>
                <span className="text-xs font-bold text-[#8892A4] uppercase">Solución</span>
                <p className="font-bold">{selected.selected_solution}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-[#8892A4] uppercase">Valor estimado</span>
                <p className="font-bold">{formatCop(selected.estimated_cop)}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-[#8892A4] uppercase">WhatsApp</span>
                <p className="font-semibold">{selected.phone}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-[#8892A4] uppercase">Correo</span>
                <p className="font-semibold">{selected.email || "No registrado"}</p>
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-[#8892A4] uppercase">¿Qué necesita su negocio?</span>
              <p className="mt-1 text-sm whitespace-pre-wrap bg-white border border-[#E4E8F0] rounded-xl p-3">
                {selected.business_need}
              </p>
            </div>
            <div className="text-xs text-[#8892A4] border-t border-[#E4E8F0] pt-3">
              Tratamiento de datos ({selected.privacy_version}):{" "}
              {selected.privacy_accepted_at
                ? `Aceptado el ${new Date(selected.privacy_accepted_at).toLocaleString("es-CO")}`
                : "Registrado"}{" "}
              {selected.privacy_ip ? `· IP ${selected.privacy_ip}` : ""}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[#8892A4]">{label}</p>
      <p className="text-2xl font-extrabold mt-1" style={{ color: accent || "#131B2D" }}>
        {value}
      </p>
    </div>
  );
}
