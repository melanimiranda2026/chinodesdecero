# "¿Te acuerdas?" y panel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Al volver otro día, la casa pregunta por una ficha ya ganada del living y guarda si la reconoció; la dueña ve las tres cifras del B2C en `/panel`.

**Architecture:** El avance (`components/casa/avance-validar.ts`) suma la fecha de cada ficha y un registro de lo ya preguntado. Una función pura elige la pregunta del día; un componente la muestra después de la entrada a la casa y registra el evento `recuerdo_respuesta`. El panel es una página de servidor que lee `eventos` con el service role, solo para correos en `PANEL_CORREOS`, y calcula las cifras con una función pura.

**Tech Stack:** Next.js 15 (app router), React 19, Supabase (`@supabase/ssr`), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-06-casa-completa-design.md` §5 (y `NIU-NIU.md` §3.4 en la raíz del proyecto).

## Global Constraints

- Sin español dentro de la pregunta: título `你还记得吗?` (pendiente de confirmar con el nativo); el resto son dibujos, audio y la línea de tono.
- Se gana siempre: la pregunta nunca bloquea la entrada; se puede cerrar; equivocarse muestra la correcta y sigue.
- Una pregunta por día como máximo; solo fichas ganadas **en un día anterior**.
- Tramos: "1" = 1-2 días, "3" = 3-6, "7" = 7 o más. Prioridad 7 → 3 → 1; dentro del tramo, la ficha más antigua.
- Evento nuevo: `recuerdo_respuesta` con `{ ficha: string, dias: number, acierto: boolean }`. Nunca el correo en `datos`.
- Panel: `/panel`, solo correos de `PANEL_CORREOS` (lista separada por comas, sin distinguir mayúsculas); a cualquier otra persona, `notFound()`. Períodos `7d`, `30d`, `todo`. Cada % junto a su número de casos; con menos de 30 casos, "pocos datos todavía". Tarjetas y tabla, sin gráficos. `robots: noindex`.
- Metas a la vista: 1.000 usuarios; > 70 % de aciertos en el tramo 7.
- Fechas como día local `AAAA-MM-DD` del navegador.
- Español en el código y los comentarios, como el resto del repo. `npm test` y `npm run lint` en verde al final de cada tarea.

## Review Focus

1. **Avance viejo sin fechas** (personas que ya jugaron el living): debe cargar sin errores y sus fichas no deben entrar a la pregunta (no hay fecha). Prueba en Task 1.
2. **Reloj del navegador cambiado o fecha futura guardada:** una ficha con fecha posterior a hoy no se pregunta y no rompe nada. Prueba en Task 2.
3. **Persona que cierra la pregunta sin responder:** ese día no vuelve a aparecer y no se registra evento. Prueba en Task 3.
4. **Sesión iniciada con un correo que no es de la dueña:** `/panel` responde "no encontrado", no un error ni datos vacíos. Prueba en Task 5.
5. **Panel sin eventos o con un solo tramo:** las tarjetas muestran 0 y "pocos datos todavía", sin dividir por cero (nada de `NaN %`). Prueba en Task 5.

---

### Task 1: Fecha de cada ficha en el avance

**Files:**
- Modify: `components/casa/avance-validar.ts` (interfaz `Avance`, `avanceInicial`, `validarAvance`)
- Modify: `components/casa/Casa.tsx:227-238` (`alCambiarLiving`)
- Create: `components/casa/fecha.ts`
- Test: `tests/casa/avance.test.ts`, `tests/casa/fecha.test.ts`

**Interfaces:**
- Produces:
  - `hoyLocal(ahora?: Date): string` → `"AAAA-MM-DD"` en hora local.
  - `diasEntre(desde: string, hasta: string): number` → días de calendario (puede ser negativo); `NaN` si alguna fecha es inválida.
  - `Avance.fechasFichas: Record<string, string>` (ficha id → día en que se ganó).
  - `Avance.recuerdo: { ultimoDia?: string; hechos: string[] }` (`hechos`: `"<ficha>@<tramo>"` ya preguntados).

- [ ] **Step 1: Pruebas que fallan**
  - `fecha.test.ts`: `hoyLocal(new Date(2026, 11, 6, 23, 59))` → `"2026-12-06"`; `diasEntre("2026-12-01", "2026-12-08")` → `7`; `diasEntre("2026-12-08", "2026-12-01")` → `-7`; `diasEntre("x", "2026-12-01")` → `NaN`; cruce de mes `diasEntre("2026-11-30", "2026-12-01")` → `1`.
  - `avance.test.ts`, "avance viejo sin fechas": `validarAvance({ fichas: ["sha1_fa1"] })` conserva la ficha y da `fechasFichas: {}` y `recuerdo: { hechos: [] }`.
  - "fechas inválidas se descartan": `fechasFichas: { sha1_fa1: "2026-12-01", inventada: "2026-12-01", dian4_shi4: "ayer" }` → solo `{ sha1_fa1: "2026-12-01" }` (requiere que `sha1_fa1` esté en `fichas`).
  - "recuerdo": `hechos` solo acepta `"<ficha válida>@1|3|7"`; `ultimoDia` solo si es `AAAA-MM-DD`.
- [ ] **Step 2:** `npm test -- tests/casa/fecha.test.ts tests/casa/avance.test.ts` → FAIL.
- [ ] **Step 3: Implementar** `fecha.ts` y los campos nuevos en `avance-validar.ts` (validación con los ids de `IDS_FICHAS`). En `Casa.tsx`, `alCambiarLiving` pone `fechasFichas[id] = hoyLocal()` solo para fichas de `nuevas` que no tenían fecha.
- [ ] **Step 4:** `npm test` → PASS (todo el repo; `Persistencia.test.tsx` y `api/avance.test.ts` siguen verdes).

### Task 2: Elegir la pregunta del día

**Files:**
- Create: `components/casa/recuerdo/elegir.ts`
- Test: `tests/casa/recuerdo-elegir.test.ts`

**Interfaces:**
- Consumes: `diasEntre`, `Avance` (Task 1); `LIVING` (`components/casa/living/cuarto.ts`); `fichaId` (`components/casa/motor/progreso.ts`).
- Produces:
  - `type Tramo = 1 | 3 | 7`; `tramoDe(dias: number): Tramo | null` (null si `dias < 1`).
  - `interface Pregunta { ficha: string; dias: number; tramo: Tramo; opciones: string[] }` (3 ids de objeto del living, uno es el de la ficha).
  - `elegirRecuerdo(a: Avance, hoy: string, azar?: () => number): Pregunta | null`.

Decisión del plan: **solo entran las fichas de objetos** (sustantivos: 沙发, 电视, 照片, 桌子, 椅子), porque cada una tiene dibujo (su recorte del cuarto). Los verbos (坐, 看) se suman cuando tengan dibujo propio.

- [ ] **Step 1: Pruebas que fallan**
  - `null` si `a.recuerdo.ultimoDia === hoy`.
  - `null` si la única ficha se ganó hoy, o tiene fecha futura (`dias < 1`), o no tiene fecha.
  - Ficha ganada hace 2 días → `tramo: 1`, `dias: 2`; hace 4 → `3`; hace 9 → `7`.
  - Con una ficha en tramo 1 y otra en tramo 7 → elige la del 7. Dos en el mismo tramo → la más antigua.
  - Ficha con `"<id>@7"` en `hechos` y 9 días → no se elige (ya se preguntó en ese tramo); la misma con 4 días y `"<id>@1"` en `hechos` → sí, tramo 3.
  - Una ficha de verbo (`zuo4`) con fecha vieja → nunca se elige.
  - `opciones`: 3 ids distintos de objetos del living, incluye el de la ficha; con `azar = () => 0` el resultado es determinista.
- [ ] **Step 2:** `npm test -- tests/casa/recuerdo-elegir.test.ts` → FAIL.
- [ ] **Step 3: Implementar** `elegir.ts`.
- [ ] **Step 4:** `npm test` → PASS.

### Task 3: La pregunta en pantalla y su evento

**Files:**
- Modify: `lib/eventos-nombres.ts` (sumar `"recuerdo_respuesta"`)
- Create: `components/casa/recuerdo/Recuerdo.tsx`, `components/casa/recuerdo/Recuerdo.module.css`
- Modify: `components/casa/Casa.tsx` (calcular la pregunta al montar, mostrarla, guardar `recuerdo`)
- Test: `tests/casa/Recuerdo.test.tsx`, `tests/casa/Casa.test.tsx`

**Interfaces:**
- Consumes: `Pregunta`, `elegirRecuerdo` (Task 2); `decir` (`components/casa/audio/voz.ts`); `LineaTono` (`components/casa/living/LineaTono.tsx`); `registrar` (`components/casa/eventos.ts`); zonas de `LIVING.objetos[].zona` y `public/arte/living/cuarto_living.svg` (o el PNG que use `FONDO_CUARTO`) para recortar cada dibujo.
- Produces: `<Recuerdo pregunta={Pregunta} alTerminar={(r: { respondida: boolean; acierto?: boolean }) => void} />`.

Comportamiento:
- Tarjeta con el estilo de la ficha de la palabra, título `你还记得吗?`, botón de audio (también suena solo al aparecer si el audio está desbloqueado y no está mudo) con `LineaTono` sincronizada, y 3 botones con el recorte del cuarto en la zona de cada objeto (`aria-label` = hanzi del objeto). Botón cerrar (×).
- Elegir: `registrar("recuerdo_respuesta", { ficha, dias, acierto })`. Acierto → la opción brilla ~1 s y `alTerminar({ respondida: true, acierto: true })`. Error → se marca la correcta, suena otra vez su audio y un botón "继续" (o la flecha de seguir que ya usan las tarjetas) llama `alTerminar({ respondida: true, acierto: false })`.
- Cerrar sin responder → `alTerminar({ respondida: false })`, sin evento.
- En `Casa.tsx`: al montar, después de `cargarAvance()`, `elegirRecuerdo(avance, hoyLocal())`. Si hay pregunta, se muestra **cuando termina la entrada a la casa** (el mismo momento en que el cuarto inicial queda jugable; pasarla a `CasaVista` como prop `recuerdo?: ReactNode` y renderizarla ahí en ese momento). Al mostrarla se guarda `recuerdo.ultimoDia = hoy`; al responder se suma `"<ficha>@<tramo>"` a `hechos`. Cerrar también cuenta como preguntado hoy.

- [ ] **Step 1: Pruebas que fallan**
  - `Recuerdo.test.tsx`: muestra `你还记得吗?` y 3 botones; tocar el correcto registra `recuerdo_respuesta` con `acierto: true` y llama `alTerminar({ respondida: true, acierto: true })`; tocar otro registra `acierto: false` y deja ver la correcta; cerrar llama `alTerminar({ respondida: false })` y **no** registra evento; ningún texto en español visible (buscar `/[áéíóúñ¿]|qué|te acuerdas/i` en el texto → nada).
  - `Casa.test.tsx`: con un avance guardado (localStorage) que tiene `sha1_fa1` ganada hace 3 días, tras la entrada aparece la pregunta; con `recuerdo.ultimoDia` = hoy, no aparece; tras cerrarla, el avance guardado tiene `ultimoDia` = hoy.
- [ ] **Step 2:** `npm test -- tests/casa/Recuerdo.test.tsx tests/casa/Casa.test.tsx` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `npm test` y `npm run lint` → PASS. `tests/api/eventos.test.ts` acepta el nombre nuevo.

### Task 4: De qué video llega la gente

**Files:**
- Create: `components/casa/origen.ts`
- Modify: `components/casa/Casa.tsx:496` (`registrar("entrar")` → `registrar("entrar", { origen: origenDe(location.href, document.referrer) })`)
- Test: `tests/casa/origen.test.ts`

**Interfaces:**
- Produces: `origenDe(url: string, referente: string): string`.

Regla: si la URL trae `?v=<valor>` y el valor cumple `/^[a-z0-9-]{1,40}$/i`, ese valor en minúsculas (cada video enlaza con su id, por ejemplo `?v=radical-boca`). Si no, el dominio del referente sin `www.` (`tiktok.com`, `instagram.com`, `youtube.com`…). Si no hay referente, `"directo"`.

- [ ] **Step 1: Pruebas que fallan:** `?v=Radical-Boca` → `"radical-boca"`; `?v=<script>` con referente `https://www.tiktok.com/@x` → `"tiktok.com"`; sin nada → `"directo"`; referente inválido → `"directo"`.
- [ ] **Step 2:** `npm test -- tests/casa/origen.test.ts` → FAIL.
- [ ] **Step 3: Implementar** y conectar en `Casa.tsx`.
- [ ] **Step 4:** `npm test` → PASS.

