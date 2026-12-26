"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseNavegador, fotoUrlPublica } from "@/lib/supabase-browser";

type P = { id: string; nombre: string; precio: number; por_peso: boolean; activo: boolean; ejemplo: boolean; categoria_id: number | null; foto_path: string | null };
type C = { id: number; nombre: string };

export default function ListaProductos({ inicial, categorias }: { inicial: P[]; categorias: C[] }) {
  const router = useRouter();
  const sb = supabaseNavegador();
  const [productos, setProductos] = useState(inicial);
  const [base, setBase] = useState(inicial);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "">("");
  const [msg, setMsg] = useState("");
  // Si el servidor manda datos nuevos (por ejemplo al volver de editar), la lista se actualiza
  if (inicial !== base) {
    setBase(inicial);
    setProductos(inicial);
  }

  const visibles = productos.filter(
    (p) => (!q || p.nombre.toLowerCase().includes(q.toLowerCase())) && (!cat || p.categoria_id === cat),
  );

  async function guardar(id: string, cambios: Partial<P>) {
    const { data, error } = await sb.from("productos").update({ ...cambios, actualizado_at: new Date().toISOString() }).eq("id", id).select("id");
    if (error) return setMsg(`No se pudo guardar: ${error.message}`);
    // Sin sesión válida Supabase no da error: simplemente no cambia ninguna fila
    if (!data?.length) return setMsg("No se guardó: tu sesión venció. Recargá la página y volvé a entrar.");
    setMsg("");
    setProductos((xs) => xs.map((x) => (x.id === id ? { ...x, ...cambios } : x)));
  }

  async function borrar(p: P) {
    if (!confirm(`¿Borrar “${p.nombre}”? No se puede deshacer.`)) return;
    const { error } = await sb.from("productos").delete().eq("id", p.id);
    if (error) return setMsg(`No se pudo borrar: ${error.message}`);
    if (p.foto_path) await sb.storage.from("productos").remove([p.foto_path]);
    setProductos((xs) => xs.filter((x) => x.id !== p.id));
  }

  async function aumentar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pct = Number(String(f.get("pct")).replace(",", "."));
    const categoria = Number(f.get("categoria")) || null;
    if (!pct || pct < -50 || pct > 200) return setMsg("Poné un porcentaje entre -50 y 200.");
    const nombre = categoria ? categorias.find((c) => c.id === categoria)?.nombre : "todos los productos";
    if (!confirm(`¿Subir ${pct}% el precio de ${nombre}?`)) return;
    const { data, error } = await sb.rpc("aumentar_precios", { porcentaje: pct, categoria });
    if (error) return setMsg(`No se pudo aplicar: ${error.message}`);
    setMsg(`Listo: se actualizaron ${data} productos.`);
    router.refresh();
    const { data: nuevos } = await sb.from("productos").select("id,nombre,precio,por_peso,activo,ejemplo,categoria_id,foto_path").order("nombre").limit(2000);
    if (nuevos) setProductos(nuevos);
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">Productos</h1>

      <form onSubmit={aumentar} className="flex flex-wrap items-end gap-2 rounded-md bg-cartulina/50 p-3 text-sm">
        <p className="w-full font-semibold">Aumento masivo de precios</p>
        <label className="flex flex-col gap-1">
          Porcentaje
          <input name="pct" inputMode="decimal" placeholder="10" className="w-24 rounded-md border border-gris/40 bg-white px-2 py-1.5" />
        </label>
        <label className="flex flex-col gap-1">
          A qué productos
          <select name="categoria" className="rounded-md border border-gris/40 bg-white px-2 py-1.5">
            <option value="">Todos</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <button className="rounded-md bg-fibron px-4 py-2 font-semibold text-white">Aplicar aumento</button>
      </form>

      {msg && <p role="status" className="rounded-md bg-white p-2 text-sm">{msg}</p>}

      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto" aria-label="Buscar" className="min-w-0 flex-1 rounded-md border border-gris/40 bg-white px-3 py-2" />
        <select value={cat} onChange={(e) => setCat(Number(e.target.value) || "")} aria-label="Categoría" className="rounded-md border border-gris/40 bg-white px-2">
          <option value="">Todas</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      <p className="text-sm text-gris">{visibles.length} productos</p>
      <ul className="flex flex-col gap-2">
        {visibles.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-md bg-white p-2 text-sm">
            {p.foto_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoUrlPublica(p.foto_path)!} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
            ) : (
              <div className="h-12 w-12 shrink-0 rounded bg-papel" />
            )}
            <div className="min-w-0 flex-1">
              <Link href={`/admin/productos/${p.id}`} className="block truncate font-semibold underline-offset-2 hover:underline">
                {p.nombre} {p.ejemplo && <span className="text-xs text-gris">(ejemplo)</span>}
              </Link>
              <label className="flex items-center gap-1">
                <span className="sr-only">Precio de {p.nombre}</span>$
                <input
                  key={p.precio}
                  defaultValue={p.precio}
                  inputMode="decimal"
                  className="w-24 rounded border border-gris/30 px-1 py-0.5"
                  onBlur={(e) => {
                    const v = Number(e.target.value.replace(",", "."));
                    if (v > 0 && v !== Number(p.precio)) guardar(p.id, { precio: v });
                  }}
                />
                <span className="text-gris">{p.por_peso ? "/kg" : "c/u"}</span>
              </label>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Link href={`/admin/productos/${p.id}`} className="rounded bg-toldo px-2 py-0.5 text-white">Editar</Link>
              <button
                onClick={() => guardar(p.id, { activo: !p.activo })}
                aria-pressed={p.activo}
                aria-label={`${p.nombre}: ${p.activo ? "con stock" : "sin stock"}. Tocá para cambiar`}
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.activo ? "bg-toldo/15 text-toldo" : "bg-fibron text-white"}`}
              >
                {p.activo ? "Con stock" : "Sin stock"}
              </button>
              <button onClick={() => borrar(p)} className="text-fibron underline">Borrar</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-gris">El precio se guarda solo al salir del campo.</p>
    </div>
  );
}
