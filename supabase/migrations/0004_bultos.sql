-- Venta por bulto (opcional por producto): ej. "Bulto x 6" a un precio propio.
-- Correr en Supabase: SQL Editor > New query > pegar todo > Run.

alter table productos
  add column if not exists bulto_unidades int check (bulto_unidades > 1),
  add column if not exists bulto_precio numeric(12,2) check (bulto_precio >= 0);

alter table productos drop constraint if exists productos_bulto_check;
alter table productos add constraint productos_bulto_check
  check ((bulto_unidades is null) = (bulto_precio is null) and (bulto_unidades is null or not por_peso));