### Task 5: Panel `/panel`

**Files:**
- Create: `lib/panel/calcular.ts`, `lib/panel/acceso.ts`, `app/panel/page.tsx`, `app/panel/panel.module.css`
- Modify: `.env.example` (sumar `PANEL_CORREOS=`), `docs/supabase.md` (sección "Panel")
- Test: `tests/panel/calcular.test.ts`, `tests/panel/acceso.test.ts`

**Interfaces:**
- Consumes: tabla `eventos` (`sesion`, `nombre`, `datos`, `creado`); `crearClienteSesion`, `crearClienteServicio` (`lib/supabase/servidor.ts`).
- Produces:
  - `type Periodo = "7d" | "30d" | "todo"`; `desdeDe(periodo: Periodo, ahora: Date): Date | null`.
  - `interface FilaEvento { sesion: string; nombre: string; datos: Record<string, unknown> | null; creado: string }`.
  - `interface Cifra { casos: number; porcentaje: number | null; pocosDatos: boolean }` (`porcentaje` null si `casos === 0`; `pocosDatos` si `casos < 30`).
  - `calcularPanel(filas: FilaEvento[]): { usuarios: { entraron: number; tocaron: number; porOrigen: { origen: string; entraron: number; tocaron: number }[] }; embudo: { paso: "entrar" | "tocar_objeto" | "living_completo" | "dejar_correo"; sesiones: number; pasa: number | null }[]; aprendizaje: Record<1 | 3 | 7, Cifra>; disposicion: { avisame: number; correos: number } }`.
  - `correoAutorizado(correo: string | null | undefined, lista: string | undefined): boolean`.

