"use client";
import { useState } from "react";
import { carrito } from "@/lib/carrito";
import { GRAMOS_OPCIONES, cantidadTexto, pesos, precioLinea } from "@/lib/precios";
import type { Producto } from "@/lib/datos";

export default function TarjetaProducto({ p }: { p: Producto }) {
  const [gramos, setGramos] = useState(250);
  const [porBulto, setPorBulto] = useState(false);
  const [agregado, setAgregado] = useState(false);
  const bulto = p.bulto_unidades && p.bulto_precio ? { n: p.bulto_unidades, precio: Number(p.bulto_precio) } : null;
  const enBulto = porBulto && bulto;

  function agregar() {
    carrito.agregar({
      id: p.id,
      nombre: enBulto ? `${p.nombre} (bulto x${bulto.n})` : p.nombre,
      precio: enBulto ? bulto.precio : p.precio,
      porPeso: p.por_peso,
      cantidad: p.por_peso ? gramos : 1,
      foto: p.foto,
      ...(enBulto ? { bulto: bulto.n } : {}),
    });
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  }

  const chip = (activo: boolean) =>
    `rounded-full border px-2 py-0.5 text-xs ${activo ? "border-toldo bg-toldo text-white" : "border-gris/40"}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-md bg-white">
      <div className="relative aspect-square bg-papel">
        {p.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.foto} alt={p.nombre} className="h-full w-full object-contain p-2" loading="lazy" />
        ) : (
          <div className="titulo flex h-full items-center justify-center p-4 text-center text-xl text-toldo/40">
            {p.nombre}
          </div>
        )}
        <span className="cartel absolute bottom-2 right-2 rounded-sm px-2 py-0.5 text-lg leading-tight">
          {pesos(enBulto ? bulto.precio : p.precio)}
          {p.por_peso && <span className="text-sm"> /kg</span>}
          {enBulto && <span className="text-sm"> x{bulto.n}</span>}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="text-sm font-semibold leading-snug">{p.nombre}</h3>
        {p.por_peso && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Cantidad">
            {GRAMOS_OPCIONES.map((g) => (
              <button key={g} type="button" onClick={() => setGramos(g)} aria-pressed={gramos === g} className={chip(gramos === g)}>
                {cantidadTexto(true, g)}
              </button>
            ))}
          </div>
        )}
        {bulto && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Presentación">
            <button type="button" onClick={() => setPorBulto(false)} aria-pressed={!porBulto} className={chip(!porBulto)}>
              Unidad
            </button>
            <button type="button" onClick={() => setPorBulto(true)} aria-pressed={porBulto} className={chip(porBulto)}>
              Bulto x{bulto.n}
            </button>
          </div>
        )}
        {enBulto && <p className="text-xs text-gris">{pesos(bulto.precio / bulto.n)} c/u</p>}
        <button
          type="button"
          onClick={agregar}
          className="mt-auto rounded-md bg-toldo px-3 py-2 text-sm font-semibold text-white active:bg-toldo-oscuro"
        >
          {agregado
            ? "¡Agregado!"
            : p.por_peso
              ? `Agregá ${cantidadTexto(true, gramos)} · ${pesos(precioLinea(p.precio, true, gramos))}`
              : enBulto
                ? "Agregá el bulto"
                : "Agregá al carrito"}
        </button>
      </div>
    </article>
  );
}
