import type { Metadata, Viewport } from "next";
import { Archivo, Permanent_Marker } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const marcador = Permanent_Marker({ variable: "--font-marcador", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "La Buena Suerte · Almacén y fiambrería en Belgrano, Mar del Plata",
  description: "Fiambrería, almacén, bazar, limpieza y kiosco con los precios más baratos del barrio. Pedí online y retirá o te lo llevamos.",
};

export const viewport: Viewport = { themeColor: "#1d4b3a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${archivo.variable} ${marcador.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
