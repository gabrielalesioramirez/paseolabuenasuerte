import "server-only";

// Avisa por WhatsApp a los dueños usando CallMeBot (gratis, no oficial).
// AVISO_WHATSAPP = "5492235551234:CLAVE,5492236667788:OTRACLAVE" (cada número tiene su propia clave).
// Nunca tira error: si el aviso falla, el pedido ya está creado igual.
export async function avisarDuenos(texto: string) {
  const destinos = (process.env.AVISO_WHATSAPP ?? "")
    .split(",")
    .map((d) => d.trim().split(":"))
    .filter(([tel, clave]) => tel && clave);
  await Promise.all(
    destinos.map(async ([tel, clave]) => {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(tel)}&apikey=${encodeURIComponent(clave)}&text=${encodeURIComponent(texto)}`;
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) console.error(`Aviso WhatsApp a ${tel} falló: ${r.status}`);
      } catch (e) {
        console.error(`Aviso WhatsApp a ${tel} falló:`, e);
      }
    }),
  );
}
