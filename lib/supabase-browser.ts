import { createBrowserClient } from "@supabase/ssr";

// Para el panel admin en el navegador: las escrituras pasan por RLS (solo admins).
export const supabaseNavegador = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );

export const fotoUrlPublica = (path: string | null) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/productos/${path}` : null;
