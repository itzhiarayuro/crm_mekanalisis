import Link from "next/link";
import { FileCheck2, Files, Link2, Send, UserPlus, Users } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const supabase = getSupabaseAdmin();
  const [{ data: contracts }, { count: clients }, { count: prospects }] = await Promise.all([
    supabase
      .from("contracts")
      .select("id,title,status,signer_name,created_at")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.from("clientes").select("id", { count: "exact", head: true }),
    supabase.from("prospectos").select("id", { count: "exact", head: true }).eq("status", "nuevo"),
  ]);
  const rows = contracts || [];
  const all = await supabase.from("contracts").select("status");
  const stats = all.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#131B2D]">Resumen</h1>
          <p className="text-sm text-[#8892A4] mt-1">Prospectos de campaña, clientes, contratos y actividad reciente.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-amber" href="/admin/campanas">
            <Link2 size={16} /> Campañas
          </Link>
          <Link className="btn btn-primary" href="/admin/contratos/nuevo">
            Nuevo contrato
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <Stat icon={<UserPlus size={20} />} label="Prospectos nuevos" value={prospects || 0} accent="#F4A018" />
        <Stat icon={<Users size={20} />} label="Clientes" value={clients || 0} accent="#0B3D91" />
        <Stat icon={<Files size={20} />} label="Contratos" value={stats.length} accent="#131B2D" />
        <Stat icon={<Send size={20} />} label="Pendientes firma" value={stats.filter((x) => x.status === "PENDING").length} accent="#0B3D91" />
        <Stat icon={<FileCheck2 size={20} />} label="Firmados" value={stats.filter((x) => x.status === "SIGNED").length} accent="#16a34a" />
      </div>

      <section className="card overflow-hidden">
        <div className="p-5 border-b border-[#E4E8F0] flex justify-between items-center">
          <h2 className="font-extrabold text-[#131B2D]">Contratos recientes</h2>
          <Link className="text-[#0B3D91] font-bold text-sm hover:underline" href="/admin/contratos">
            Ver todos
          </Link>
        </div>
        {rows.length === 0 ? (
          <p className="p-8 text-sm text-[#8892A4] text-center">Todavía no hay contratos.</p>
        ) : (
          <div className="divide-y divide-[#E4E8F0]">
            {rows.map((row) => (
              <Link
                key={row.id}
                href={`/admin/contratos/${row.id}`}
                className="p-4 flex items-center justify-between hover:bg-[#F7F5F1] transition"
              >
                <div>
                  <p className="font-bold text-[#131B2D]">{row.title}</p>
                  <p className="text-xs text-[#8892A4]">{row.signer_name}</p>
                </div>
                <StatusBadge status={row.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="card p-4 flex items-center gap-3.5">
      <span
        className="w-11 h-11 rounded-xl grid place-items-center shrink-0"
        style={{ background: `${accent}18`, color: accent }}
      >
        {icon}
      </span>
      <div>
        <p className="text-2xl font-extrabold text-[#131B2D]">{value}</p>
        <p className="text-xs font-semibold text-[#8892A4]">{label}</p>
      </div>
    </div>
  );
}
