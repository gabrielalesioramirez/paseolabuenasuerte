"use client";
import { useSyncExternalStore } from "react";

export type ItemCarrito = {
  id: string;
  nombre: string;
  precio: number; // por unidad o por kg; solo para mostrar, el servidor recalcula
  porPeso: boolean;
  cantidad: number; // unidades o gramos
  foto: string | null;
  bulto?: number; // si viene, es un bulto de N unidades y precio es el del bulto
};

/** Un mismo producto puede estar dos veces: por unidad y por bulto. */
export const claveItem = (i: Pick<ItemCarrito, "id" | "bulto">) => (i.bulto ? `${i.id}:bulto` : i.id);

const CLAVE = "lbs-carrito";
const oyentes = new Set<() => void>();
let cache: ItemCarrito[] | null = null;
const VACIO: ItemCarrito[] = [];

function leer(): ItemCarrito[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function guardar(items: ItemCarrito[]) {
  cache = items;
  localStorage.setItem(CLAVE, JSON.stringify(items));
  oyentes.forEach((f) => f());
}

export const carrito = {
  agregar(item: ItemCarrito) {
    const items = leer();
    const clave = claveItem(item);
    const existe = items.find((i) => claveItem(i) === clave);
    guardar(
      existe
        ? items.map((i) => (claveItem(i) === clave ? { ...i, cantidad: i.cantidad + item.cantidad } : i))
        : [...items, item],
    );
  },
  cambiar(clave: string, cantidad: number) {
    guardar(cantidad > 0 ? leer().map((i) => (claveItem(i) === clave ? { ...i, cantidad } : i)) : leer().filter((i) => claveItem(i) !== clave));
  },
  quitar(clave: string) {
    guardar(leer().filter((i) => claveItem(i) !== clave));
  },
  vaciar() {
    guardar([]);
  },
};

export function useCarrito() {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      const enOtraPestana = (e: StorageEvent) => {
        if (e.key === CLAVE) {
          cache = null;
          f();
        }
      };
      window.addEventListener("storage", enOtraPestana);
      return () => {
        oyentes.delete(f);
        window.removeEventListener("storage", enOtraPestana);
      };
    },
    leer,
    () => VACIO,
  );
}
