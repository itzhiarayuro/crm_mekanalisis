"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Building2,
  Kanban,
  List,
  Mail,
  Phone,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { Client, ClientReminder } from "@/lib/types";
import { CLIENT_STATUS_OPTIONS } from "@/lib/client-input";
import { summarizePipeline } from "@/lib/reminder-input";
import { formatCop } from "@/lib/currency";
import { WorkTable, type WorkTableColumn } from "@/components/work-table";

type ViewMode = "kanban" | "lista" | "resumen";

const STAGE_DOT_COLOR: Record<string, string> = {
  prospecto: "#8892A4",
  tibia: "#0B3D91",
  caliente: "#F4A018",
  cliente_activo: "#16a34a",
  cliente_inactivo: "#dc2626",
};

const STAGE_LABELS: Record<string, string> = Object.fromEntries(CLIENT_STATUS_OPTIONS);

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [reminders, setReminders] = useState<ClientReminder[]>([]);
  const [view, setView] = useState<ViewMode>("kanban");
  const [search, setSearch] = useState("");
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [editing, setEditing] = useState<Client | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(0);

  async function load() {
    const [clientsRes, remindersRes] = await Promise.all([fetch("/api/clients"), fetch("/api/reminders")]);
    if (clientsRes.ok) setClients(await clientsRes.json());
    if (remindersRes.ok) setReminders(await remindersRes.json());
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/clients"), fetch("/api/reminders")])
      .then(async ([clientsRes, remindersRes]) => {
        if (!active) return;
        if (clientsRes.ok) setClients(await clientsRes.json());
        if (remindersRes.ok) setReminders(await remindersRes.json());
        setNowMs(Date.now());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const remindersByClient = useMemo(() => {
    const map = new Map<string, ClientReminder[]>();
    for (const r of reminders) {
      const arr = map.get(r.client_id) ?? [];
      arr.push(r);
      map.set(r.client_id, arr);
    }
    return map;
  }, [reminders]);

  const summary = useMemo(() => summarizePipeline(clients, reminders), [clients, reminders]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (q) {
        const hay = [c.name, c.company, c.email, c.phone, c.source]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (onlyUrgent) {
        const list = remindersByClient.get(c.id) ?? [];
        const hasOverdue = list.some((r) => new Date(r.due_at).getTime() <= nowMs);
        const isOpenWithoutAction = ["prospecto", "tibia", "caliente"].includes(c.status || "prospecto") && list.length === 0;
        return hasOverdue || isOpenWithoutAction;
      }
      return true;
    });
  }, [clients, search, onlyUrgent, remindersByClient, nowMs]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form);
    const existing = editing || null;
    const response = await fetch(existing ? `/api/clients/${existing.id}` : "/api/clients", {
      method: existing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "No se pudo guardar el cliente");
      return;
    }
    setEditing(undefined);
    await load();
  }

  async function moveStage(client: Client, nextStatus: string) {
    if ((client.status || "prospecto") === nextStatus) return;
    await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: client.name,
        email: client.email || "",
        company: client.company || "",
        phone: client.phone || "",
        type: client.type || "persona_natural",
        source: client.source || "",
        status: nextStatus,
        notes: client.notes || "",
        estimatedValue: client.estimated_value || 0,
      }),
    });
    await load();
  }

  const listColumns: WorkTableColumn<Client>[] = [
    {
      key: "name",
      label: "Cliente",
      width: 210,
      render: (c) => (
        <Link href={`/admin/clientes/${c.id}`} className="font-bold text-[#0B3D91] hover:underline">
          {c.name}
        </Link>
      ),
    },
    { key: "company", label: "Empresa", width: 170 },
    {
      key: "status",
      label: "Etapa",
      width: 170,
      value: (c) => STAGE_LABELS[c.status || "prospecto"] || c.status,
      render: (c) => (
        <span className={`badge badge-${c.status || "prospecto"}`}>
          {STAGE_LABELS[c.status || "prospecto"] || c.status}
        </span>
      ),
    },
    {
      key: "estimated_value",
      label: "Valor COP",
      type: "number",
      width: 140,
      render: (c) => <span className="font-bold">{formatCop(c.estimated_value)}</span>,
    },
    { key: "phone", label: "WhatsApp", width: 140 },
    { key: "email", label: "Correo", width: 190 },
    { key: "source", label: "Origen", width: 160 },
    {
      key: "open",
      label: "Ficha",
      width: 120,
      sortable: false,
      render: (c) => (
        <Link href={`/admin/clientes/${c.id}`} className="btn btn-secondary !py-1 !px-2.5 !text-xs">
          Abrir ficha
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#131B2D]">Clientes</h1>
          <p className="text-sm text-[#8892A4]">Tu pipeline comercial y gestión de relaciones</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#E4E8F0] rounded-xl p-1">
            <ViewBtn active={view === "kanban"} onClick={() => setView("kanban")} icon={<Kanban size={15} />} label="Kanban" />
            <ViewBtn active={view === "lista"} onClick={() => setView("lista")} icon={<List size={15} />} label="Lista" />
            <ViewBtn active={view === "resumen"} onClick={() => setView("resumen")} icon={<BarChart3 size={15} />} label="Resumen" />
          </div>

          <button className="btn btn-primary" onClick={() => setEditing(null)}>
            <Plus size={17} /> Nuevo cliente
          </button>
        </div>
      </div>

      <div className="card p-3 flex items-center gap-2.5">
        <Search size={18} className="text-[#8892A4]" />
        <input
          type="search"
          className="w-full bg-transparent outline-none text-sm text-[#131B2D]"
          placeholder="Buscar por nombre, empresa, email, teléfono u origen..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E4E8F0] text-[#131B2D]">
          <span className="w-2 h-2 rounded-full bg-red-500" />
          {summary.attentionCount} requieren atención
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E4E8F0] text-[#131B2D]">
          <span className="w-2 h-2 rounded-full bg-[#F4A018]" />
          {summary.withoutNextActionCount} sin próxima acción
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E4E8F0] text-[#0B3D91]">
          Pipeline abierto: {formatCop(summary.openPipelineCop)}
        </span>
        <button
          type="button"
          onClick={() => setOnlyUrgent((v) => !v)}
          className={`px-3 py-1.5 rounded-full border transition ${
            onlyUrgent
              ? "bg-[#131B2D] text-white border-[#131B2D]"
              : "bg-white text-[#131B2D] border-[#E4E8F0] hover:bg-[#F7F5F1]"
          }`}
        >
          Solo lo urgente
        </button>
      </div>

      {error && <p className="p-3 bg-red-50 text-red-700 text-sm rounded-xl">{error}</p>}

      {loading ? (
        <div className="card p-8 text-sm text-[#8892A4]">Cargando clientes…</div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {CLIENT_STATUS_OPTIONS.map(([stageKey, stageLabel]) => {
            const stageClients = filteredClients.filter((c) => (c.status || "prospecto") === stageKey);
            return (
              <section
                key={stageKey}
                className="bg-white/80 border border-[#E4E8F0] rounded-2xl p-3 space-y-3 min-h-[260px]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData("text/plain");
                  const dropped = clients.find((item) => item.id === id);
                  if (dropped) void moveStage(dropped, stageKey);
                }}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 font-extrabold text-sm text-[#131B2D]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: STAGE_DOT_COLOR[stageKey] || "#8892A4" }}
                    />
                    {stageLabel}
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#F7F5F1] border border-[#E4E8F0] text-[#5a6578]">
                    {stageClients.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {stageClients.map((client) => {
                    const clientReminders = remindersByClient.get(client.id) ?? [];
                    const nextReminder = clientReminders[0];
                    const isOverdue = Boolean(nextReminder && nowMs > 0 && new Date(nextReminder.due_at).getTime() <= nowMs);
                    return (
                      <article
                        key={client.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", client.id)}
                        className="bg-white border border-[#E4E8F0] rounded-xl p-3 shadow-xs hover:border-[#0B3D91] transition space-y-2 cursor-grab"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/admin/clientes/${client.id}`} className="font-bold text-sm text-[#131B2D] hover:text-[#0B3D91]">
                            {client.name}
                          </Link>
                          {client.estimated_value > 0 && (
                            <span className="text-[11px] font-extrabold text-[#0B3D91] whitespace-nowrap">
                              {formatCop(client.estimated_value)}
                            </span>
                          )}
                        </div>

                        {client.company && (
                          <p className="text-xs text-[#5a6578] flex items-center gap-1 truncate">
                            <Building2 size={12} /> {client.company}
                          </p>
                        )}
                        {client.phone && (
                          <p className="text-xs text-[#8892A4] flex items-center gap-1">
                            <Phone size={12} /> {client.phone}
                          </p>
                        )}
                        {client.email && (
                          <p className="text-xs text-[#8892A4] flex items-center gap-1 truncate">
                            <Mail size={12} /> {client.email}
                          </p>
                        )}

                        <div
                          className={`text-[11px] rounded-lg px-2.5 py-1.5 border flex items-center gap-1.5 ${
                            isOverdue
                              ? "bg-red-50 border-red-200 text-red-700"
                              : nextReminder
                                ? "bg-[#F7F5F1] border-[#E4E8F0] text-[#131B2D]"
                                : "bg-amber-50/70 border-amber-200 text-amber-900"
                          }`}
                        >
                          <AlertCircle size={12} className="shrink-0" />
                          <span className="truncate">
                            {nextReminder
                              ? `${nextReminder.title} · ${new Date(nextReminder.due_at).toLocaleDateString("es-CO")}`
                              : "Sin próxima acción"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-[#8892A4] truncate max-w-[110px]">
                            {client.source || "Directo"}
                          </span>
                          <Link
                            href={`/admin/clientes/${client.id}`}
                            className="text-xs font-bold text-[#0B3D91] hover:underline"
                          >
                            Abrir →
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                  {stageClients.length === 0 && (
                    <p className="text-xs text-[#8892A4] text-center py-6 border border-dashed border-[#E4E8F0] rounded-xl">
                      Sin clientes en esta etapa
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : view === "lista" ? (
        <section className="card p-4">
          <WorkTable
            tableId="clientes-pipeline"
            rows={filteredClients}
            columns={listColumns}
            emptyMessage="No hay clientes que coincidan con el filtro."
          />
        </section>
      ) : (
        <section className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CLIENT_STATUS_OPTIONS.map(([stageKey, stageLabel]) => {
            const list = filteredClients.filter((c) => (c.status || "prospecto") === stageKey);
            const total = list.reduce((acc, c) => acc + (c.estimated_value || 0), 0);
            return (
              <div key={stageKey} className="card p-5 space-y-2">
                <span className={`badge badge-${stageKey}`}>{stageLabel}</span>
                <p className="text-3xl font-extrabold text-[#131B2D]">{list.length}</p>
                <p className="text-xs font-bold text-[#0B3D91]">{formatCop(total)}</p>
              </div>
            );
          })}
        </section>
      )}

      {editing !== undefined && (
        <ClientDialog
          client={editing}
          error={error}
          onClose={() => {
            setEditing(undefined);
            setError("");
          }}
          onSubmit={submit}
        />
      )}
    </div>
  );
}

function ViewBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
        active ? "bg-[#131B2D] text-white" : "text-[#5a6578] hover:text-[#131B2D]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ClientDialog({
  client,
  error,
  onClose,
  onSubmit,
}: {
  client: Client | null;
  error: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  return (
    <div className="fixed inset-0 bg-[#131B2D]/45 grid place-items-center p-4 z-50">
      <form
        className="card p-6 w-full max-w-lg space-y-3.5 max-h-[90vh] overflow-auto"
        onSubmit={(event) => void onSubmit(event)}
        key={client?.id || "new"}
      >
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-extrabold text-[#131B2D]">{client ? "Editar cliente" : "Nuevo cliente"}</h2>
          <button type="button" onClick={onClose}>
            <X />
          </button>
        </div>
        <Field name="name" label="Nombre completo" required value={client?.name} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Field name="company" label="Empresa / Negocio" value={client?.company || ""} />
          <Field name="phone" label="WhatsApp o teléfono" value={client?.phone || ""} />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field name="email" label="Correo" type="email" value={client?.email || ""} />
          <Field
            name="estimatedValue"
            label="Valor estimado (COP)"
            type="number"
            value={String(client?.estimated_value ?? 0)}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Select
            name="type"
            label="Tipo"
            value={client?.type || "persona_natural"}
            options={[
              ["persona_natural", "Persona natural"],
              ["empresa", "Empresa"],
            ]}
          />
          <Select
            name="status"
            label="Etapa"
            value={client?.status || "prospecto"}
            options={[...CLIENT_STATUS_OPTIONS]}
          />
        </div>
        <Field name="source" label="Canal de origen" value={client?.source || ""} />
        <label className="block">
          <span className="label">Notas</span>
          <textarea className="input" name="notes" rows={3} defaultValue={client?.notes || ""} />
        </label>
        {error && <p className="text-red-700 text-sm">{error}</p>}
        <button className="btn btn-primary w-full">Guardar cliente</button>
      </form>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  required = false,
  value = "",
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  value?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" name={name} type={type} required={required} defaultValue={value} />
    </label>
  );
}

function Select({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={value}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
