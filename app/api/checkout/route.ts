import { z } from "zod";
import { after } from "next/server";
import { avisarDuenos } from "@/lib/aviso";
import { supabaseServicio } from "@/lib/supabase";
import { calcularTotales, precioLinea, pesos, cantidadTexto, numeroPedido } from "@/lib/precios";

const Pedido = z
  .object({
    items: z
      .array(z.object({ id: z.uuid(), cantidad: z.int().min(1).max(50000), bulto: z.boolean().optional(), porPeso: z.boolean().optional() }))
      .min(1)
      .max(100),
    nombre: z.string().trim().min(2).max(80),
    telefono: z.string().trim().min(6).max(30),
    entrega: z.enum(["retiro", "envio"]),
    direccion: z.string().trim().min(3).max(200).optional(),
    zonaId: z.int().optional(),
    metodo: z.enum(["efectivo", "transferencia"]),
  })
  .refine((p) => p.entrega === "retiro" || (p.direccion && p.zonaId), "Falta la dirección o el barrio");

const error = (msg: string, status = 400) => Response.json({ error: msg }, { status });

export async function POST(req: Request) {
  const parsed = Pedido.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("Revisá los datos del pedido.");
  const p = parsed.data;
  const db = supabaseServicio();

  // Freno contra pedidos en masa (bots o bromas): por teléfono y en total
  const hace10min = new Date(Date.now() - 10 * 60_000).toISOString();
  const [porTel, total10] = await Promise.all([
    db.from("ordenes").select("id", { count: "exact", head: true }).eq("cliente_telefono", p.telefono).gte("creado_at", hace10min),
    db.from("ordenes").select("id", { count: "exact", head: true }).gte("creado_at", hace10min),
  ]);
  // shortcut: límite fijo pensado para un almacén de barrio; subir LIMITE_TOTAL si algún día entran más de 30 pedidos en 10 minutos
  if ((porTel.count ?? 0) >= 3) return error("Ya hiciste varios pedidos recién. Si necesitás cambiar algo, escribinos por WhatsApp.", 429);
  if ((total10.count ?? 0) >= 30) return error("Estamos recibiendo muchos pedidos. Probá de nuevo en unos minutos.", 429);

  // Precios siempre desde la base, nunca desde el navegador
  const ids = [...new Set(p.items.map((i) => i.id))];
  const [{ data: productos }, { data: config }, zona] = await Promise.all([
    db.from("productos").select("id,nombre,precio,por_peso,bulto_unidades,bulto_precio").in("id", ids).eq("activo", true),
    db.from("configuracion").select("descuento_transferencia,tienda_abierta,mensaje_cerrado").eq("id", 1).single(),
    p.entrega === "envio"
      ? db.from("zonas_envio").select("barrio,costo").eq("id", p.zonaId!).eq("activa", true).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!productos || !config) return error("No pudimos leer los productos. Probá de nuevo.", 500);
  if (config.tienda_abierta === false) return error(config.mensaje_cerrado || "Hoy no tomamos pedidos.");
  if (p.entrega === "envio" && !zona.data) return error("No hacemos envíos a ese barrio.");

  const lineas: { producto_id: string; nombre: string; por_peso: boolean; cantidad: number; precio_unitario: number; subtotal: number }[] = [];
  for (const item of p.items) {
    const prod = productos.find((x) => x.id === item.id);
    if (!prod) return error("Algún producto de tu carrito ya no está disponible. Revisá el carrito.");
    // Si el producto cambió de forma de venta desde que se agregó al carrito, las cantidades ya no significan lo mismo
    if ((item.bulto && !prod.bulto_unidades) || (item.porPeso !== undefined && item.porPeso !== prod.por_peso))
      return error(`“${prod.nombre}” cambió su forma de venta. Quitalo del carrito y agregalo de nuevo.`);
    // Por bulto: cantidad = cantidad de bultos y el precio es el del bulto
    const precio = Number(item.bulto ? prod.bulto_precio : prod.precio);
    lineas.push({
      producto_id: prod.id,
      nombre: item.bulto ? `${prod.nombre} (bulto x${prod.bulto_unidades})` : prod.nombre,
      por_peso: prod.por_peso,
      cantidad: item.cantidad,
      precio_unitario: precio,
      subtotal: precioLinea(precio, prod.por_peso, item.cantidad),
    });
  }

  const subtotal = Math.round(lineas.reduce((s, l) => s + l.subtotal, 0) * 100) / 100;
  const costoEnvio = Number(zona.data?.costo ?? 0);
  const pct = p.metodo === "transferencia" ? Number(config.descuento_transferencia) : 0;
  const { descuento, total } = calcularTotales(subtotal, pct, costoEnvio);

  const { data: orden, error: e1 } = await db
    .from("ordenes")
    .insert({
      estado: p.metodo === "transferencia" ? "esperando_transferencia" : "pendiente",
      metodo_pago: p.metodo,
      cliente_nombre: p.nombre,
      cliente_telefono: p.telefono,
      entrega: p.entrega,
      direccion: p.entrega === "envio" ? p.direccion : null,
      barrio: zona.data?.barrio ?? null,
      subtotal,
      descuento,
      costo_envio: costoEnvio,
      total,
    })
    .select("id,numero")
    .single();
  if (e1 || !orden) return error("No pudimos crear el pedido. Probá de nuevo.", 500);

  const { error: e2 } = await db.from("orden_items").insert(lineas.map((l) => ({ ...l, orden_id: orden.id })));
  if (e2) {
    await db.from("ordenes").delete().eq("id", orden.id);
    return error("No pudimos crear el pedido. Probá de nuevo.", 500);
  }

  // Se manda después de responder, así el cliente no espera al WhatsApp
  after(() =>
    avisarDuenos(
      [
        `🛒 Pedido nuevo ${numeroPedido(orden.numero)} · ${pesos(total)}`,
        `${p.nombre} · ${p.telefono}`,
        `${p.metodo === "efectivo" ? "Efectivo" : "Transferencia"} · ${p.entrega === "envio" ? `Envío a ${p.direccion} (${zona.data?.barrio})` : "Retira en el local"}`,
        "",
        ...lineas.map((l) => `• ${cantidadTexto(l.por_peso, l.cantidad)} ${l.nombre}`),
      ].join("\n"),
    ),
  );

  return Response.json({ url: `/pedido/${orden.id}` });
}
