import { getConfig } from "@/lib/datos";
import { supabasePublico } from "@/lib/supabase";
import FormCheckout from "./FormCheckout";

export const dynamic = "force-dynamic";

export default async function Checkout() {
  const [config, { data: zonas }] = await Promise.all([
    getConfig(),
    supabasePublico().from("zonas_envio").select("id,barrio,costo").eq("activa", true).order("barrio"),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Finalizá tu pedido</h1>
      {config.tienda_abierta !== false ? (
        <FormCheckout zonas={zonas ?? []} descuentoTransferencia={Number(config.descuento_transferencia)} />
      ) : (
        <p className="rounded-md bg-white p-4">{config.mensaje_cerrado || "Hoy no tomamos pedidos."} Tu carrito queda guardado para cuando volvamos a abrir.</p>
      )}
    </div>
  );
}
