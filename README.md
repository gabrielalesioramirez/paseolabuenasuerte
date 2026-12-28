# La Buena Suerte — tienda online

Tienda online del almacén y fiambrería La Buena Suerte (Belgrano, Mar del Plata).

- **Tienda** (`/`): catálogo con buscador y categorías, productos por unidad o por peso, carrito y checkout con pago en efectivo (al retirar o al recibir) o por transferencia, desde cualquier banco o Mercado Pago.
- **Panel** (`/admin`): carga de productos sacándoles una foto, lista de productos, aumento masivo de precios, pedidos y configuración.

Esta guía está pensada para alguien que no programa. Seguí los pasos en orden.

---

## 1. Crear la base de datos (Supabase)

1. Entrá a [supabase.com](https://supabase.com), creá una cuenta y tocá **New project**.
   - Nombre: `la-buena-suerte`. Región: **South America (São Paulo)**.
   - Anotá la contraseña de la base en un lugar seguro (no la vas a usar seguido).
2. Cuando termine de crearse, andá a **SQL Editor → New query**.
3. Abrí el archivo `supabase/migrations/0001_init.sql`, copiá todo el texto, pegalo y tocá **Run**. Tiene que decir *Success*.
4. Hacé lo mismo con `supabase/migrations/0002_datos_iniciales.sql`. Esto carga las categorías, los horarios, algunos barrios y 6 productos de ejemplo.
   Después, lo mismo con `supabase/migrations/0003_efectivo.sql` (deja las formas de pago en efectivo y transferencia) con `supabase/migrations/0004_bultos.sql` (venta por bulto) con `supabase/migrations/0005_tienda_cerrada.sql` (botón para cerrar la tienda) y con `supabase/migrations/0006_seguridad.sql` (ajuste de permisos).
5. **Cerrá el registro de usuarios** para que nadie pueda crearse una cuenta: **Authentication → Sign In / Providers** y apagá **Allow new users to sign up**.
6. Andá a **Project Settings → API Keys** y anotá tres datos:
   - la **Project URL** (algo como `https://abcd.supabase.co`);
   - la **Publishable key** (empieza con `sb_publishable_`);
   - la **Secret key** (empieza con `sb_secret_`). Esta clave es como la llave del local: no la compartas con nadie.

   Si tu proyecto muestra las claves viejas, la *anon key* sirve como Publishable y la *service_role key* como Secret.

### Crear el usuario de los dueños

1. **Authentication → Users → Add user → Create new user**. Poné el email y una contraseña, y tildá **Auto Confirm User**.
2. En **SQL Editor** corré esto, cambiando el email:

   ```sql
   insert into admins (user_id) select id from auth.users where email = 'dueño@ejemplo.com';
   ```

Repetí los dos pasos para cada persona que tenga que entrar al panel.

### Productos de ejemplo

Los 6 productos de ejemplo están marcados como *(ejemplo)* en el panel. Para borrarlos todos juntos, corré en el **SQL Editor**:

```sql
delete from productos where ejemplo;
```

Los barrios y los horarios de ejemplo los cambiás desde **/admin → Configuración**.

---

## 2. Clave de Claude (para reconocer productos por foto)

1. Entrá a [platform.claude.com](https://platform.claude.com) y creá una cuenta.
2. En **Billing**, cargá crédito. Con USD 5 alcanza para miles de fotos.
3. En **API Keys → Create Key**, creá una clave y copiala. Ese es tu `ANTHROPIC_API_KEY`.

---

## 2b. Aviso de pedido nuevo por WhatsApp (opcional)

Cada vez que entra un pedido, la tienda te manda un WhatsApp con el número, el cliente, la forma de pago y los productos. Usa **CallMeBot**, un servicio gratuito **no oficial** (solo para uso personal): puede demorarse o dejar de andar. Si falla, el pedido igual se crea y lo ves en el panel.

1. Entrá a https://www.callmebot.com/blog/free-api-whatsapp-messages/ y agendá en tu celular el número que aparece ahí.
2. Desde tu WhatsApp, mandale a ese número exactamente: `I allow callmebot to send me messages`
3. Te responde con tu **APIKEY** (un número). Si no llega en 2 minutos, probá de nuevo al otro día.
4. En Vercel (y en `.env.local` si probás en tu compu) cargá la variable `AVISO_WHATSAPP` así: `5492235551234:TUCLAVE` (tu número con 549 y sin el 15, dos puntos, la clave). Para avisar a dos dueños, cada uno hace los pasos 1 a 3 y se separan con coma: `5492235551234:CLAVE1,5492236667788:CLAVE2`.

## 3. Publicar la tienda (Vercel)

1. Subí esta carpeta a un repositorio privado de [GitHub](https://github.com).
2. Entrá a [vercel.com](https://vercel.com) con tu cuenta de GitHub, tocá **Add New → Project** e importá el repositorio.
3. Antes de tocar **Deploy**, abrí **Environment Variables** y cargá una por una las variables de `.env.example`:

| Variable | Qué va |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL de Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key de Supabase |
| `SUPABASE_SECRET_KEY` | Secret key de Supabase |
| `ANTHROPIC_API_KEY` | Clave de Claude |
| `NEXT_PUBLIC_WHATSAPP` | WhatsApp del local, solo números: `5492235551234` |

4. Tocá **Deploy**. Cuando termine, Vercel te da la dirección de la tienda (por ejemplo `https://la-buena-suerte.vercel.app`).
5. **Cada vez que cambies una variable en Vercel**, andá a **Deployments → ⋯ → Redeploy** para que tome el cambio.

---

## 4. Probar en tu computadora (opcional)

Necesitás [Node.js](https://nodejs.org) 20 o más nuevo.

```powershell
copy .env.example .env.local
```

Completá `.env.local` con los mismos valores, y después:

```powershell
npm install
npm run dev
```

La tienda queda en http://localhost:3000 y el panel en http://localhost:3000/admin.


---

## Cómo usar el panel

- **Cargar**: tocá el botón grande, sacale una foto a cada producto y escribí el precio. Elegí *por kg* si se vende al peso. Tocá **Procesar** y revisá las tarjetas: las marcadas en rojo tienen datos dudosos. Si el producto ya existe, te ofrece actualizarle el precio. Al final, **Publicar todos**.
- **Productos**: cambiá el precio (se guarda al salir del campo), tocá **Con stock / Sin stock** (sin stock no aparece en la tienda) o borralo. Con **Editar** cambiás la foto, los datos y cómo se vende: por unidad (y opcionalmente por bulto, con su precio) o por peso (100 g, 250 g, 500 g, 1 kg). Arriba está el **aumento masivo**: por ejemplo 8% a toda la Fiambrería.
- **Pedidos**: los de transferencia que esperan pago aparecen primero, con borde amarillo. Cuando veas la plata en la cuenta, tocá **Marcar como pagado**. Con **Escribir por WhatsApp** le mandás un mensaje al cliente, y con **Avisar que está listo** (o **Avisar que salió**, si es envío) se abre WhatsApp con el aviso ya escrito. **Imprimir** muestra un ticket para armar el pedido en el mostrador, con casillas para ir tildando.
- **Resumen**: cuánto se vendió hoy, en los últimos 7 días o en los últimos 30, cuántos pedidos hubo y qué productos salieron más.
- **Configuración**: arriba de todo está el botón para **cerrar la tienda** (vacaciones, feriados) con el cartel que ven los clientes; mientras está cerrada se puede mirar pero no pedir. Abajo: datos del negocio, horarios, envíos por barrio, cuentas para transferir, descuento por transferencia, horas hasta cancelar una transferencia no pagada y la publicación automática de productos.

---

## Qué cosas cuestan plata

- **Claude (reconocer fotos)**: se paga por uso. Cada foto cuesta menos de un centavo de dólar. Solo se usa al cargar productos desde el panel.
- **Cobros**: el efectivo y la transferencia no tienen comisión. Las transferencias entre cuentas (bancos o billeteras como Mercado Pago) normalmente son gratis; confirmalo con tu banco.
- **Supabase (plan gratis)**: hasta 500 MB de base de datos y 1 GB de fotos, que alcanzan para miles de productos. Si el proyecto pasa 7 días sin visitas se pausa, y lo reactivás con un clic desde supabase.com.
- **Vercel (plan Hobby gratis)**: tiene límites de uso mensuales que una tienda de barrio no debería pasar. **Importante:** las condiciones de Vercel dicen que el plan Hobby es para uso personal y no comercial. Para una tienda que vende, Vercel pide el plan Pro (unos USD 20 por mes). Leé sus condiciones actuales y decidí.

---

## Para quien mantenga el código

- Next.js 16 (App Router), Tailwind 4, Supabase (Postgres + Auth + Storage) y Claude Haiku 5.5.
- Los precios se recalculan siempre en el servidor (`app/api/checkout/route.ts`). No hay pagos online: los pedidos en efectivo y por transferencia los confirman los dueños a mano desde el panel.
- Las transferencias vencidas las cancela una tarea `pg_cron` dentro de Supabase cada 15 minutos.
- `npm test` corre las pruebas de cálculo de precios. `npm run build` compila y revisa los tipos.
