"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseNavegador } from "@/lib/supabase-browser";
import { cantidadTexto, numeroPedido, pesos } from "@/lib/precios";

type Orden = {
  id: string;
  numero: number;
  estado: string;
  metodo_pago: "efectivo" | "transferencia";
  cliente_nombre: string;
  cliente_telefono: string;
  entrega: "retiro" | "envio";
  direccion: string | null;
  barrio: string | null;
  subtotal: number;
  descuento: number;
  costo_envio: number;
  total: number;
  creado_at: string;
  comprobante_url: string | null;
  orden_items: { nombre: string; por_peso: boolean; cantidad: number; subtotal: number }[];
};

const ESTADOS: Record<string, string> = {
  pendiente: "Nuevo (cobrar en efectivo)",
  esperando_transferencia: "Esperando transferencia",
  pagado: "Pagado",
  preparando: "Preparando",
  entregado: "Entregado",
  cancelado: "Cancelado",
};
const COLOR: Record<string, string> = {
  esperando_transferencia: "bg-cartulina text-tinta",
  pagado: "bg-toldo text-white",
  preparando: "bg-toldo/20 text-toldo",
  cancelado: "bg-gris/20 text-gris",
};

/** Teléfono argentino a formato wa.me (549 + área + número). */
function telWa(tel: string) {
  let d = tel.replace(/\D/g, "").replace(/^0/, "");
  if (d.startsWith("54")) d = d.slice(2);
  if (!d.startsWith("9")) d = "9" + d.replace(/^(\d{2,4})15/, "$1");
  return "54" + d;
}

export default function ListaPedidos({ inicial }: { inicial: Orden[] }) {
  const sb = supabaseNavegador();
  const [ordenes, setOrdenes] = useState(inicial);
  const [filtro, setFiltro] = useState("activos");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [error, setError] = useState("");

  const visibles = ordenes.filter((o) =>
    filtro === "todos" ? true : filtro === "activos" ? !["entregado", "cancelado"].includes(o.estado) : o.estado === filtro,
  );
  // Las transferencias a verificar van primero
  visibles.sort((a, b) => Number(b.estado === "esperando_transferencia") - Number(a.estado === "esperando_transferencia"));

  async function cambiarEstado(o: Orden, estado: string) {
    if (estado === "pagado" && o.metodo_pago === "transferencia" && !confirm(`¿Confirmás que entró la transferencia de ${pesos(Number(o.total))} del pedido ${numeroPedido(o.numero)}?`)) return;
    const cambios = { estado, ...(estado === "pagado" ? { pagado_at: new Date().toISOString() } : {}) };
    const { error } = await sb.from("ordenes").update(cambios).eq("id", o.id);
    if (error) return setError(`No se pudo cambiar el estado: ${error.message}`);
    setOrdenes((xs) => xs.map((x) => (x.id === o.id ? { ...x, estado } : x)));
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Pedidos</h1>
      <select value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar" className="self-start rounded-md border border-gris/40 bg-white px-3 py-2">
        <option value="activos">Para atender</option>
        <option value="todos">Todos</option>
        {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      {error && <p role="alert" className="text-fibron">{error}</p>}
      {visibles.length === 0 && <p className="py-8 text-center text-gris">No hay pedidos en esta lista.</p>}

      <ul className="flex flex-col gap-2">
        {visibles.map((o) => {
          const num = numeroPedido(o.numero);
          const msg = `Hola ${o.cliente_nombre.split(" ")[0]}! Te escribimos de La Buena Suerte por tu pedido ${num} (${pesos(Number(o.total))}).`;
          const transfer = o.estado === "esperando_transferencia";
          const cobrar = o.metodo_pago === "efectivo" && o.estado !== "pagado" ? ` Son ${pesos(Number(o.total))}, se paga en efectivo.` : "";
          const listo = `Hola ${o.cliente_nombre.split(" ")[0]}! Tu pedido ${num} de La Buena Suerte ${o.entrega === "envio" ? "ya salió para tu casa" : "ya está listo para retirar"}.${cobrar} ¡Gracias!`;
          return (
            <li key={o.id} className={`rounded-md bg-white ${transfer ? "border-l-8 border-cartulina" : ""}`}>
              <button onClick={() => setAbierta(abierta === o.id ? null : o.id)} aria-expanded={abierta === o.id} className="flex w-full flex-wrap items-center gap-2 p-3 text-left">
                <span className="titulo text-xl">{num}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COLOR[o.estado] ?? "bg-papel"}`}>{ESTADOS[o.estado]}</span>
                <span className="text-sm">{o.cliente_nombre}</span>
                <span className="ml-auto font-bold">{pesos(Number(o.total))}</span>
                <span className="w-full text-xs text-gris">
                  {new Date(o.creado_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })} · {o.metodo_pago === "transferencia" ? "Transferencia" : "Efectivo"} · {o.entrega === "envio" ? `Envío a ${o.barrio}` : "Retira"}
                </span>
              </button>
              {abierta === o.id && (
                <div className="flex flex-col gap-3 border-t border-papel p-3 text-sm">
                  <ul>
                    {o.orden_items.map((i, k) => (
                      <li key={k} className="flex justify-between gap-2">
                        <span>{cantidadTexto(i.por_peso, i.cantidad)} · {i.nombre}</span>
                        <span>{pesos(Number(i.subtotal))}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-gris">
                    {Number(o.descuento) > 0 && (<><dt>Descuento</dt><dd>−{pesos(Number(o.descuento))}</dd></>)}
                    {Number(o.costo_envio) > 0 && (<><dt>Envío</dt><dd>{pesos(Number(o.costo_envio))}</dd></>)}
                    <dt>Teléfono</dt><dd>{o.cliente_telefono}</dd>
                    {o.entrega === "envio" && (<><dt>Dirección</dt><dd>{o.direccion}, {o.barrio}</dd></>)}
                  </dl>
                  {o.comprobante_url && (
                    <a href={o.comprobante_url} target="_blank" rel="noreferrer" className="font-semibold text-toldo underline">Ver comprobante</a>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <a href={`https://wa.me/${telWa(o.cliente_telefono)}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="rounded-md bg-toldo px-3 py-2 font-semibold text-white">
                      Escribir por WhatsApp
                    </a>
                    <a href={`https://wa.me/${telWa(o.cliente_telefono)}?text=${encodeURIComponent(listo)}`} target="_blank" rel="noreferrer" className="rounded-md border border-toldo px-3 py-2 font-semibold text-toldo">
                      {o.entrega === "envio" ? "Avisar que salió" : "Avisar que está listo"}
                    </a>
                    <Link href={`/admin/pedidos/${o.id}`} className="rounded-md border border-toldo px-3 py-2 font-semibold text-toldo">Imprimir</Link>
                    <label className="flex items-center gap-2">
                      Estado
                      <select value={o.estado} onChange={(e) => cambiarEstado(o, e.target.value)} className="rounded-md border border-gris/40 px-2 py-1.5">
                        {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    {transfer && (
                      <button onClick={() => cambiarEstado(o, "pagado")} className="rounded-md bg-fibron px-3 py-2 font-semibold text-white">
                        Marcar como pagado
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
