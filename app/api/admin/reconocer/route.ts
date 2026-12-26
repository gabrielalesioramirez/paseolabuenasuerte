import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { requireAdmin } from "@/lib/supabase";

export const maxDuration = 60;

let anthropic: Anthropic | undefined; // se crea en el primer uso: lee ANTHROPIC_API_KEY

// Reconoce un producto a partir de una foto. Devuelve los datos sugeridos y posibles duplicados.
export async function POST(req: Request) {
  const db = await requireAdmin();
  if (!db) return Response.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const imagen = typeof body?.imagen === "string" ? body.imagen : "";
  if (!imagen || imagen.length > 4_000_000) return Response.json({ error: "Imagen inválida" }, { status: 400 });

  const { data: cats } = await db.from("categorias").select("nombre").order("orden");
  const nombres = (cats ?? []).map((c) => c.nombre);
  if (!nombres.length) return Response.json({ error: "No hay categorías cargadas" }, { status: 500 });

  const Esquema = z.object({
    nombre: z.string().describe('Nombre comercial claro, con marca y presentación si se ven. Ej: "Yerba Playadito 1 kg"'),
    marca: z.string().describe("Marca, o vacío si no se ve"),
    categoria: z.enum(nombres as [string, ...string[]]),
    descripcion: z.string().describe("Una o dos frases cortas para el cliente"),
    por_peso: z.boolean().describe("true si se vende suelto por peso (fiambres, quesos cortados, etc.)"),
    confianza: z.enum(["alta", "media", "baja"]).describe("Qué tan seguro estás de nombre y presentación"),
  });

  const pedir = () =>
    (anthropic ??= new Anthropic()).messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(Esquema) },
      system:
        "Sos el asistente de un almacén y fiambrería de barrio en Mar del Plata, Argentina. " +
        "Identificás productos a partir de fotos tomadas con el celular para cargarlos en la tienda online. " +
        "Escribí en español rioplatense. No inventes marcas ni presentaciones que no se vean: si no se leen, bajá la confianza.",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imagen } },
            { type: "text", text: `Identificá el producto de la foto. Categorías posibles: ${nombres.join(", ")}.` },
          ],
        },
      ],
    });

  let datos: z.infer<typeof Esquema> | null = null;
  for (let intento = 0; intento < 2 && !datos; intento++) {
    try {
      const r = await pedir();
      if (r.stop_reason === "refusal") break;
      datos = r.parsed_output ?? null;
    } catch (e) {
      if (e instanceof Anthropic.APIError && e.status !== 500 && e.status !== 529) {
        console.error("Claude", e.status, e.message);
        return Response.json({ error: "El servicio de reconocimiento no está disponible" }, { status: 502 });
      }
      // JSON inválido o error transitorio: reintentamos una vez
    }
  }
  if (!datos) return Response.json({ error: "No pudimos reconocer el producto. Completalo a mano." }, { status: 422 });

  const { data: similares } = await db.rpc("productos_similares", { q: datos.nombre });
  return Response.json({ datos, similares: similares ?? [] });
}
