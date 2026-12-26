import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase";
import EditarProducto from "./EditarProducto";

export default async function Editar({ params }: PageProps<"/admin/productos/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = (await requireAdmin())!;
  const [{ data: producto }, { data: categorias }] = await Promise.all([
    db.from("productos").select("*").eq("id", id).maybeSingle(),
    db.from("categorias").select("id,nombre").order("orden"),
  ]);
  if (!producto) notFound();
  return <EditarProducto p={producto} categorias={categorias ?? []} />;
}
