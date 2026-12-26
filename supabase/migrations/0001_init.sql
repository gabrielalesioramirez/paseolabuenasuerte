-- La Buena Suerte — esquema inicial
-- Correr en Supabase: SQL Editor > New query > pegar todo > Run.

create extension if not exists pg_trgm;   -- búsqueda de duplicados por nombre parecido
create extension if not exists pg_cron;   -- cancelación automática de transferencias vencidas

-- ───────────── Admins ─────────────
-- Los usuarios se crean a mano en Supabase Auth y se agregan acá. Sin fila acá = sin acceso.
create table admins (
  user_id uuid primary key references auth.users on delete cascade,
  creado_at timestamptz not null default now()
);

create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ───────────── Catálogo ─────────────
create table categorias (
  id serial primary key,
  nombre text not null unique,
  slug text not null unique,
  orden int not null default 0,
  destacada boolean not null default false
);

create table productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  marca text,
  descripcion text,
  categoria_id int references categorias on delete set null,
  precio numeric(12,2) not null check (precio >= 0),  -- por unidad, o por kg si por_peso
  por_peso boolean not null default false,
  foto_path text,                                      -- ruta dentro del bucket "productos"
  activo boolean not null default true,                -- false = pausado / sin stock
  ejemplo boolean not null default false,              -- productos de muestra, se borran con un DELETE
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
create index productos_nombre_trgm on productos using gin (nombre gin_trgm_ops);
create index productos_categoria on productos (categoria_id) where activo;

-- Posibles duplicados para la carga por foto
create function productos_similares(q text, limite int default 3)
returns table (id uuid, nombre text, precio numeric, similitud real)
language sql stable as $$
  select id, nombre, precio, similarity(nombre, q)
  from productos
  where similarity(nombre, q) > 0.35
  order by 4 desc
  limit limite;
$$;

-- Suba masiva por inflación: categoria null = todos. Devuelve cuántos cambió.
create function aumentar_precios(porcentaje numeric, categoria int default null)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not es_admin() then raise exception 'no autorizado'; end if;
  update productos
     set precio = round(precio * (1 + porcentaje / 100), 2), actualizado_at = now()
   where categoria is null or categoria_id = categoria;
  get diagnostics n = row_count;
  return n;
end $$;

-- ───────────── Configuración ─────────────
create table configuracion (
  id int primary key default 1 check (id = 1),         -- una sola fila
  nombre_negocio text not null default 'La Buena Suerte',
  frase text not null default 'Los precios más baratos del barrio',
  barrio text not null default 'Belgrano, Mar del Plata',
  direccion text,
  horarios text,
  publicacion_automatica boolean not null default false,  -- publicar sin revisión si confianza = alta
  descuento_transferencia numeric(5,2) not null default 0 check (descuento_transferencia between 0 and 50),
  horas_vencimiento_transferencia int not null default 24 check (horas_vencimiento_transferencia > 0)
);

create table zonas_envio (
  id serial primary key,
  barrio text not null unique,
  costo numeric(12,2) not null check (costo >= 0),
  activa boolean not null default true
);

create table cuentas_transferencia (
  id serial primary key,
  banco text not null,          -- "Brubank", "Mercado Pago"
  titular text not null,
  alias text not null,
  cbu text not null,            -- CBU o CVU
  activa boolean not null default true,
  orden int not null default 0
);

-- ───────────── Pedidos ─────────────
create table ordenes (
  id uuid primary key default gen_random_uuid(),
  numero int generated always as identity unique,     -- se muestra como LBS-0042
  estado text not null check (estado in
    ('pendiente','esperando_transferencia','pagado','rechazado','preparando','entregado','cancelado')),
  metodo_pago text not null check (metodo_pago in ('mercadopago','transferencia')),
  cliente_nombre text not null,
  cliente_telefono text not null,
  entrega text not null check (entrega in ('retiro','envio')),
  direccion text,
  barrio text,
  subtotal numeric(12,2) not null,
  descuento numeric(12,2) not null default 0,
  costo_envio numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  mp_preference_id text,
  mp_payment_id text,
  comprobante_path text,          -- ruta dentro del bucket privado "comprobantes"
  creado_at timestamptz not null default now(),
  pagado_at timestamptz,
  check (entrega = 'retiro' or (direccion is not null and barrio is not null))
);
create index ordenes_estado on ordenes (estado, creado_at desc);

