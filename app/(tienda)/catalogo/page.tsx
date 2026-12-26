import Link from "next/link";
import { getCategorias, getProductos } from "@/lib/datos";
import TarjetaProducto from "@/components/TarjetaProducto";

export const dynamic = "force-dynamic";

export default async function Catalogo({ searchParams }: PageProps<"/catalogo">) {
  const { q, cat } = await searchParams;
  const busqueda = typeof q === "string" ? q.trim() : "";
  const categorias = await getCategorias();
  const actual = categorias.find((c) => c.slug === cat);
  const productos = await getProductos(busqueda || undefined, actual?.id);

  const link = (slug?: string) => {
    const p = new URLSearchParams();
    if (busqueda) p.set("q", busqueda);
    if (slug) p.set("cat", slug);
    return `/catalogo${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo text-4xl text-toldo">{actual?.nombre ?? "Todos los productos"}</h1>

      <form role="search" className="flex gap-2">
        {actual && <input type="hidden" name="cat" value={actual.slug} />}
        <label className="sr-only" htmlFor="q">Buscar</label>
        <input
          id="q"
          name="q"
          defaultValue={busqueda}
          placeholder="Buscá yerba, jamón, lavandina…"
          className="min-w-0 flex-1 rounded-md border border-gris/40 bg-white px-3 py-2"
        />
        <button className="rounded-md bg-toldo px-4 py-2 font-semibold text-white">Buscar</button>
      </form>

      <nav aria-label="Categorías" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ slug: undefined, nombre: "Todo" }, ...categorias].map((c) => {
          const activa = c.slug === actual?.slug;
          return (
            <Link
              key={c.nombre}
              href={link(c.slug)}
              aria-current={activa ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
                activa ? "bg-toldo text-white" : "bg-white text-toldo"
              }`}
            >
              {c.nombre}
            </Link>
          );
        })}
      </nav>

      {productos.length === 0 ? (
        <p className="py-10 text-center text-gris">
          No encontramos productos{busqueda && <> para “{busqueda}”</>}. Probá con otra palabra o escribinos por WhatsApp.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {productos.map((p) => (
            <TarjetaProducto key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
