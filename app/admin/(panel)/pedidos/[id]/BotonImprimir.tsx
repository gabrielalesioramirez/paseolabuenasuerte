"use client";

export default function BotonImprimir() {
  return (
    <button onClick={() => window.print()} className="rounded-md bg-toldo px-4 py-2 font-semibold text-white">
      Imprimir
    </button>
  );
}
