import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard, Users, Files, UserPlus, Link2 } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { MekanalisisLogo } from "@/components/mekanalisis-logo";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await getAdminSession())) redirect("/login");

  return (
    <div className="min-h-screen bg-[#F7F5F1] text-[#131B2D]">
      <header className="bg-[#F7F5F1]/95 backdrop-blur border-b border-[#E4E8F0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3 font-extrabold tracking-tight text-[#131B2D]">
            <div className="w-10 h-10 rounded-xl bg-[#F7F5F1] border border-[#E4E8F0] grid place-items-center p-1">
              <MekanalisisLogo size={30} />
            </div>
            <div className="leading-tight">
              <span className="block text-base">Mekanálisis</span>
              <span className="block text-[11px] font-semibold text-[#8892A4]">CRM Comercial</span>
            </div>
          </Link>
          <LogoutButton />
        </div>
      </header>

      <div className="max-w-7xl mx-auto grid md:grid-cols-[220px_1fr] gap-6 px-4 py-6">
        <nav className="bg-[#131B2D] text-[#F7F5F1] rounded-2xl h-fit p-3 flex md:flex-col gap-1 overflow-auto shadow-sm">
          <Nav href="/admin" icon={<LayoutDashboard size={17} />} label="Resumen" />
          <Nav href="/admin/prospectos" icon={<UserPlus size={17} />} label="Prospectos" />
          <Nav href="/admin/clientes" icon={<Users size={17} />} label="Clientes" />
          <Nav href="/admin/campanas" icon={<Link2 size={17} />} label="Campañas" />
          <Nav href="/admin/contratos" icon={<Files size={17} />} label="Contratos" />
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

function Nav({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-white/10 font-semibold text-sm whitespace-nowrap transition-colors"
    >
      <span className="text-[#F4A018]">{icon}</span>
      {label}
    </Link>
  );
}
