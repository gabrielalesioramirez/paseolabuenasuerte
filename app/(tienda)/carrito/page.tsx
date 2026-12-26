"use client";
import Link from "next/link";
import { carrito, claveItem, useCarrito } from "@/lib/carrito";
import { GRAMOS_OPCIONES, cantidadTexto, pesos, precioLinea } from "@/lib/precios";

export default function Carrito() {
  const items = useCarrito();
  const subtotal = items.reduce((s, i) => s + precioLinea(i.precio, i.porPeso, i.cantidad), 0);

  if (items.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="titulo text-4xl text-toldo">Tu carrito está vacío</h1>
        <Link href="/catalogo" className="mt-6 inline-block rounded-md bg-toldo px-5 py-3 font-semibold text-white">
          Ver productos
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Tu carrito</h1>
      <ul className="flex flex-col divide-y divide-papel rounded-md bg-white">
        {items.map((i) => {
          const paso = i.porPeso ? 50 : 1;
          const clave = claveItem(i);
          return (
            <li key={clave} className="flex flex-col gap-2 p-3">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{i.nombre}</span>
                <span className="shrink-0 font-semibold">{pesos(precioLinea(i.precio, i.porPeso, i.cantidad))}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {i.porPeso ? (
                  <select
                    aria-label={`Cantidad de ${i.nombre}`}
                    value={i.cantidad}
                    onChange={(e) => carrito.cambiar(clave, Number(e.target.value))}
                    className="rounded-md border border-gris/40 px-2 py-1"
                  >
                    {[...new Set([...GRAMOS_OPCIONES, 1500, 2000, i.cantidad])].sort((a, b) => a - b).map((g) => (
                      <option key={g} value={g}>{cantidadTexto(true, g)}</option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center rounded-md border border-gris/40">
                    <button className="px-3 py-1" aria-label="Uno menos" onClick={() => carrito.cambiar(clave, i.cantidad - paso)}>−</button>
                    <span className="min-w-8 text-center" aria-live="polite">{i.cantidad}</span>
                    <button className="px-3 py-1" aria-label="Uno más" onClick={() => carrito.cambiar(clave, i.cantidad + paso)}>+</button>
                  </div>
                )}
                <span className="text-gris">
                  {pesos(i.precio)} {i.porPeso ? "el kg" : i.bulto ? "el bulto" : "c/u"}
                </span>
                <button className="ml-auto text-fibron underline" onClick={() => carrito.quitar(clave)}>Quitar</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between text-lg">
        <span>Subtotal</span>
        <span className="font-bold">{pesos(subtotal)}</span>
      </div>
      <p className="text-sm text-gris">Los productos por peso pueden variar unos gramos al cortarlos.</p>
      <Link href="/checkout" className="rounded-md bg-toldo px-5 py-3 text-center font-semibold text-white">
        Continuar con el pedido
      </Link>
    </div>
  );
}
