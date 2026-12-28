import Link from "next/link";
import { requireAdmin } from "@/lib/supabase";
import Salir from "./Salir";
import CierreInactividad from "./CierreInactividad";

export const dynamic = "force-dynamic";

const SECCIONES = [
  ["/admin/cargar", "Cargar"],
  ["/admin/productos", "Productos"],
  ["/admin/pedidos", "Pedidos"],
  ["/admin/resumen", "Resumen"],
  ["/admin/configuracion", "Configuración"],
] as const;

export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  if (!(await requireAdmin()))
    return (
      <main className="mx-auto max-w-sm p-6">
        <h1 className="titulo text-3xl text-toldo">Sin acceso</h1>
        <p className="mt-2">Tu usuario no está habilitado como administrador.</p>
        <Salir />
      </main>
    );

  return (
    <>
      <CierreInactividad />
      <header className="sticky top-0 z-20 bg-toldo-oscuro text-white print:hidden">
        <nav className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-2 py-2 text-sm font-semibold">
          {SECCIONES.map(([href, nombre]) => (
            <Link key={href} href={href} className="shrink-0 rounded-md px-3 py-2 hover:bg-white/10">{nombre}</Link>
          ))}
          <Link href="/" className="ml-auto shrink-0 px-3 py-2 text-white/70">Ver tienda</Link>
          <Salir className="shrink-0 px-3 py-2 text-white/70 underline" />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-4">{children}</main>
    </>
  );
}
