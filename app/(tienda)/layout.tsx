import Encabezado from "@/components/Encabezado";

export default function LayoutTienda({ children }: LayoutProps<"/">) {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  return (
    <>
      <Encabezado />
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
