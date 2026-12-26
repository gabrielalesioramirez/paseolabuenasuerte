"use client";
import { useRef, useState } from "react";
import { supabaseNavegador } from "@/lib/supabase-browser";
import { pesos } from "@/lib/precios";
import { achicar } from "@/lib/imagen";

type Categoria = { id: number; nombre: string };
type Similar = { id: string; nombre: string; precio: number; similitud: number };
type Item = {
  key: string;
  archivo: File;
  preview: string;
  precio: string;
  porPeso: boolean;
  estado: "nuevo" | "procesando" | "revisar" | "error" | "publicando" | "publicado";
  error?: string;
  nombre: string;
  marca: string;
  categoriaId: number | "";
  descripcion: string;
  confianza?: "alta" | "media" | "baja";
  similares: Similar[];
  actualizar: string; // "" = crear nuevo, o id del producto existente a actualizar
  jpeg?: Blob;
};

const aBase64 = (b: Blob) =>
  new Promise<string>((ok) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]);
    r.readAsDataURL(b);
  });

export default function Cargador({ categorias, autoPublicar }: { categorias: Categoria[]; autoPublicar: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const sb = supabaseNavegador();

  const cambiar = (key: string, cambios: Partial<Item>) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...cambios } : x)));

  function agregarFotos(files: FileList | null) {
    if (!files) return;
    const nuevos: Item[] = [...files].map((archivo) => ({
      key: crypto.randomUUID(),
      archivo,
      preview: URL.createObjectURL(archivo),
      precio: "",
      porPeso: false,
      estado: "nuevo",
      nombre: "",
      marca: "",
      categoriaId: "",
      descripcion: "",
      similares: [],
      actualizar: "",
    }));
    setItems((xs) => [...xs, ...nuevos]);
    if (input.current) input.current.value = "";
  }

  async function publicar(it: Item): Promise<boolean> {
    const precio = Number(it.precio.replace(",", "."));
    if (!(precio > 0)) {
      cambiar(it.key, { estado: "revisar", error: "Falta el precio" });
      return false;
    }
    cambiar(it.key, { estado: "publicando", error: undefined });
    try {
      if (it.actualizar) {
        const { error } = await sb.from("productos").update({ precio, activo: true, actualizado_at: new Date().toISOString() }).eq("id", it.actualizar);
        if (error) throw error;
      } else {
        if (!it.nombre.trim() || !it.categoriaId) {
          cambiar(it.key, { estado: "revisar", error: "Falta el nombre o la categoría" });
          return false;
        }
        const path = `${crypto.randomUUID()}.jpg`;
        const up = await sb.storage.from("productos").upload(path, it.jpeg ?? (await achicar(it.archivo)), { contentType: "image/jpeg" });
        if (up.error) throw up.error;
        const { error } = await sb.from("productos").insert({
          nombre: it.nombre.trim(),
          marca: it.marca.trim() || null,
          descripcion: it.descripcion.trim() || null,
          categoria_id: it.categoriaId,
          precio,
          por_peso: it.porPeso,
          foto_path: path,
        });
        if (error) throw error;
      }
      cambiar(it.key, { estado: "publicado" });
      return true;
    } catch (e) {
      cambiar(it.key, { estado: "revisar", error: `No se pudo publicar: ${(e as Error).message}` });
      return false;
    }
  }

  async function procesarUno(it: Item) {
    cambiar(it.key, { estado: "procesando", error: undefined });
    try {
      const jpeg = await achicar(it.archivo);
      const res = await fetch("/api/admin/reconocer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagen: await aBase64(jpeg) }),
      });
      const r = await res.json();
      if (!res.ok) {
        cambiar(it.key, { estado: "revisar", jpeg, error: r.error ?? "No se pudo reconocer. Completalo a mano." });
        return;
      }
      const d = r.datos;
      const listo: Item = {
        ...it,
        jpeg,
        estado: "revisar",
        nombre: d.nombre,
        marca: d.marca,
        descripcion: d.descripcion,
        categoriaId: categorias.find((c) => c.nombre === d.categoria)?.id ?? "",
        porPeso: it.porPeso || d.por_peso,
        confianza: d.confianza,
        similares: r.similares,
      };
      cambiar(it.key, listo);
      if (autoPublicar && d.confianza === "alta" && r.similares.length === 0 && it.precio) await publicar(listo);
    } catch {
      cambiar(it.key, { estado: "error", error: "Falló la conexión. Tocá Procesar de nuevo." });
    }
  }

  async function procesar() {
    setOcupado(true);
    const pendientes = items.filter((x) => x.estado === "nuevo" || x.estado === "error");
    for (let i = 0; i < pendientes.length; i += 3) await Promise.all(pendientes.slice(i, i + 3).map(procesarUno));
    setOcupado(false);
  }

  async function publicarTodos() {
    setOcupado(true);
    for (const it of items.filter((x) => x.estado === "revisar")) await publicar(it);
    setOcupado(false);
  }

  const nuevos = items.filter((x) => x.estado === "nuevo" || x.estado === "error").length;
  const aRevisar = items.filter((x) => x.estado === "revisar").length;
  const campo = "w-full rounded-md border border-gris/40 bg-white px-2 py-1.5";

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Cargar productos</h1>
      <p className="text-sm text-gris">
        Sacá una foto a cada producto y escribí el precio. El resto lo completa el sistema.
        {autoPublicar && " Los que reconoce con seguridad se publican solos."}
      </p>

      <label className="cursor-pointer rounded-lg bg-toldo px-6 py-6 text-center text-xl font-bold text-white">
        Sacar fotos o elegir de la galería
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          className="sr-only"
          onChange={(e) => agregarFotos(e.target.files)}
        />
      </label>
      <label className="self-start text-sm underline">
        Elegir varias de la galería
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => agregarFotos(e.target.files)} />
      </label>

      <ul className="flex flex-col gap-3">
        {items.map((it) => (
          <li
            key={it.key}
            className={`flex gap-3 rounded-md bg-white p-3 ${it.confianza === "baja" && it.estado === "revisar" ? "ring-2 ring-fibron" : ""} ${it.estado === "publicado" ? "opacity-60" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.preview} alt="" className="h-24 w-24 shrink-0 rounded object-cover" />
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
              <div className="flex gap-2">
                <input
                  inputMode="decimal"
                  placeholder="Precio $"
                  aria-label="Precio"
                  value={it.precio}
                  onChange={(e) => cambiar(it.key, { precio: e.target.value })}
                  className={`${campo} text-lg font-semibold`}
                  disabled={it.estado === "publicado" || it.estado === "procesando"}
                />
                <select
                  aria-label="Se vende"
                  value={it.porPeso ? "kg" : "u"}
                  onChange={(e) => cambiar(it.key, { porPeso: e.target.value === "kg" })}
                  className="rounded-md border border-gris/40 bg-white px-2"
                  disabled={it.estado === "publicado" || it.estado === "procesando"}
                >
                  <option value="u">por unidad</option>
                  <option value="kg">por kg</option>
                </select>
                {it.estado === "nuevo" && (
                  <button className="text-fibron" aria-label="Quitar foto" onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}>✕</button>
                )}
              </div>

              {it.estado === "procesando" && <p className="text-gris">Reconociendo producto…</p>}
              {it.estado === "publicando" && <p className="text-gris">Publicando…</p>}
              {it.estado === "publicado" && <p className="font-semibold text-toldo">Publicado: {it.nombre}</p>}
              {it.error && <p role="alert" className="text-fibron">{it.error}</p>}

              {it.estado === "revisar" && (
                <>
                  {it.confianza === "baja" && <p className="font-semibold text-fibron">Revisá estos datos: no se pudo leer bien la foto.</p>}
                  {it.similares.length > 0 && (
                    <fieldset className="rounded-md bg-cartulina/50 p-2">
                      <legend className="sr-only">Posible duplicado</legend>
                      <p className="font-semibold">Ya tenés un producto parecido:</p>
                      {it.similares.map((s) => (
                        <label key={s.id} className="flex items-center gap-2">
                          <input type="radio" name={`acc-${it.key}`} checked={it.actualizar === s.id} onChange={() => cambiar(it.key, { actualizar: s.id })} />
                          Actualizar precio de “{s.nombre}” ({pesos(Number(s.precio))})
                        </label>
                      ))}
                      <label className="flex items-center gap-2">
                        <input type="radio" name={`acc-${it.key}`} checked={!it.actualizar} onChange={() => cambiar(it.key, { actualizar: "" })} />
                        Crear producto nuevo
                      </label>
                    </fieldset>
                  )}
                  {!it.actualizar && (
                    <>
                      <input aria-label="Nombre" placeholder="Nombre" value={it.nombre} onChange={(e) => cambiar(it.key, { nombre: e.target.value })} className={`${campo} font-semibold`} />
                      <div className="flex gap-2">
                        <input aria-label="Marca" placeholder="Marca" value={it.marca} onChange={(e) => cambiar(it.key, { marca: e.target.value })} className={campo} />
                        <select aria-label="Categoría" value={it.categoriaId} onChange={(e) => cambiar(it.key, { categoriaId: Number(e.target.value) || "" })} className={campo}>
                          <option value="">Categoría</option>
                          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                        </select>
                      </div>
                      <textarea aria-label="Descripción" rows={2} value={it.descripcion} onChange={(e) => cambiar(it.key, { descripcion: e.target.value })} className={campo} />
                    </>
                  )}
                  <button className="self-start rounded-md border border-toldo px-3 py-1 font-semibold text-toldo" onClick={() => publicar(it)}>
                    Publicar este
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {items.length > 0 && (
        <div className="sticky bottom-2 flex gap-2">
          {nuevos > 0 && (
            <button disabled={ocupado} onClick={procesar} className="flex-1 rounded-md bg-toldo px-4 py-4 text-lg font-bold text-white disabled:opacity-60">
              {ocupado ? "Procesando…" : `Procesar ${nuevos} ${nuevos === 1 ? "foto" : "fotos"}`}
            </button>
          )}
          {aRevisar > 0 && nuevos === 0 && (
            <button disabled={ocupado} onClick={publicarTodos} className="flex-1 rounded-md bg-fibron px-4 py-4 text-lg font-bold text-white disabled:opacity-60">
              {ocupado ? "Publicando…" : `Publicar todos (${aRevisar})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
