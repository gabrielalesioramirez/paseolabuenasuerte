import { requireAdmin } from "@/lib/supabase";
import ListaProductos from "./ListaProductos";

export default async function Productos() {
  const db = (await requireAdmin())!;
  const [{ data: productos }, { data: categorias }] = await Promise.all([
    db.from("productos").select("id,nombre,precio,por_peso,activo,ejemplo,categoria_id,foto_path").order("nombre").limit(2000),
    db.from("categorias").select("id,nombre").order("orden"),
  ]);
  return <ListaProductos inicial={productos ?? []} categorias={categorias ?? []} />;
}
