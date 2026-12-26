import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Lectura pública (respeta RLS: solo productos activos, categorías, etc.). */
export const supabasePublico = () =>
  createClient(URL, PUBLICA, { auth: { persistSession: false } });

/** Clave secreta: ignora RLS. Solo en el servidor, para crear órdenes y leer datos privados. */
export const supabaseServicio = () =>
  createClient(URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

/** Cliente con la sesión del usuario logueado (cookies). */
export async function supabaseSesion() {
  const store = await cookies();
  return createServerClient(URL, PUBLICA, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // en Server Components no se pueden escribir cookies; el proxy las refresca
        }
      },
    },
  });
}

/** Devuelve el cliente si el usuario logueado está en la tabla admins; si no, null. */
export async function requireAdmin() {
  const sb = await supabaseSesion();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return data ? sb : null;
}

export const fotoUrl = (path: string | null) =>
  path ? `${URL}/storage/v1/object/public/productos/${path}` : null;
