// Cálculo de precios. Lo usa el servidor (fuente de verdad) y el navegador (solo para mostrar).

export const GRAMOS_OPCIONES = [100, 250, 500, 1000];

/** cantidad = unidades, o gramos si porPeso (precio es por kg). Redondea a centavos. */
export function precioLinea(precio: number, porPeso: boolean, cantidad: number): number {
  const total = porPeso ? (precio * cantidad) / 1000 : precio * cantidad;
  return Math.round(total * 100) / 100;
}

export function calcularTotales(
  subtotal: number,
  descuentoPct: number,
  costoEnvio: number,
): { descuento: number; total: number } {
  const descuento = Math.round(subtotal * descuentoPct) / 100;
  return { descuento, total: Math.round((subtotal - descuento + costoEnvio) * 100) / 100 };
}

export const pesos = (n: number) =>
  n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: n % 1 ? 2 : 0 });

export const cantidadTexto = (porPeso: boolean, cantidad: number) =>
  porPeso ? (cantidad >= 1000 ? `${cantidad / 1000} kg` : `${cantidad} g`) : `${cantidad} u.`;

export const numeroPedido = (n: number) => `LBS-${String(n).padStart(4, "0")}`;
