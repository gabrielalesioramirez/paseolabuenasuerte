// Cálculos del resumen de ventas (sin dependencias, para poder testearlos)

export type OrdenResumen = {
  total: number;
  metodo_pago: string;
  orden_items: { nombre: string; por_peso: boolean; cantidad: number; subtotal: number }[];
};

export const PERIODOS = { hoy: "Hoy", semana: "Últimos 7 días", mes: "Últimos 30 días" } as const;
export type Periodo = keyof typeof PERIODOS;

/** Medianoche de Argentina (UTC−3, sin horario de verano) del día de hoy, menos los días que pidan. */
export function inicioPeriodo(periodo: Periodo, ahora = new Date()): Date {
  const ar = new Date(ahora.getTime() - 3 * 3600_000);
  const dias = periodo === "hoy" ? 0 : periodo === "semana" ? 6 : 29;
  return new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() - dias, 3));
}

export function resumir(ordenes: OrdenResumen[]) {
  const vendido = ordenes.reduce((s, o) => s + Number(o.total), 0);
  const porMetodo = { efectivo: 0, transferencia: 0 } as Record<string, number>;
  const productos = new Map<string, { nombre: string; por_peso: boolean; cantidad: number; pedidos: number; plata: number }>();
  for (const o of ordenes) {
    porMetodo[o.metodo_pago] = (porMetodo[o.metodo_pago] ?? 0) + Number(o.total);
    for (const i of o.orden_items) {
      const p = productos.get(i.nombre) ?? { nombre: i.nombre, por_peso: i.por_peso, cantidad: 0, pedidos: 0, plata: 0 };
      p.cantidad += i.cantidad;
      p.pedidos += 1;
      p.plata += Number(i.subtotal);
      productos.set(i.nombre, p);
    }
  }
  return {
    pedidos: ordenes.length,
    vendido,
    promedio: ordenes.length ? vendido / ordenes.length : 0,
    porMetodo,
    masVendidos: [...productos.values()].sort((a, b) => b.plata - a.plata).slice(0, 10),
  };
}
