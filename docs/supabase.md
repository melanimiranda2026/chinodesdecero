# Supabase: configuración necesaria

## Variables de entorno

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `PANEL_CORREOS` (ver `.env.example` y la sección "Panel"). Nunca se suben al repo.

## Base de datos

Aplicar en orden `supabase/migrations/0001_inicial.sql` y `supabase/migrations/0002_limites_consentimiento.sql` (SQL editor o `supabase db push`).

`0002` agrega:

- **Límites de uso** (tabla `limites` + función `consumir_limite`, solo para el service role): `/api/suscribir` acepta 5 por hora por IP y 3 por hora por correo; `/api/eventos`, 120 lotes por minuto por IP. Pasado el límite responde 429. Las claves nunca guardan la IP ni el correo en claro (`ip:<hmac-sha256>`, `email:<sha256>`). Si la función no existe o falla, las rutas dejan pasar (registran el error).
- **Doble opt-in** en `suscriptores`: `consentimiento` es lo que la persona *pidió* al marcar la casilla (con `consentido_en` y `texto_consentimiento`, la versión del texto, hoy `v2-2026-11`). `consentimiento_confirmado` se pone en `true` recién cuando abre el enlace del correo (`/auth/callback`), es decir, cuando demostró que el correo es suyo.
- **Avance entre dispositivos**: el formulario manda el avance del navegador; queda en `suscriptores.avance_pendiente`. Al abrir el enlace, si la cuenta no tiene avance o tiene menos escuchadas, se copia a `avance` y se borra el pendiente. Luego el navegador lo trae con la sincronización normal.
- **Baja**: `token_baja` (uuid único por correo). `GET /baja?e=<token_baja>` pone `consentimiento` y `consentimiento_confirmado` en `false`.

## Envíos de novedades (marketing)

- **Solo a quienes tengan `consentimiento_confirmado = true`.** `consentimiento = true` sin confirmar no basta (cualquiera puede escribir un correo ajeno en el formulario).
- **Todo correo de novedades lleva el enlace de baja**: `<NEXT_PUBLIC_SITE_URL>/baja?e=<token_baja>` (el `token_baja` de esa fila).
- Para pedir que borremos un correo, la página indica un contacto: es `niu@chinoconlavaca.com` (`components/pagina/Correo.tsx`, `CONTACTO_PRIVACIDAD`).

## Enlace mágico entre dispositivos

El enlace del correo tiene que abrir en cualquier dispositivo (la persona deja el correo en el navegador de TikTok y lo abre desde Gmail). Por eso no usamos PKCE: el servidor envía el enlace con un cliente `flowType: "implicit"` y `/auth/callback` valida el `token_hash` con `verifyOtp`.

**Cambio obligatorio en la plantilla de correo** (Authentication → Email Templates → Magic Link). El enlace debe ser exactamente:

```html
<h2>Tu enlace para volver a la casa</h2>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email">Entrar</a></p>
```

Si se deja la plantilla por defecto (`{{ .ConfirmationURL }}`), el enlace falla: llega a `/auth/callback` sin `token_hash` (los datos vienen en el `#` de la URL, que el servidor no ve) y la casa muestra "este enlace ya no funciona".

**Lo mismo en "Confirm signup".** La primera vez que un correo se suscribe, Supabase crea la cuenta y manda esa plantilla, no la de Magic Link. Tiene que llevar el mismo enlace (`type=email` sirve para las dos).

Editar plantillas exige SMTP propio (ver "Correo en producción"): hoy es Resend, remitente `niu@chinoconlavaca.com`. En Resend, dejar apagado el seguimiento de clics y aperturas: reescribe los enlaces y empuja los correos a spam.

## URLs de Auth

Authentication → URL Configuration:

- **Site URL**: el valor de `NEXT_PUBLIC_SITE_URL` (dominio de producción).
- **Redirect URLs**: `<NEXT_PUBLIC_SITE_URL>/auth/callback` y, para desarrollo, `http://localhost:3000/auth/callback`.

## Correo en producción

El correo integrado de Supabase tiene un límite muy bajo y solo sirve para pruebas. Para producción hay que configurar un **SMTP propio** (Authentication → SMTP Settings) con un proveedor de envío, y ajustar los límites de envío por hora.

## Panel

`/panel` muestra las tres cifras del negocio (usuarios, aprendizaje y disposición a pagar). Es privado: no se indexa y a cualquier otra persona le responde 404, como si no existiera.

**Cómo entrar:** dejar tu correo en la web (el formulario de la casa), abrir el enlace que llega al correo y, en ese mismo navegador, ir a `/panel`. El enlace deja la sesión iniciada.

**`PANEL_CORREOS`:** correos que pueden ver el panel, separados por coma (`PANEL_CORREOS=yo@ejemplo.cl,otra@ejemplo.cl`). No distingue mayúsculas. Si falta o está vacía, nadie entra. Ponerla también en Vercel (Settings → Environment Variables) y volver a desplegar.

La página revisa la sesión en el servidor antes de leer nada; recién entonces lee `eventos` con el service role y muestra solo totales (ni filas sueltas ni correos). Lee de a 1.000 filas hasta un tope de 100.000; si se alcanza, lo avisa arriba (elegir un período más corto). Período con `?p=7d`, `?p=30d` (por defecto) o `?p=todo`.

**Sin las pruebas de la dueña:** abrir `/?yo=1` una vez en cada navegador propio lo marca (queda en `localStorage`, clave `cdc.duena`) y desde ahí no envía eventos. `/?yo=0` quita la marca. Además el panel no cuenta nada antes del 8 dic. 2026 (`INICIO_LIMPIO` en `lib/panel/calcular.ts`), porque lo anterior mezcla pruebas.

**Qué cuenta cada cifra** (todo dentro del período elegido):

- **Usuarios**: sesiones distintas con `entrar`. Una sesión es una pestaña del navegador, no una persona: quien vuelve otro día cuenta otra vez. Meta: 1.000. "Tocaron" = sesiones con `tocar_objeto` (cocina) o `ficha_ganada` (en el living tocar un objeto gana su ficha y no emite `tocar_objeto`).
- **Por origen**: las sesiones que entraron, agrupadas por `datos.origen` de su primer `entrar` (el video de TikTok del que llegan). Los eventos anteriores a ese dato salen como "sin dato".
- **Embudo**: entraron → tocaron un objeto → terminaron el living (`cuarto_completo` con `cuarto = "living"`) → dejaron el correo. Cada paso dice qué parte del paso anterior llegó (si el paso anterior tiene menos de 30 sesiones, agrega "pocos datos todavía"); cada paso cuenta sus propias sesiones, así que con un período corto un paso puede cortar sesiones que entraron antes.
- **Aprendizaje**: respuestas a la pregunta diaria ¿te acuerdas? (`recuerdo_respuesta`), por días desde que se ganó la ficha: 1-2, 3-6 y 7 o más. Muestra el % de aciertos; con menos de 30 respuestas dice "pocos datos todavía". Meta: más de 70 % a los 7 días.
- **Disposición a pagar**: eventos `avisame_casa_te` (el botón "avísame" del final de la casa; todavía no existe, así que da 0) y sesiones que dejaron el correo.