Reglas de cálculo: usuarios = sesiones distintas; `tocaron` = sesiones con `tocar_objeto` (cocina) **o** `ficha_ganada` (en el living, tocar un objeto gana su ficha y no emite `tocar_objeto`); el paso `tocar_objeto` del embudo usa la misma regla; `porOrigen` usa `datos.origen` del `entrar` de cada sesión (`"sin dato"` si falta), ordenado por `entraron` desc. Embudo: `living_completo` = `cuarto_completo` con `datos.cuarto === "living"`; `pasa` = sesiones del paso / sesiones del paso anterior (null en el primero o si el anterior es 0). Aprendizaje: `recuerdo_respuesta` por `tramoDe(datos.dias)`, % de `acierto === true`. Disposición: `avisame` cuenta eventos `avisame_casa_te` (aún no existe: da 0) y `correos` = sesiones con `dejar_correo`.

La página: lee la sesión con `crearClienteSesion().auth.getUser()`; si `!correoAutorizado(user?.email, process.env.PANEL_CORREOS)` → `notFound()`. Lee `eventos` con el service role, filtrando `nombre in (entrar, tocar_objeto, ficha_ganada, cuarto_completo, dejar_correo, recuerdo_respuesta)` y `creado >= desde`, de a 1.000 filas con `.range()` hasta un tope de 100.000 (si se alcanza, lo dice arriba). Selector de período por `?p=7d|30d|todo` (por defecto `30d`). Cuatro tarjetas (usuarios con meta 1.000, embudo, aprendizaje con meta > 70 % en el tramo 7, disposición con el texto "se mide desde el final de la casa"), tabla por origen. `export const metadata = { robots: { index: false, follow: false } }` y `dynamic = "force-dynamic"`. Paleta de la marca (`marca/paleta.md` en la raíz).

