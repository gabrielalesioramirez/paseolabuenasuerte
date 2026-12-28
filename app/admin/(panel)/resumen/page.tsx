import Link from "next/link";
import { requireAdmin } from "@/lib/supabase";
import { cantidadTexto, pesos } from "@/lib/precios";
import { PERIODOS, inicioPeriodo, resumir, type Periodo } from "@/lib/resumen";

export default async function Resumen({ searchParams }: PageProps<"/admin/resumen">) {
  const { periodo: p } = await searchParams;
  const periodo: Periodo = p === "semana" || p === "mes" ? p : "hoy";
  const db = (await requireAdmin())!;
  const { data, error } = await db
    .from("ordenes")
    .select("total,metodo_pago,orden_items(nombre,por_peso,cantidad,subtotal)")
    .neq("estado", "cancelado")
    .gte("creado_at", inicioPeriodo(periodo).toISOString())
    .limit(5000);
  const r = resumir(data ?? []);

  const dato = (titulo: string, valor: string) => (
    <div className="rounded-md bg-white p-3">
      <p className="text-sm text-gris">{titulo}</p>
      <p className="titulo text-3xl">{valor}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Resumen</h1>
      <nav className="flex gap-2" aria-label="Período">
        {Object.entries(PERIODOS).map(([k, v]) => (
          <Link key={k} href={`/admin/resumen?periodo=${k}`} aria-current={k === periodo ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${k === periodo ? "bg-toldo text-white" : "bg-white text-toldo"}`}>
            {v}
          </Link>
        ))}
      </nav>
      {error && <p role="alert" className="text-fibron">No se pudo leer los pedidos: {error.message}</p>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {dato("Vendido", pesos(r.vendido))}
        {dato("Pedidos", String(r.pedidos))}
        {dato("Promedio por pedido", pesos(Math.round(r.promedio)))}
        <div className="rounded-md bg-white p-3 text-sm">
          <p className="text-gris">Por forma de pago</p>
          <p>Efectivo: <b>{pesos(r.porMetodo.efectivo ?? 0)}</b></p>
          <p>Transferencia: <b>{pesos(r.porMetodo.transferencia ?? 0)}</b></p>
        </div>
      </div>
      <p className="text-xs text-gris">Cuenta todos los pedidos menos los cancelados, incluso los que todavía no se cobraron.</p>

      <section className="flex flex-col gap-2">
        <h2 className="titulo text-2xl">Lo que más salió</h2>
        {r.masVendidos.length === 0 ? (
          <p className="py-6 text-center text-gris">Todavía no hay pedidos en este período.</p>
        ) : (
          <ol className="flex flex-col gap-1">
            {r.masVendidos.map((x, k) => (
              <li key={x.nombre} className="flex items-center gap-3 rounded-md bg-white p-2 text-sm">
                <span className="w-5 text-right font-bold text-gris">{k + 1}</span>
                <span className="flex-1 font-semibold">{x.nombre}</span>
                <span className="text-gris">{cantidadTexto(x.por_peso, x.cantidad)} · {x.pedidos} {x.pedidos === 1 ? "pedido" : "pedidos"}</span>
                <span className="font-bold">{pesos(x.plata)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
