import { requireAdmin } from "@/lib/supabase";
import Cargador from "./Cargador";

export default async function Cargar() {
  const db = (await requireAdmin())!;
  const [{ data: categorias }, { data: config }] = await Promise.all([
    db.from("categorias").select("id,nombre").order("orden"),
    db.from("configuracion").select("publicacion_automatica").eq("id", 1).single(),
  ]);
  return <Cargador categorias={categorias ?? []} autoPublicar={!!config?.publicacion_automatica} />;
}