- [ ] **Step 1: Pruebas que fallan**
  - `acceso.test.ts`: `correoAutorizado("Dueña@X.cl", "otra@y.cl, dueña@x.cl")` → true; `correoAutorizado("a@b.cl", "")` → false; `correoAutorizado(null, "a@b.cl")` → false; `correoAutorizado("a@b.cl", undefined)` → false.
  - `calcular.test.ts`: sin filas → usuarios 0, `aprendizaje[7]` = `{ casos: 0, porcentaje: null, pocosDatos: true }`, embudo con `pasa: null` donde no hay base (nunca `NaN`); 3 sesiones que entran y 2 tocan (una con `tocar_objeto`, otra solo con `ficha_ganada`) → `tocaron: 2` y `pasa` del segundo paso `2/3`; respuestas con `dias` 2, 4, 9 caen en tramos 1, 3, 7; 30 respuestas en el tramo 7 → `pocosDatos: false`; dos `entrar` de la misma sesión cuentan 1; `porOrigen` agrupa por `datos.origen`.
- [ ] **Step 2:** `npm test -- tests/panel` → FAIL.
- [ ] **Step 3: Implementar** `calcular.ts`, `acceso.ts` y la página; documentar en `docs/supabase.md` cómo entrar (dejar el correo en la web, abrir el enlace, ir a `/panel`), la variable `PANEL_CORREOS` (también en Vercel) y qué cuenta cada cifra (incluido que "usuarios" son sesiones de pestaña, así que una persona que vuelve otro día cuenta otra vez).
- [ ] **Step 4:** `npm test`, `npm run lint` y `npm run build` → PASS.
- [ ] **Step 5: Revisión en el navegador** con `npm run dev`: sin sesión, `/panel` da 404; con la sesión de un correo de `PANEL_CORREOS`, se ven las cuatro tarjetas.
