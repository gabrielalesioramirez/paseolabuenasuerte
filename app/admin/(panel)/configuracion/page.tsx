import { requireAdmin } from "@/lib/supabase";
import FormConfig from "./FormConfig";

export default async function Configuracion() {
  const db = (await requireAdmin())!;
  const [{ data: config }, { data: zonas }, { data: cuentas }] = await Promise.all([
    db.from("configuracion").select("*").eq("id", 1).single(),
    db.from("zonas_envio").select("*").order("barrio"),
    db.from("cuentas_transferencia").select("*").order("orden"),
  ]);
  return <FormConfig config={config} zonas={zonas ?? []} cuentas={cuentas ?? []} />;
}
