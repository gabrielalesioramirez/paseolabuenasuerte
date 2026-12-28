"use client";
import { useEffect } from "react";
import { supabaseNavegador } from "@/lib/supabase-browser";
import { LIMITE_INACTIVIDAD, marcarActividad, ultimaActividad } from "@/lib/inactividad";

// shortcut: el cierre lo hace el navegador; la sesión de Supabase en sí no vence a los 20 min.
// Para forzarlo también del lado del servidor hace falta el "inactivity timeout" de Supabase (plan pago).
export default function CierreInactividad() {
  useEffect(() => {
    let saliendo = false;
    const revisar = async () => {
      if (saliendo || Date.now() - ultimaActividad() < LIMITE_INACTIVIDAD) return false;
      saliendo = true;
      await supabaseNavegador().auth.signOut();
      window.location.replace("/admin/login?motivo=inactividad");
      return true;
    };
    let ultimaMarca = 0;
    const actividad = () => {
      // No escribir en cada movimiento del mouse: alcanza con una vez cada 15 segundos
      if (Date.now() - ultimaMarca < 15_000) return;
      ultimaMarca = Date.now();
      revisar().then((salio) => !salio && marcarActividad());
    };

    // Al abrir el panel: si pasó mucho desde la última vez, se cierra; si no, cuenta como actividad
    revisar().then((salio) => !salio && actividad());
    const eventos = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    eventos.forEach((e) => window.addEventListener(e, actividad, { passive: true }));
    const alVolver = () => document.visibilityState === "visible" && revisar();
    document.addEventListener("visibilitychange", alVolver);
    const intervalo = setInterval(revisar, 30_000);
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, actividad));
      document.removeEventListener("visibilitychange", alVolver);
      clearInterval(intervalo);
    };
  }, []);
  return null;
}
