-- Formas de pago: efectivo y transferencia (sale Mercado Pago Checkout Pro).
-- Correr en Supabase: SQL Editor > New query > pegar todo > Run.

update ordenes set estado = 'cancelado' where estado = 'rechazado';
update ordenes set metodo_pago = 'efectivo' where metodo_pago = 'mercadopago';

alter table ordenes drop constraint if exists ordenes_metodo_pago_check;
alter table ordenes add constraint ordenes_metodo_pago_check
  check (metodo_pago in ('efectivo', 'transferencia'));

alter table ordenes drop constraint if exists ordenes_estado_check;
alter table ordenes add constraint ordenes_estado_check
  check (estado in ('pendiente', 'esperando_transferencia', 'pagado', 'preparando', 'entregado', 'cancelado'));

alter table ordenes drop column if exists mp_preference_id;
alter table ordenes drop column if exists mp_payment_id;
