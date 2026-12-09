"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Bell,
  Building2,
  CheckSquare,
  Files,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Square,
  Trash2,
} from "lucide-react";
import type { Client, ClientActivity, ClientReminder } from "@/lib/types";
import { CLIENT_STATUS_OPTIONS } from "@/lib/client-input";
import { REMINDER_KIND_OPTIONS } from "@/lib/reminder-input";
import { formatCop } from "@/lib/currency";

type ContractSummary = {
  id: string;
  title: string;
  status: string;
  public_id: string;
  created_at: string;
  signed_at: string | null;
};

type TabKey = "recordatorios" | "contratos" | "actividad";

const STAGE_LABELS: Record<string, string> = Object.fromEntries(CLIENT_STATUS_OPTIONS);

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [client, setClient] = useState<Client | null>(null);
  const [contracts, setContracts] = useState<ContractSummary[]>([]);
  const [reminders, setReminders] = useState<ClientReminder[]>([]);
  const [activities, setActivities] = useState<ClientActivity[]>([]);
  const [tab, setTab] = useState<TabKey>("recordatorios");
  const [notes, setNotes] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("0");
  const [noteInput, setNoteInput] = useState("");
  const [showNewReminder, setShowNewReminder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const applyDetail = useCallback((body: {
    client: Client;
    contracts: ContractSummary[];
    reminders: ClientReminder[];
    activities: ClientActivity[];
  }) => {
    setClient(body.client);
    setNotes(body.client.notes || "");
    setEstimatedValue(String(body.client.estimated_value ?? 0));
    setContracts(body.contracts || []);
    setReminders(body.reminders || []);
    setActivities(body.activities || []);
  }, []);

  const load = useCallback(async () => {
    const res = await fetch(`/api/clients/${id}/detail`);
    if (!res.ok) {
      setError("No se pudo cargar el cliente");
      setLoading(false);
      return;
    }
    applyDetail(await res.json());
    setLoading(false);
  }, [id, applyDetail]);

  useEffect(() => {
    let active = true;
    fetch(`/api/clients/${id}/detail`)
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setError("No se pudo cargar el cliente");
          return;
        }
        applyDetail(await res.json());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, applyDetail]);

  async function updateClientFields(patch: { status?: string; notes?: string; estimatedValue?: number }) {
    if (!client) return;
    setError("");
    const res = await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: client.name,
        email: client.email || "",
        company: client.company || "",
        phone: client.phone || "",
        type: client.type || "persona_natural",
        source: client.source || "",
        status: patch.status ?? client.status ?? "prospecto",
        notes: patch.notes ?? notes,
        estimatedValue: patch.estimatedValue ?? (Number(estimatedValue) || 0),
      }),
    });
    if (!res.ok) {
      const body = await res.json();
      setError(body.error || "No se pudo actualizar el cliente");
      return;
    }
    await load();
  }

  async function removeClient() {
    if (!client) return;
    if (!window.confirm(`¿Eliminar a ${client.name}? Esta acción no se puede deshacer.`)) return;
    const res = await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error || "No se pudo eliminar el cliente");
      return;
    }
    router.push("/admin/clientes");
  }

  async function createReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const res = await fetch(`/api/clients/${id}/reminders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        dueAt: new Date(String(form.get("dueAt"))).toISOString(),
        kind: form.get("kind"),
      }),
    });
    if (res.ok) {
      setShowNewReminder(false);
      await load();
    }
  }

  async function toggleReminder(reminder: ClientReminder) {
    await fetch(`/api/clients/${id}/reminders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reminderId: reminder.id, completed: !reminder.completed }),
    });
    await load();
  }

  async function addActivityNote(event: FormEvent) {
    event.preventDefault();
    if (!noteInput.trim()) return;
    const res = await fetch(`/api/clients/${id}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "note", description: noteInput.trim() }),
    });
    if (res.ok) {
      setNoteInput("");
      await load();
    }
  }

  if (loading) return <div className="card p-8 text-sm text-[#8892A4]">Cargando ficha del cliente…</div>;
  if (!client) return <div className="card p-8 text-sm text-red-700">{error || "Cliente no encontrado"}</div>;

  const phoneDigits = (client.phone || "").replace(/\D/g, "");
  const whatsappUrl = phoneDigits
    ? `https://wa.me/${phoneDigits.length === 10 ? `57${phoneDigits}` : phoneDigits}`
    : null;
  const stage = client.status || "prospecto";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2 text-[#5a6578] font-semibold">
          <Link href="/admin/clientes" className="inline-flex items-center gap-1 hover:text-[#0B3D91]">
            <ArrowLeft size={16} /> Pipeline
          </Link>
          <span>/</span>
          <Link href="/admin/clientes" className="hover:text-[#0B3D91]">
            Clientes
          </Link>
          <span>/</span>
          <span className="font-extrabold text-[#131B2D]">{client.name}</span>
        </div>
        <button
          type="button"
          onClick={() => void removeClient()}
          className="btn btn-danger !py-1.5 !px-3 !text-xs"
          title="Eliminar cliente"
        >
          <Trash2 size={14} /> Eliminar
        </button>
      </div>

      {error && <p className="p-3 bg-red-50 text-red-700 text-sm rounded-xl">{error}</p>}

      <div className="grid lg:grid-cols-[330px_1fr] gap-5 items-start">
        <aside className="card p-5 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#131B2D] text-[#F4A018] font-extrabold text-xl grid place-items-center shrink-0">
              {client.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold text-[#131B2D] truncate">{client.name}</h1>
              <p className="text-xs text-[#5a6578] flex items-center gap-1 truncate">
                <Building2 size={12} /> {client.company || "Sin empresa"}
              </p>
              <span className={`badge badge-${stage} mt-1.5`}>{STAGE_LABELS[stage] || stage}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn !bg-emerald-600 hover:!bg-emerald-700 !text-white w-full"
              >
                <MessageCircle size={16} /> WhatsApp
              </a>
            ) : (
              <button type="button" disabled className="btn btn-secondary opacity-50 w-full">
                <MessageCircle size={16} /> Sin tel.
              </button>
            )}

            {client.email ? (
              <a href={`mailto:${client.email}`} className="btn btn-primary w-full">
                <Mail size={16} /> Email
              </a>
            ) : (
              <button type="button" disabled className="btn btn-secondary opacity-50 w-full">
                <Mail size={16} /> Sin email
              </button>
            )}
          </div>

          <div className="space-y-1.5 text-sm border-t border-[#E4E8F0] pt-4">
            <p className="text-[#0B3D91] font-semibold truncate">{client.email || "Sin correo registrado"}</p>
            <p className="text-[#131B2D] font-semibold">{client.phone || "Sin WhatsApp"}</p>
            <p className="text-xs text-[#8892A4]">Origen: {client.source || "Directo"}</p>
          </div>

          <div className="space-y-2 border-t border-[#E4E8F0] pt-4">
            <label className="block">
              <span className="text-xs font-bold uppercase text-[#8892A4]">Valor estimado (COP)</span>
              <input
                type="number"
                className="input mt-1 !py-1.5 text-sm font-bold"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase text-[#8892A4]">Notas</span>
              <textarea
                className="input mt-1 text-sm"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            <button
              type="button"
              onClick={() => void updateClientFields({ notes, estimatedValue: Number(estimatedValue) || 0 })}
              className="btn btn-secondary w-full !py-1.5 !text-xs"
            >
              <Save size={13} /> Guardar notas y valor
            </button>
          </div>

          <div className="border-t border-[#E4E8F0] pt-4 space-y-2">
            <p className="text-xs font-bold uppercase text-[#8892A4]">Mover a etapa</p>
            <div className="flex flex-wrap gap-1.5">
              {CLIENT_STATUS_OPTIONS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void updateClientFields({ status: key })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                    stage === key
                      ? "bg-[#131B2D] text-white border-[#131B2D]"
                      : "bg-[#F7F5F1] text-[#131B2D] border-[#E4E8F0] hover:border-[#0B3D91]"
                  }`}
                >
                  → {label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-[#8892A4] border-t border-[#E4E8F0] pt-3 space-y-0.5">
            <p>Creado: {new Date(client.created_at).toLocaleDateString("es-CO")}</p>
            <p>Actualizado: {new Date(client.updated_at).toLocaleDateString("es-CO")}</p>
          </div>
        </aside>

        <section className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="card p-4 border-l-4 border-l-[#0B3D91]">
              <p className="text-xs font-bold uppercase text-[#8892A4]">Contratos</p>
              <p className="text-3xl font-extrabold text-[#131B2D] mt-1">{contracts.length}</p>
            </div>
            <div className="card p-4 border-l-4 border-l-[#F4A018]">
              <p className="text-xs font-bold uppercase text-[#8892A4]">Valor total</p>
              <p className="text-2xl font-extrabold text-[#131B2D] mt-1">{formatCop(client.estimated_value)}</p>
            </div>
            <div className="card p-4 border-l-4 border-l-[#131B2D]">
              <p className="text-xs font-bold uppercase text-[#8892A4]">Estado</p>
              <p className="text-xl font-extrabold text-[#131B2D] mt-1">{STAGE_LABELS[stage] || stage}</p>
            </div>
          </div>

          <div className="inline-flex bg-white border border-[#E4E8F0] rounded-xl p-1 gap-1">
            <TabBtn
              active={tab === "recordatorios"}
              onClick={() => setTab("recordatorios")}
              icon={<Bell size={15} />}
              label={`Recordatorios (${reminders.filter((r) => !r.completed).length})`}
            />
            <TabBtn
              active={tab === "contratos"}
              onClick={() => setTab("contratos")}
              icon={<Files size={15} />}
              label={`Contratos (${contracts.length})`}
            />
            <TabBtn
              active={tab === "actividad"}
              onClick={() => setTab("actividad")}
              icon={<Activity size={15} />}
              label="Actividad"
            />
          </div>

          {tab === "recordatorios" && (
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h2 className="font-extrabold text-[#131B2D]">Recordatorios y alertas</h2>
                  <p className="text-xs text-[#8892A4]">Programa llamadas, seguimientos, correos y reuniones.</p>
                </div>
                <button type="button" className="btn btn-amber" onClick={() => setShowNewReminder((v) => !v)}>
                  <Plus size={16} /> Nuevo
                </button>
              </div>

              {showNewReminder && (
                <form
                  onSubmit={(e) => void createReminder(e)}
                  className="bg-[#F7F5F1] border border-[#E4E8F0] rounded-xl p-4 grid sm:grid-cols-[1fr_200px_140px_auto] gap-3 items-end"
                >
                  <label className="block">
                    <span className="label text-xs">Próxima acción</span>
                    <input className="input !py-1.5 text-sm" name="title" required placeholder="Ej. Llamar para cerrar" />
                  </label>
                  <label className="block">
                    <span className="label text-xs">Fecha y hora</span>
                    <input className="input !py-1.5 text-sm" name="dueAt" type="datetime-local" required />
                  </label>
                  <label className="block">
                    <span className="label text-xs">Tipo</span>
                    <select className="input !py-1.5 text-sm" name="kind" defaultValue="follow_up">
                      {REMINDER_KIND_OPTIONS.map(([val, lbl]) => (
                        <option key={val} value={val}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="btn btn-primary !py-2">Guardar</button>
                </form>
              )}

              <div className="divide-y divide-[#E4E8F0]">
                {reminders.length === 0 ? (
                  <p className="py-6 text-sm text-[#8892A4] text-center">No hay recordatorios registrados.</p>
                ) : (
                  reminders.map((r) => (
                    <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => void toggleReminder(r)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        {r.completed ? (
                          <CheckSquare size={18} className="text-emerald-600 shrink-0" />
                        ) : (
                          <Square size={18} className="text-[#0B3D91] shrink-0" />
                        )}
                        <span className={`text-sm font-semibold ${r.completed ? "line-through text-[#8892A4]" : "text-[#131B2D]"}`}>
                          {r.title}
                        </span>
                      </button>
                      <span className="text-xs text-[#8892A4] whitespace-nowrap">
                        {new Date(r.due_at).toLocaleString("es-CO")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "contratos" && (
            <div className="card p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-extrabold text-[#131B2D]">Contratos del cliente</h2>
                <Link href="/admin/contratos/nuevo" className="btn btn-primary !py-1.5 !px-3 !text-xs">
                  <Plus size={14} /> Nuevo contrato
                </Link>
              </div>
              {contracts.length === 0 ? (
                <p className="py-6 text-sm text-[#8892A4] text-center">Este cliente aún no tiene contratos.</p>
              ) : (
                <div className="divide-y divide-[#E4E8F0]">
                  {contracts.map((c) => (
                    <Link
                      key={c.id}
                      href={`/admin/contratos/${c.id}`}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-[#F7F5F1] px-2 rounded-lg"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#131B2D]">{c.title}</p>
                        <p className="text-xs text-[#8892A4]">{new Date(c.created_at).toLocaleDateString("es-CO")}</p>
                      </div>
                      <span className={`badge badge-${c.status}`}>{c.status}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "actividad" && (
            <div className="card p-5 space-y-4">
              <form onSubmit={(e) => void addActivityNote(e)} className="flex gap-2">
                <input
                  className="input text-sm"
                  placeholder="Registrar una interacción o nota rápida..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <button className="btn btn-primary shrink-0">Agregar</button>
              </form>
              <div className="divide-y divide-[#E4E8F0]">
                {activities.length === 0 ? (
                  <p className="py-6 text-sm text-[#8892A4] text-center">Sin actividad registrada aún.</p>
                ) : (
                  activities.map((a) => (
                    <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                      <p className="text-sm text-[#131B2D]">{a.description}</p>
                      <span className="text-xs text-[#8892A4] whitespace-nowrap">
                        {new Date(a.created_at).toLocaleString("es-CO")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function TabBtn({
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
