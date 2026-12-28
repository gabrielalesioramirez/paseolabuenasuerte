import { supabaseServicio } from "@/lib/supabase";

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

// Primeros bytes de cada tipo: el navegador declara el tipo, pero eso se puede falsear
const FIRMAS: Record<string, (b: Uint8Array) => boolean> = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  webp: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  heic: (b) => String.fromCharCode(...b.slice(4, 8)) === "ftyp",
  pdf: (b) => String.fromCharCode(...b.slice(0, 5)) === "%PDF-",
};

export async function POST(req: Request) {
  const f = await req.formData().catch(() => null);
  const ordenId = String(f?.get("orden_id") ?? "");
  const archivo = f?.get("archivo");
  if (!/^[0-9a-f-]{36}$/i.test(ordenId) || !(archivo instanceof File)) return new Response("datos inválidos", { status: 400 });
  const ext = TIPOS[archivo.type];
  if (!ext || archivo.size > 5 * 1024 * 1024) return new Response("archivo no permitido", { status: 400 });
  if (!FIRMAS[ext](new Uint8Array(await archivo.slice(0, 12).arrayBuffer()))) return new Response("archivo no permitido", { status: 400 });

  const db = supabaseServicio();
  const { data: orden } = await db.from("ordenes").select("id,estado,metodo_pago,comprobante_path").eq("id", ordenId).maybeSingle();
  if (!orden || orden.metodo_pago !== "transferencia" || orden.estado !== "esperando_transferencia")
    return new Response("pedido no válido", { status: 400 });

  const path = `${ordenId}-${Date.now()}.${ext}`;
  const { error } = await db.storage.from("comprobantes").upload(path, archivo, { contentType: archivo.type });
  if (error) return new Response("no se pudo subir", { status: 500 });
  await db.from("ordenes").update({ comprobante_path: path }).eq("id", ordenId);
  // Uno por pedido: si lo vuelve a subir, se reemplaza (así nadie puede llenar el espacio subiendo mil archivos)
  if (orden.comprobante_path) await db.storage.from("comprobantes").remove([orden.comprobante_path]);
  return new Response("ok");
}
