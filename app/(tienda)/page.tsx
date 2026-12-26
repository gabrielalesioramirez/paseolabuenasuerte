import Link from "next/link";
import { getCategorias, getConfig } from "@/lib/datos";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const [config, categorias] = await Promise.all([getConfig(), getCategorias()]);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const destacadas = categorias.filter((c) => c.destacada);

  return (
    <div className="flex flex-col gap-10">
      <section className="pt-4">
        <p className="text-sm font-semibold text-toldo">{config.barrio}</p>
        <h1 className="titulo mt-1 text-6xl text-toldo sm:text-8xl">{config.nombre_negocio}</h1>
        <p className="cartel mt-4 inline-block rounded-sm px-3 py-1 text-2xl">{config.frase}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/catalogo" className="rounded-md bg-toldo px-5 py-3 font-semibold text-white">
            Ver productos y precios
          </Link>
          {wa && (
            <a
              href={`https://wa.me/${wa}?text=${encodeURIComponent("Hola! Quería hacer una consulta")}`}
              className="rounded-md border-2 border-toldo px-5 py-3 font-semibold text-toldo"
            >
              Escribinos por WhatsApp
            </a>
          )}
        </div>
      </section>

      <section aria-labelledby="cat">
        <h2 id="cat" className="titulo text-3xl">¿Qué estás buscando?</h2>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {destacadas.map((c) => (
            <li key={c.id}>
              <Link
                href={`/catalogo?cat=${c.slug}`}
                className="titulo block rounded-md bg-white px-4 py-6 text-2xl text-toldo hover:bg-cartulina"
              >
                {c.nombre}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/catalogo" className="mt-3 inline-block text-sm font-semibold underline">
          Ver todas las categorías
        </Link>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="titulo text-3xl">Horarios</h2>
          <p className="mt-2 whitespace-pre-line">{config.horarios ?? "Consultanos por WhatsApp"}</p>
        </div>
        <div>
          <h2 className="titulo text-3xl">Dónde estamos</h2>
          <p className="mt-2">{config.direccion ?? config.barrio}</p>
          <p className="mt-1 text-sm text-gris">Retirá en el local o pedí envío a domicilio.</p>
        </div>
      </section>
    </div>
  );
}
