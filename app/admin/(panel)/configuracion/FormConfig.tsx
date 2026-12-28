"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase-browser";

type Zona = { id: number; barrio: string; costo: number; activa: boolean };
type Cuenta = { id: number; banco: string; titular: string; alias: string; cbu: string; activa: boolean };
type Config = {
  nombre_negocio: string; frase: string; barrio: string; direccion: string | null; horarios: string | null;
  publicacion_automatica: boolean; descuento_transferencia: number; horas_vencimiento_transferencia: number;
  tienda_abierta: boolean; mensaje_cerrado: string | null;
};

const campo = "rounded-md border border-gris/40 bg-white px-3 py-2";
const etiqueta = "flex flex-col gap-1 text-sm font-semibold";

export default function FormConfig({ config, zonas, cuentas }: { config: Config; zonas: Zona[]; cuentas: Cuenta[] }) {
  const abierta = config.tienda_abierta !== false; // sin la migración 0005 la columna no existe: se toma como abierta
  const router = useRouter();
  const sb = supabaseNavegador();
  const [msg, setMsg] = useState("");

  const resultado = (error: { message: string } | null, ok: string) => {
    setMsg(error ? `No se pudo guardar: ${error.message}` : ok);
    if (!error) router.refresh();
  };

  async function guardarNegocio(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await sb.from("configuracion").update({
      nombre_negocio: String(f.get("nombre_negocio")),
      frase: String(f.get("frase")),
      barrio: String(f.get("barrio")),
      direccion: String(f.get("direccion")) || null,
      horarios: String(f.get("horarios")) || null,
      publicacion_automatica: f.get("publicacion_automatica") === "on",
      descuento_transferencia: Number(f.get("descuento_transferencia")) || 0,
      horas_vencimiento_transferencia: Number(f.get("horas_vencimiento_transferencia")) || 24,
    }).eq("id", 1);
    resultado(error, "Configuración guardada.");
  }

  async function abrirCerrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mensaje = String(new FormData(e.currentTarget).get("mensaje_cerrado")).trim() || null;
    const abrir = !abierta;
    if (!abrir && !confirm("¿Cerrar la tienda? Los clientes no van a poder hacer pedidos hasta que la vuelvas a abrir.")) return;
    const { error } = await sb.from("configuracion").update({ tienda_abierta: abrir, mensaje_cerrado: mensaje }).eq("id", 1);
    resultado(error, abrir ? "La tienda está abierta: ya se pueden hacer pedidos." : "La tienda está cerrada: no se toman pedidos.");
  }

  async function agregarZona(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await sb.from("zonas_envio").insert({ barrio: String(f.get("barrio")).trim(), costo: Number(f.get("costo")) || 0 });
    resultado(error, "Barrio agregado.");
    if (!error) form.reset();
  }

  async function agregarCuenta(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await sb.from("cuentas_transferencia").insert({
      banco: String(f.get("banco")).trim(),
      titular: String(f.get("titular")).trim(),
      alias: String(f.get("alias")).trim(),
      cbu: String(f.get("cbu")).trim(),
      orden: cuentas.length,
    });
    resultado(error, "Cuenta agregada.");
    if (!error) form.reset();
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="titulo text-4xl text-toldo">Configuración</h1>
      {msg && <p role="status" className="sticky top-14 z-10 rounded-md bg-cartulina p-2 text-sm">{msg}</p>}

      <form onSubmit={abrirCerrar} className={`flex flex-col gap-3 rounded-md p-4 ${abierta ? "bg-white" : "bg-fibron/10 ring-2 ring-fibron"}`}>
        <h2 className="titulo text-2xl">{abierta ? "La tienda está abierta" : "La tienda está cerrada"}</h2>
        <p className="text-sm">{abierta ? "Los clientes pueden hacer pedidos." : "Los clientes ven el cartel y no pueden hacer pedidos."}</p>
        <label className={etiqueta}>
          Cartel para los clientes cuando está cerrada
          <input name="mensaje_cerrado" defaultValue={config.mensaje_cerrado ?? ""} placeholder="Hoy no tomamos pedidos. Volvemos el lunes 5." className={campo} />
        </label>
        <button className={`self-start rounded-md px-5 py-2 font-semibold text-white ${abierta ? "bg-fibron" : "bg-toldo"}`}>
          {abierta ? "Cerrar la tienda" : "Abrir la tienda"}
        </button>
      </form>

      <form onSubmit={guardarNegocio} className="flex flex-col gap-3">
        <h2 className="titulo text-2xl">El negocio</h2>
        <label className={etiqueta}>Nombre<input name="nombre_negocio" defaultValue={config.nombre_negocio} required className={campo} /></label>
        <label className={etiqueta}>Frase<input name="frase" defaultValue={config.frase} required className={campo} /></label>
        <label className={etiqueta}>Barrio<input name="barrio" defaultValue={config.barrio} required className={campo} /></label>
        <label className={etiqueta}>Dirección<input name="direccion" defaultValue={config.direccion ?? ""} className={campo} /></label>
        <label className={etiqueta}>Horarios<textarea name="horarios" rows={3} defaultValue={config.horarios ?? ""} className={campo} /></label>
        <label className={etiqueta}>
          Descuento por pagar con transferencia (%)
          <input name="descuento_transferencia" type="number" min={0} max={50} step="0.5" defaultValue={config.descuento_transferencia} className={campo} />
        </label>
        <label className={etiqueta}>
          Cancelar transferencias no pagadas después de (horas)
          <input name="horas_vencimiento_transferencia" type="number" min={1} max={720} defaultValue={config.horas_vencimiento_transferencia} className={campo} />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="publicacion_automatica" defaultChecked={config.publicacion_automatica} className="mt-1" />
          <span><b>Publicar automáticamente</b> los productos que el sistema reconoce con seguridad alta, sin revisarlos.</span>
        </label>
        <button className="self-start rounded-md bg-toldo px-5 py-2 font-semibold text-white">Guardar</button>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="titulo text-2xl">Envíos por barrio</h2>
        <ul className="flex flex-col gap-2">
          {zonas.map((z) => (
            <li key={z.id} className={`flex items-center gap-2 rounded-md bg-white p-2 text-sm ${z.activa ? "" : "opacity-60"}`}>
              <span className="flex-1 font-semibold">{z.barrio}</span>
              $<input
                key={z.costo}
                defaultValue={z.costo}
                inputMode="decimal"
                aria-label={`Costo de envío a ${z.barrio}`}
                className="w-24 rounded border border-gris/30 px-1 py-0.5"
                onBlur={async (e) => {
                  const v = Number(e.target.value);
                  if (v >= 0 && v !== Number(z.costo)) resultado((await sb.from("zonas_envio").update({ costo: v }).eq("id", z.id)).error, `Envío a ${z.barrio} actualizado.`);
                }}
              />
              <button className="underline" onClick={async () => resultado((await sb.from("zonas_envio").update({ activa: !z.activa }).eq("id", z.id)).error, "Listo.")}>
                {z.activa ? "Pausar" : "Activar"}
              </button>
              <button className="text-fibron underline" onClick={async () => confirm(`¿Borrar ${z.barrio}?`) && resultado((await sb.from("zonas_envio").delete().eq("id", z.id)).error, "Barrio borrado.")}>
                Borrar
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={agregarZona} className="flex flex-wrap items-end gap-2">
          <label className={etiqueta}>Barrio<input name="barrio" required className={campo} /></label>
          <label className={etiqueta}>Costo<input name="costo" inputMode="decimal" required className={`${campo} w-28`} /></label>
          <button className="rounded-md border-2 border-toldo px-4 py-2 font-semibold text-toldo">Agregar barrio</button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="titulo text-2xl">Cuentas para transferencias</h2>
        <ul className="flex flex-col gap-2">
          {cuentas.map((c) => (
            <li key={c.id} className={`flex flex-wrap items-center gap-2 rounded-md bg-white p-2 text-sm ${c.activa ? "" : "opacity-60"}`}>
              <span className="flex-1"><b>{c.banco}</b> · {c.alias} · {c.titular}</span>
              <button className="underline" onClick={async () => resultado((await sb.from("cuentas_transferencia").update({ activa: !c.activa }).eq("id", c.id)).error, "Listo.")}>
                {c.activa ? "Pausar" : "Activar"}
              </button>
              <button className="text-fibron underline" onClick={async () => confirm(`¿Borrar la cuenta ${c.banco}?`) && resultado((await sb.from("cuentas_transferencia").delete().eq("id", c.id)).error, "Cuenta borrada.")}>
                Borrar
              </button>
            </li>
          ))}
          {cuentas.length === 0 && <li className="text-sm text-gris">Todavía no cargaste ninguna cuenta. Sin cuentas, el cliente ve un aviso para pedirte los datos por WhatsApp.</li>}
        </ul>
        <form onSubmit={agregarCuenta} className="grid gap-2 sm:grid-cols-2">
          <label className={etiqueta}>Banco o billetera<input name="banco" required placeholder="Brubank" className={campo} /></label>
          <label className={etiqueta}>Titular<input name="titular" required className={campo} /></label>
          <label className={etiqueta}>Alias<input name="alias" required className={campo} /></label>
          <label className={etiqueta}>CBU / CVU<input name="cbu" required inputMode="numeric" pattern="\d{22}" title="22 números" className={campo} /></label>
          <button className="self-start rounded-md border-2 border-toldo px-4 py-2 font-semibold text-toldo">Agregar cuenta</button>
        </form>
      </section>
    </div>
  );
}
