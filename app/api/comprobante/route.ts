import { supabaseServicio } from "@/lib/supabase";

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

export async function POST(req: Request) {
  const f = await req.formData().catch(() => null);
  const ordenId = String(f?.get("orden_id") ?? "");
  const archivo = f?.get("archivo");
  if (!/^[0-9a-f-]{36}$/i.test(ordenId) || !(archivo instanceof File)) return new Response("datos inválidos", { status: 400 });
  const ext = TIPOS[archivo.type];
  if (!ext || archivo.size > 5 * 1024 * 1024) return new Response("archivo no permitido", { status: 400 });

  const db = supabaseServicio();
  const { data: orden } = await db.from("ordenes").select("id,estado,metodo_pago").eq("id", ordenId).maybeSingle();
  if (!orden || orden.metodo_pago !== "transferencia" || orden.estado !== "esperando_transferencia")
    return new Response("pedido no válido", { status: 400 });

  const path = `${ordenId}-${Date.now()}.${ext}`;
  const { error } = await db.storage.from("comprobantes").upload(path, archivo, { contentType: archivo.type });
  if (error) return new Response("no se pudo subir", { status: 500 });
  await db.from("ordenes").update({ comprobante_path: path }).eq("id", ordenId);
  return new Response("ok");
}
