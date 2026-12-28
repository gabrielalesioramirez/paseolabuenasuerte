import { test } from "node:test";
import assert from "node:assert/strict";
import { inicioPeriodo, resumir } from "./resumen.ts";

test("el día empieza a la medianoche de Argentina", () => {
  // 27/12 a las 01:00 en Argentina = 27/12 04:00 UTC
  assert.equal(inicioPeriodo("hoy", new Date("2026-12-27T04:00:00Z")).toISOString(), "2026-12-27T03:00:00.000Z");
  // 26/12 a las 23:00 en Argentina = 27/12 02:00 UTC: todavía es 26
  assert.equal(inicioPeriodo("hoy", new Date("2026-12-27T02:00:00Z")).toISOString(), "2026-12-26T03:00:00.000Z");
  assert.equal(inicioPeriodo("semana", new Date("2026-12-27T15:00:00Z")).toISOString(), "2026-12-21T03:00:00.000Z");
});

test("suma ventas y ordena los más vendidos por plata", () => {
  const r = resumir([
    { total: 1000, metodo_pago: "efectivo", orden_items: [{ nombre: "Pan", por_peso: false, cantidad: 2, subtotal: 1000 }] },
    { total: 3000, metodo_pago: "transferencia", orden_items: [
      { nombre: "Jamón", por_peso: true, cantidad: 250, subtotal: 2500 },
      { nombre: "Pan", por_peso: false, cantidad: 1, subtotal: 500 },
    ] },
  ]);
  assert.equal(r.pedidos, 2);
  assert.equal(r.vendido, 4000);
  assert.equal(r.promedio, 2000);
  assert.deepEqual(r.porMetodo, { efectivo: 1000, transferencia: 3000 });
  assert.deepEqual(r.masVendidos.map((p) => [p.nombre, p.cantidad, p.pedidos]), [["Jamón", 250, 1], ["Pan", 3, 2]]);
});
