import { requireAdmin } from "@/lib/supabase";
import ListaPedidos from "./ListaPedidos";

export default async function Pedidos() {
  const db = (await requireAdmin())!;
  const { data: ordenes } = await db
    .from("ordenes")
    .select("*, orden_items(nombre,por_peso,cantidad,subtotal)")
    .order("creado_at", { ascending: false })
    .limit(200);

  // Links temporales (1 h) a los comprobantes privados
  const conComprobante = (ordenes ?? []).filter((o) => o.comprobante_path);
  const firmados = conComprobante.length
    ? (await db.storage.from("comprobantes").createSignedUrls(conComprobante.map((o) => o.comprobante_path), 3600)).data ?? []
    : [];
  const urls = Object.fromEntries(firmados.map((f) => [f.path, f.signedUrl]));

  return <ListaPedidos inicial={(ordenes ?? []).map((o) => ({ ...o, comprobante_url: urls[o.comprobante_path] ?? null }))} />;
}
