// Correr con: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { precioLinea, calcularTotales, numeroPedido, cantidadTexto } from "./precios.ts";

test("precio por kg se calcula por gramos", () => {
  assert.equal(precioLinea(14900, true, 250), 3725);
  assert.equal(precioLinea(11500, true, 100), 1150);
  assert.equal(precioLinea(999, true, 333), 332.67);
});

test("precio por unidad", () => {
  assert.equal(precioLinea(1350, false, 3), 4050);
});

test("descuento por transferencia y envío", () => {
  assert.deepEqual(calcularTotales(10000, 5, 1500), { descuento: 500, total: 11000 });
  assert.deepEqual(calcularTotales(10000, 0, 0), { descuento: 0, total: 10000 });
});

test("formatos", () => {
  assert.equal(numeroPedido(42), "LBS-0042");
  assert.equal(cantidadTexto(true, 1000), "1 kg");
  assert.equal(cantidadTexto(true, 250), "250 g");
});
