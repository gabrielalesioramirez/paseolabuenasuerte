import Encabezado from "@/components/Encabezado";
import { getConfig } from "@/lib/datos";

// El cartel de "tienda cerrada" tiene que estar al día en todas las páginas
export const dynamic = "force-dynamic";

export default async function LayoutTienda({ children }: LayoutProps<"/">) {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const config = await getConfig();
  return (
    <>
      <Encabezado />
      {config.tienda_abierta === false && (
        <p role="status" className="bg-fibron px-4 py-3 text-center font-semibold text-white">
          {config.mensaje_cerrado || "Hoy no tomamos pedidos."} Podés mirar los productos igual.
        </p>
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-4">{children}</main>
      <footer className="bg-toldo-oscuro px-4 py-6 text-sm text-white/80">
        <div className="mx-auto max-w-5xl">
          La Buena Suerte · Belgrano, Mar del Plata
          {wa && (
            <> · <a className="underline" href={`https://wa.me/${wa}`}>WhatsApp</a></>
          )}
        </div>
      </footer>
    </>
  );
}
