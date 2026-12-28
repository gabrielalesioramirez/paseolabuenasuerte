-- Botón para cerrar la tienda (vacaciones, feriados) con un cartel para los clientes
alter table configuracion
  add column if not exists tienda_abierta boolean not null default true,
  add column if not exists mensaje_cerrado text;
