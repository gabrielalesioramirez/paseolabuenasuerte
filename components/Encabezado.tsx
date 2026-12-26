"use client";
import Link from "next/link";
import { useCarrito } from "@/lib/carrito";

export default function Encabezado() {
  const items = useCarrito();
  return (
    <header className="sticky top-0 z-20">
      <div className="bg-toldo text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="titulo text-2xl">La Buena Suerte</Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/catalogo" className="hover:underline">Productos</Link>
            <Link
              href="/carrito"
              className="rounded-full bg-cartulina px-3 py-1.5 text-tinta"
              aria-label={`Carrito, ${items.length} productos`}
            >
              Carrito {items.length > 0 && <span className="font-bold">({items.length})</span>}
            </Link>
          </nav>
        </div>
      </div>
      <div className="toldo-borde" aria-hidden />
    </header>
  );
}
