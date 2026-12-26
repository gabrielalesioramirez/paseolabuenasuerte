"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseNavegador, fotoUrlPublica } from "@/lib/supabase-browser";
import { achicar } from "@/lib/imagen";
import { pesos } from "@/lib/precios";

type P = {
  id: string; nombre: string; marca: string | null; descripcion: string | null; categoria_id: number | null;
  precio: number; por_peso: boolean; activo: boolean; foto_path: string | null;
  bulto_unidades: number | null; bulto_precio: number | null;
};

const campo = "rounded-md border border-gris/40 bg-white px-3 py-2 font-normal";
const etiqueta = "flex flex-col gap-1 text-sm font-semibold";
const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(",", "."));

export default function EditarProducto({ p, categorias }: { p: P; categorias: { id: number; nombre: string }[] }) {
  const router = useRouter();
  const sb = supabaseNavegador();
  const [venta, setVenta] = useState<"unidad" | "peso">(p.por_peso ? "peso" : "unidad");
  const [conBulto, setConBulto] = useState(!!p.bulto_unidades);
  const [foto, setFoto] = useState<{ archivo: File; preview: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState("");

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const precio = num(f.get("precio"));
    const bultoUnidades = conBulto && venta === "unidad" ? Math.round(num(f.get("bulto_unidades"))) : null;
    const bultoPrecio = bultoUnidades ? num(f.get("bulto_precio")) : null;
    if (!(precio > 0)) return setMsg("Poné un precio mayor a cero.");
    if (bultoUnidades !== null && (!(bultoUnidades > 1) || !(bultoPrecio! > 0)))
      return setMsg("Para vender por bulto poné cuántas unidades trae (2 o más) y su precio.");

    setGuardando(true);
    setMsg("");
    let fotoPath = p.foto_path;
    if (foto) {
      fotoPath = `${crypto.randomUUID()}.jpg`;
      const up = await sb.storage.from("productos").upload(fotoPath, await achicar(foto.archivo), { contentType: "image/jpeg" });
      if (up.error) {
        setGuardando(false);
        return setMsg(`No se pudo subir la foto: ${up.error.message}`);
      }
    }
    const { data, error } = await sb.from("productos").update({
      nombre: String(f.get("nombre")).trim(),
      marca: String(f.get("marca")).trim() || null,
      descripcion: String(f.get("descripcion")).trim() || null,
      categoria_id: Number(f.get("categoria_id")) || null,
      precio,
      por_peso: venta === "peso",
      bulto_unidades: bultoUnidades,
      bulto_precio: bultoPrecio,
      activo: f.get("activo") === "on",
      foto_path: fotoPath,
      actualizado_at: new Date().toISOString(),
    }).eq("id", p.id).select("id");
    if (error || !data?.length) {
      if (foto) await sb.storage.from("productos").remove([fotoPath!]);
      setGuardando(false);
      return setMsg(error ? `No se pudo guardar: ${error.message}` : "No se guardó: tu sesión venció. Recargá la página y volvé a entrar.");
    }
    // La foto vieja solo se borra cuando la nueva ya quedó guardada
    if (foto && p.foto_path) await sb.storage.from("productos").remove([p.foto_path]);
    router.push("/admin/productos");
    router.refresh();
  }

  const fotoActual = foto?.preview ?? fotoUrlPublica(p.foto_path);

  return (
    <form onSubmit={guardar} className="flex flex-col gap-4">
      <Link href="/admin/productos" className="text-sm underline">Volver a productos</Link>
      <h1 className="titulo text-4xl text-toldo">Editar producto</h1>

      <div className="flex items-center gap-4">
        {fotoActual ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoActual} alt="" className="h-28 w-28 rounded-md bg-white object-contain" />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-md bg-white text-xs text-gris">Sin foto</div>
        )}
        <label className="cursor-pointer rounded-md bg-toldo px-4 py-3 text-sm font-semibold text-white">
          {fotoActual ? "Cambiar foto" : "Agregar foto"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const archivo = e.target.files?.[0];
              if (archivo) setFoto({ archivo, preview: URL.createObjectURL(archivo) });
            }}
          />
        </label>
      </div>

      <label className={etiqueta}>Nombre<input name="nombre" required defaultValue={p.nombre} className={campo} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className={etiqueta}>Marca<input name="marca" defaultValue={p.marca ?? ""} className={campo} /></label>
        <label className={etiqueta}>
          Categoría
          <select name="categoria_id" defaultValue={p.categoria_id ?? ""} className={campo}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
      </div>
      <label className={etiqueta}>Descripción<textarea name="descripcion" rows={2} defaultValue={p.descripcion ?? ""} className={campo} /></label>

      <fieldset className="flex flex-col gap-3 rounded-md bg-white p-3">
        <legend className="titulo px-1 text-2xl">Cómo se vende</legend>
        <div className="flex gap-2" role="radiogroup">
          {([["unidad", "Por unidad"], ["peso", "Por peso (gramos)"]] as const).map(([v, t]) => (
            <label key={v} className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border-2 px-3 py-2 text-sm font-semibold ${venta === v ? "border-toldo bg-toldo text-white" : "border-gris/30"}`}>
              <input type="radio" name="venta" className="sr-only" checked={venta === v} onChange={() => setVenta(v)} />
              {t}
            </label>
          ))}
        </div>
        <label className={etiqueta}>
          {venta === "peso" ? "Precio por kilo" : "Precio por unidad"}
          <input name="precio" required inputMode="decimal" defaultValue={p.precio} className={`${campo} text-lg`} />
        </label>
        {venta === "peso" ? (
          <p className="text-sm text-gris">El cliente elige 100 g, 250 g, 500 g o 1 kg y el precio se calcula solo.</p>
        ) : (
          <>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={conBulto} onChange={(e) => setConBulto(e.target.checked)} />
              También se vende por bulto
            </label>
            {conBulto && (
              <div className="grid grid-cols-2 gap-3">
                <label className={etiqueta}>Unidades por bulto<input name="bulto_unidades" inputMode="numeric" defaultValue={p.bulto_unidades ?? ""} placeholder="6" className={campo} /></label>
                <label className={etiqueta}>Precio del bulto<input name="bulto_precio" inputMode="decimal" defaultValue={p.bulto_precio ?? ""} placeholder={pesos(p.precio * 6)} className={campo} /></label>
              </div>
            )}
          </>
        )}
      </fieldset>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="activo" defaultChecked={p.activo} />
        Hay stock (si lo destildás, no aparece en la tienda)
      </label>

      {msg && <p role="alert" className="text-fibron">{msg}</p>}
      <button disabled={guardando} className="rounded-md bg-toldo px-5 py-3 font-semibold text-white disabled:opacity-60">
        {guardando ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}
