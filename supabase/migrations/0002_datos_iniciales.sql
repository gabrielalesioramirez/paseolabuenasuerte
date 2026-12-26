-- Datos iniciales: categorías, configuración, zonas de ejemplo y 6 productos de ejemplo.
-- Para borrar los productos de ejemplo:  delete from productos where ejemplo;

insert into categorias (nombre, slug, orden, destacada) values
  ('Fiambrería', 'fiambreria', 1, true),
  ('Almacén',    'almacen',    2, true),
  ('Bazar',      'bazar',      3, false),
  ('Limpieza',   'limpieza',   4, true),
  ('Kiosco',     'kiosco',     5, true),
  ('Ferretería', 'ferreteria', 6, false);

insert into configuracion (id, horarios) values
  (1, E'Lunes a sábado: 8 a 13 y 17 a 21\nDomingos: 9 a 13');

-- Barrios de ejemplo: ajustá los costos desde el admin
insert into zonas_envio (barrio, costo) values
  ('Belgrano', 0),
  ('San Juan', 1500),
  ('Las Avenidas', 1500),
  ('Malvinas Argentinas', 2000);

insert into productos (nombre, marca, descripcion, categoria_id, precio, por_peso, ejemplo)
select v.nombre, v.marca, v.descripcion, c.id, v.precio, v.por_peso, true
from (values
  ('Jamón cocido feteado',   'Paladini',  'Jamón cocido natural, feteado en el momento.', 'fiambreria', 14900, true),
  ('Queso de máquina',       'La Paulina','Queso tybo ideal para sándwiches.',            'fiambreria', 11500, true),
  ('Yerba Playadito 1 kg',   'Playadito', 'Yerba mate con palo, suave y rendidora.',      'almacen',     4800, false),
  ('Fideos tirabuzón 500 g', 'Matarazzo', 'Pasta seca de sémola.',                        'almacen',     1350, false),
  ('Lavandina 1 L',          'Ayudín',    'Lavandina clásica.',                           'limpieza',     950, false),
  ('Alfajor triple',         'Guaymallén','Alfajor de dulce de leche bañado en chocolate.','kiosco',       700, false)
) as v(nombre, marca, descripcion, slug, precio, por_peso)
join categorias c on c.slug = v.slug;
