"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
      className="rounded-md bg-toldo px-4 py-2 text-sm font-semibold text-white"
    >
      {ok ? "¡Copiado!" : etiqueta}
    </button>
  );
}

export function SubirComprobante({ ordenId }: { ordenId: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"" | "subiendo" | "error">("");

  async function subir(archivo: File) {
    setEstado("subiendo");
    const f = new FormData();
    f.set("orden_id", ordenId);
    f.set("archivo", archivo);
    const res = await fetch("/api/comprobante", { method: "POST", body: f }).catch(() => null);
    if (res?.ok) router.refresh();
    else setEstado("error");
  }

  return (
    <div>
      <label className="inline-block cursor-pointer rounded-md bg-toldo px-5 py-3 font-semibold text-white">
        {estado === "subiendo" ? "Subiendo…" : "Subir foto del comprobante"}
        <input
          type="file"
          accept="image/*,application/pdf"
          className="sr-only"
          disabled={estado === "subiendo"}
          onChange={(e) => e.target.files?.[0] && subir(e.target.files[0])}
        />
      </label>
      {estado === "error" && (
        <p role="alert" className="mt-2 text-sm text-fibron">No se pudo subir. Probá con una foto de menos de 5 MB o mandalo por WhatsApp.</p>
      )}
    </div>
  );
}
