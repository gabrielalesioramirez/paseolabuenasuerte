"use client";
import { useState } from "react";
import Link from "next/link";
import { carrito, useCarrito } from "@/lib/carrito";
import { calcularTotales, pesos, precioLinea } from "@/lib/precios";

type Zona = { id: number; barrio: string; costo: number };

export default function FormCheckout({ zonas, descuentoTransferencia }: { zonas: Zona[]; descuentoTransferencia: number }) {
  const items = useCarrito();
  const [entrega, setEntrega] = useState<"retiro" | "envio">("retiro");
  const [metodo, setMetodo] = useState<"efectivo" | "transferencia">("efectivo");
  const [zonaId, setZonaId] = useState<number | "">("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  if (items.length === 0)
    return (
      <p>
        Tu carrito está vacío. <Link href="/catalogo" className="underline">Ver productos</Link>
      </p>
    );

  const subtotal = items.reduce((s, i) => s + precioLinea(i.precio, i.porPeso, i.cantidad), 0);
  const envio = entrega === "envio" ? Number(zonas.find((z) => z.id === zonaId)?.costo ?? 0) : 0;
  const { descuento, total } = calcularTotales(subtotal, metodo === "transferencia" ? descuentoTransferencia : 0, envio);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ id: i.id, cantidad: i.cantidad, bulto: !!i.bulto, porPeso: i.porPeso })),
        nombre: f.get("nombre"),
        telefono: f.get("telefono"),
        entrega,
        direccion: f.get("direccion") || undefined,
        zonaId: zonaId || undefined,
        metodo,
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.url) {
      setError(data?.error ?? "No pudimos crear el pedido. Revisá tu conexión y probá de nuevo.");
      setEnviando(false);
      return;
    }
    carrito.vaciar();
    window.location.href = data.url;
  }

  const opcion = (activa: boolean) =>
    `flex cursor-pointer items-start gap-2 rounded-md border-2 bg-white p-3 ${activa ? "border-toldo" : "border-transparent"}`;

  return (
    <form onSubmit={enviar} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="titulo mb-2 text-2xl">Tus datos</legend>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Nombre
          <input name="nombre" required autoComplete="name" className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Teléfono (con WhatsApp)
          <input name="telefono" required type="tel" autoComplete="tel" inputMode="tel" minLength={6} className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal" />
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="titulo mb-2 text-2xl">Entrega</legend>
        <label className={opcion(entrega === "retiro")}>
          <input type="radio" name="entrega" checked={entrega === "retiro"} onChange={() => setEntrega("retiro")} className="mt-1" />
          <span><b>Retiro en el local</b><br /><span className="text-sm text-gris">Sin costo</span></span>
        </label>
        <label className={opcion(entrega === "envio")}>
          <input type="radio" name="entrega" checked={entrega === "envio"} onChange={() => setEntrega("envio")} className="mt-1" disabled={zonas.length === 0} />
          <span><b>Envío a domicilio</b><br /><span className="text-sm text-gris">{zonas.length ? "El costo depende del barrio" : "Por ahora no hacemos envíos"}</span></span>
        </label>
        {entrega === "envio" && (
          <div className="flex flex-col gap-3 pt-2">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Barrio
              <select required value={zonaId} onChange={(e) => setZonaId(Number(e.target.value) || "")} className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal">
                <option value="">Elegí tu barrio</option>
                {zonas.map((z) => (
                  <option key={z.id} value={z.id}>{z.barrio} — {Number(z.costo) ? pesos(Number(z.costo)) : "gratis"}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Dirección
              <input name="direccion" required autoComplete="street-address" placeholder="Calle, número, piso/depto" className="rounded-md border border-gris/40 bg-white px-3 py-2 font-normal" />
            </label>
          </div>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="titulo mb-2 text-2xl">Forma de pago</legend>
        <label className={opcion(metodo === "efectivo")}>
          <input type="radio" name="metodo" checked={metodo === "efectivo"} onChange={() => setMetodo("efectivo")} className="mt-1" />
          <span><b>Efectivo</b><br /><span className="text-sm text-gris">{entrega === "envio" ? "Pagás cuando te llega el pedido" : "Pagás cuando lo retirás"}</span></span>
        </label>
        <label className={opcion(metodo === "transferencia")}>
          <input type="radio" name="metodo" checked={metodo === "transferencia"} onChange={() => setMetodo("transferencia")} className="mt-1" />
          <span>
            <b>Transferencia bancaria</b>
            {descuentoTransferencia > 0 && <span className="cartel ml-2 inline-block rounded-sm px-1.5 text-sm">{descuentoTransferencia}% off</span>}
            <br /><span className="text-sm text-gris">Desde tu banco o Mercado Pago. Te mostramos el alias al confirmar</span>
          </span>
        </label>
      </fieldset>

      <dl className="flex flex-col gap-1 rounded-md bg-white p-4">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{pesos(subtotal)}</dd></div>
        {descuento > 0 && <div className="flex justify-between text-toldo"><dt>Descuento por transferencia</dt><dd>−{pesos(descuento)}</dd></div>}
        {entrega === "envio" && <div className="flex justify-between"><dt>Envío</dt><dd>{envio ? pesos(envio) : zonaId ? "Gratis" : "—"}</dd></div>}
        <div className="mt-1 flex justify-between border-t border-papel pt-2 text-lg font-bold"><dt>Total</dt><dd>{pesos(total)}</dd></div>
      </dl>

      {error && <p role="alert" className="rounded-md bg-fibron/10 p-3 text-fibron">{error}</p>}

      <button disabled={enviando} className="rounded-md bg-toldo px-5 py-3 font-semibold text-white disabled:opacity-60">
        {enviando ? "Creando pedido…" : "Confirmar pedido"}
      </button>
    </form>
  );
}
