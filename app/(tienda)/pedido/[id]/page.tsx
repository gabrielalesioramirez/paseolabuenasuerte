import { notFound } from "next/navigation";
import { supabaseServicio } from "@/lib/supabase";
import { numeroPedido, pesos } from "@/lib/precios";
import { BotonCopiar, SubirComprobante } from "./Acciones";

export const dynamic = "force-dynamic";

// El id es un UUID imposible de adivinar: solo lo tiene quien hizo el pedido.
export default async function Pedido({ params }: PageProps<"/pedido/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = supabaseServicio();
  const [{ data: orden }, { data: cuentas }] = await Promise.all([
    db.from("ordenes").select("id,numero,estado,metodo_pago,entrega,total,comprobante_path").eq("id", id).maybeSingle(),
    db.from("cuentas_transferencia").select("id,banco,titular,alias,cbu").eq("activa", true).order("orden"),
  ]);
  if (!orden) notFound();

  const numero = numeroPedido(orden.numero);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const esperando = orden.estado === "esperando_transferencia";

  if (orden.metodo_pago === "efectivo")
    return (
      <div className="flex flex-col items-start gap-4 py-6">
        <h1 className="titulo text-5xl text-toldo">¡Listo! <span className="whitespace-nowrap">Pedido {numero}</span></h1>
        {orden.estado === "cancelado" ? (
          <p className="font-semibold">Este pedido fue cancelado.</p>
        ) : (
          <>
            <p className="max-w-prose">
              Ya lo recibimos y lo empezamos a preparar. Pagás en efectivo{" "}
              {orden.entrega === "envio" ? "cuando te llega a tu casa" : "cuando lo retirás en el local"}:
            </p>
            <span className="cartel rounded-sm px-3 py-1 text-3xl">{pesos(Number(orden.total))}</span>
            <p className="text-sm text-gris">Si podés, tené el monto justo. Los productos por peso pueden variar unos gramos.</p>
          </>
        )}
        {wa && (
          <a
            href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola! Hice el pedido ${numero}`)}`}
            className="rounded-md border-2 border-toldo px-5 py-3 font-semibold text-toldo"
          >
            Consultanos por WhatsApp
          </a>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="titulo text-5xl text-toldo">Pedido {numero}</h1>
        {!esperando && (
          <p className="mt-2 font-semibold">
            {orden.estado === "cancelado" ? "Este pedido se canceló porque no recibimos la transferencia a tiempo." : "¡Ya recibimos tu pago! Gracias."}
          </p>
        )}
      </div>

      {esperando && (
        <>
          <section className="flex flex-col gap-2">
            <p>Transferí el total a cualquiera de estas cuentas:</p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="cartel rounded-sm px-3 py-1 text-3xl">{pesos(Number(orden.total))}</span>
              <BotonCopiar texto={String(orden.total)} etiqueta="Copiar monto" />
            </div>
            <p className="rounded-md bg-cartulina/60 p-3 text-sm">
              En el concepto o motivo de la transferencia poné <b>{numero}</b> así la encontramos rápido.
            </p>
          </section>

          <ul className="flex flex-col gap-3">
            {(cuentas ?? []).map((c) => (
              <li key={c.id} className="rounded-md bg-white p-4">
                <p className="titulo text-2xl">{c.banco}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-gris">Alias</dt><dd className="font-semibold break-all">{c.alias}</dd>
                  <dt className="text-gris">CBU/CVU</dt><dd className="break-all">{c.cbu}</dd>
                  <dt className="text-gris">Titular</dt><dd>{c.titular}</dd>
                </dl>
                <div className="mt-3"><BotonCopiar texto={c.alias} etiqueta="Copiar alias" /></div>
              </li>
            ))}
            {!cuentas?.length && <li>Escribinos por WhatsApp y te pasamos los datos para transferir.</li>}
          </ul>

          <section className="flex flex-col gap-3">
            <h2 className="titulo text-2xl">¿Ya transferiste?</h2>
            <p className="text-sm text-gris">Mandanos el comprobante (opcional). Confirmamos el pago a mano apenas lo vemos en la cuenta.</p>
            {orden.comprobante_path ? (
              <p className="font-semibold text-toldo">Recibimos tu comprobante. ¡Gracias!</p>
            ) : (
              <SubirComprobante ordenId={orden.id} />
            )}
            {wa && (
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola! Te paso el comprobante del pedido ${numero} por ${pesos(Number(orden.total))}`)}`}
                className="self-start rounded-md border-2 border-toldo px-5 py-3 font-semibold text-toldo"
              >
                Mandar comprobante por WhatsApp
              </a>
            )}
          </section>
        </>
      )}
    </div>
  );
}
