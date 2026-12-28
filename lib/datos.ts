import "server-only";
import { supabasePublico, fotoUrl } from "./supabase";

export type Categoria = { id: number; nombre: string; slug: string; destacada: boolean };
export type Producto = {
  id: string;
  nombre: string;
  marca: string | null;
  descripcion: string | null;
  precio: number;
  por_peso: boolean;
  foto: string | null;
  categoria_id: number | null;
  bulto_unidades: number | null;
  bulto_precio: number | null;
};
export type Config = {
  nombre_negocio: string;
  frase: string;
  barrio: string;
  direccion: string | null;
  horarios: string | null;
  descuento_transferencia: number;
  tienda_abierta: boolean;
  mensaje_cerrado: string | null;
};

export async function getConfig(): Promise<Config> {
  const { data, error } = await supabasePublico().from("configuracion").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

export async function getCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabasePublico().from("categorias").select("id,nombre,slug,destacada").order("orden");
  if (error) throw error;
  return data;
}

export async function getProductos(q?: string, categoriaId?: number): Promise<Producto[]> {
  let query = supabasePublico()
    .from("productos")
    .select("id,nombre,marca,descripcion,precio,por_peso,foto_path,categoria_id,bulto_unidades,bulto_precio")
    .eq("activo", true)
    .order("nombre")
    .limit(300); // shortcut: sin paginación, alcanza para un almacén de barrio; paginar si pasa de ~300
  if (q) query = query.or(`nombre.ilike.%${q.replace(/[%,()]/g, "")}%,marca.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (categoriaId) query = query.eq("categoria_id", categoriaId);
  const { data, error } = await query;
  if (error) throw error;
  return data.map(({ foto_path, ...p }) => ({ ...p, foto: fotoUrl(foto_path) }));
}
