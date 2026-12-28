"use client";
import { useState, useSyncExternalStore } from "react";
import { supabaseNavegador } from "@/lib/supabase-browser";
import { marcarActividad } from "@/lib/inactividad";

export default function Login() {
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  // La página es estática: la URL se lee recién en el navegador
  const porInactividad = useSyncExternalStore(
    () => () => {},
    () => location.search.includes("motivo=inactividad"),
    () => false,
  );

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true);
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseNavegador().auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    if (error) {
      setError("Email o contraseña incorrectos.");
      setCargando(false);
    } else {
      marcarActividad(); // si no, la sesión anterior vencida la cerraría al instante
      window.location.href = "/admin";
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="titulo text-4xl text-toldo">Panel de La Buena Suerte</h1>
      {porInactividad && (
        <p role="status" className="rounded-md bg-cartulina p-3 text-sm">Se cerró la sesión porque pasaron 20 minutos sin usar el panel. Volvé a entrar.</p>
      )}
      <form onSubmit={entrar} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Email
          <input name="email" type="email" required autoComplete="email" className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Contraseña
          <input name="password" type="password" required autoComplete="current-password" className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal" />
        </label>
        {error && <p role="alert" className="text-sm text-fibron">{error}</p>}
        <button disabled={cargando} className="rounded-md bg-toldo px-5 py-3 font-semibold text-white disabled:opacity-60">
          {cargando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
