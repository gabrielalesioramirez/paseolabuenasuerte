import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/supabase";
import { cantidadTexto, numeroPedido, pesos } from "@/lib/precios";
import BotonImprimir from "./BotonImprimir";

export default async function Ticket({ params }: PageProps<"/admin/pedidos/[id]">) {
  const { id } = await params;
  const db = (await requireAdmin())!;
  const [{ data: o }, { data: config }] = await Promise.all([
    db.from("ordenes").select("*, orden_items(nombre,por_peso,cantidad,subtotal)").eq("id", id).maybeSingle(),
    db.from("configuracion").select("nombre_negocio,direccion").eq("id", 1).single(),
  ]);
  if (!o) notFound();

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-2 print:hidden">
        <Link href="/admin/pedidos" className="rounded-md border border-toldo px-4 py-2 font-semibold text-toldo">Volver</Link>
        <BotonImprimir />
      </div>
      {/* Ancho de ticket (~80 mm) para impresoras térmicas o una hoja común */}
      <article className="w-full max-w-[80mm] bg-white p-4 font-mono text-[13px] leading-snug text-black print:p-0">
        <p className="text-center text-base font-bold">{config?.nombre_negocio ?? "La Buena Suerte"}</p>
        {config?.direccion && <p className="text-center">{config.direccion}</p>}
        <hr className="my-2 border-dashed border-black" />
        <p className="text-lg font-bold">{numeroPedido(o.numero)}</p>
        <p>{new Date(o.creado_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" })}</p>
        <p>{o.cliente_nombre} · {o.cliente_telefono}</p>
        <p className="font-bold">{o.entrega === "envio" ? `ENVÍO: ${o.direccion} (${o.barrio})` : "RETIRA EN EL LOCAL"}</p>
        <hr className="my-2 border-dashed border-black" />
        <ul>
          {o.orden_items.map((i: { nombre: string; por_peso: boolean; cantidad: number; subtotal: number }, k: number) => (
            <li key={k} className="flex gap-2">
              <span className="w-4 shrink-0">☐</span>
              <span className="flex-1">{cantidadTexto(i.por_peso, i.cantidad)} {i.nombre}</span>
              <span>{pesos(Number(i.subtotal))}</span>
            </li>
          ))}
        </ul>
        <hr className="my-2 border-dashed border-black" />
        {Number(o.descuento) > 0 && <p className="flex justify-between"><span>Descuento</span><span>−{pesos(Number(o.descuento))}</span></p>}
        {Number(o.costo_envio) > 0 && <p className="flex justify-between"><span>Envío</span><span>{pesos(Number(o.costo_envio))}</span></p>}
        <p className="flex justify-between text-base font-bold"><span>TOTAL</span><span>{pesos(Number(o.total))}</span></p>
        <p className="mt-1">
          {o.metodo_pago === "transferencia"
            ? o.estado === "esperando_transferencia" ? "Transferencia: TODAVÍA NO CONFIRMADA" : "Pagado por transferencia"
            : "Cobrar en efectivo"}
        </p>
      </article>
    </div>
  );
}
