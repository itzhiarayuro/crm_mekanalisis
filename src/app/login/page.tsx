"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { MekanalisisLogo } from "@/components/mekanalisis-logo";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const body = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(body.error || "No fue posible iniciar sesión");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="min-h-screen grid place-items-center p-5 bg-[#F7F5F1]">
      <section className="card w-full max-w-md p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-14 w-14 rounded-2xl bg-[#F7F5F1] border border-[#E4E8F0] grid place-items-center p-1.5">
            <MekanalisisLogo size={42} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#131B2D]">Mekanálisis</h1>
            <p className="text-sm text-[#8892A4]">CRM Comercial y Contratos</p>
          </div>
        </div>
        <h2 className="text-2xl font-extrabold mb-1 text-[#131B2D]">Acceso privado</h2>
        <p className="text-sm text-[#8892A4] mb-6">Ingresa con la cuenta administradora.</p>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="label">Correo</span>
            <input className="input" name="email" type="email" required autoComplete="email" />
          </label>
          <label className="block">
            <span className="label">Contraseña</span>
            <input className="input" name="password" type="password" required autoComplete="current-password" />
          </label>
          {error && <p className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>}
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading && <span className="spinner" />}
            {loading ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      </section>
    </main>
  );
}