create table orden_items (
  id bigint generated always as identity primary key,
  orden_id uuid not null references ordenes on delete cascade,
  producto_id uuid references productos on delete set null,
  nombre text not null,                 -- copia al momento de la compra
  por_peso boolean not null,
  cantidad int not null check (cantidad > 0),   -- unidades, o gramos si por_peso
  precio_unitario numeric(12,2) not null,       -- por unidad o por kg, copiado de productos
  subtotal numeric(12,2) not null
);
create index orden_items_orden on orden_items (orden_id);

-- Cancela transferencias no confirmadas pasadas X horas (configurable)
create function cancelar_transferencias_vencidas() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update ordenes o set estado = 'cancelado'
    from configuracion c
   where c.id = 1 and o.estado = 'esperando_transferencia'
     and o.creado_at < now() - make_interval(hours => c.horas_vencimiento_transferencia);
  get diagnostics n = row_count;
  return n;
end $$;
select cron.schedule('cancelar-transferencias', '*/15 * * * *', 'select cancelar_transferencias_vencidas()');

-- ───────────── Row Level Security ─────────────
-- Las órdenes las crea el servidor con la service role key (que ignora RLS y nunca llega al navegador).
alter table admins                enable row level security;
alter table categorias            enable row level security;
alter table productos             enable row level security;
alter table configuracion         enable row level security;
alter table zonas_envio           enable row level security;
alter table cuentas_transferencia enable row level security;
alter table ordenes               enable row level security;
alter table orden_items           enable row level security;

create policy "admin ve admins" on admins for select using (es_admin());

create policy "publico lee categorias" on categorias for select using (true);
create policy "admin categorias" on categorias for all using (es_admin()) with check (es_admin());

create policy "publico lee productos activos" on productos for select using (activo or es_admin());
create policy "admin productos" on productos for all using (es_admin()) with check (es_admin());

create policy "publico lee configuracion" on configuracion for select using (true);
create policy "admin configuracion" on configuracion for update using (es_admin()) with check (es_admin());

create policy "publico lee zonas activas" on zonas_envio for select using (activa or es_admin());
create policy "admin zonas" on zonas_envio for all using (es_admin()) with check (es_admin());

-- Alias/CBU: solo el servidor los muestra, después de crear el pedido
create policy "admin cuentas" on cuentas_transferencia for all using (es_admin()) with check (es_admin());

create policy "admin ordenes" on ordenes for all using (es_admin()) with check (es_admin());
create policy "admin items" on orden_items for all using (es_admin()) with check (es_admin());

-- Permisos de la API (RLS decide qué filas). Explícitos por si el proyecto no los da por defecto.
grant usage on schema public to anon, authenticated;
grant select on categorias, productos, configuracion, zonas_envio to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
grant execute on function es_admin(), productos_similares(text, int), aumentar_precios(numeric, int) to authenticated;

-- ───────────── Storage ─────────────
insert into storage.buckets (id, name, public) values
  ('productos', 'productos', true),        -- fotos del catálogo, lectura pública
  ('comprobantes', 'comprobantes', false); -- comprobantes de transferencia, solo admins

create policy "admin sube fotos" on storage.objects for insert
  with check (bucket_id = 'productos' and es_admin());
create policy "admin modifica fotos" on storage.objects for update
  using (bucket_id = 'productos' and es_admin());
create policy "admin borra fotos" on storage.objects for delete
  using (bucket_id = 'productos' and es_admin());
create policy "admin ve comprobantes" on storage.objects for select
  using (bucket_id = 'comprobantes' and es_admin());
